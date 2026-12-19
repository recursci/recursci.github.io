// Shared Canvas 2D renderer. The caller owns the animation clock and visibility.
function createGalleryDust(canvases) {
  'use strict';
  const TAU = Math.PI * 2;
  const compact = matchMedia('(max-width: 640px)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = u => u * u * (3 - 2 * u);

  // A seeded generator keeps the same scene through a resize or a pause.
  function generator(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // The gallery posters provide the faint, long-exposure glow. Each bright
  // point has its own phase on one of the projected 3D streamlines below.
  // Sample each curve once, then interpolate positions at the display cadence.
  const STEPS = 320;
  const views = [...canvases].map(canvas => ({
    canvas, poster: canvas.previousElementSibling, warm: canvas.dataset.palette === 'warm',
    lens: canvas.dataset.palette === 'lens', visible: false, time: 0, delay: 0, dirty: true, tier: 1, slow: 0
  }));
  const { sin, cos, exp, floor } = Math;
  const colors = [
    [[.15,.48,1], [.23,.71,1], [.57,.92,1], [.86,.97,1]],
    [[1,.42,.13], [1,.68,.29], [1,.86,.61], [.98,.94,.82]]
  ];

  // Tilted accretion disk. The far side rises into a lensed arc. A second
  // image hugs the shadow, while a few faint streams orbit farther out.
  function lensStream(i, random) {
    const path = new Float32Array((STEPS + 1) * 3);
    const q = (i + random()) / 112;
    const ring = i % 5 === 0, halo = i % 11 === 1;
    const radius = ring ? 223 + q*q*57 : halo ? 290 + 165*q : 241 + q**1.48*426;
    const phase = TAU*random(), drift = (random() - .5)*(6 + 28*q);
    const c = cos(-.29), s = sin(-.29);
    for (let j = 0; j <= STEPS; j++) {
      const a = TAU*j/STEPS, u = cos(a), v = sin(a);
      const r = radius + (ring ? 3 : 6+q*12)*sin(3*a+phase);
      const x = r*u;
      let y = r*v;
      if (!ring && !halo) {
        y = .162*r*v + drift;
        if (v < 0) y -= (214+76*q**1.5)*(-v)**((r/255)**2.6);
      }
      path[j*3] = 1512 + c*x - s*y;
      path[j*3+1] = 680 + s*x + c*y;
      path[j*3+2] = (.78-.33*u+.13*cos(4*a+phase)) * (ring ? .67 : halo ? .35 : 1-.55*q*q);
    }
    const cold = i % 13 !== 4;
    const jade = [[.07,.94,.76], [.28,1,.92], [.68,1,.94], [1,1,.94]];
    return { path, speed: .068*(240/radius)**1.5, cold, palette: cold ? jade : colors[1] };
  }

  function stream(warm, i, random) {
    const path = new Float32Array((STEPS + 1) * 3);
    const phi = TAU * (i + random()) / 112;
    const bend = (random() + random() - 1) * 1.85;
    const offset = (random() - .5) * 29;
    for (let j = 0; j <= STEPS; ++j) {
      const phase = j / STEPS;
      let x, y, z, light;
      if (!warm) {
        // A folded tube wound around an inclined orbit. The near and far
        // sides take different amounts of light as particles pass through.
        const a = phase * TAU;
        const v = phi + 2*a + .7*sin(3*a+1.7) + .95*sin(a-.7);
        const r = 468 + 98*cos(v) + 16*bend + 56*sin(2*a+phi*.12) + 26*sin(4*a+1)
                + 27*sin(2*v+a) + 17*cos(3*v-3*a) + 10*sin(7*a+.5*phi);
        x = 1.08*r*cos(a);
        y = .678*r*sin(a) + (85+55*cos(a+.6))*sin(v) + 15*cos(2*v+a);
        z = .65*sin(a) + .35*cos(v);
        const beam = .5 + .5*cos(2*a-.8+.8*sin(v));
        light = (.47 + .48*beam*beam + .14*cos(v+a+.6)) * (1+.32*z);
        path[3*j] = 1524 + .857*(.9*x + .436*y);
        path[3*j+1] = 687 + .874*(-.436*x + .9*y);
      } else {
        // Corkscrew jets narrow at the central light. Fade to zero before
        // recycling at the far end, even where a stream doubles back.
        const t = (phase - .5) * 2.58;
        const v = phi + 4.8*t + sin(3.7*t+phi)*.45 + bend*.19;
        const r = 490*(1-exp(-3.5*t*t))*(1+.19*bend) + 12;
        x = r*(.94*sin(v)+.19*sin(3*v+.4)) + 16*bend + 90*sin(5.2*t);
        y = t*(1+.19*cos(phi))*650 + r*cos(v)*.27 + offset;
        z = cos(v) * r/520;
        light = (.71 + .27*z + .16*cos(2*v-1)) * smooth(clamp((1.12-Math.abs(t))/.55));
        path[3*j] = 1512 + .96*(.9*x-.436*y);
        path[3*j+1] = 680 + .89*(.436*x+.9*y);
      }
      path[3*j+2] = light;
    }
    const cold = !warm || phi > 4.42;
    const speed = warm ? (.034+.025*random()) * (i%9 === 0 ? -1 : 1) : .019+.019*random();
    return { path, speed, palette: colors[cold ? 0 : 1], cold };
  }

  function seed(view) {
    const rand = generator(view.lens ? 8093 : view.warm ? 7341 : 6315);
    view.streams = Array.from({ length: 112 }, (_, i) => view.lens ? lensStream(i, rand) : stream(view.warm, i, rand));
    // Particle offsets form a soft cloud outside the thin, brighter threads.
    const count = compact.matches ? 15200 : 28400;
    view.points = new Float32Array(count * 7);
    const spread = () => rand() + rand() + rand() - 1.5;
    for (let j = 0; j < view.points.length; j += 7) {
      const scatter = 2 + 26*rand()**3 + (rand()<.16 ? 118*rand() : 0);
      view.points[j] = rand();
      view.points[j+1] = (.84 + .35*rand());
      view.points[j+2] = scatter*spread();
      view.points[j+3] = scatter*spread();
      view.points[j+4] = (65 + 325*rand()**3) * (scatter>30 ? .65 : 1);
      view.points[j+5] = floor(3.99*rand()**1.65);
      view.points[j+6] = rand() * TAU;
    }
    view.sparks = Array.from({ length: compact.matches ? 172 : 294 }, (_, i) => ({
      strand: view.streams[i % view.streams.length], phase: rand(),
      size: .7 + 1.58*rand()**2, speed: .7+rand()*.7, delay: rand()*TAU,
      trail: view.lens && i%4 === 0 ? .008+.022*rand() : i%6 === 0 ? .008+.012*rand() : .0008+.0022*rand()
    }));
  }

  function arrange(view) {
    const { canvas } = view;
    const width = Math.min(canvas.clientWidth, canvas.clientHeight * 27/17);
    const resolution = Math.min(2160, width * Math.min(devicePixelRatio || 1, 2));
    const units = Math.max(23, Math.round(resolution * Math.sqrt(view.tier) / 27));
    if (canvas.width !== units * 27 || !view.pixels) {
      canvas.width = units * 27;
      canvas.height = units * 17;
      view.ctx = canvas.getContext('2d', { alpha: false });
      if (!view.ctx) return;
      view.pixels = view.ctx.createImageData(canvas.width, canvas.height);
      // Fill opaque black before adding the plate, so every particle has
      // the same exposure as its surroundings, including in WebKit.
      view.clear = new Uint32Array(view.pixels.data.buffer);
      view.pixels.data[3] = 255;
      view.black = view.clear[0];
      view.scale = units/80;
    }
    view.dirty = false;
  }

  function sparkTexture(blue, jade = false) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const c = sprite.getContext('2d');
    const glow = c.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(.087,blue ? '#eafaff' : '#fff9e5');
    glow.addColorStop(.15,jade ? '#8effebcc' : blue ? '#90e9ffac' : '#ffca74ac');
    glow.addColorStop(.32,jade ? '#0ee3bd55' : blue ? '#369dff48' : '#ff8c3348');
    glow.addColorStop(1,jade ? '#00988700' : blue ? '#0c56cc00' : '#b8491100');
    c.fillStyle = glow;
    c.fillRect(0,0,64,64);
    return sprite;
  }
  let coldSpark, warmSpark, jadeSpark, mist;
  function haze() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 192;
    const c = sprite.getContext('2d');
    const light = c.createRadialGradient(96,96,0,96,96,96);
    light.addColorStop(0,'#7be7ffcc');
    light.addColorStop(.42,'#218ff36e');
    light.addColorStop(1,'#064bcb00');
    c.fillStyle = light;
    c.fillRect(0,0,192,192);
    return sprite;
  }

  // Subpixel splats keep the fine particles moving smoothly without a
  // separate canvas draw or a new object for every particle.
  function paint(index, seconds) {
    const view = views[index];
    if (!view.points) seed(view);
    if (view.dirty) arrange(view);
    const { ctx: c, poster, canvas, scale, pixels, points, streams } = view;
    if (!c) return;
    const width = canvas.width, height = canvas.height;
    const rgba = pixels.data;
    view.clear.fill(view.black);
    const n = Math.floor(points.length/7 * view.tier);
    const gain = Math.min(1.92, .95+scale*.95) / Math.sqrt(view.tier);
    const breeze = seconds * .49;
    for (let i=0, j=0; i<n; ++i, j+=7) {
      const lane = streams[i % streams.length];
      const path = lane.path, hue = lane.palette[points[j+5]];
      const t = points[j] + seconds*lane.speed*points[j+1];
      const at = (t - floor(t))*STEPS, k = floor(at)*3, b = at - floor(at), a = 1-b;
      const wiggle = points[j+6]+breeze;
      const x = (path[k]*a + path[k+3]*b + points[j+2] + 3.4*cos(wiggle))*scale;
      const y = (path[k+1]*a + path[k+4]*b + points[j+3] + 4.7*sin(wiggle))*scale;
      if (x<1 || y<1 || x>=width-1 || y>=height-1) continue;
      const energy = (path[k+2]*a + path[k+5]*b) * points[j+4] * gain *
        (.8+.2*sin(2*wiggle+t*TAU*3)) * Math.min(1,y/(height*.09),(height-y)/(height*.09),(width-x)/(width*.05));
      const xx = floor(x), yy = floor(y), fx = x-xx, fy = y-yy;
      const base = (yy*width+xx)*4;
      for (let p=0; p<4; ++p) {
        const pos = base + (p&1)*4 + (p>>1)*width*4;
        const e = energy * (p&1 ? fx : 1-fx) * (p>1 ? fy : 1-fy);
        rgba[pos] += e*hue[0]; rgba[pos+1] += e*hue[1]; rgba[pos+2] += e*hue[2];
      }
    }
    c.putImageData(pixels,0,0);
    c.save();
    c.scale(scale, scale);
    c.globalCompositeOperation = 'lighter';
    if (poster.naturalWidth) {
      c.globalAlpha = (view.lens ? .84 : view.warm ? .69 : .645) + .033*sin(.63*seconds);
      c.drawImage(poster, 0, 0, 2160, 1360);
    }
    coldSpark ||= sparkTexture(true);
    warmSpark ||= sparkTexture(false);
    if (view.lens) {
      jadeSpark ||= sparkTexture(true, true);
      // A travelling concentration of light on the inner orbit.
      const { path } = streams[3];
      const t = (seconds*streams[3].speed + .49) % 1 * STEPS;
      const k = floor(t)*3, f = t-floor(t);
      const x = path[k]*(1-f)+path[k+3]*f, y = path[k+1]*(1-f)+path[k+4]*f;
      c.globalAlpha = .58*path[k+2];
      c.drawImage(jadeSpark, x-85, y-85, 170, 170);
      c.save();
      c.translate(x,y);
      c.rotate(-.29);
      c.drawImage(jadeSpark, -230, -9, 460, 18);
      c.restore();
    } else if (!view.warm) {
      // A broad, slow crest follows each side of the orbit.
      mist ||= haze();
      for (let i=0; i<3; i++) {
        const { path } = streams[i*34+18];
        const a = (seconds * (.022 + .002*i) + i/3) % 1 * STEPS;
        const k = floor(a)*3, f = a - floor(a);
        const x = path[k]*(1-f)+path[k+3]*f;
        const y = path[k+1]*(1-f)+path[k+4]*f;
        c.globalAlpha = .32 + .09*sin(seconds+i*2);
        c.drawImage(mist, x-184, y-184, 368, 368);
      }
    } else {
      const pulse = .5+.5*sin(1.38*seconds);
      c.globalAlpha = .46 + pulse*.36;
      c.drawImage(warmSpark, 1312, 480, 400, 400);
      c.globalAlpha = .39 + pulse*.25;
      c.drawImage(warmSpark, 1092, 661, 840, 38);
    }
    c.lineCap = 'round';
    for (const s of view.sparks) {
      const { path, speed, cold } = s.strand;
      const u = s.phase + seconds*speed*s.speed;
      const z = (u - floor(u))*STEPS, j = floor(z)*3, f = z-floor(z);
      const x = path[j]*(1-f)+path[j+3]*f;
      const y = path[j+1]*(1-f)+path[j+4]*f;
      const power = (path[j+2]*(1-f)+path[j+5]*f) *
        (.7+.35*sin(1.34*seconds+s.delay)) * clamp(Math.min(y,1360-y,2160-x)/95);
      if (power < .03) continue;
      const size = s.size * (view.warm ? 1.08 : 1);
      // Follow the curve backwards so longer trails bend with the orbit.
      c.beginPath();
      c.moveTo(x,y);
      for (let m=1; m<=4; m++) {
        const q = u - Math.sign(speed)*m*s.trail/4;
        const v = (q-floor(q))*STEPS, k = floor(v)*3, t = v-floor(v);
        c.lineTo(path[k]*(1-t)+path[k+3]*t, path[k+1]*(1-t)+path[k+4]*t);
      }
      c.strokeStyle = !cold ? '#ffc477' : view.lens ? '#89ffe0' : '#83dfff';
      c.globalAlpha = clamp(power*.66);
      c.lineWidth = size*1.1;
      c.stroke();
      c.globalAlpha = clamp(power*1.48);
      c.drawImage(!cold ? warmSpark : view.lens ? jadeSpark : coldSpark, x-12*size, y-12*size, 24*size, 24*size);
    }
    c.restore();
  }

  function tick(dt) {
    // While both slides are on screen, stagger their paints across frames.
    // Advance both clocks even when a device cannot sustain 30 fps each.
    let due = -1;
    for (let i=0; i<views.length; i++) {
      const view = views[i];
      if (!view.visible) continue;
      view.time += dt;
      view.delay += dt;
      if (view.delay >= 1/30 - .001 && (due < 0 || view.delay > views[due].delay)) due = i;
    }
    if (due < 0) return;
    const view = views[due];
    view.delay = Math.max(0, view.delay - floor((view.delay+.001)*30)/30);
    const start = performance.now();
    paint(due,view.time);
    if (view.tier === 1) {
      view.slow = performance.now() - start > 21 ? view.slow+1 : 0;
      if (view.slow >= 6) { view.tier = .62; view.dirty = true; }
    }
  }
  function refresh(reset = false) {
    views.forEach((view,i) => {
      if (reset) view.time = view.delay = 0;
      view.dirty = true;
      if (view.visible) paint(i,view.time);
    });
  }
  function visibility(canvas, visible) {
    const index = views.findIndex(view => view.canvas === canvas);
    const view = views[index];
    if (view.visible === visible) return;
    view.visible = visible;
    if (visible) paint(index,view.time);
  }
  views.forEach((view,i) => view.poster.addEventListener('load', () => {
    if (view.visible) paint(i,view.time);
  }));
  return { paint, tick, refresh, visibility, visible: () => views.some(view => view.visible) };
}
