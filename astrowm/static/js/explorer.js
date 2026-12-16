/* Stored astronomy forecasts, with a separate, illustrative 3D sky. */
(() => {
  const root = document.getElementById('explorer');
  const $ = s => root.querySelector(s);
  const sky = $('#target-sky'), stars = sky.querySelector('canvas');
  const chart = $('#flux-chart'), slider = $('#forecast-time'), play = $('#replay-toggle');
  const items = supernovaExamples;
  const clamp = (x,a=0,b=1) => Math.min(b, Math.max(a,x));
  const fmt = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const date = d => fmt.format(d*86400000);
  const fit = element => {
    const w = element.clientWidth, h = element.clientHeight;
    const ratio = Math.min(2,window.devicePixelRatio || 1);
    element.width = Math.round(w*ratio);
    element.height = Math.round(h*ratio);
    const ctx = element.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    return {ctx,w,h};
  };
  // Coordinates in units of disk radius. Heights are independent of sky positions.
  const places = [[.07,.58,.060],[-.61,-.32,-.044],[.64,-.21,-.030],[-.53,.44,.054],[.01,-.63,-.056]];
  const marks = items.map((obj,i) => {
    const b = document.createElement('button');
    b.className = 'target'; b.type = 'button';
    b.setAttribute('aria-label',obj.name);
    b.title = obj.name;
    b.style.setProperty('--delay',(-i*.49)+'s');
    b.innerHTML = '<i></i>';
    b.addEventListener('click',() => select(i));
    sky.append(b);
    return b;
  });
  const pointSize=7; // x, y, z, red, green, blue, dust
  // A seeded volume, in units of one galactic radius. The bar and bulge
  // have their own scale heights. The young arms sit in a thin, warped disk.
  function makeGalaxy(){
    let seed=202412;
    const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    const normal=()=> (random()+random()+random()+random()-2)*1.732;
    const tau=2*Math.PI;
    const count=136000;
    const stars=new Float32Array(count*pointSize);
    const amber=[1,.54,.26], gold=[1,.73,.48], ice=[.45,.65,1], snow=[.89,.91,1], blue=[.25,.44,1], rose=[1,.18,.29];
    let offset=0;
    function emit(x,y,z,tint,luminosity,dust){
      const power=luminosity*(.23+random()**3*1.1+random()**36*5);
      stars[offset++]=x; stars[offset++]=y; stars[offset++]=z;
      for(const component of tint)stars[offset++]=component*power;
      stars[offset++]=dust;
    }
    // Diffuse halo around a warm central bulge and a flattened bar.
    for(let i=0;i<4800;i++){
      const r=.32+random()*1.3, a=tau*random();
      emit(r*Math.cos(a),r*Math.sin(a),.36*normal(),random()<.2?gold:ice,.5,0);
    }
    for(let i=0;i<30000;i++){
      const bar=i>21000, width=.28*(.03+random()**1.6);
      const x=normal()*width*(bar?1.35:.72),y=normal()*width*(bar ? .28 : .68);
      emit(x,y,normal()*width*(bar ? .21 : .70),random()<.36?amber:gold,.42,.75);
    }
    // Knots along spiral arms, with open clusters and pink star-forming regions.
    while(offset<stars.length){
      const r=.125+.90*random(), arm=Math.floor(random()*4);
      const t=arm*Math.PI*.5+4.6*Math.log(r+.18)+.19*Math.sin(12*r+arm*2)+.80;
      const disk=random()<.68;
      const theta=disk?random()*tau:t+normal()*(arm%2 ? .27 : .12);
      const x=r*Math.cos(theta),y=r*Math.sin(theta);
      const z=.046*Math.sin(theta*2+3*r)*r + normal()*(disk ? .095 : .033);
      const spread=disk ? .040 : .009+.035*random()**2;
      const pink=!disk && random()<.061;
      const n=disk?1:3+Math.floor(random()**3*49);
      const density=clamp((1.04-r)*5)*clamp((r-.12)*7);
      const color=disk?(random()<.62?gold:snow):pink?rose:random()<.23?blue:ice;
      for(let j=0;j<n && offset<stars.length;j++){
        const star=random()<.22?snow:color;
        emit(x+normal()*spread,y+normal()*spread,z+normal()*spread*.75,star,
          density*(disk ? .27 : (arm%2 ? .28 : .43))*(pink?3:1),.86+.13*random());
      }
    }
    return stars;
  }

  function createVolume(canvas,w,h) {
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false});
    // A floating point light buffer prevents bright knots from clipping. The
    // low-resolution buffer spreads soft light between the individual stars.
    const light=new Float32Array(w*h*3);
    const scale=7, sw=Math.ceil(w/scale)+3, sh=Math.ceil(h/scale)+3;
    const glow=new Float32Array(sw*sh*3);
    const frame=ctx.createImageData(w,h), output=frame.data;
    function splat(layer,width,u,v,r,g,b) {
      const x=u|0,y=v|0, fx=u-x,fy=v-y;
      const i=(y*width+x)*3, j=i+width*3;
      const a=(1-fx)*(1-fy),q=(1-fy)*fx,l=(1-fx)*fy,k=fx*fy;
      layer[i]+=a*r;layer[i+1]+=a*g;layer[i+2]+=a*b;
      layer[i+3]+=q*r;layer[i+4]+=q*g;layer[i+5]+=q*b;
      layer[j]+=l*r;layer[j+1]+=l*g;layer[j+2]+=l*b;
      layer[j+3]+=k*r;layer[j+4]+=k*g;layer[j+5]+=k*b;
    }
    return (cloud,camera)=>{
      const radius=Math.min(w*.49,h*.65)*camera.zoom;
      const focal=Math.max(w,h)*1.83;
      const {tilt,spin}=camera;
      const slant=-.36;
      const cs=Math.cos(spin),ss=Math.sin(spin),ct=Math.cos(tilt),st=Math.sin(tilt);
      const ca=Math.cos(slant),sa=Math.sin(slant);
      const size=radius/300, area=size*size;
      const side=1/(1+ct*ct*35);
      const exposure=area*1.32*(1-.58*side);
      const haze=1.1/(scale*scale);
      const pixel=.93;
      // One perspective transform for both the light buffer and HTML hit targets.
      // Reuse the projected coordinates instead of allocating per star.
      let u,t,d;
      function project(x,y,z){
        const a=x*cs-y*ss, b=x*ss+y*cs, v=b*ct-z*st;
        d=focal/(focal-radius*(b*st+z*ct));
        u=w*.5+(ca*a-sa*v)*radius*d;
        t=h*.5+(sa*a+ca*v)*radius*d;
      }
      light.fill(0);glow.fill(0);
      for(let i=0;i<cloud.length;i+=pointSize){
        const z=cloud[i+2];
        project(cloud[i],cloud[i+1],z);
        if(d<0 || u<0 || t<0 || u>=w-1 || t>=h-1)continue;
        // At grazing angles the dust lane obscures stars near the midplane.
        const shadow=(1-clamp(Math.abs(z)*24))*side*cloud[i+6];
        const amp=d*d*exposure*(1-shadow);
        const r=cloud[i+3]*amp,g=cloud[i+4]*amp,bv=cloud[i+5]*amp;
        splat(light,w,u,t,r*pixel,g*pixel,bv*pixel);
        splat(glow,sw,1+u/scale,1+t/scale,r*haze,g*haze,bv*haze);
      }
      let pos=0,dst=0;
      for(let y=0;y<h;y++){
        const row=1+y/scale, row0=row|0, fy=row-row0;
        for(let x=0;x<w;x++){
          const col=1+x/scale, col0=col|0,fx=col-col0;
          let a=(row0*sw+col0)*3, b=a+sw*3;
          for(let k=0;k<3;k++,a++,b++){
            const diffuse=(glow[a]*(1-fx)+glow[a+3]*fx)*(1-fy)+(glow[b]*(1-fx)+glow[b+3]*fx)*fy;
            const intensity=light[pos++]+diffuse;
            output[dst++]=255*intensity/(1+intensity);
          }
          output[dst++]=255;
        }
      }
      ctx.putImageData(frame,0,0);
      const sx=canvas.clientWidth/w, sy=canvas.clientHeight/h;
      marks.forEach((mark,i)=>{
        project(...places[i]);
        mark.style.transform='translate3d('+(u*sx-23)+'px,'+(t*sy-23)+'px,0)';
      });
    };
  }

  const init={tilt:-.85,spin:.08,zoom:1}, camera={...init};
  let choice=0,field,plot,cloud,scheduled=false;
  function orbit(){
    if(scheduled || !field)return;
    scheduled=true;
    requestAnimationFrame(()=>{
      scheduled=false;
      if(!cloud)cloud=makeGalaxy();
      field(cloud,camera);
      $('#zoom-in').disabled=camera.zoom>=1.52;
      $('#zoom-out').disabled=camera.zoom<=.71;
    });
  }
  function move(x,y,zoom=camera.zoom){
    camera.spin+=x;
    camera.tilt+=y;
    camera.zoom=clamp(zoom,.71,1.52);
    orbit();
  }
  function reset(){Object.assign(camera,init); orbit();}
  $('#orbit-reset').onclick=reset;
  $('#zoom-in').onclick=()=>move(0,0,camera.zoom+.14);
  $('#zoom-out').onclick=()=>move(0,0,camera.zoom-.14);
  const pointers = new Map();
  const span = () => {
    const [a,b]=[...pointers.values()];
    return Math.hypot(a[0]-b[0],a[1]-b[1]) || 1;
  };
  sky.addEventListener('pointerdown',e=>{
    if(e.button!==0 || e.target.closest('button') || pointers.size>=2) return;
    sky.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    sky.classList.add('dragging');
  });
  sky.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)) return;
    const [x,y]=pointers.get(e.pointerId);
    const pinch=pointers.size===2 && span();
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch)move(0,0,camera.zoom*span()/pinch);
    else move((e.clientX-x)*.009,(e.clientY-y)*.007);
  });
  function release(e){pointers.delete(e.pointerId);if(!pointers.size)sky.classList.remove('dragging');}
  for (const event of ['pointerup','pointercancel','lostpointercapture']) sky.addEventListener(event,release);
  sky.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1],'+':[0,0,camera.zoom+.1],'-':[0,0,camera.zoom-.1]};
    if (e.key==='Home')reset();
    else if (keys[e.key])move(...keys[e.key]);
    else return;
    e.preventDefault();
  });

  // The movie's palette encodes *change* in each object's g-r series.
  const swatches = ['399cff','6fa8ff','75a5f6','81a0e7','919ad3','b58ca5','c8858e','db7d76','ee765e','ff6b53']
    .map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
  function tint(t) {
    const u=clamp(t)*(swatches.length-1), j=Math.min(swatches.length-2,Math.floor(u));
    return 'rgb('+swatches[j].map((v,i)=>Math.round(v+(u-j)*(swatches[j+1][i]-v))).join(',')+')';
  }
  function interp(line,t){
    if(t<=line[0][0])return line[0][1];
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i], [a,b]=line[i-1];
      if(t<=x)return b+(y-b)*(t-a)/(x-a);
    }
    return line[line.length-1][1];
  }
  function score(points){
    const avg=points.reduce((s,p)=>s+p[2],0)/points.length;
    return 1-points.reduce((s,p)=>s+(p[1]-p[2])**2,0)/points.reduce((s,p)=>s+(p[2]-avg)**2,0);
  }
  // Keep both endpoints and the first well-separated visit in each cluster.
  // Select from the entire trace so scrubbing never moves a dot already shown.
  function spacedVisits(visits,minGap){
    if(visits.length<3)return visits;
    const last=visits[visits.length-1], kept=[visits[0]];
    for(let i=1;i<visits.length-1;i++){
      const t=visits[i][0];
      if(t-kept[kept.length-1][0]>=minGap && last[0]-t>=minGap)kept.push(visits[i]);
    }
    kept.push(last);
    return kept;
  }
  const rail=$('.time-rail'), replay=$('.replay');
  let sn, days, begin, maxFlux, predicted, observed, colorAt, palette, nowX, lastX;
  function select(i){
    pause();
    slider.value=slider.min;
    choice=(i+items.length)%items.length;
    sn=items[choice];
    if (field) {
      const box=sky.getBoundingClientRect(), mark=marks[choice].getBoundingClientRect();
      if (mark.left<box.left || mark.top<box.top+36 || mark.right>box.right || mark.bottom>box.bottom-36) reset();
    }
    marks.forEach((m,j)=>m.setAttribute('aria-pressed',String(j===choice)));
    $('#target-name').textContent=sn.name;
    $('#target-count').textContent='0'+(choice+1)+' / 05';
    $('#fit-score').textContent='R² = '+score(sn.points).toFixed(3);
    begin=sn.history[0][0]-sn.at;
    days=sn.points[sn.points.length-1][0]-sn.at;
    const anchor=[0,sn.history[sn.history.length-1][1]];
    predicted=[anchor,...sn.points.map(p=>[p[0]-sn.at,p[1]])];
    observed=[anchor,...sn.points.map(p=>[p[0]-sn.at,p[2]])];
    maxFlux=Math.max(...sn.history.map(p=>p[1]),...predicted.map(p=>p[1]),...observed.map(p=>p[1]));
    const values=sn.color.map(p=>p[1]), lo=Math.min(...values), hi=Math.max(...values);
    colorAt=t=>tint((interp(sn.color,t)-lo)/(hi-lo||1));
    palette=Array.from({length:41},(_,i)=>colorAt(i*days/40));
    slider.style.setProperty('--palette','linear-gradient(90deg,'+palette.join(',')+')');
    chart.setAttribute('aria-label',sn.name+' r-band flux. History to the left of Now, forecast to the right. Forecast made '+date(sn.at)+'.');
    draw();
  }
  function draw(){
    if(!plot || !sn || !plot.w)return;
    const {ctx:c,w,h,axis,gridStart,first,right}=plot;
    const top=34, bottom=h-28;
    const day=Number(slider.value)/1000*days, tone=colorAt(day), flux=interp(predicted,day);
    const yMax=Math.ceil(maxFlux/20)*20;
    const x=t=>first+(t-begin)/(days-begin)*(right-first), y=v=>bottom-v/yMax*(bottom-top);
    // The fixed history and draggable forecast share the same dates and scale.
    nowX=x(0);lastX=right;
    replay.style.setProperty('--cutoff',nowX+'px');
    replay.style.setProperty('--history-width',(nowX-first)+'px');
    const cursor=x(day);
    c.clearRect(0,0,w,h);
    c.font='12px -apple-system,Arial,sans-serif';
    c.textBaseline='middle'; c.textAlign='left';
    c.fillStyle='#abc0da';c.fillText('Brightness (nMgy)',0,11);
    function line(x1,y1,x2,y2,color,dash=[]){
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;
      c.lineWidth=1;c.setLineDash(dash);c.stroke();c.setLineDash([]);
    }
    function dot(a,b,r,color){
      c.beginPath();c.arc(a,b,r,0,2*Math.PI);c.fillStyle=color;c.fill();
    }
    c.textAlign='center';
    for(let i=0;i<=4;i++){
      const value=yMax*i/4;
      line(gridStart,y(value),right,y(value),'#93b7e125');
      c.fillStyle='#94a8c3';c.fillText(value,axis,y(value));
    }
    c.fillStyle='#78bfff08';c.fillRect(nowX,top,right-nowX,bottom-top);
    line(nowX,top-6,nowX,h,'#d8ecff88',[3,4]);
    c.font='500 12px -apple-system,Arial,sans-serif';
    c.fillStyle='#a4b8d1';c.fillText(Math.round(begin)+'d',Math.min(first,nowX-18),bottom+17);
    const n=w<370 ? 2:3;
    for(let j=1;j<=n;j++){
      const d=j===n?days:Math.round(days*j/n);
      c.fillText('+'+Math.round(d)+'d',x(d),bottom+17);
    }
    function path(data,color,width){
      c.beginPath();data.forEach(([t,v],i)=>i?c.lineTo(x(t),y(v)):c.moveTo(x(t),y(v)));
      c.lineJoin='round'; c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    // One hour or just over a marker diameter (7 CSS pixels), whichever is larger.
    // Only the white traces are simplified. Forecast and R² use every sample.
    const minGap=Math.max(1/24,7*(days-begin)/(right-first));
    const history=spacedVisits(sn.history.map(([d,v])=>[d-sn.at,v]),minGap);
    const visibleObservations=spacedVisits(observed,minGap);
    path([...history,predicted[0]],'#dae8fb99',1.4);
    for(const [t,v] of history)dot(x(t),y(v),2.7,'#dfeafa');
    const gradient=c.createLinearGradient(nowX,0,right,0);
    palette.forEach((color,i)=>gradient.addColorStop(i/40,color));
    c.save();
    c.beginPath();c.rect(nowX,0,Math.max(0,cursor-nowX),bottom+1);c.clip();
    c.shadowColor='#5d8ffe50';c.shadowBlur=10;
    path(predicted,gradient,3.1);c.shadowBlur=0;
    path(visibleObservations,'#ffffffac',1.15);
    c.restore();
    for(const [t,v] of visibleObservations.slice(1)) if(t<=day+.00001){
      dot(x(t),y(v),4.2,'#0b142796'); dot(x(t),y(v),3.05,'#fff');
    }
    if(day>0)line(cursor,top,cursor,bottom,tone,[1,4]);
    dot(cursor,y(flux),5.3,'#f1f6ff');dot(cursor,y(flux),3.7,tone);
    slider.style.setProperty('--tone',tone);
    slider.setAttribute('aria-valuetext',date(sn.at+day)+', '+day.toFixed(1)+' days from forecast');
    marks[choice].style.setProperty('--nova',tone);
    marks[choice].style.setProperty('--energy',.38+flux/maxFlux*.8);
    $('#replay-date').value=date(sn.at+day)+(day?' · +'+day.toFixed(1)+'d':'');
    $('#replay-color').textContent='g−r  '+interp(sn.color,day).toFixed(2)+' mag';
    $('#replay-color').style.color=tone;
  }
  let frame=0;
  function state(running){
    play.querySelector('path').setAttribute('d',running?'M5 4h5v16H5zM14 4h5v16h-5z':'M5 4v16l14-8Z');
    play.setAttribute('aria-label',running?'Pause forecast':'Play forecast');
  }
  function pause(){cancelAnimationFrame(frame);frame=0;state(false);}
  play.onclick=()=>{
    if(frame){pause();return;}
    if(+slider.value===1000)slider.value=0;
    const start=performance.now()-Number(slider.value)*10;
    state(true);
    const step=t=>{
      slider.value=clamp((t-start)/10000)*1000;draw();
      if(Number(slider.value)>=1000)pause();
      else frame=requestAnimationFrame(step);
    };
    frame=requestAnimationFrame(step);
  };
  slider.oninput=()=>{pause();draw();};
  document.querySelector('.beacon').addEventListener('click',()=>{reset(); select(0);});
  $('#target-prev').onclick=()=>select(choice-1);
  $('#target-next').onclick=()=>select(choice+1);
  function scrub(e){
    const x=e.clientX-chart.getBoundingClientRect().left;
    slider.value=clamp((x-nowX)/(lastX-nowX))*1000;
    draw();
  }
  chart.addEventListener('pointerdown',e=>{if(e.button===0){pause();chart.setPointerCapture(e.pointerId);scrub(e);}});
  chart.addEventListener('pointermove',e=>{if(chart.hasPointerCapture(e.pointerId))scrub(e);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)pause();}).observe(root);
  function resize(){
    const w=stars.clientWidth,h=stars.clientHeight;
    if(!w || !h)return;
    // Keep redraws responsive on large retina displays. No idle render loop.
    const ratio=Math.min(window.devicePixelRatio || 1,1.5,Math.sqrt(360000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(!field || stars.width!==width || stars.height!==height){
      field=createVolume(stars,width,height);
      orbit();
    }
    plot=fit(chart);
    // Share the control geometry with the chart. Measure only on resize.
    const bounds=chart.getBoundingClientRect(), button=play.getBoundingClientRect();
    const track=rail.getBoundingClientRect();
    const radius=parseFloat(getComputedStyle(slider).getPropertyValue('--thumb-size'))/2;
    plot.axis=button.left+button.width/2-bounds.left;
    plot.gridStart=button.right-bounds.left;
    plot.first=track.left+radius-bounds.left;
    plot.right=track.right-radius-bounds.left;
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(sky);observer.observe(chart);observer.observe(rail);
  select(0);resize();
})();
