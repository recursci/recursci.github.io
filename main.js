/* recursci.com — edit text in index.html and interface colors in style.css.
   Adjust the starfield and orbit counts independently. Time is illustrative. */
(() => {
  'use strict';
  const STARS_DESKTOP = 840;
  const STARS_MOBILE = 288;
  const FAINT_STARS = 720; // Small background stars per tile below the galaxy.
  const ORBIT_COUNT = 33500;
  const ORBIT_COUNT_MOBILE = 12500;
  const SKY_SPEED = 2 / 3; // 1 restores the original speed. Chart timing is independent.
  const TAU = Math.PI * 2;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const colors = getComputedStyle(document.documentElement);
  const ice = colors.getPropertyValue('--p-accent').trim();
  const amber = colors.getPropertyValue('--warm').trim();
  const starColors = ['#e3f0ff', ice, '#73bafa', '#8bccf7', '#c4efff', '#a6c6df', '#ffdaa6'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 640px)');
  const stacked = matchMedia('(max-aspect-ratio: 1/1), (max-width: 700px) and (min-height: 540px)');
  const hero = $('.hero');
  const nav = $('.nav');
  const menu = $('.nav__toggle');
  const galleryNav = $('.nav-gallery');
  const galleryLink = $('.nav-gallery > a');
  const projectLinks = $('#project-links');
  const projectList = projectLinks.querySelector('ul');
  const motion = $('#motion');
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = u => u * u * (3 - 2 * u);

  // Use the gallery order, title and destination as the only project list.
  function installProjectLinks(slides) {
    for (const slide of slides) {
      if (slide.classList.contains('gallery-placeholder')) continue;
      const name = slide.querySelector('h3')?.textContent.trim();
      const source = slide.querySelector('a[data-project-link]') || slide.querySelector('a[href]');
      const href = source?.getAttribute('href')?.trim();
      if (!name || !href || href.startsWith('#') || !['http:', 'https:', 'file:'].includes(source.protocol)) continue;
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.textContent = name;
      link.setAttribute('href', href);
      item.append(link);
      projectList.append(item);
    }
    setProjects(false);
  }

  // The gallery name is still an anchor. Only a wide touch screen needs
  // a first tap to reveal projects. The compact menu shows them inline.
  let projectTimer;
  function setProjects(open) {
    clearTimeout(projectTimer);
    projectLinks.hidden = !open || !projectList.childElementCount;
    if (compact.matches || !projectList.childElementCount) galleryLink.removeAttribute('aria-expanded');
    else galleryLink.setAttribute('aria-expanded', String(open));
  }
  galleryNav.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse' || compact.matches) return;
    clearTimeout(projectTimer);
    projectTimer = setTimeout(() => setProjects(true), 150);
  });
  galleryNav.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse' || compact.matches) return;
    clearTimeout(projectTimer);
    if (!projectLinks.contains(document.activeElement)) {
      projectTimer = setTimeout(() => setProjects(false), 120);
    }
  });
  galleryLink.addEventListener('focus', () => {
    if (!compact.matches && galleryLink.matches(':focus-visible')) setProjects(true);
  });
  galleryLink.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' || !projectList.childElementCount) return;
    e.preventDefault();
    setProjects(true);
    projectList.querySelector('a').focus();
  });
  galleryNav.addEventListener('focusout', e => {
    if (!compact.matches && e.relatedTarget && !galleryNav.contains(e.relatedTarget)) setProjects(false);
  });

  menu.hidden = false;
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    setProjects(open && compact.matches);
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (menu.contains(e.target)) return;
    const touch = e.pointerType === 'touch' || (e.detail && matchMedia('(hover: none)').matches);
    if (e.target === galleryLink && touch && !compact.matches && projectLinks.hidden && projectList.childElementCount) {
      e.preventDefault();
      setProjects(true);
      return;
    }
    setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    } else {
      if (projectLinks.contains(document.activeElement)) galleryLink.focus();
      setProjects(false);
    }
  });
  nav.addEventListener('focusout', e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
  });
  compact.addEventListener('change', () => setMenu(false));

  // Older browsers get a single entrance instead of a scroll-linked reveal.
  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry 0% cover 24%)') &&
      'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reduced.matches) entry.target.firstElementChild.classList.add('arrive');
        reveal.unobserve(entry.target);
      }
    });
    all('[data-reveal]').forEach(section => reveal.observe(section));
  }

  // A seeded generator keeps the same scene through a resize or a pause.
  function generator(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function fit(canvas, limit = 2) {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, limit);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, w, h };
  }
  function point(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  function glow(c, x, y, r, color, power = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(.18, color + '70');
    g.addColorStop(.48, color + '22');
    g.addColorStop(1, color + '00');
    const alpha = c.globalAlpha;
    c.globalAlpha *= power;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.globalAlpha = alpha;
  }
  // Paint once, then let the page scroll over the same field at every seam.
  // The subtle background needs no frame loop, pointer events or scroll handler.
  function seedBackdrop() {
    const tile = document.createElement('canvas');
    const w = 936, h = 816;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    tile.width = Math.round(w * ratio);
    tile.height = Math.round(h * ratio);
    const c = tile.getContext('2d');
    c.scale(ratio, ratio);
    const random = generator(1097);
    for (let i = 0; i < FAINT_STARS; i++) {
      const x = random() * w, y = random() * h;
      const size = random() ** 2;
      const color = starColors[Math.floor(random() * 6)];
      c.globalAlpha = .17 + .18 * random() + .16 * size;
      if (size > .91) glow(c, x, y, 4, color, .24);
      point(c, x, y, .43 + .64 * size, color);
    }
    document.body.style.setProperty('--faint-stars',
      'url("' + tile.toDataURL() + '") 0 0 / ' + w + 'px ' + h + 'px repeat');
  }
  seedBackdrop();

  function glint(c, x, y, r, color) {
    glow(c, x, y, r * 5, color, .4);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - r * 4, y);
    c.lineTo(x - r * .38, y - r * .38);
    c.lineTo(x, y - r * 4);
    c.lineTo(x + r * .38, y - r * .38);
    c.lineTo(x + r * 4, y);
    c.lineTo(x + r * .38, y + r * .38);
    c.lineTo(x, y + r * 4);
    c.lineTo(x - r * .38, y + r * .38);
    c.fill();
    point(c, x, y, r * .74, '#ffffff');
  }

  /*
   * Atlas adapted from d3-celestial (Olaf Frohn). Only the star and chart data
   * is included, with no third-party scripts or remote fetches.
   * https://github.com/ofrohn/d3-celestial/tree/master/data
   * Line figures projected on local tangent planes, brightness and B−V from
   * stars.6.json supplemented by stars.8.json for three fainter stars,
   * sky boundaries simplified to hundredths of a degree. Serpens has two regions.
   * Names checked against https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx
   *
   * Copyright (c) 2015, Olaf Frohn
   * All rights reserved.
   * 
   * Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:
   * 
   * 1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
   * 
   * 2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
   * 
   * 3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.
   * 
   * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
   */

  // Red and blue compare observed catalogue B−V to the Sun (Ramírez et al.,
  // 2012, https://arxiv.org/abs/1204.0828). Dust can redden starlight.
  // This is a colour comparison, not a direct measurement of temperature.
  const SOLAR_BV = .653;
  // Halo, rim and centre are three brightness levels of the same hue.
  const BLUE_STAR = ['#318dff', '#69baff', '#c0e3ff'];
  const RED_STAR = ['#ff383d', '#ff7175', '#ffc1c3'];
  function starlight(bv) {
    return bv < SOLAR_BV ? BLUE_STAR : RED_STAR;
  }

  // Johan Meuris / Stellarium, Free Art License 1.3. See the attribution notes next to the artwork in index.html.
  // Three HIP anchors align each original illustration to its projected
  // stars. Argo Navis spans Carina, Vela and Puppis. Ophiuchus holds Serpens.
  // [image, highlight level, 6 transform values, width, height, scale, cx, cy].
  const figures = {
    And: ["And",90,-67.744,190.587,-191.41,-72.312,104.592,-77.321,240,200,1.02526,-17.0431,5.9537],
    Ant: ["Ant",140,194.982,-16.459,16.952,204.057,-75.503,-94.596,240,216,0.94332,27.2101,-77.7532],
    Aps: ["Aps",181,252.685,-22.131,17.878,226.443,-131.078,-101.549,240,211,0.49618,24.4347,73.081],
    Aqr: ["Aqr",138,154.898,115.45,-115.584,153.007,-19.991,-125.346,240,160,1.07251,-2.2149,6.5156],
    Aql: ["Aql",117,183.606,19.7,-26.161,261.717,-74.857,-139.838,182,240,0.63953,12.6605,-22.544],
    Ara: ["Ara",178,-101.621,187.851,-184.802,-103.166,143.583,-53.445,167,240,0.67841,-42.2071,27.4309],
    Ari: ["Ari",121,119.704,174.115,-172.811,120.825,18.913,-145.847,240,170,0.74306,-14.9043,38.4656],
    Aur: ["Aur",147,136.445,-163.683,164.29,137.466,-163.507,25.519,207,240,1.01987,0.5493,17.6623],
    Boo: ["Boo",111,106.235,-180.781,184.353,107.658,-153.719,40.685,144,240,0.98751,7.8098,21.5179],
    Cae: ["Cae",179,93.077,-178.316,184.421,98.431,-98.572,32.051,162,240,1.12357,3.0354,2.3427],
    Cam: ["Cam",102,181.777,84.921,-87.709,184.782,-55.731,-126.517,150,240,0.78739,1.7645,-16.554],
    Cnc: ["Cnc",124,205.612,-153.395,155.444,205.982,-167.184,-33.124,180,240,1.0539,-12.1815,-5.8298],
    CVn: ["CVn",132,246.277,-7.179,6.027,246.283,-128.141,-121.679,240,238,0.28345,-150.4016,242.5974],
    CMa: ["CMa",139,223.022,-93.024,91.331,222.838,-159.587,-67.037,188,240,1.02117,9.9243,12.5314],
    CMi: ["CMi",142,212.474,-59.829,57.31,217.39,-147.212,-78.702,199,240,0.29655,-13.7592,-44.6741],
    Cap: ["Cap",122,162.822,128.553,-129.441,163.15,-11.664,-177.692,240,163,1.1647,0.5591,-1.1829],
    Car: ["Car",141,240.625,26.019,-39.245,236.701,-100.608,-129.095,240,228,0.9376,9.6348,-50.6403],
    Cas: ["Cas",122,-256.03,-18.763,14.733,-249.674,117.866,126.691,240,237,0.77921,-13.3889,4.3665],
    Cen: ["Cen",149,238.64,69.579,-68.686,254.883,-72.924,-173.81,240,236,1.06376,-12.7115,2.8354],
    Cep: ["Cep",121,-95.949,192.294,-195.649,-99.86,129.516,-41.193,180,240,0.7372,-53.3697,13.9407],
    Cet: ["Cet",129,188.629,-110.99,110.006,187.503,-159.956,-46.508,240,161,1.00311,13.9004,0.0815],
    Cha: ["Cha",125,175.808,153.781,-142.95,150.949,-8.746,-132.383,240,118,1.03758,4.4042,-0.0522],
    Cir: ["Cir",142,194.174,23.598,-8.078,237.03,-93.832,-131.489,182,240,1.14586,6.2415,2.7258],
    Col: ["Col",153,122.998,-211.319,212.043,122.351,-191.013,30.756,216,240,0.9099,10.1317,-10.1228],
    Com: ["Com",143,252.793,-24.803,23.983,250.399,-140.813,-96.722,240,214,0.73048,43.0051,-30.4737],
    CrA: ["CrA",153,132.858,163.522,-162.886,130.787,0.708,-151.919,240,197,0.90483,10.3136,-15.6434],
    CrB: ["CrB",123,192.157,142.293,-139.209,192.948,-24.189,-176.622,240,191,1.16661,-2.8617,-8.933],
    Crv: ["Crv",198,219.343,44.613,-45.341,221.974,-82.437,-129.135,218,240,0.92105,-9.1285,-27.6371],
    Crt: ["Crt",149,113.275,-197.33,199.649,119.291,-157.753,44.635,240,234,1.03045,2.7386,-14.1657],
    Cru: ["Cru",104,113.201,-148.615,145.856,114.584,-123.302,16.468,176,240,0.90874,0.2622,4.289],
    Cyg: ["Cyg",174,241.154,-12.99,11.263,238.339,-130.129,-99.011,240,209,0.94819,-17.9645,-5.48],
    Del: ["Del",160,194.727,68.471,-69.519,194.702,-74.534,-137.517,166,240,0.62916,-7.2513,56.008],
    Dor: ["Dor",136,256.43,6.829,-6.918,252.104,-125.602,-126.959,234,240,0.87694,-10.0876,-13.5447],
    Dra: ["Dra",110,-246.713,81.974,-5.068,-281.779,129.103,108.593,240,233,1.05135,-12.9697,16.1134],
    Equ: ["Equ",128,-176.574,142.437,-144.184,-173.754,185.163,9.139,194,240,0.68622,-77.2446,50.933],
    Eri: ["Eri",108,218.239,84.383,-62.491,205.684,-68.557,-158.097,172,240,1.16759,1.8336,-2.7757],
    For: ["For",124,120.433,71.708,-71.765,118.951,-63.633,-109.854,240,138,0.99458,-20.654,18.4504],
    Gem: ["Gem",136,209.552,-64.474,65.696,203.607,-130.937,-69.358,240,207,0.95269,2.7252,-12.8976],
    Gru: ["Gru",149,269.302,-24.253,29.163,255.562,-144.582,-123.041,240,238,0.96946,-19.7492,2.0776],
    Her: ["Her",114,-211.717,-99.705,100.982,-210.717,65.83,138.719,193,240,1.12982,1.5764,-5.2445],
    Hor: ["Hor",127,43.1,214.537,-211.395,42.884,85.707,-150.872,240,221,1.0434,17.9464,-5.9832],
    Hya: ["Hya",136,132.938,56.684,-66.626,140.167,-7.935,-110.708,240,125,1.11601,7.5257,-1.797],
    Hyi: ["Hyi",122,-104.18,202.598,-201.29,-106.051,185.041,-43.876,209,240,1.07344,5.8938,9.2807],
    Ind: ["Ind",160,-212.086,73.97,-75.446,-206.796,150.191,69.578,170,240,0.69912,21.2932,-50.4031],
    Lac: ["Lac",146,120.258,-143.212,158.052,136.317,-133.736,-0.373,110,240,0.96967,-2.2066,20.9725],
    Leo: ["Leo",132,145.233,174.486,-161.909,192.395,13.409,-180.257,240,158,0.95666,1.382,27.4823],
    LMi: ["LMi",138,168.104,-103.078,103.561,170.737,-132.193,-20.956,240,139,0.85233,29.948,7.1863],
    Lep: ["Lep",139,219.583,-67.716,70.472,222.379,-140.01,-80.617,240,207,1.08083,0.6485,3.9665],
    Lib: ["Lib",142,125.196,188.187,-187.114,124.705,18.187,-160.909,186,240,1.11341,-23.6483,5.6371],
    Lup: ["Lup",107,-4.374,-249.651,251.061,-6.075,-122.874,125.222,240,231,0.94476,23.2009,17.1339],
    Lyn: ["Lyn",134,167.554,-74.298,68.937,213.455,-113.129,-62.735,162,240,0.66585,13.8587,27.6561],
    Lyr: ["Lyr",107,231.831,66.239,-70.886,230.28,-83.335,-139.906,192,240,0.67596,-6.9355,19.4733],
    Men: ["Men",204,21.72,233.953,-240.985,25.211,109.252,-125.857,209,240,0.38139,13.9661,-34.0394],
    Mic: ["Mic",137,66.548,121.595,-125.094,70.072,37.917,-167.826,128,240,0.84009,0.8009,-42.8419],
    Mon: ["Mon",171,243.749,1.518,-2.724,242.168,-120.411,-119.172,240,226,1.16259,-3.2182,0.3486],
    Mus: ["Mus",152,-95.931,-194.632,191.847,-95.345,-45.71,145.431,240,209,0.84346,1.8224,-25.0079],
    Nor: ["Nor",118,-66.433,164.331,-158.563,-63.203,101.923,-35.295,117,240,0.51501,7.5416,133.0049],
    Oct: ["Oct",113,-212.017,-46.131,43.142,-209.17,89.62,127.903,186,240,1.11015,5.1602,-1.0012],
    Oph: ["Oph",103,243.78,8.472,-17.888,230.145,-115.29,-121.644,240,226,0.95953,-7.8606,-17.5234],
    Ori: ["Ori",117,187.121,98.814,-98.033,189.533,-56.129,-127.938,171,240,1.12307,-4.6789,0.1536],
    Pav: ["Pav",137,250.359,4.565,-2.392,250.601,-125.432,-128.87,237,240,1.06455,3.221,-3.5461],
    Peg: ["Peg",163,-170.801,147.565,-162.358,-167.51,179.221,8.235,240,168,0.897,-24.3142,4.855],
    Per: ["Per",107,232.73,-34.451,33.646,232.421,-156.143,-89.409,236,240,0.9686,-21.6984,-16.2362],
    Phe: ["Phe",129,129.051,182.387,-184.038,134.927,23.972,-186.482,240,209,0.93643,-26.5937,-4.7097],
    Pic: ["Pic",102,248.747,-13.09,14.79,238.378,-122.151,-114.449,210,240,1.03802,29.5724,-15.6049],
    Psc: ["Psc",164,170.77,150.338,-150.137,170.634,-13.115,-128.293,240,173,1.19743,-0.215,0.6123],
    PsA: ["PsA",135,-111.426,-166.586,168.567,-114.253,-14.958,147.736,240,113,0.94127,7.4703,8.5397],
    Pup: ["Car",141,239.371,-22.571,37.883,236.465,-138.467,-106.808,219,240,0.52398,-76.0302,121.8955],
    Pyx: ["Pyx",150,62.239,-148.94,155.987,60.541,-153.384,5.767,224,240,1.16283,-20.465,-3.1968],
    Ret: ["Ret",142,-53.862,228.355,-227.513,-54.846,140.885,-93.052,190,240,1.05852,-6.9504,5.8731],
    Sge: ["Sge",150,162.657,-34.964,94.662,142.192,-125.751,-55.007,240,102,0.85394,-30.2437,-12.6606],
    Sgr: ["Sgr",112,208.36,99.255,-99.88,209.984,-53.2,-154.131,240,233,1.10529,-5.5643,5.5076],
    Sco: ["Sco",128,241.23,-4.715,2.066,242.474,-118.634,-117.262,227,240,1.09305,4.0075,-1.5197],
    Scl: ["Scl",152,156.879,134.337,-132.63,155.256,-22.368,-148.644,240,96,0.95945,-3.1684,2.2637],
    Sct: ["Sct",166,168.517,114.051,-113.041,167.622,-28.019,-139.52,152,240,0.73344,-43.2096,43.4636],
    Ser: ["Oph",103,243.674,15.936,-18.18,239.497,-115.186,-129.972,240,229,1.1569,3.1235,27.8092],
    Sex: ["Sex",129,230.718,86.812,-81.674,232.349,-87.906,-150.739,240,228,0.73343,2.9368,-28.9723],
    Tau: ["Tau",115,210.894,-75.201,75.334,208.363,-134.963,-71.823,240,213,1.04952,10.5955,-10.2455],
    Tel: ["Tel",137,134.423,24.948,-35.127,266.118,-90.464,-155.01,201,240,0.54543,-88.2622,-4.3627],
    Tri: ["Tri",142,207.827,130.016,-138.625,205.991,-16.595,-146.077,209,240,0.70106,15.7251,-11.228],
    TrA: ["TrA",101,113.318,182.774,-184.03,110.322,13.278,-103.468,240,186,0.86664,-0.7611,-10.1365],
    Tuc: ["Tuc",133,252.588,-69.655,43.554,248.751,-151.882,-96.408,240,144,0.86062,-8.2033,15.6006],
    UMa: ["UMa",96,198.464,-142.057,113.502,212.281,-138.369,-59.845,240,208,1.08914,2.5252,-7.0837],
    UMi: ["UMi",93,170.955,94.325,-95.012,173.132,-31.843,-129.816,162,240,0.99169,18.0831,11.6912],
    Vel: ["Car",141,239.203,36.771,-44.238,244.113,-97.422,-138.3,240,234,0.58938,79.2713,12.8175],
    Vir: ["Vir",141,177.707,120.063,-121.429,175.582,-34.698,-155.724,240,137,1.06877,-2.3221,-2.353],
    Vol: ["Vol",151,276.425,-31.379,40.347,277.089,-146.392,-133.244,240,127,0.8821,-16.5549,25.4609],
    Vul: ["Vul",148,209.822,124.48,-65.334,200.357,-61.416,-202.491,240,172,1.11239,7.876,28.6786]
  };

  // Look up only the current illustration. The offline edition uses data URLs.
  const assets = JSON.parse($('#artwork').textContent || '{}');
  function readImage(key, ready) {
    if (!assets[key]) return;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => ready(image);
    image.src = assets[key];
  }

  function pixels(image, w, h) {
    const temp = document.createElement('canvas');
    temp.width = w;
    temp.height = h;
    const c = temp.getContext('2d');
    c.drawImage(image, 0, 0, w, h);
    // Some browsers isolate images from file:// pages. HTTP and the standalone
    // preview use readable images. Keep the sky interactive in either case.
    try { return c.getImageData(0, 0, w, h); }
    catch (error) {
      if (error.name !== 'SecurityError') throw error;
      return null;
    }
  }

  // Fill and edge opacity are independent. Keep the rim between the faint
  // illustration and the brighter lines connecting the stars.
  const FIGURE_OPACITY = .14;
  const FIGURE_EDGE_OPACITY = .32;
  let plate, plateEdge, selected;

  // Extract one soft rim when an illustration loads, never inside the frame
  // loop. The mask favours changes in the silhouette over internal shading.
  function figureEdge(gray, n, white) {
    const edge = document.createElement('canvas');
    edge.width = edge.height = n;
    const ctx = edge.getContext('2d');
    const image = ctx.createImageData(n, n);
    const mask = new Float32Array(gray.length);
    for (let i = 0; i < gray.length; i++) {
      const v = gray[i] / white;
      mask[i] = .85 * smooth(clamp((v - .055) / .29)) + .15 * clamp(v);
    }

    // Local coverage separates the outline from lines within the artwork.
    const sums = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      let total = 0;
      for (let i = y * n; i < (y + 1) * n; i++) {
        total += mask[i];
        sums[i] = total + (y ? sums[i - n] : 0);
      }
    }

    // Use a Sobel filter at a similar visual width on 128–512 px originals.
    const d = Math.max(1, Math.round(n / 256)), row = d * n;
    const radius = Math.max(3, Math.round(n / 52));
    for (let y = d; y < n - d; y++) {
      for (let x = d; x < n - d; x++) {
        const i = y * n + x;
        const a = mask[i + row + d] - mask[i - row - d];
        const b = mask[i - row + d] - mask[i + row - d];
        const gx = a + b + 2 * (mask[i + d] - mask[i - d]);
        const gy = a - b + 2 * (mask[i + row] - mask[i - row]);
        const contrast = Math.sqrt(gx * gx + gy * gy) * .25;
        if (contrast < .045) continue;
        const left = Math.max(0, x - radius - 1), right = Math.min(n - 1, x + radius);
        const top = Math.max(0, y - radius - 1), bottom = Math.min(n - 1, y + radius);
        const coverage = (sums[bottom*n + right] - sums[bottom*n + left]
          - sums[top*n + right] + sums[top*n + left]) / ((right - left) * (bottom - top));
        const inside = smooth(clamp((coverage - .49) / .37));
        const weight = (.44 + .56 * mask[i]) * (1 - .74 * inside);
        const j = i * 4;
        image.data[j] = 142;
        image.data[j + 1] = 199;
        image.data[j + 2] = 241;
        image.data[j + 3] = 255 * weight * clamp((contrast - .045) * 1.08);
      }
    }
    ctx.putImageData(image, 0, 0);
    return edge;
  }

  function selectFigure(chart) {
    const [key, white] = figures[chart.id];
    if (selected === key) return;
    selected = key;
    plate = plateEdge = null;
    readImage(key, image => {
      if (key !== selected) return;
      const n = image.naturalWidth;
      const pix = pixels(image, n, n);
      if (!pix) return;
      const src = pix.data, gray = new Uint8Array(n*n);
      for (let i = 0; i < gray.length; i++) gray[i] = src[4*i];
      for (let i = n + 1; i < gray.length - n - 1; i++) {
        const value = gray[i] / white;
        const contour = Math.abs(gray[i+1] - gray[i-1]) + Math.abs(gray[i+n] - gray[i-n]);
        const shade = (gray[i+n+1] - gray[i-n-1]) / white;
        const light = Math.max(0, value - .034) ** 1.31;
        const highlight = Math.min(1, contour / white) * .42 + Math.max(-.13, shade * .31);
        const j = 4*i;
        src[j] = 78 * light + 158 * highlight;
        src[j+1] = 116 * light + 199 * highlight;
        src[j+2] = 151 * light + 225 * highlight;
      }
      plateEdge = figureEdge(gray, n, white);
      plate = document.createElement('canvas');
      plate.width = plate.height = n;
      plate.getContext('2d').putImageData(pix, 0, 0);
      if (!moving() && current?.chart === chart) drawSky(reduced.matches ? 0 : skyTime, 0);
    });
  }

  function drawFigure(c, chart, scale, strength) {
    if (!plate || !strength) return;
    const [, , xx, yx, xy, yy, tx, ty] = figures[chart.id];
    c.save();
    c.globalAlpha = strength * FIGURE_OPACITY;
    c.globalCompositeOperation = 'screen';
    c.scale(scale, scale);
    c.transform(xx, yx, xy, yy, tx, ty);
    c.drawImage(plate, 0, 0, 1, 1);
    c.globalAlpha = strength * FIGURE_EDGE_OPACITY;
    c.drawImage(plateEdge, 0, 0, 1, 1);
    c.restore();
  }

  // [IAU code, display name, [x, y, magnitude × 10, B−V][], line paths, sky boundaries]
  const constellations = [
    ["And","Andromeda",[[-100,-47,21,1.37],[-45,4,21,1.576],[-8,34,33,1.268],[32,44,21,-0.038],[-34,78,44,0.94],[-20,74,41,1.1],[-7,43,43,0.871],[-5,17,43,-0.123],[59,-45,43,-0.083],[100,-47,36,-0.099],[56,-51,42,-0.071],[57,-64,38,0.984],[-28,-12,39,0.13],[-19,-27,45,-0.136],[-37,-66,43,0.012],[-64,-78,36,1.275],[48,-62,50,1.086]],[[0,1,2,3],[4,5,6,2,7,8,9],[8,10,11],[1,12,13,14,15],[10,16]],[[-1553,3517,-1566,5317,-855,5319,-853,5069,-473,5069,-472,4869,415,4869,414,4669,1478,4668,1479,4868,1859,4866,1861,5066,2241,5065,2697,5063,2693,4763,3262,4759,3267,5109,3989,5104,3968,3729,3187,3735,3185,3560,2291,3565,2290,3365,1244,3368,1241,2443,1442,2443,1441,2168,374,2170,374,2270,261,2270,261,2870,161,2870,161,3203,-217,3203,-217,3278,-595,3277,-596,3519,-1553,3517]]],
    ["Ant","Antlia",[[100,26,45,1.408],[-35,-37,43,1.429],[-100,37,46,1.006]],[[0,1,2]],[[14190,-2454,14177,-3729,14173,-4029,16646,-4042,16648,-3567,16396,-3567,16398,-3183,16020,-3182,16021,-2982,15518,-2979,15520,-2713,14766,-2708,14768,-2458,14190,-2454]]],
    ["Aps","Apus",[[100,36,38,1.433],[-54,1,47,1.68],[-100,-36,42,1.06],[-76,10,39,0.923]],[[0,1,2,3]],[[-15089,-8312,-8313,-8246,-8580,-7497,-8672,-6748,-9422,-6757,-10176,-6766,-10153,-7016,-13583,-7051,-15254,-7062,-15222,-7562,-15089,-8312]]],
    ["Aqr","Aquarius",[[100,1,38,0],[94,-2,47,0.325],[49,-20,29,0.828],[9,-45,30,0.969],[-10,-40,39,-0.057],[-18,-47,37,0.406],[-26,-46,40,-0.083],[-45,-11,37,1.626],[-75,-3,44,-0.144],[-63,53,37,1.202],[8,18,43,-0.075],[-4,-11,42,0.979],[-14,-53,48,-0.171],[-78,49,40,1.082],[-100,40,48,0.822]],[[0,1,2,3,4,5,6,7,8,9],[2,10],[3,11],[5,12],[13,8,14]],[[-5040,44,-5042,244,-4592,248,-3842,254,-3642,255,-3642,330,-3342,333,-3341,233,-2841,236,-2841,261,-1716,266,-1715,66,-1714,-334,-90,-330,-90,-630,-89,-2480,-1332,-2482,-3023,-2490,-3034,-840,-3833,-846,-3828,-1446,-5026,-1456,-5032,-856,-5040,44]]],
    ["Aql","Aquila",[[-20,-64,27,1.507],[-32,-46,8,0.221],[-44,-20,37,0.855],[-87,57,32,-0.066],[-36,37,39,0.63],[35,15,34,0.319],[86,-100,30,0.014],[87,100,34,-0.096]],[[0,1,2,3,4,5,6,1,5,7]],[[-7965,12,-7967,212,-7542,217,-7547,642,-7854,638,-7861,1213,-7554,1217,-7563,1866,-7362,1869,-7359,1636,-6108,1650,-6107,1608,-5644,1613,-5636,888,-5399,890,-5392,240,-5042,244,-5040,44,-5032,-856,-5831,-864,-5827,-1168,-7526,-1187,-7535,-383,-7960,-388,-7965,12]]],
    ["Ara","Ara",[[-31,20,33,-0.15],[-41,100,36,-0.104],[55,71,38,1.562],[38,13,31,1.552],[38,-39,41,1.452],[-55,-100,28,-0.136],[-32,4,28,1.479]],[[0,1,2,3,4,5,6]],[[-11097,-6026,-11143,-4577,-9019,-4552,-8769,-4549,-8733,-5698,-9483,-5707,-9422,-6757,-10176,-6766,-10427,-6769,-10446,-6519,-10572,-6521,-10580,-6379,-10832,-6382,-10846,-6124,-11092,-6126,-11097,-6026]]],
    ["Ari","Aries",[[-100,-64,36,-0.1],[49,0,20,1.151],[95,41,26,0.165],[100,64,39,-0.047]],[[0,1,2,3]],[[3167,1051,2666,1054,2674,2563,3051,2561,3053,2786,3807,2780,3810,3122,4263,3119,5243,3110,5229,1943,5104,1945,5095,1036,3167,1051]]],
    ["Aur","Auriga",[[-43,-28,19,0.077],[15,-34,1,0.795],[31,2,32,-0.148],[49,63,27,1.49],[2,100,17,-0.13],[-49,31,27,-0.083],[-35,-100,37,1.01],[36,-18,30,0.537],[37,3,37,1.154]],[[0,1,2,3,4,5,0,6,1,7,8]],[[6949,3092,6957,3625,7246,3622,7284,5272,7748,5267,7761,5616,9413,5597,9406,5397,10005,5389,9992,4989,10441,4984,10427,4434,11273,4424,11256,3524,10009,3539,9997,2789,9022,2801,9023,2851,7321,2871,7324,3021,6948,3026,6949,3092]]],
    ["Boo","Boötes",[[52,78,45,0.508],[42,74,27,0.58],[15,71,0,1.239],[-4,13,36,1.298],[-4,-29,30,0.191],[-34,-41,35,0.956],[-52,-6,35,0.961],[-20,30,24,0.966],[-17,100,38,0.044],[11,-70,42,0.087],[12,-100,66,0.394],[2,-100,40,0.497]],[[0,1,2,3,4,5,6,7,2,8],[4,9,10,11,9]],[[-13222,753,-15594,736,-15597,1436,-15605,2786,-14921,2790,-14923,3015,-14811,3015,-14830,4790,-14842,5490,-14275,5494,-13041,5504,-13034,5255,-12292,5262,-12288,5112,-12263,3962,-12736,3957,-12725,3257,-13098,3254,-13090,2554,-13239,2552,-13222,753]]],
    ["Cae","Caelum",[[69,100,51,-0.194],[33,33,44,0.342],[28,-67,50,0.391],[-69,-100,46,1.177]],[[0,1,2,3]],[[6508,-3970,6488,-4870,6836,-4874,6842,-4624,7340,-4630,7348,-4280,7597,-4283,7625,-2708,7376,-2705,7176,-2702,7172,-2977,6998,-2975,6986,-3675,6513,-3670,6508,-3970]]],
    ["Cam","Camelopardalis",[[-19,100,44,-0.017],[-23,47,40,0.921],[-12,0,43,-0.008],[29,-43,46,0.064],[40,2,44,1.87],[69,40,42,0.419],[-69,-35,48,0.025],[-63,-100,46,1.365]],[[0,1,2,3,4,5],[2,6,7]],[[9413,5597,7761,5616,7748,5267,7284,5272,5231,5294,5238,5544,4985,5546,4991,5746,4890,5747,4940,6847,5424,6842,5531,7742,5673,7740,5753,8040,8049,8015,8454,8512,12795,8461,13040,8610,-14698,8593,-14322,7944,-15619,7936,-15584,7636,-16418,7633,17443,7631,17453,7931,16282,7934,16311,8134,14219,8147,14062,7297,12309,7314,12213,5964,10775,5980,10785,6180,9441,6196,9413,5597]]],
    ["Cnc","Cancer",[[-53,73,43,0.141],[-18,9,39,1.083],[-15,-25,47,0.01],[-22,-100,66,0.051],[53,100,35,1.481]],[[0,1,2,3],[1,4]],[[14040,647,12292,663,12055,666,12058,965,11883,967,11887,1317,11895,1967,12007,1966,12017,2766,12192,2764,12199,3314,14065,3297,14040,647]]],
    ["CVn","Canes Venatici",[[-100,71,56,0.337],[100,-71,42,0.588]],[[0,1]],[[-17841,3330,-17841,4430,-17717,4430,-17718,5230,-15626,5236,-15620,4786,-14830,4790,-14811,3015,-14923,3015,-14921,2790,-15605,2786,-15977,2784,-15979,3134,-17344,3131,-17345,3331,-17841,3330]]],
    ["CMa","Canis Major",[[77,-33,20,-0.24],[18,-48,-14,0.009],[-27,29,30,-0.077],[-40,58,18,0.671],[-23,74,35,1.729],[-16,85,15,-0.211],[75,100,30,-0.16],[-77,91,25,-0.083],[-10,-45,44,-0.063],[-30,-60,41,-0.112],[-5,-100,41,1.418]],[[0,1,2,3,4,5,6],[7,3],[1,8,9,10,8]],[[9322,-1103,11197,-1125,11168,-3325,9990,-3311,9290,-3303,9299,-2728,9322,-1103]]],
    ["CMi","Canis Minor",[[-98,100,4,0.432],[98,-100,29,-0.097]],[[0,1]],[[12285,-37,10960,-22,10962,128,10687,131,10691,531,10666,531,10672,981,10675,1231,11424,1222,11425,1322,11887,1317,11883,967,12058,965,12055,666,12292,663,12285,-37]]],
    ["Cap","Capricornus",[[100,-65,43,0.928],[91,-45,31,0.79],[73,-17,48,0.386],[33,50,41,0.426],[21,65,41,1.633],[-53,25,38,1.002],[-100,-31,29,0.18],[-84,-27,37,0.32],[-45,-27,43,0.888],[-9,-24,41,-0.01]],[[0,1,2,3,4,5,6,7,8,9,0]],[[-5032,-856,-5831,-864,-5827,-1168,-5808,-2764,-5310,-2759,-3817,-2746,-3819,-2496,-3023,-2490,-3034,-840,-3833,-846,-3828,-1446,-5026,-1456,-5032,-856]]],
    ["Car","Carina",[[100,-37,32,-0.103],[82,8,-6,0.164],[-34,47,17,0.07],[-58,51,33,-0.074],[-78,28,27,-0.22],[-76,15,33,-0.089],[-68,11,34,1.541],[-34,-2,22,0.189],[-2,3,19,1.196],[22,-22,35,-0.177],[20,-51,18,-0.145],[-12,-22,19,0.043],[-92,24,46,0.988],[-94,23,51,0.195],[-100,16,46,0.541],[-100,10,39,1.225],[-92,6,38,0.945]],[[0,1,2,3,4,5,6,7,8,9,10,11,7],[4,12,13,14,15,16,5]],[[17016,-5718,16634,-5717,13332,-5697,13338,-5497,12757,-5492,12761,-5342,12332,-5338,12338,-5113,12086,-5110,9075,-5075,9069,-5250,9319,-5253,9311,-5503,9811,-5509,9800,-5809,10301,-5815,10270,-6415,13609,-6450,13524,-7550,16986,-7568,17008,-6468,17016,-5718]]],
    ["Cas","Cassiopeia",[[-100,-62,34,-0.15],[-55,1,27,0.16],[3,-4,22,-0.046],[39,62,22,1.17],[100,11,23,0.38]],[[0,1,2,3,4]],[[-1566,5317,-1570,5692,-1573,5975,-1114,5976,-1118,6368,-478,6369,-480,6669,676,6669,692,7769,5531,7742,5424,6842,4940,6847,4890,5747,3876,5755,3880,5905,3080,5910,3077,5810,2760,5812,2753,5462,2246,5465,2241,5065,1861,5066,1859,4866,1479,4868,1478,4668,414,4669,415,4869,-472,4869,-473,5069,-853,5069,-855,5319,-1566,5317]]],
    ["Cen","Centaurus",[[100,50,39,-0.157],[68,16,26,-0.128],[51,9,39,-0.192],[40,0,22,-0.023],[-13,23,23,-0.171],[-30,-11,26,-0.176],[-27,-39,35,-0.17],[-27,-44,34,-0.225],[-49,-72,21,1.011],[-75,-33,23,-0.157],[-100,-27,31,-0.208],[4,-73,28,0.068],[-52,72,14,0.9],[-28,64,6,-0.231],[63,24,40,-0.156],[80,73,51,1.026]],[[0,1,2,3,4,5,6,7,8,9,10],[7,11],[12,4,13],[2,14,15]],[[16648,-3567,16646,-4042,16634,-5717,17016,-5718,17008,-6468,17906,-6470,17907,-5570,-16567,-5568,-16556,-6468,-15532,-6464,-13949,-6454,-13977,-5554,-14534,-5558,-14555,-4258,-13420,-4249,-13437,-2999,-16958,-3019,-16957,-3369,-17461,-3369,-17461,-3569,16648,-3567]]],
    ["Cep","Cepheus",[[69,34,42,0.199],[55,49,34,0.912],[19,49,25,0.257],[-6,85,42,2.242],[-45,100,42,0.278],[-39,90,34,1.558],[-61,85,41,0.778],[-69,11,35,1.053],[-67,-100,32,1.031],[2,-23,32,-0.201]],[[0,1,2,3,4,5,6,7,8,9,2],[9,7]],[[-5943,5985,-5951,6185,-5319,6191,-5348,6741,-4967,6745,-5043,7545,-5813,7537,-5933,8036,-4629,8049,-5128,8647,-5167,8663,-1649,8684,-2074,8866,95,8861,2471,8836,5766,8801,13583,8757,13040,8610,12795,8461,8454,8512,8049,8015,5753,8040,5673,7740,5531,7742,692,7769,676,6669,-480,6669,-478,6369,-1118,6368,-1114,5976,-1573,5975,-1570,5692,-2409,5688,-2407,5563,-2686,5562,-2683,5337,-2936,5335,-2940,5544,-5017,5528,-5038,6136,-5134,6135,-5128,5993,-5943,5985]]],
    ["Cet","Cetus",[[-77,-36,35,0.093],[-67,-48,49,0.88],[-58,-62,43,-0.053],[-78,-71,43,0.311],[-97,-65,47,-0.109],[-100,-41,25,1.63],[-72,-22,41,-0.212],[-47,-6,65,0.966],[-13,30,37,1.136],[-5,58,35,0.727],[67,71,20,1.019],[100,25,36,1.214],[39,30,35,1.161],[20,20,36,1.065]],[[0,1,2,3,4,5,0,6,7,8,9,10,11,12,13,8]],[[660,69,660,269,3162,260,3167,1051,5095,1036,5085,45,5084,-130,4134,-122,4115,-2385,2647,-2376,2646,-2487,-89,-2480,-90,-630,659,-631,660,69]]],
    ["Cha","Chamaeleon",[[100,-2,41,0.413],[-22,-15,41,1.58],[-30,15,55,0.957],[-100,11,42,-0.123],[-92,-12,49,-0.054]],[[0,1,2,3,4,1]],[[11165,-8278,-15089,-8312,-15222,-7562,16986,-7568,13524,-7550,11421,-7529,11165,-8278]]],
    ["Cir","Circinus",[[-50,-100,41,0.088],[73,100,32,0.256],[-73,-83,45,0.169]],[[0,1,2]],[[-15532,-6464,-15529,-6564,-15273,-6562,-15254,-7062,-13583,-7051,-13600,-6801,-13344,-6799,-13365,-6408,-12983,-6404,-12995,-6146,-12741,-6144,-12745,-6044,-12762,-5544,-13192,-5548,-13977,-5554,-13949,-6454,-15532,-6464]]],
    ["Col","Columba",[[-100,-87,39,0.858],[24,-47,31,1.146],[68,-79,27,-0.12],[100,-51,39,1.13],[-6,87,40,1.146]],[[0,1,2,3],[1,4]],[[7597,-4283,7625,-2708,9299,-2728,9290,-3303,9990,-3311,9971,-4311,9095,-4301,7597,-4283]]],
    ["Com","Coma Berenices",[[-88,100,43,0.455],[-91,-90,42,0.572],[91,-100,44,1.128]],[[0,1,2]],[[17960,1330,17961,2830,-17840,2830,-17841,3330,-17345,3331,-17344,3131,-15979,3134,-15977,2784,-15605,2786,-15597,1436,-16594,1432,-16594,1332,17960,1330]]],
    ["CrA","Corona Australis",[[-36,-92,48,0.396],[-81,-93,42,0.523],[-98,-68,41,0.042],[-100,-26,41,1.163],[-90,7,46,1.07],[-60,53,47,-0.027],[12,93,56,-0.077],[100,65,46,0.994]],[[0,1,2,3,4,5,6,7]],[[-9037,-3702,-7040,-3678,-7023,-4528,-8769,-4549,-9019,-4552,-9037,-3702]]],
    ["CrB","Corona Borealis",[[68,-73,41,-0.127],[100,-12,37,0.319],[60,55,22,0.032],[11,67,38,0.02],[-31,73,46,0.794],[-79,50,41,1.231],[-100,-33,50,-0.05]],[[0,1,2,3,4,5,6]],[[-13090,2554,-13098,3254,-12725,3257,-12736,3957,-12263,3962,-11393,3971,-11372,2671,-11621,2669,-11620,2569,-11819,2566,-13090,2554]]],
    ["Crv","Corvus",[[72,100,40,0.334],[64,49,30,1.326],[32,-75,26,-0.107],[-50,-100,29,-0.012],[-72,68,27,0.893]],[[0,1,2,3,4,1]],[[-16587,-1168,17910,-1170,17909,-2520,-16960,-2519,-16960,-2269,-16583,-2268,-16587,-1168]]],
    ["Crt","Crater",[[-32,-97,47,-0.073],[12,-82,48,1.556],[31,-23,36,1.112],[100,31,41,1.079],[56,97,45,0.025],[16,36,51,0.439],[11,20,41,0.216],[-59,31,47,0.958],[-100,14,52,-0.022]],[[0,1,2,3,4,5,6,7,8],[2,6]],[[16283,-666,16281,-1166,16278,-1966,16403,-1967,16401,-2517,17909,-2520,17910,-1170,17910,-670,17434,-669,16283,-666]]],
    ["Cru","Crux",[[-69,-12,13,-0.238],[69,-44,28,-0.193],[18,100,8,-0.243],[0,-100,16,1.6]],[[0,1],[2,3]],[[17907,-5570,17906,-6470,-16556,-6468,-16567,-5568,17907,-5570]]],
    ["Cyg","Cygnus",[[-87,77,32,0.99],[-39,53,25,1.021],[1,7,22,0.673],[54,-32,29,-0.002],[68,-85,38,0.148],[81,-100,38,0.95],[-24,-34,13,0.092],[41,47,39,1.019],[87,100,31,1.088]],[[0,1,2,3,4,5],[6,2,7,8]],[[-6987,2773,-6990,3023,-6840,3025,-6851,3675,-6788,3676,-6802,4376,-7153,4371,-7162,4771,-7288,4770,-7312,5570,-6810,5576,-6819,5826,-6290,5831,-6296,5981,-5943,5985,-5128,5993,-5134,6135,-5038,6136,-5017,5528,-2940,5544,-2936,5335,-2924,4460,-3012,4460,-3012,4435,-3062,4435,-3054,3660,-3268,3658,-3260,2858,-3738,2855,-4492,2849,-4493,2949,-6375,2930,-6373,2780,-6987,2773]]],
    ["Del","Delphinus",[[68,100,40,-0.123],[23,-36,36,0.425],[2,-91,38,-0.057],[-68,-100,52,0.495],[-36,-56,44,0.302]],[[0,1,2,3,4,1]],[[-5042,244,-5392,240,-5399,890,-5636,888,-5644,1613,-5481,1614,-5487,2089,-5010,2094,-5009,1994,-4282,2000,-4275,1234,-4538,1232,-4533,648,-4595,648,-4592,248,-5042,244]]],
    ["Dor","Dorado",[[95,-100,43,0.312],[49,-55,33,-0.079],[-63,51,38,0.64],[-75,100,43,0.217],[-95,65,47,1.022],[-16,-24,47,0.526]],[[0,1,2,3,4,2,5,1]],[[5832,-5280,6080,-5282,6069,-5616,6565,-5621,6555,-5871,6927,-5875,6879,-6725,6858,-6975,9845,-7010,9894,-6411,9017,-6400,9035,-6100,8286,-6091,8302,-5741,7555,-5732,7568,-5382,6822,-5374,6836,-4874,6488,-4870,6215,-4867,6210,-5067,5838,-5063,5832,-5280]]],
    ["Dra","Draco",[[-71,64,37,1.177],[-81,94,22,1.521],[-57,94,28,0.954],[-56,77,49,0.279],[-94,-14,31,0.99],[-62,-20,42,-0.093],[-32,19,32,-0.12],[-3,43,27,0.91],[15,57,40,0.528],[41,48,33,1.166],[75,-5,37,-0.049],[85,-65,39,-0.116],[100,-94,38,1.613],[-59,-28,36,0.489],[-100,-37,38,0.888]],[[0,1,2,3,0,4,5,6,7,8,9,10,11,12],[5,13],[4,14]],[[14062,7297,14219,8147,16311,8134,16282,7934,17453,7931,17443,7631,-16418,7633,-16390,6933,-14935,6940,-14918,6540,-12467,6560,-12495,6960,-11216,6974,-11278,7473,-9846,7490,-9978,7990,-9234,7999,-9828,8595,-5128,8647,-4629,8049,-5933,8036,-5813,7537,-5043,7545,-4967,6745,-5348,6741,-5319,6191,-5951,6185,-5943,5985,-6296,5981,-6290,5831,-6819,5826,-6810,5576,-7312,5570,-7288,4770,-8566,4755,-8574,5055,-10421,5032,-10424,5132,-12288,5112,-12292,5262,-13034,5255,-13041,5504,-14275,5494,-14295,6244,-15643,6236,-15645,6336,-17842,6330,-17842,6580,17185,6581,17196,7281,14062,7297]]],
    ["Equ","Equuleus",[[-28,100,39,0.549],[-14,-95,45,0.529],[28,-100,47,0.262]],[[0,1,2]],[[-4592,248,-4595,648,-4533,648,-4538,1232,-4275,1234,-4175,1235,-4176,1301,-3850,1304,-3842,254,-4592,248]]],
    ["Eri","Eridanus",[[-72,-91,28,0.161],[-52,-100,40,-0.148],[-43,-100,39,-0.21],[-20,-89,40,0.327],[-7,-65,30,1.588],[3,-71,44,1.604],[5,-79,35,0.915],[14,-80,37,0.881],[47,-81,39,1.088],[56,-63,42,-0.122],[54,-46,45,0.481],[39,-30,41,0.163],[25,-37,37,1.614],[14,-37,43,-0.106],[3,-31,42,0.434],[-33,-3,38,0.957],[-23,8,40,1.468],[-19,7,36,-0.108],[2,14,42,0.927],[11,28,46,1.023],[23,38,43,0.711],[38,29,29,0.128],[50,29,41,1.006],[54,58,42,-0.136],[57,73,36,-0.12],[69,76,37,0.844],[72,100,5,-0.158]],[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26]],[[5535,40,7085,24,7160,23,7156,-377,7780,-384,7772,-1084,7522,-1081,7518,-1431,7393,-1430,7376,-2705,7176,-2702,7172,-2977,6998,-2975,6986,-3675,6513,-3670,6508,-3970,5911,-3964,5903,-4364,5233,-4357,5229,-4557,4609,-4551,4603,-4851,4109,-4847,4105,-5047,3734,-5044,3728,-5344,3358,-5342,3349,-5792,2121,-5785,2127,-5285,2497,-5287,2499,-5087,2869,-5089,2874,-4755,3615,-4760,3626,-3943,4619,-3951,4619,-3910,5364,-3917,5370,-3558,5743,-3562,5759,-2400,4115,-2385,4134,-122,5084,-130,5534,-135,5535,40]]],
    ["For","Fornax",[[-100,-22,38,0.543],[-31,22,45,0.981],[100,-16,47,-0.156]],[[0,1,2]],[[2647,-2376,4115,-2385,5759,-2400,5743,-3562,5370,-3558,5364,-3917,4619,-3910,4619,-3951,3626,-3943,2635,-3937,2646,-2487,2647,-2376]]],
    ["Gem","Gemini",[[100,-4,33,1.6],[82,-3,29,1.621],[34,-26,31,1.377],[-26,-76,44,1.261],[-74,-94,16,0.034],[-100,-58,12,0.991],[-80,-45,41,1.54],[-47,5,35,0.374],[-11,19,40,0.899],[51,59,19,0.001],[34,94,34,0.443],[-44,58,36,0.106]],[[0,1,2,3,4,5,6,7,8,9,10],[7,11]],[[9637,1193,9644,1743,9507,1745,9512,2145,9013,2151,9014,2284,9022,2801,9997,2789,10009,3539,11256,3524,11829,3518,11826,3318,12199,3314,12192,2764,12017,2766,12007,1966,11895,1967,11887,1317,11425,1322,11424,1222,10675,1231,10672,981,10572,982,10574,1182,9637,1193]]],
    ["Gru","Grus",[[-75,100,41,0.96],[-52,79,35,0.083],[-44,21,21,1.61],[-16,-21,41,1.57],[32,22,17,-0.07],[-15,-24,40,1.022],[18,-52,48,0.79],[42,-74,45,1.349],[75,-100,30,-0.084]],[[0,1,2,3,4,2],[5,6,7,8]],[[-3807,-3646,-3796,-4496,-3788,-4946,-2800,-4939,-2789,-5639,-823,-5631,-831,-3931,-832,-3631,-1327,-3633,-3807,-3646]]],
    ["Her","Hercules",[[64,68,37,0.299],[51,54,28,0.947],[32,-7,28,0.65],[28,-52,35,0.916],[37,-74,42,-0.013],[50,-100,39,-0.151],[63,-93,42,-0.045],[84,-81,46,0.563],[7,-2,39,-0.018],[-11,-39,32,1.437],[-62,-46,39,1.35],[-22,-41,42,-0.011],[-14,35,31,0.08],[-56,14,34,0.75],[-70,3,37,0.935],[-84,4,38,-0.018],[-15,100,28,1.164]],[[0,1,2,3,4,5,6,7],[2,8],[3,9],[10,11,9,8,12,13,14,15],[16,1]],[[-11444,370,-11719,367,-11732,1567,-11982,1565,-11989,2165,-11814,2166,-11819,2566,-11620,2569,-11621,2669,-11372,2671,-11393,3971,-12263,3962,-12288,5112,-10424,5132,-10421,5032,-8574,5055,-8566,4755,-8653,4754,-8618,3004,-8330,3007,-8324,2607,-7573,2616,-7572,2566,-7566,2125,-7563,1866,-7554,1217,-7861,1213,-8480,1205,-8483,1439,-9982,1421,-9980,1271,-10730,1262,-10719,379,-11444,370]]],
    ["Hor","Horologium",[[-83,-100,39,1.085],[77,-29,54,0.561],[83,-11,53,0.289],[77,8,52,0.411],[44,57,51,0.349],[49,100,50,0.126]],[[0,1,2,3,4,5]],[[6508,-3970,6488,-4870,6215,-4867,6210,-5067,5838,-5063,5832,-5280,5337,-5275,5324,-5708,4879,-5704,4836,-6704,3320,-6692,3349,-5792,3358,-5342,3728,-5344,3734,-5044,4105,-5047,4109,-4847,4603,-4851,4609,-4551,5229,-4557,5233,-4357,5903,-4364,5911,-3964,6508,-3970]]],
    ["Hya","Hydra",[[95,-54,34,0.685],[94,-53,44,-0.044],[97,-47,43,-0.192],[99,-47,45,1.216],[100,-52,41,0.003],[90,-53,31,0.978],[79,-45,39,-0.06],[65,-38,39,1.313],[71,-21,20,1.44],[58,-8,41,0.918],[48,-14,36,1.007],[40,-4,38,1.456],[27,-5,31,1.232],[8,32,35,0.947],[-1,38,43,-0.1],[-51,22,30,0.92],[-75,39,33,1.091],[-100,54,44,1.366]],[[0,1,2,3,4,0,5,6,7,8,9,10,11,12,13,14,15,16,17]],[[12285,-37,12292,663,14040,647,14540,643,14535,-57,14527,-1157,16281,-1166,16278,-1966,16403,-1967,16401,-2517,17909,-2520,-16960,-2519,-16960,-2269,-16583,-2268,-14449,-2257,-14447,-2507,-13442,-2500,-13437,-2999,-16958,-3019,-16957,-3369,-17461,-3369,-17461,-3569,16648,-3567,16396,-3567,16398,-3183,16020,-3182,16021,-2982,15518,-2979,15520,-2713,14766,-2708,14768,-2458,14190,-2454,13764,-2451,13769,-1951,13016,-1944,13018,-1744,12693,-1741,12699,-1141,12273,-1137,12285,-37]]],
    ["Hyi","Hydrus",[[71,100,28,0.618],[-71,63,33,1.59],[-26,-20,41,-0.061],[-6,-17,41,0.034],[24,-28,47,0.931],[24,-100,29,0.29]],[[0,1,2,3,4,5]],[[6879,-6725,6858,-6975,6796,-7474,5208,-7457,5009,-8206,153,-8180,157,-7430,1233,-7432,1230,-7532,2065,-7535,2121,-5785,3349,-5792,3320,-6692,4836,-6704,6879,-6725]]],
    ["Ind","Indus",[[100,-90,31,0.998],[76,-16,45,0.278],[45,90,37,1.25],[-100,44,44,0.297],[-13,8,44,0.191]],[[0,1,2,3,4,0]],[[-3682,-7445,-800,-7431,-814,-6681,-2760,-6689,-2789,-5639,-2800,-4939,-3788,-4946,-3796,-4496,-5283,-4509,-5254,-5659,-5244,-5959,-3765,-5946,-3682,-7445]]],
    ["Lac","Lacerta",[[7,-100,44,1.015],[-10,-73,38,0.031],[-6,-37,43,1.679],[14,-21,46,-0.1],[-9,26,45,-0.086],[-34,9,45,1.318],[5,-62,46,0.092],[34,73,45,1.385],[29,100,41,1.447]],[[0,1,2,3,4,5,2,6,0],[4,7,8]],[[-3054,3660,-3062,4435,-3012,4435,-3012,4460,-2924,4460,-2936,5335,-2683,5337,-2686,5562,-2407,5563,-2409,5688,-1570,5692,-1566,5317,-1553,3517,-1629,3517,-1629,3567,-2864,3561,-2865,3661,-3054,3660]]],
    ["Leo","Leo",[[67,49,14,-0.087],[68,16,35,-0.031],[47,-5,20,1.128],[-39,-11,26,0.128],[-100,25,21,0.09],[-42,24,33,-0.003],[52,-29,34,0.307],[88,-49,39,1.222],[100,-34,30,0.808]],[[0,1,2,3,4,5,0],[2,6,7,8]],[[16285,-66,16288,634,14540,643,14040,647,14065,3297,15008,3290,15004,2790,15924,2785,15921,2285,16294,2284,16295,2484,16668,2483,16669,2833,17961,2830,17960,1330,17960,1030,17437,1031,17435,-69,17434,-669,16283,-666,16285,-66]]],
    ["LMi","Leo Minor",[[17,1,45,0.19],[-30,19,47,0.26],[-100,10,38,1.04],[-34,-17,42,0.908],[100,-19,45,0.914]],[[0,1,2,3,0,4]],[[14065,3297,14072,3922,14568,3918,14571,4143,15438,4138,15436,3938,16352,3934,16349,3334,16671,3333,16669,2833,16668,2483,16295,2484,16294,2284,15921,2285,15924,2785,15004,2790,15008,3290,14065,3297]]],
    ["Lep","Lepus",[[-100,-37,47,0.046],[-67,-49,37,0.337],[-35,-41,36,0.104],[12,1,26,0.211],[78,-21,33,-0.11],[100,66,32,1.46],[27,42,28,0.807],[-26,65,36,0.481],[-48,44,38,0.984],[79,-66,44,-0.094],[57,-63,43,-0.235]],[[0,1,2,3,4,5,6,7,8],[9,4,10]],[[7376,-2705,7625,-2708,9299,-2728,9322,-1103,8897,-1098,7772,-1084,7522,-1081,7518,-1431,7393,-1430,7376,-2705]]],
    ["Lib","Libra",[[21,56,33,1.674],[54,-33,28,0.147],[-7,-100,26,-0.071],[-51,-47,39,1.007],[-51,84,36,1.361],[-54,100,37,-0.177]],[[0,1,2,3,4,5],[1,3]],[[-13215,-47,-13840,-53,-13833,-853,-14459,-857,-14449,-2257,-14447,-2507,-13442,-2500,-13437,-2999,-12307,-2989,-12319,-2039,-11943,-2035,-11956,-835,-11961,-360,-13212,-372,-13215,-47]]],
    ["Lup","Lupus",[[-52,-100,40,-0.045],[-27,-93,47,0.964],[13,-73,36,1.534],[13,-25,32,-0.227],[58,4,27,-0.184],[84,54,23,-0.154],[26,100,34,0.918],[17,54,43,-0.086],[10,19,34,-0.191],[-15,-19,28,-0.216],[-69,-47,34,-0.206],[-84,-63,42,-0.184]],[[0,1,2,3,4,5,6,7,8,9,10,11],[3,9]],[[-14534,-5558,-13977,-5554,-13192,-5548,-13194,-5448,-12765,-5444,-12779,-4844,-12275,-4839,-12288,-4239,-11785,-4234,-11805,-2984,-12307,-2989,-13437,-2999,-13420,-4249,-14555,-4258,-14534,-5558]]],
    ["Lyn","Lynx",[[100,-95,44,0.032],[68,-79,44,0.85],[52,-7,46,-0.001],[-13,40,43,1.55],[-63,47,40,0.463],[-94,78,38,0.066],[-100,95,31,1.55]],[[0,1,2,3,4,5,6]],[[11256,3524,11273,4424,10427,4434,10441,4984,9992,4989,10005,5389,9406,5397,9413,5597,9441,6196,10785,6180,10775,5980,12213,5964,12880,5958,12844,4658,13959,4648,13951,4148,14571,4143,14568,3918,14072,3922,14065,3297,12199,3314,11826,3318,11829,3518,11256,3524]]],
    ["Lyr","Lyra",[[21,-42,43,0.192],[22,-100,46,0.18],[65,-77,0,-0.001],[-36,-21,42,1.575],[-65,100,33,-0.049],[-10,81,35,0.003]],[[0,1,2,0,3,4,5,0]],[[-7572,2566,-7573,2616,-8324,2607,-8330,3007,-8618,3004,-8653,4754,-8566,4755,-7288,4770,-7162,4771,-7153,4371,-6802,4376,-6788,3676,-6851,3675,-6840,3025,-6990,3023,-6987,2773,-6984,2573,-7572,2566]]],
    ["Men","Mensa",[[-99,48,51,0.714],[5,100,52,1.13],[99,48,55,1.518],[92,-100,53,0.996]],[[0,1,2,3]],[[10902,-8526,4823,-8456,5009,-8206,5208,-7457,6796,-7474,6858,-6975,9845,-7010,9777,-7510,11421,-7529,11165,-8278,10902,-8526]]],
    ["Mic","Microscopium",[[51,-73,49,1.004],[50,100,51,0.361],[-51,46,48,0.029],[-48,-100,47,0.07],[12,-99,47,0.89]],[[0,1,2,3,4,0]],[[-5310,-2759,-3817,-2746,-3807,-3646,-3796,-4496,-5283,-4509,-5310,-2759]]],
    ["Mon","Monoceros",[[-51,69,39,1.022],[-100,22,44,0.97],[0,4,42,-0.005],[75,50,38,-0.113],[100,45,40,1.319],[42,-16,45,1.099],[84,-31,44,0.215],[68,-51,45,0.023],[54,-69,47,-0.233]],[[0,1,2,3,4],[2,5,6,7,8]],[[9523,-5,9535,995,9635,993,9637,1193,10574,1182,10572,982,10672,981,10666,531,10691,531,10687,131,10962,128,10960,-22,12285,-37,12273,-1137,11197,-1125,9322,-1103,8897,-1098,8905,-398,9518,-405,9523,-5]]],
    ["Mus","Musca",[[100,-73,36,0.16],[7,-47,41,1.603],[-45,-14,27,-0.176],[-71,-42,30,-0.178],[-100,61,36,1.19],[-31,73,38,-0.157]],[[0,1,2,3,4,5,2]],[[17008,-6468,16986,-7568,-15222,-7562,-15254,-7062,-15273,-6562,-15529,-6564,-15532,-6464,-16556,-6468,17906,-6470,17008,-6468]]],
    ["Nor","Norma",[[63,-100,47,0.23],[-80,-3,45,-0.07],[-28,100,40,1.08],[80,64,47,0.902]],[[0,1,2,3,0]],[[-12745,-6044,-11097,-6026,-11143,-4577,-11151,-4227,-11785,-4234,-12288,-4239,-12275,-4839,-12779,-4844,-12765,-5444,-13194,-5448,-13192,-5548,-12762,-5544,-12745,-6044]]],
    ["Oct","Octans",[[77,100,43,1.3],[-77,-29,41,0.208],[-54,-100,37,1.008]],[[0,1,2,0]],[[153,-8180,5009,-8206,4823,-8456,10902,-8526,11165,-8278,-15089,-8312,-8313,-8246,-8580,-7497,-3682,-7445,-800,-7431,157,-7430,153,-8180]]],
    ["Oph","Ophiuchus",[[-61,7,33,0.987],[-49,-53,38,0.043],[-44,-62,28,1.168],[-34,-100,21,0.155],[10,-85,32,1.16],[41,-50,38,0.022],[61,-23,27,1.584],[56,-18,32,0.966],[33,9,25,0.038],[-4,33,24,0.059],[40,37,43,0.924],[44,46,42,0.217],[47,54,45,0.996],[45,70,46,0.227],[-16,77,33,-0.186],[-21,100,43,0.402]],[[0,1,2,3,4,5,6,7,8,9],[4,8,10,11,12,13],[2,9,14,15]],[[-11440,-30,-11444,370,-10719,379,-10730,1262,-9980,1271,-9982,1421,-8483,1439,-8480,1205,-7861,1213,-7854,638,-8473,630,-8470,455,-8208,459,-8206,309,-8469,306,-8465,6,-9090,-2,-9085,-402,-8885,-400,-8878,-1000,-9328,-1005,-9326,-1172,-9451,-1173,-9453,-1007,-10078,-1014,-10070,-1614,-9420,-1606,-9400,-3006,-10676,-3021,-10684,-2480,-11411,-2488,-11418,-1955,-11255,-1953,-11256,-1853,-11419,-1855,-11431,-830,-11956,-835,-11961,-360,-11436,-355,-11440,-30]]],
    ["Ori","Orion",[[-60,-64,44,-0.164],[-37,-100,44,0.594],[-52,-100,46,0.236],[-67,-60,45,-0.18],[-52,-29,41,0.17],[-41,-14,5,1.5],[9,-7,16,-0.224],[58,-32,46,0.085],[53,24,45,1.369],[60,19,37,-0.179],[65,-2,37,-0.157],[67,-11,32,0.484],[65,-24,44,0.01],[55,-55,41,1.158],[42,-67,47,-0.064],[33,-68,48,0.313],[26,90,2,-0.03],[10,51,34,-0.24],[-3,37,23,-0.175],[-8,-31,34,-0.16],[-17,48,17,-0.199],[-29,100,21,-0.168],[-10,43,17,-0.184]],[[0,1,2,3,4,5,6,7],[8,9,10,11,12,7,13,14,15],[16,17,18,6,19,5,20,21],[20,22,18]],[[7085,24,7103,1574,7629,1568,7630,1618,8180,1611,8179,1561,8579,1556,8576,1256,8826,1253,8833,1803,8733,1804,8739,2288,9014,2284,9013,2151,9512,2145,9507,1745,9644,1743,9637,1193,9635,993,9535,995,9523,-5,9518,-405,8905,-398,8897,-1098,7772,-1084,7780,-384,7156,-377,7160,23,7085,24]]],
    ["Pav","Pavo",[[-65,-69,19,-0.118],[-62,18,34,0.163],[-31,10,36,0.751],[42,-26,42,-0.15],[73,-26,44,1.462],[83,-3,43,0.228],[100,14,36,1.161],[37,57,40,1.134],[-15,69,40,-0.032],[-100,26,42,0.494]],[[0,1,2,3,4,5,6,7,8,1,9]],[[-8580,-7497,-3682,-7445,-3765,-5946,-5244,-5959,-5254,-5659,-8733,-5698,-9483,-5707,-9422,-6757,-8672,-6748,-8580,-7497]]],
    ["Peg","Pegasus",[[58,-74,43,0.471],[20,-57,29,0.852],[-5,-45,24,1.655],[-83,-58,21,-0.038],[-100,18,28,-0.19],[-9,25,25,-0.002],[15,42,42,0.502],[22,49,34,-0.086],[65,74,35,0.086],[100,52,24,1.52],[11,-26,35,0.933],[16,-20,40,1.07],[64,-31,38,0.435],[92,-35,41,0.425]],[[0,1,2,3,4,5,6,7,8,9],[5,2,10,11,12,13]],[[-3842,254,-3850,1304,-4176,1301,-4175,1235,-4275,1234,-4282,2000,-3981,2003,-3985,2403,-3734,2405,-3738,2855,-3260,2858,-3268,3658,-3054,3660,-2865,3661,-2864,3561,-1629,3567,-1629,3517,-1553,3517,-596,3519,-595,3277,-217,3278,-217,3203,161,3203,161,2870,261,2870,261,2270,374,2270,374,2170,373,1320,160,1320,160,1070,-90,1070,-90,820,-1718,816,-1716,266,-2841,261,-2841,236,-3341,233,-3342,333,-3642,330,-3642,255,-3842,254]]],
    ["Per","Perseus",[[-66,97,38,0.022],[-84,100,28,0.271],[-89,66,40,0.016],[-84,31,29,-0.199],[-63,12,38,0.425],[-57,-31,30,-0.125],[-48,-34,43,-0.058],[-31,-47,18,0.481],[-7,-78,29,0.716],[9,-100,38,1.69],[7,-73,39,0.758],[-10,-46,41,0.595],[-9,-6,38,0.98],[-6,26,21,-0.003],[-10,37,46,1.115],[0,43,33,1.528],[10,36,47,0.065],[8,24,59,1.445],[-86,-55,43,-0.011],[-100,-41,41,0.935],[-92,-34,40,-0.025],[23,-45,41,0.514],[100,-76,40,-0.098]],[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,13],[18,19,20,5],[11,21,22]],[[4263,3119,4267,3452,4040,3454,4043,3729,3968,3729,3989,5104,3267,5109,3262,4759,2693,4763,2697,5063,2241,5065,2246,5465,2753,5462,2760,5812,3077,5810,3080,5910,3880,5905,3876,5755,4890,5747,4991,5746,4985,5546,5238,5544,5231,5294,7284,5272,7246,3622,6957,3625,6949,3092,5243,3110,4263,3119]]],
    ["Phe","Phoenix",[[63,-91,24,1.083],[-41,-31,33,0.885],[-100,-76,34,1.542],[-99,6,39,0.972],[-42,91,39,-0.12],[100,-36,39,1.013]],[[0,1,2,3,4,1,5,0]],[[-831,-3931,-823,-5631,-822,-5781,2121,-5785,2127,-5285,2497,-5287,2499,-5087,2869,-5089,2874,-4755,3615,-4760,3626,-3943,2635,-3937,60,-3930,-831,-3931]]],
    ["Pic","Pictor",[[-70,100,32,0.225],[58,-9,45,1.075],[70,-100,39,0.171]],[[0,1,2]],[[9095,-4301,7597,-4283,7348,-4280,7340,-4630,6842,-4624,6836,-4874,6822,-5374,7568,-5382,7555,-5732,8302,-5741,8286,-6091,9035,-6100,9017,-6400,9894,-6411,10270,-6415,10301,-5815,9800,-5809,9811,-5509,9311,-5503,9319,-5253,9069,-5250,9075,-5075,9095,-4301]]],
    ["Psc","Pisces",[[-42,-39,47,1.047],[-39,-64,45,1.092],[-48,-52,47,0.032],[-41,-23,47,1.024],[-63,1,36,0.974],[-80,29,43,0.942],[-100,57,38,0.024],[-90,55,46,0.928],[-76,45,45,1.347],[-63,43,48,1.372],[-45,37,52,0.32],[-33,36,43,0.952],[-17,37,44,1.5],[37,40,40,0.419],[59,45,41,0.507],[72,41,43,1.062],[81,45,51,1.204],[85,55,37,0.916],[74,64,50,0.036],[57,62,45,0.2],[52,55,50,2.508],[100,51,45,-0.115]],[[0,1,2,0,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,14],[17,21]],[[-1715,66,-1716,266,-1718,816,-90,820,-90,1070,160,1070,160,1320,373,1320,374,2170,1441,2168,1442,2443,1241,2443,1244,3368,2290,3365,2287,2865,2676,2863,2674,2563,2666,1054,3167,1051,3162,260,660,269,660,69,659,-631,-90,-630,-90,-330,-1714,-334,-1715,66]]],
    ["PsA","Piscis Austrinus",[[-53,-41,42,-0.105],[-100,-6,12,0.145],[-93,32,42,0.952],[-83,36,45,-0.037],[-26,27,43,0.011],[37,36,45,0.054],[100,41,44,-0.053],[95,13,50,0.042]],[[0,1,2,3,4,5,6,7,5,0]],[[-1332,-2482,-3023,-2490,-3819,-2496,-3817,-2746,-3807,-3646,-1327,-3633,-1332,-2482]]],
    ["Pup","Puppis",[[71,73,32,-0.103],[16,16,27,1.616],[-12,-56,47,-0.111],[-18,-68,38,-0.159],[-37,-84,33,1.218],[-52,-100,42,0.718],[-71,-88,28,0.458],[-58,39,22,-0.269],[-63,100,18,-0.145],[-35,-75,44,-0.07],[-27,-51,39,0.16]],[[0,1,2,3,4,5,6,7,8],[4,9,10,2]],[[11197,-1125,11168,-3325,9990,-3311,9971,-4311,9095,-4301,9075,-5075,12086,-5110,12104,-4335,12657,-4341,12668,-3716,12693,-1741,12699,-1141,12273,-1137,11197,-1125]]],
    ["Pyx","Pyxis",[[76,100,22,-0.269],[-37,21,40,0.936],[-49,-13,37,-0.18],[-76,-100,40,1.272]],[[0,1,2,3]],[[12693,-1741,13018,-1744,13016,-1944,13769,-1951,13764,-2451,14190,-2454,14177,-3729,12668,-3716,12693,-1741]]],
    ["Ret","Reticulum",[[-53,14,33,0.915],[-67,-100,44,1.078],[13,-25,46,1.59],[67,100,38,1.133]],[[0,1,2,3,0]],[[4836,-6704,6879,-6725,6927,-5875,6555,-5871,6565,-5621,6069,-5616,6080,-5282,5832,-5280,5337,-5275,5324,-5708,4879,-5704,4836,-6704]]],
    ["Sge","Sagitta",[[100,22,44,0.777],[21,-2,37,1.313],[-100,-46,35,1.571],[90,46,44,1.041]],[[0,1,2],[3,1]],[[-7563,1866,-7566,2125,-6990,2131,-6988,1940,-6111,1950,-6114,2158,-5487,2164,-5487,2089,-5481,1614,-5644,1613,-6107,1608,-6108,1650,-7359,1636,-7362,1869,-7563,1866]]],
    ["Sgr","Sagittarius",[[62,49,31,1.582],[54,31,18,-0.031],[62,0,27,1.38],[54,-32,28,1.025],[79,-61,38,0.195],[-27,100,40,-0.085],[-30,73,40,-0.105],[-1,-3,26,0.062],[25,-23,32,-0.107],[-71,85,41,1.063],[-83,40,44,-0.15],[-84,-24,47,0.748],[-55,-36,46,-0.075],[-37,-40,50,0.235],[-21,-35,49,0.569],[10,-28,21,-0.134],[84,6,30,0.981],[-8,-18,33,1.169],[-4,-60,38,1.012],[-13,-65,29,0.377],[-26,-79,49,1.013],[-33,-87,39,0.228],[-33,-100,45,0.079],[7,-64,35,1.151],[13,-53,49,1.412]],[[0,1,2,3,4],[5,6,7,8,3],[9,10,11,12,13,14,15,8,2,16,1,7,17,15,18,19,20,21,22],[18,23,24,15]],[[-7526,-1187,-7521,-1583,-8445,-1594,-9420,-1606,-9400,-3006,-9050,-3002,-9037,-3702,-7040,-3678,-7023,-4528,-5283,-4509,-5310,-2759,-5808,-2764,-5827,-1168,-7526,-1187]]],
    ["Sco","Scorpius",[[96,-44,29,-0.18],[96,-75,23,-0.117],[88,-100,26,-0.065],[53,-52,29,0.299],[37,-46,11,1.865],[24,-31,28,-0.206],[-3,20,23,1.144],[-5,53,30,-0.2],[-9,90,36,1.393],[-37,98,33,0.441],[-76,100,19,0.406],[-96,78,30,0.509],[-89,67,24,-0.171],[-76,49,16,-0.231]],[[0,1,2],[1,3,4,5,6,7,8,9,10,11,12,13]],[[-11956,-835,-11431,-830,-11419,-1855,-11256,-1853,-11255,-1953,-11418,-1955,-11411,-2488,-10684,-2480,-10676,-3021,-9400,-3006,-9050,-3002,-9037,-3702,-9019,-4552,-11143,-4577,-11151,-4227,-11785,-4234,-11805,-2984,-12307,-2989,-12319,-2039,-11943,-2035,-11956,-835]]],
    ["Scl","Sculptor",[[-100,-25,43,-0.154],[42,-46,46,0.001],[100,-2,44,1.109],[70,46,44,-0.095]],[[0,1,2,3]],[[-1332,-2482,-89,-2480,2646,-2487,2635,-3937,60,-3930,-831,-3931,-832,-3631,-1327,-3633,-1332,-2482]]],
    ["Sct","Scutum",[[16,-29,39,1.317],[-45,-100,42,1.087],[-20,-12,47,0.358],[45,100,47,0.076]],[[0,1,2,3,0]],[[-8445,-1594,-7521,-1583,-7526,-1187,-7535,-383,-7960,-388,-8460,-394,-8445,-1594]]],
    ["Ser","Serpens",[[88,-53,37,0.073],[92,-71,45,0.062],[85,-64,41,1.616],[78,-54,39,0.478],[100,-34,38,0.268],[91,-17,26,1.167],[85,-10,37,0.147],[62,23,27,1.584],[7,71,24,0.059],[-20,70,35,0.262],[-41,48,33,0.987],[-45,41,48,0.41],[-64,20,32,0.941],[-100,-10,46,0.161]],[[0,1,2,3,0,4,5,6,7],[8,9,10,11,12,13]],[[-13215,-47,-13222,753,-13239,2552,-13090,2554,-11819,2566,-11814,2166,-11989,2165,-11982,1565,-11732,1567,-11719,367,-11444,370,-11440,-30,-11436,-355,-11961,-360,-13212,-372,-13215,-47],[-8465,6,-8469,306,-8206,309,-8208,459,-8470,455,-8473,630,-7854,638,-7547,642,-7542,217,-7967,212,-7965,12,-7960,-388,-8460,-394,-8445,-1594,-9420,-1606,-10070,-1614,-10078,-1014,-9453,-1007,-9451,-1173,-9326,-1172,-9328,-1005,-8878,-1000,-8885,-400,-9085,-402,-9090,-2,-8465,6]]],
    ["Sex","Sextans",[[19,-83,45,-0.032],[100,83,51,0.038],[-96,-32,52,-0.05],[-100,-77,51,-0.138]],[[0,1,2,3]],[[14535,-57,14540,643,16288,634,16285,-66,16283,-666,16281,-1166,14527,-1157,14535,-57]]],
    ["Tau","Taurus",[[-100,-45,30,-0.148],[-10,-10,9,1.538],[1,-6,34,0.179],[15,-4,37,0.981],[10,-16,38,0.983],[2,-26,35,1.014],[-78,-91,17,-0.13],[44,15,34,-0.099],[96,31,37,-0.082],[41,56,39,0.032],[100,35,36,0.887],[83,91,43,0.575]],[[0,1,2,3,4,5,6],[3,7,8,9],[8,10,11]],[[5084,-130,5085,45,5095,1036,5104,1945,5229,1943,5243,3110,6949,3092,6948,3026,7324,3021,7321,2871,9023,2851,9022,2801,9014,2284,8739,2288,8733,1804,8833,1803,8826,1253,8576,1256,8579,1556,8179,1561,8180,1611,7630,1618,7629,1568,7103,1574,7085,24,5535,40,5534,-135,5084,-130]]],
    ["Tel","Telescopium",[[96,-99,45,1.009],[-80,-100,35,-0.179],[-96,100,41,0.995]],[[0,1,2]],[[-5254,-5659,-5283,-4509,-7023,-4528,-8769,-4549,-8733,-5698,-5254,-5659]]],
    ["Tri","Triangulum",[[96,100,34,0.488],[-36,-100,30,0.14],[-96,-59,40,0.019]],[[0,1,2,0]],[[2674,2563,2676,2863,2287,2865,2290,3365,2291,3565,3185,3560,3187,3735,3968,3729,4043,3729,4040,3454,4267,3452,4263,3119,3810,3122,3807,2780,3053,2786,3051,2561,2674,2563]]],
    ["TrA","Triangulum Australe",[[-100,75,19,1.447],[21,-75,28,0.315],[100,63,29,0.014]],[[0,1,2,0]],[[-13583,-7051,-13600,-6801,-13344,-6799,-13365,-6408,-12983,-6404,-12995,-6146,-12741,-6144,-12745,-6044,-11097,-6026,-11092,-6126,-10846,-6124,-10832,-6382,-10580,-6379,-10572,-6521,-10446,-6519,-10427,-6769,-10176,-6766,-10153,-7016,-13583,-7051]]],
    ["Tuc","Tucana",[[100,-8,29,1.39],[9,-48,40,0.41],[-100,23,44,-0.064],[-79,44,42,0.576],[-51,48,45,-0.075],[72,47,45,-0.029]],[[0,1,2,3,4,5,0]],[[-800,-7431,157,-7430,1233,-7432,1230,-7532,2065,-7535,2121,-5785,-822,-5781,-823,-5631,-2789,-5639,-2760,-6689,-814,-6681,-800,-7431]]],
    ["UMa","Ursa Major",[[-30,-44,33,0.077],[13,-58,18,1.061],[13,-35,23,0.033],[-20,-27,24,0.044],[-53,-48,18,-0.022],[-72,-53,22,0.057],[-100,-40,19,-0.099],[-20,0,37,1.181],[-5,67,35,1.4],[-5,74,38,0.606],[6,17,30,1.144],[44,29,31,1.603],[47,22,35,0.029],[58,-70,37,0.36],[92,-74,34,0.856],[53,-50,38,0.291],[57,-29,46,0.038],[72,-22,32,0.475],[100,-15,31,0.223],[98,-10,36,0.007]],[[0,1,2,3,0,4,5,6],[3,7,8,9],[7,10,11],[10,12],[1,13,14,15,2],[2,16,17,18],[19,17]],[[14571,4143,13951,4148,13959,4648,12844,4658,12880,5958,12213,5964,12309,7314,14062,7297,17196,7281,17185,6581,-17842,6580,-17842,6330,-15645,6336,-15643,6236,-14295,6244,-14275,5494,-14842,5490,-14830,4790,-15620,4786,-15626,5236,-17718,5230,-17717,4430,-17841,4430,-17841,3330,-17840,2830,17961,2830,16669,2833,16671,3333,16349,3334,16352,3934,15436,3938,15438,4138,14571,4143]]],
    ["UMi","Ursa Minor",[[-8,38,43,0.038],[-30,58,50,0.393],[12,100,30,0.058],[31,72,21,1.465],[-31,-10,42,0.897],[-25,-60,44,0.021],[-11,-100,20,0.636]],[[0,1,2,3,0,4,5,6]],[[-16418,7633,-16390,6933,-14935,6940,-14918,6540,-12467,6560,-12495,6960,-11216,6974,-11278,7473,-9846,7490,-9978,7990,-9234,7999,-9828,8595,-5128,8647,-5167,8663,-1649,8684,-2074,8866,95,8861,2471,8836,5766,8801,13583,8757,13040,8610,-14698,8593,-14322,7944,-15619,7936,-15584,7636,-16418,7633]]],
    ["Vel","Vela",[[46,57,19,0.043],[4,55,25,-0.141],[-34,53,35,-0.067],[-100,25,27,0.901],[-69,-40,39,0.051],[-6,-57,36,0.371],[26,-33,22,1.665],[100,10,18,-0.145]],[[0,1,2,3,4,5,6,7]],[[16634,-5717,16646,-4042,14173,-4029,14177,-3729,12668,-3716,12657,-4341,12104,-4335,12086,-5110,12338,-5113,12332,-5338,12761,-5342,12757,-5492,13338,-5497,13332,-5697,16634,-5717]]],
    ["Vir","Virgo",[[100,-30,40,1.501],[95,-8,36,0.518],[62,3,39,0.026],[38,6,27,0.368],[7,24,44,-0.008],[-10,49,10,-0.235],[-66,26,41,0.511],[-96,25,39,0.385],[15,-49,29,0.934],[23,-15,34,1.571],[-20,2,34,0.114],[-50,-7,42,0.121],[-100,-9,37,-0.005]],[[0,1,2,3,4,5,6,7],[8,9,3],[4,10,11,12]],[[17435,-69,17437,1031,17960,1030,17960,1330,-16594,1332,-16594,1432,-15597,1436,-15594,736,-13222,753,-13215,-47,-13840,-53,-13833,-853,-14459,-857,-14449,-2257,-16583,-2268,-16587,-1168,17910,-1170,17910,-670,17434,-669,17435,-69]]],
    ["Vol","Volans",[[-100,-29,40,0.145],[-31,-46,38,1.132],[5,0,44,-0.113],[96,-5,40,0.76],[100,46,38,1.006]],[[0,1,2,3,4,2,0]],[[9894,-6411,9845,-7010,9777,-7510,11421,-7529,13524,-7550,13609,-6450,10270,-6415,9894,-6411]]],
    ["Vul","Vulpecula",[[100,47,48,-0.058],[55,1,44,1.502],[-28,10,46,-0.047],[-52,-44,47,0.184],[-100,-47,45,1.258]],[[0,1,2,3,4]],[[-7566,2125,-7572,2566,-6984,2573,-6987,2773,-6373,2780,-6375,2930,-4493,2949,-4492,2849,-3738,2855,-3734,2405,-3985,2403,-3981,2003,-4282,2000,-5009,1994,-5010,2094,-5487,2089,-5487,2164,-6114,2158,-6111,1950,-6988,1940,-6990,2131,-7566,2125]]]
  ].map(([id, name, points, lines, regions]) => {
    // Centre and scale the stars and artwork together. Coordinates in the
    // original catalogue and the sky-region boundaries are unchanged.
    const [, , , , , , , , width, height, factor, cx, cy] = figures[id];
    for (const p of points) {
      p[0] = (p[0] - cx) * factor;
      p[1] = (p[1] - cy) * factor;
    }

    // Trace only catalogue links. Long spans need more time, with a small
    // minimum for close pairs so the light doesn't skip over a cluster.
    const links = [];
    const firstTouch = points.map(() => Infinity);
    let weight = 0;
    for (const path of lines) {
      for (let i = 1; i < path.length; i++) {
        const [x,y] = points[path[i-1]];
        const [bx,by] = points[path[i]];
        const dx = bx-x, dy = by-y;
        const span = Math.hypot(dx,dy) + 14;
        links.push({x,y,dx,dy,start:weight,span});
        // A branch can start at a new star or revisit a lit one.
        firstTouch[path[i-1]] = Math.min(firstTouch[path[i-1]], weight);
        weight += span;
        firstTouch[path[i]] = Math.min(firstTouch[path[i]], weight);
      }
    }
    const traceSeconds = Math.min(4.6, 1.9 + .14 * links.length);
    for (const link of links) {
      link.start *= traceSeconds / weight;
      link.span *= traceSeconds / weight;
    }
    const arrivals = firstTouch.map(at => at * traceSeconds / weight);
    return { id, name, points, links, arrivals, traceSeconds, regions, width, height };
  });

  // Treat the hero as a whole-sky map, with north at the top. It does not
  // depend on location, time of day or device orientation. The nearest
  // edge across the right-ascension seam is always less than 180° away.
  function lookupSky(ra, dec) {
    ra *= 100;
    dec *= 100;
    for (const chart of constellations) {
      for (const ring of chart.regions) {
        let inside = chart.id === 'UMi'; // north pole lies in Ursa Minor
        for (let i = 2; i < ring.length; i += 2) {
          const x = (ring[i - 2] - ra + 54000) % 36000 - 18000;
          const dx = (ring[i] - ring[i - 2] + 54000) % 36000 - 18000;
          if ((x > 0) === (x + dx > 0)) continue;
          const crossing = ring[i - 1] - x / dx * (ring[i + 1] - ring[i - 1]);
          if (crossing > dec) inside = !inside;
        }
        if (inside) return chart;
      }
    }
    return constellations.find(chart => chart.id === 'Oct');
  }

  const PATTERN_SECONDS = 12;
  const STAR_RISE = 1.75, STAR_STAGGER = .65;
  const LINK_RISE = .7, SKY_FADE = 1.65;
  const nextPattern = $('#constellation');
  const patternName = $('#pattern-name');
  const between = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const sky = $('#starfield');
  const tilt = -.40;
  let field, center, stars, dust, haloDust, safe, spaces, copyBox;
  let deck = [], current, previousAuto, pending, hover, lastSlot = -1;

  // Fisher–Yates shuffle. Each automatic cycle includes all 88 exactly once.
  function deal() {
    if (!deck.length) {
      deck = constellations.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      // Start the page with a randomly chosen, recognizable figure.
      if (!previousAuto) {
        const i = deck.findIndex(s => ['Cas','Cyg','UMa','Ori','Sco','Leo','Gem','Lyr'].includes(s.id));
        const first = deck.splice(i, 1)[0];
        deck.push(first);
      }
    }
    let slot = deck.length - 1;
    while (slot && (deck[slot] === current?.chart || deck[slot] === previousAuto)) slot--;
    previousAuto = deck.splice(slot, 1)[0];
    return previousAuto;
  }

  function layoutSky(w, h) {
    const portrait = stacked.matches;
    const copy = $('.hero-text');
    const top = copy.offsetTop || h * (portrait ? .14 : .32);
    const bottom = top + (copy.offsetHeight || h * (portrait ? .27 : .36));
    const wrap = $('.hero .wrap').offsetWidth || w * .888;
    const right = (w - wrap) * .5 + (copy.offsetWidth || w * .44);
    copyBox = { left: (w - wrap) * .5, right, top, bottom };
    const inset = Math.max(13, Math.min(w * .028, 28));
    const y0 = (nav.offsetHeight || Math.min(100, Math.max(64, w * .066))) + 6;
    const y1 = ($('.hero-foot').offsetTop || (h - 44 - Math.max(14, h * .038))) - 8;
    safe = { top: y0, bottom: y1, left: inset, right: w - inset };
    // Keep the galaxy framing independent of the chart placement.
    const gap = compact.matches ? 12 : 18;
    if (portrait) {
      const start = bottom + gap;
      const room = Math.max(120,h*.955-start);
      const pocket = Math.min(room*.43,between(room*.25,90,186));
      const radius = Math.min(w*.514,(room-pocket)/2.02);
      center = {
        x: w*.508, y: start + pocket + radius*1.13,
        radius, fade: start+pocket-16
      };
    } else {
      const x = Math.min(w*.737,w*.5+395);
      center = { x, y:h*.51, radius:Math.min(w*.301,h*.49,668),
        fade: Math.min(x-w*.149,Math.max(w*.452,right-4)) };
    }

    // The marked bright disk is elliptical. Let the outside of a chart graze
    // the diffuse rim while keeping the chart centre beyond the full outline.
    const rx = .90*center.radius, ry = .76*center.radius;
    center.guard = {rx, ry};
    const frames = [];
    const floor = h < 500 ? h-10 : h*.93;
    const controls = (w+wrap)/2 - ($('.sky-controls').offsetWidth || 97) - gap;
    function frame(left, top, right, bottom) {
      if (right-left >= 88 && bottom-top >= 62) frames.push({left,top,right,bottom});
    }
    // Above, below and either side of the copy. Only reserve the width of
    // the playback controls on the last row, leaving the other side usable.
    const openings = [
      [inset, y0, w-inset, top-gap],
      [inset, bottom+gap, w-inset, floor],
      [right+gap, y0, w-inset, floor],
      [inset, y0, copyBox.left-gap, floor]
    ];
    for (const [l,t,r,b] of openings) {
      frame(l,t,r,Math.min(b,y1));
      if (b > y1) frame(l,t,Math.min(r,controls),b);
    }

    // Each sampled point on the ellipse defines a safe, outward-facing
    // corner. Intersect these with the openings once per layout. Discard
    // rectangles already contained in a larger one.
    spaces = [];
    function corner(left,top,right,bottom) {
      for (const zone of frames) {
        const l = Math.max(left,zone.left), r = Math.min(right,zone.right);
        const t = Math.max(top,zone.top), b = Math.min(bottom,zone.bottom);
        if (r-l < 88 || b-t < 62) continue;
        if (spaces.some(a => a.left<=l && a.right>=r && a.top<=t && a.bottom>=b)) continue;
        spaces = spaces.filter(a => a.left<l || a.right>r || a.top<t || a.bottom>b);
        spaces.push({left:l,right:r,top:t,bottom:b,zone});
      }
    }
    const rim = .88;
    const {x,y} = center;
    corner(0,0,x-rx*rim,h);
    corner(x+rx*rim,0,w,h);
    corner(0,0,w,y-ry*rim);
    corner(0,y+ry*rim,w,h);
    for (let i=1; i<18; i++) {
      const angle = i*Math.PI/36;
      const dx = rx*rim*Math.cos(angle), dy = ry*rim*Math.sin(angle);
      corner(0,0,x-dx,y-dy);
      corner(x+dx,0,w,y-dy);
      corner(0,y+dy,x-dx,h);
      corner(x+dx,y+dy,w,h);
    }
    const fade = center.fade;
    const shade = portrait
      ? field.c.createLinearGradient(0,fade-20,0,fade+center.radius*.38)
      : field.c.createLinearGradient(fade,0,fade+w*.145,0);
    shade.addColorStop(0,'#020305');
    shade.addColorStop(.26,'#020305cc');
    shade.addColorStop(.72,'#02030528');
    shade.addColorStop(1,'#02030500');
    center.shade = shade;
  }

  function place(chart, x, y, directed) {
    const { w, h } = field;
    const { rx, ry } = center.guard;
    const font = between(w*.0092,11,14);
    const labelWidth = Math.ceil(chart.name.length*font*.79) + 6;
    const target = stacked.matches ? Math.min(.38*w,h*.2,202) : Math.min(w*.17,h*.28,254);
    let best, score = Infinity;
    for (const box of spaces) {
      const width=box.right-box.left, height=box.bottom-box.top;
      const gap = height < 145 ? 7 : 12;
      const caption = gap + Math.ceil(font*1.4) + 5;
      const pad = Math.min(12,height*.082);
      if (width < labelWidth || height < caption + 2*pad) continue;
      const scale = Math.min(target/200,(width-2*pad)/chart.width,
        (height-caption-pad)/chart.height);
      const halfW = Math.max(labelWidth/2,chart.width*scale/2+pad);
      const halfH = chart.height*scale/2;
      const cx = between(x,box.left+halfW,box.right-halfW);
      const cy = between(y,box.top+halfH+pad,box.bottom-halfH-caption);
      const u = (cx-center.x)/rx, v = (cy-center.y)/ry;
      if (u*u+v*v < 1) continue;
      // Prefer the nearest opening, but resist squeezing a tall illustration
      // into a sliver just because the pointer is close to the rim.
      const penalty = (target-200*scale)*(directed ? .32 : .60)
        + Math.max(0,target*.53-200*scale)*2.5
        + Math.max(0,target*.36-240*scale)*(directed ? 6 : 12);
      const distance = Math.hypot(x-cx,y-cy)+penalty;
      if (distance < score) {
        best = {x:cx,y:cy,scale,labelOffset:halfH+gap,zone:box.zone};
        score = distance;
      }
    }
    return best || {x:0,y:0,scale:0,labelOffset:0,zone:null};
  }

  function showChart(chart, position, mode, instant) {
    current = { chart, ...position, age: 0, mode, instant, fade: 0, focus: 0, locked: false };
    patternName.textContent = chart.name;
    selectFigure(chart);
  }

  function autoChart(instant = false) {
    const chart = deal();
    // Aim across the whole sky, including both shoulders on the far side.
    // Choose by region, so denser sampling of the arc cannot bias the shuffle.
    const {w,h} = field;
    const cols = stacked.matches ? 3 : 4;
    const slots = stacked.matches ? cols : cols*2;
    let slot = Math.floor(Math.random() * slots);
    if (slot === lastSlot) slot = (slot+1)%slots;
    lastSlot = slot;
    const px = w*(slot%cols+.17+.66*Math.random())/cols;
    const py = stacked.matches
      ? copyBox.bottom + (center.y-center.guard.ry-copyBox.bottom)*(.27+.36*Math.random())
      : h*((slot<cols ? .13 : .76)+.11*Math.random());
    showChart(chart,place(chart,px,py,false),'auto',instant);
  }

  function chartAt(x, y) {
    const ra = 180 - 360 * clamp(x / field.w);
    const dec = 90 - 180 * clamp((y - safe.top) / Math.max(1, safe.bottom - safe.top));
    return lookupSky(ra, dec);
  }

  // A displayed figure takes precedence over the underlying sky map. Its
  // footprint is fixed, so it cannot follow the pointer and trap exploration.
  function overFigure(x, y) {
    const { chart, scale, labelOffset, locked } = current;
    const dx = Math.abs(x - current.x), dy = y - current.y;
    const margin = locked ? 24 : 14; // Slight hysteresis around the edges.
    const halfW = chart.width * scale * .5, halfH = chart.height * scale * .5;
    const nameW = chart.name.length * between(field.w * .0092, 11, 14) * .39;
    return (dx < halfW + margin && Math.abs(dy) < halfH + margin) ||
      (dx < nameW + margin && dy > halfH && dy < labelOffset + 20 + margin);
  }

  function pointAt(x, y, touch) {
    if (current.mode === 'auto' && overFigure(x, y)) {
      pending = hover = null;
      current.locked = !touch;
      if (touch) {
        // A tap reveals the figure, then lets the usual cycle resume.
        current.age = Math.min(current.age, PATTERN_SECONDS - 3);
        current.focus = 1;
        if (!moving()) drawSky(reduced.matches ? 0 : skyTime, 0);
      }
      return;
    }
    current.locked = false;
    const chart = chartAt(x, y);
    const pos = place(chart, x, y, true);
    if (touch || paused || reduced.matches) {
      pending = hover = null;
      showChart(chart, pos, 'tap', paused || reduced.matches);
      drawSky(reduced.matches ? 0 : skyTime, 0);
      return;
    }
    // Ease short moves within an opening. Fade and reappear for longer jumps
    // so a chord across the galaxy never carries the figure through its core.
    if (hover?.chart === chart && hover.pos.zone === pos.zone &&
        Math.hypot(current.x-pos.x,current.y-pos.y) < center.radius*.27) {
      hover.pos = pos;
      pending = null;
    } else if (pending?.chart === chart && Math.hypot(x - pending.x, y - pending.y) < 7) {
      pending.pos = pos;
    } else {
      // Let the pointer travel freely across the map. Only choose a new
      // constellation once the pointer has settled in a small area.
      pending = { chart, pos, x, y, age: 0 };
    }
  }

  function releaseChart() {
    pending = hover = null;
    if (current) current.locked = false;
    if (current?.mode === 'hover') {
      current.mode = 'tap';
      current.age = Math.min(current.age, PATTERN_SECONDS - 2.5);
    }
  }

  // A brief dwell avoids flickering when crossing multiple small regions.
  function updateChart(dt) {
    if (current.locked) {
      // Hold the completed drawing, without accelerating a trace in progress.
      const rest = between(current.age, current.chart.traceSeconds + LINK_RISE,
        PATTERN_SECONDS - SKY_FADE);
      current.age += between(rest - current.age, -dt * 3, dt);
    } else {
      current.age += dt;
    }
    const lit = current.locked || hover;
    const blend = 1 - Math.exp(-dt * (lit ? 7 : 3));
    current.focus += ((lit ? 1 : 0) - current.focus) * blend;
    if (pending) {
      pending.age += dt;
      if (pending.age >= .135) {
        current.fade = clamp(current.fade + dt / .14);
        if (current.fade === 1) {
          hover = pending;
          pending = null;
          showChart(hover.chart, hover.pos, 'hover', false);
        }
      }
    }
    if (!pending) current.fade = clamp(current.fade - dt / .16);
    if (hover) {
      const pos = hover.pos;
      const follow = 1 - Math.exp(-dt * 17);
      for (const key of ['x','y','scale','labelOffset']) {
        current[key] += (pos[key] - current[key]) * follow;
      }
    } else if (!pending && !current.locked && current.age >= PATTERN_SECONDS) {
      autoChart();
    }
  }

  // Vary the light around each star's catalogue brightness without moving
  // its centre. Different frequencies keep neighbouring stars out of sync.
  function constellationStar(c, x, y, scale, mag, bv, time, opacity, focus, offset) {
    if (opacity <= 0) return;
    const [halo, rim, core] = starlight(bv);
    const light = clamp((66 - mag) / 80);
    const phase = offset * TAU + bv * 4.3;
    const pulse = .72 * Math.sin(time * (.87 + .55 * offset) + phase)
      + .28 * Math.sin(time * (1.76 - .38 * offset) + mag);
    const unit = .64 + .36 * scale;
    const radius = unit * 1.83;
    const extent = unit * (6.45 + focus * 1.15);
    const haze = unit * (15.5 + focus * 4.5);

    // The diffuse halo varies more than the steady core.
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = opacity * clamp(.47 + light * .5 + pulse * .17 + focus * .11);
    const g = c.createRadialGradient(x, y, 0, x, y, haze);
    g.addColorStop(0, halo);
    g.addColorStop(.12, halo + 'f0');
    g.addColorStop(.25, halo + '82');
    g.addColorStop(.49, halo + '2b');
    g.addColorStop(.78, halo + '09');
    g.addColorStop(1, halo + '00');
    c.fillStyle = g;
    c.fillRect(x-haze, y-haze, 2*haze, 2*haze);

    // Soft, tapered four-point diffraction pattern and a round stellar core.
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = opacity * clamp(.64 + .36 * light + pulse * .09);
    c.fillStyle = core;
    c.beginPath();
    c.moveTo(x, y-extent);
    c.bezierCurveTo(x, y-radius*.66, x+radius*.66, y, x+extent, y);
    c.bezierCurveTo(x+radius*.66, y, x, y+radius*.66, x, y+extent);
    c.bezierCurveTo(x, y+radius*.66, x-radius*.66, y, x-extent, y);
    c.bezierCurveTo(x-radius*.66, y, x, y-radius*.66, x, y-extent);
    c.fill();
    point(c, x, y, radius, rim);
    point(c, x, y, radius * .72, core);
  }


  function drawStarLinks(c, chart, scale, k, elapsed, alpha, focus) {
    if (elapsed <= 0 || !alpha) return;
    c.lineCap = 'round';
    function stroke(haze, core) {
      c.lineWidth = 2.6 + k;
      c.globalAlpha = alpha * .16;
      c.strokeStyle = haze;
      c.stroke();
      c.lineWidth = .7 + .55 * k + .1 * focus;
      c.globalAlpha = alpha * (.91 + .09 * focus);
      c.strokeStyle = core;
      c.stroke();
    }
    // Batch the settled lines. Only the links crossed by the advancing
    // light need gradients, even when it passes several close stars.
    let settled = 0;
    c.beginPath();
    for (const link of chart.links) {
      if (elapsed < link.start + link.span + LINK_RISE) break;
      c.moveTo(link.x * scale, link.y * scale);
      c.lineTo((link.x + link.dx) * scale, (link.y + link.dy) * scale);
      settled++;
    }
    if (settled) stroke('#509fff', '#c5eaff');
    for (let i = settled; i < chart.links.length; i++) {
      const {x,y,dx,dy,start,span} = chart.links[i];
      const time = elapsed - start;
      if (time <= 0) break;
      const ax = x * scale, ay = y * scale;
      const bx = (x + dx) * scale, by = (y + dy) * scale;
      const haze = c.createLinearGradient(ax, ay, bx, by);
      const core = c.createLinearGradient(ax, ay, bx, by);
      // Each point along a line brightens over the same interval. Preserve
      // the easing into the next star without a flashing dot at the tip.
      function stop(u) {
        const f = .6 * u + .4 * smooth(u);
        const light = smooth(clamp((time - u * span) / LINK_RISE));
        haze.addColorStop(f, 'rgba(80,159,255,' + light + ')');
        core.addColorStop(f, 'rgba(197,234,255,' + light + ')');
      }
      stop(0);
      for (let j = 4; j >= 0; j--) {
        const u = (time - LINK_RISE * j / 4) / span;
        if (u > 0 && u < 1) stop(u);
      }
      stop(1);
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      stroke(haze, core);
    }
  }

  function drawConstellation(c, t, dt) {
    updateChart(dt);
    const { chart, x, y, age, mode, instant, scale, labelOffset, fade, focus } = current;
    const zone = current.zone;
    if (!zone) {
      patternName.style.opacity = 0;
      return;
    }
    // The trace and stars share one clock, including on hover and pause.
    const finish = chart.traceSeconds + LINK_RISE;
    const elapsed = instant ? finish : age;
    const exit = hover ? 1 : clamp((PATTERN_SECONDS - age) / SKY_FADE);
    const opacity = smooth(Math.min(exit, 1 - fade));
    const captionStart = mode === 'auto' ? finish - 1.15 : .45;
    patternName.style.transform = 'translate(' + Math.round(x) + 'px,' +
      Math.round(y + labelOffset) + 'px) translateX(-50%)';
    patternName.style.opacity = opacity * smooth(clamp((elapsed - captionStart) / 1.15));
    const tone = Math.round(44 * focus);
    patternName.style.color = 'rgb(' + (211 + tone) + ',' + (242 + Math.round(tone * .29)) + ',255)';
    if (opacity <= 0) return;

    // Keep every pixel of the drawing, including the faint illustration and
    // light from bright stars, in the same safe space as its HTML label.
    c.save();
    c.beginPath();
    c.rect(zone.left,zone.top,zone.right-zone.left,zone.bottom-zone.top);
    c.clip();
    c.translate(x,y);
    const k = Math.min(1, .46 + scale * .56);
    // A paused or reduced-motion chart is shown fully resolved.
    const reveal = smooth(clamp((elapsed - .25) / chart.traceSeconds));
    drawFigure(c, chart, scale, opacity * reveal * (1 + .33 * focus));
    const lineLight = smooth(clamp(elapsed / STAR_RISE));
    drawStarLinks(c, chart, scale, k, elapsed, opacity * lineLight, focus);
    chart.points.forEach(([px, py, mag, bv], i) => {
      // A faint hint of the whole pattern emerges with the first line.
      // Each star brightens ahead of the trace and settles with its link.
      const offset = (i * .618034 + .07) % 1;
      const glimmer = smooth(clamp((elapsed - offset * STAR_STAGGER) / STAR_RISE));
      const start = Math.max(0, chart.arrivals[i] + LINK_RISE - STAR_RISE);
      const rise = .18 * glimmer + .82 * smooth(clamp((elapsed - start) / STAR_RISE));
      constellationStar(c, px * scale, py * scale, k, mag, bv, t, opacity * rise, focus, offset);
    });
    c.restore();
  }


  // Spiral galaxy, seen slightly off the pole. Distances are normalized disk
  // radii, time is illustrative. The density pattern turns independently of
  // stellar orbits. Adapted from the morphology of Hubble images of M74/M101.
  const extent = 1.15;
  const SPIN = -.017; // slow, trailing spiral pattern, radians / animation s
  const orbits = document.createElement('canvas');
  const painter = orbits.getContext('2d');
  let radiance, census, lightField, pointFrame, requested = false;
  let exposureStart = 0;
  const sparks = new Float32Array(Math.ceil(Math.max(ORBIT_COUNT,ORBIT_COUNT_MOBILE)/101)*4);
  let sparkCount = 0;

  // These describe the same asymmetric ridges used in the emission model.
  function armAngle(r, arm) {
    const p = 3.13 * Math.log((.115 + r) / .8) + .01
      + .125 * Math.sin(r * 11.2) + .043 * Math.sin(r * 25 + 1.3) + arm * Math.PI;
    return p + .11 * Math.sin(p * 2.5 + 1.2) + .16 * Math.sin(p + .6)
      + .033 * Math.cos(24*r + 3*arm) + .151 * Math.cos(7*r + 3*arm);
  }
  function armRadius(r, a) {
    return r * (1 + .045 * Math.cos(3*a + 6*r) + .022 * Math.sin(5*a - 3*r) + .035 * Math.cos(2*a - 5.9*r));
  }
  function diskPose(t) {
    const { x, y, radius } = center;
    const pitch = .578 + .046 * Math.sin(t * .095);
    return {
      x: x + radius * .023 * Math.sin(t * .14),
      y: y + radius * .019 * Math.sin(t * .19),
      angle: t * SPIN + .060, t,
      tilt: tilt + .036 * Math.sin(t * .092),
      squash: Math.cos(pitch), depth: Math.sin(pitch)
    };
  }

  function buildGalaxy() {
    // The baked diffuse layer contains unresolved associations, ionized gas
    // and absorbing dust. High-contrast filaments are sampled by the orbits.
    if (!requested) {
      requested = true;
      readImage('spiral', image => {
        radiance = image;
        exposureStart = moving() ? skyTime * SKY_SPEED : -1;
        lightField = pixels(image, 384, 384)?.data;
        if (!moving() && current) drawSky(reduced.matches ? 0 : skyTime, 0);
      });
    }
    const phone = compact.matches;
    const n = Math.round(between(center.radius * 2 * extent * Math.min(devicePixelRatio || 1, 1.65),
      phone ? 350 : 600, phone ? 820 : 1350));
    if (n !== orbits.width || !pointFrame) {
      orbits.width = orbits.height = n;
      pointFrame = painter.createImageData(n,n);
    }
    const total = phone ? ORBIT_COUNT_MOBILE : ORBIT_COUNT;
    if (census?.length === total * 10) return;
    const rng = generator(47917);
    const normal = () => rng() + rng() + rng() - 1.5;
    const data = census = new Float32Array(total * 10);
    for (let i=0, j=0; i<total; i++) {
      // A thick, warm bulge inside a thin disk. Circular speed rises in the
      // core and flattens farther out; consequently inner orbits turn faster.
      const inner = i % 10 === 0;
      const radius = inner ? .25 * rng() ** .75 : .04 + 1.03 * rng() ** .83;
      const phase = rng() * TAU, z = normal() * (inner ? .11 : .021);
      const omega = -.031 / Math.hypot(radius, .125);
      const cool = inner || rng() > smooth(clamp((radius - .07) * 4.5)) * .86;
      const power = (.11 + rng() ** 4 + .84 * rng() ** 22) *
        smooth(clamp((1.08-radius) / .29)) * (inner ? .59 : 1);
      data[j++] = radius;
      data[j++] = phase;
      data[j++] = omega;
      data[j++] = z;
      data[j++] = rng() * TAU;
      data[j++] = (.003 + .014 * rng()) * Math.min(1,radius*9);
      data[j++] = power;
      data[j++] = cool ? 1.05 : .63 + rng() * .28;
      data[j++] = cool ? .83 : .93;
      data[j++] = cool ? .62 : 1.20;
    }
  }

  // Project actual positions in three dimensions into a light buffer.
  // Linear splats let a star cross a pixel boundary without popping.
  function orbitStars(pose) {
    const buf = pointFrame.data, n = orbits.width;
    const data = census, t = pose.t, k = n/(2*extent);
    const co = Math.cos(pose.angle), si = Math.sin(pose.angle);
    const total = data.length, sample = 192/extent;
    const bright = Math.min(1.14,n / (compact.matches ? 580 : 1020));
    sparkCount = 0;
    buf.fill(0);
    function add(i, w, red, green, blue) {
      buf[i] += w*red;
      buf[i+1] += w*green;
      buf[i+2] += w*blue;
      buf[i+3] = 255;
    }
    for (let j = 0; j < total; j += 10) {
      const theta = data[j+1] + t*data[j+2];
      const epicycle = theta*1.41 + data[j+4];
      const r = data[j] + data[j+5] * Math.cos(epicycle);
      const x = Math.cos(theta)*r, y = Math.sin(theta)*r;
      const z = data[j+3] * Math.sin(data[j+4] + 1.87*t*data[j+2]);
      const u = n*.5 + k*x, v = n*.5 + k*(y*pose.squash + z*pose.depth);
      const ix = u|0, iy = v|0;
      if (ix < 0 || iy < 0 || ix >= n-1 || iy >= n-1) continue;
      // Sample in the rotating pattern's frame. Which stars are visible
      // through a lane changes as they move relative to its dust.
      const a = 192 + (co*x + si*y)*sample;
      const b = 192 + (co*y - si*x)*sample;
      let intensity = .78;
      if (lightField) {
        const p = ((b|0)*384+(a|0))*4+1, f = a-(a|0), g = b-(b|0);
        const l = (lightField[p]*(1-f)+lightField[p+4]*f)*(1-g)
          + (lightField[p+1536]*(1-f)+lightField[p+1540]*f)*g;
        intensity = .16 + Math.min(1.26,l*.012);
      }
      // Keep a sparse set of high-luminosity members optically resolved.
      if (j%1010 === 0 && data[j] > .17 && data[j] < 1.01) {
        sparks[sparkCount++] = x;
        sparks[sparkCount++] = y*pose.squash + z*pose.depth;
        sparks[sparkCount++] = Math.min(1,intensity*.80) * (.84+.16*Math.sin(t*1.62 + data[j+4]));
        sparks[sparkCount++] = data[j+9];
      }
      const power = bright * data[j+6] * intensity * 219;
      if (power < 2) continue;
      const red = power*data[j+7], green = power*data[j+8], blue = power*data[j+9];
      const i = 4*(iy*n+ix), f = u-ix, g = v-iy;
      add(i,(1-f)*(1-g),red,green,blue);
      add(i+4,f*(1-g),red,green,blue);
      add(i+4*n,(1-f)*g,red,green,blue);
      add(i+4*n+4,f*g,red,green,blue);
    }
    painter.putImageData(pointFrame,0,0);
  }
  function drawGalaxy(c, pose) {
    const {x,y,tilt,angle,squash} = pose, R = center.radius, side = R*extent;
    orbitStars(pose);
    c.save();
    c.fillStyle = '#020305';
    c.fillRect(0,0,field.w,field.h);
    c.translate(x,y);
    c.rotate(tilt);
    c.globalCompositeOperation = 'lighter';
    c.save();
    c.scale(1,squash);
    c.rotate(angle);
    if (radiance) {
      if (!moving()) exposureStart = -1;
      const exposure = .32 + .68 * smooth(clamp((pose.t-exposureStart)*3.5));
      c.globalAlpha = .89 * exposure;
      c.drawImage(radiance,-side,-side,side*2,side*2);
    } else {
      glow(c,0,0,R*.96,'#477dde',.24);
      glow(c,0,0,R*.39,'#ffd19a',.61);
    }
    c.restore();
    c.drawImage(orbits,-side,-side,side*2,side*2);
    // Diffraction spikes keep a fixed orientation on the sky.
    const small = compact.matches ? .72 : 1;
    c.save();
    c.rotate(-tilt);
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    for (let i=0;i<sparkCount;i+=4) {
      const x = (cos*sparks[i] - sin*sparks[i+1])*R;
      const y = (sin*sparks[i] + cos*sparks[i+1])*R;
      const m = sparks[i+2], cool = sparks[i+3] < 1;
      const color = cool ? '#ffddbf' : '#99dcff';
      const size = small*(.53 + .79*m);
      c.globalAlpha = m;
      glow(c,x,y,7*size,color,.64*smooth(clamp((m-.13)*3)));
      if (i%32 === 0) glint(c,x,y,size*1.24,color);
      else point(c,x,y,size*.84,'#ecf8ff');
    }
    c.restore();
    glow(c,0,0,R*.095,'#ffd595',.28);
    glow(c,0,0,R*.024,'#fff7db',.37);
    c.restore();
    c.fillStyle = center.shade;
    c.fillRect(0,0,field.w,field.h);
  }

  // Both galaxies use the same slow drift, with a separate phase for each grain.
  function spiralDust(random, arms) {
    const span = () => random() + random() + random() - 1.5;
    return Array.from({ length: compact.matches ? 590 : 1560 }, (_, i) => ({
      arm: i%arms, phase: random(), rate: .004 + random()*.006,
      scatter: span() * (i%5 ? .23 : .65), z: span()*.035,
      light: .18 + random()*.54, size: .46+random()**3*1.1,
      tint: starColors[Math.floor(random() * 6)], key: i%41 === 0
    }));
  }

  function makeSky() {
    field = fit(sky);
    const { w, h } = field;
    layoutSky(w, h);
    buildGalaxy();
    if (!current) autoChart(!moving());
    else {
      releaseChart();
      Object.assign(current, place(current.chart, current.x, current.y, false));
    }
    const random = generator(791);
    const total = compact.matches ? STARS_MOBILE : STARS_DESKTOP;
    stars = Array.from({ length: total }, () => {
      const depth = random();
      return {
        x: random() * w, y: random() * h, depth,
        phase: random() * TAU, r: .34 + depth ** 4 * 1.24,
        color: starColors[Math.floor(random() ** 2 * starColors.length)]
      };
    });

    dust = spiralDust(random, 2);
    // The quieter second population leaves the inner disk in two wide fans.
    // Keep the long, left-facing fan visible even behind the wordmark.
    const countWide = compact.matches ? 114 : 326;
    haloDust = Array.from({ length: countWide }, (_, i) => {
      const side = i % 3 === 0 ? 1 : -1;
      const reach = (side < 0 ? center.x : w - center.x) + .28 * center.radius;
      const v = (random() * 2 - 1) * 1.08;
      const speed = center.radius * (.010 + .014 * random());
      return {
        dx: side * Math.cos(v), dy: Math.sin(v) * .86 - side * .10,
        reach, rate: speed / reach, offset: (i + random()) / countWide,
        start: (.035 + .28 * random()) * center.radius,
        lift: (random() - .5) * center.radius * .21,
        bend: (random() - .5) * .24, size: .55 + 1.28 * random() ** 1.7,
        brightness: .38 + .43 * random(), color: starColors[i % 7]
      };
    });
    // A few long paths continue from the disk into the distant sky. Aim at
    // staggered heights along the outer edge so they do not bunch at mid-height.
    const extra = compact.matches ? 20 : 56;
    for (let i=0; i<extra; i++) {
      const side = i%4 === 0 ? 1 : -1;
      const width = side < 0 ? center.x : w-center.x;
      const dy = h*((i+random())/extra*1.10-.05)-center.y;
      const length = Math.hypot(width,dy);
      const start = center.radius*(.31+.29*random());
      const reach = Math.max(.45*center.radius, length*1.12-start);
      const curve = (random()-.5)*.24;
      haloDust.push({
        dx: side*width/length, dy: dy/length-curve, bend: curve,
        lift: (random()-.5)*center.radius*.11, start, reach,
        rate: center.radius*(.010+.014*random())/reach, offset: random(),
        size: .74+random()**1.5, brightness: .38+.34*random(), color: starColors[i%6]
      });
    }
  }

  function copyLight(x, y) {
    const b = copyBox;
    const distance = Math.max(b.left - x, x - b.right, b.top - y, y - b.bottom);
    return .31 + .69 * smooth(clamp(distance / 90));
  }

  function drawHaloDust(c, t, pose) {
    const { w, h } = field;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const g of haloDust) {
      const age = (g.offset + t * g.rate) % 1;
      const r = g.start + g.reach * age;
      const x = pose.x + g.dx * r;
      const y = pose.y + g.lift + (g.dy + g.bend * age) * r;
      if (x < -8 || x > w + 8 || y < -8 || y > h + 8) continue;
      const fade = smooth(clamp(age * 7)) * smooth(clamp((1 - age) * 5));
      c.globalAlpha = fade * g.brightness * (.24 + .76 * copyLight(x, y));
      const size = g.size * (compact.matches ? .77 : 1);
      if (size > 1.52) glow(c, x, y, size * 4.2, g.color, .44);
      point(c, x, y, size * .63, g.color);
    }
    c.restore();
  }

  function drawDust(c, t, pose) {
    const {w,h} = field, R = center.radius;
    const cos = Math.cos(pose.tilt), sin = Math.sin(pose.tilt);
    const factor = compact.matches ? .78 : 1;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const g of dust) {
      const age = (g.phase + t*g.rate) % 1;
      const r = .055 + 1.11*age;
      const a = armAngle(r,g.arm)+g.scatter;
      const distance = armRadius(r,a);
      const dx = Math.cos(a+pose.angle)*distance;
      const dy = Math.sin(a+pose.angle)*distance*pose.squash + g.z*pose.depth;
      const x = pose.x + R*(cos*dx-sin*dy);
      const y = pose.y + R*(sin*dx+cos*dy);
      if (x < -6 || x > w+6 || y < -6 || y > h+6) continue;
      const fade = smooth(clamp(age*6))*smooth(clamp((1-age)*3.3));
      const color = r < .18 ? '#ffe1af' : g.tint;
      const size = factor*g.size;
      c.globalAlpha = fade*copyLight(x,y)*g.light;
      if (g.key || size > 1.38) glow(c,x,y,size*5,color,.46);
      point(c,x,y,size*.67,color);
    }
    c.restore();
  }

  let pointerActive = false;
  // Hover to explore. Touch taps select a chart for one normal cycle,
  // while a drag still scrolls the page. Links keep their usual behavior.
  function locate(e) {
    const box = sky.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }
  function leaveSky() {
    pointerActive = false;
    releaseChart();
  }
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !moving()) return;
    if (e.target.closest('a, button')) { leaveSky(); return; }
    const { x, y } = locate(e);
    pointerActive = true;
    pointAt(x, y, false);
  }, { passive: true });
  hero.addEventListener('pointerleave', leaveSky);
  hero.addEventListener('pointercancel', leaveSky);
  hero.addEventListener('click', e => {
    if (e.target.closest('a, button') || e.defaultPrevented) return;
    const { x, y } = locate(e);
    if (e.pointerType === 'touch' || !pointerActive || !moving()) pointAt(x, y, true);
  });

  function drawSky(t, dt) {
    const { c, w, h } = field;
    c.clearRect(0, 0, w, h);
    const travel = t * SKY_SPEED;
    const pose = diskPose(travel);
    drawGalaxy(c, pose);
    drawDust(c, travel, pose);
    drawHaloDust(c, travel, pose);

    // Fixed background stars only twinkle, giving the flowing dust a reference.
    for (const s of stars) {
      const blink = .72 + .28 * Math.sin(travel * (.6 + s.depth * 1.65) + s.phase);
      const { x, y, r, color } = s;
      c.globalAlpha = (.32 + .65 * s.depth) * blink * copyLight(x, y);
      if (s.depth > .977) {
        const bright = s.depth > .993;
        if (bright) glow(c,x,y,r*10,color,.46);
        glint(c,x,y,r * ((bright ? 1.36 : 1) + .28 * blink),color);
      }
      else if (r < .96) {
        c.fillStyle = color;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      } else {
        if (s.depth > .92) glow(c, x, y, r * 6, color, .44);
        point(c, x, y, r, color);
      }
    }
    c.globalAlpha = 1;
    drawConstellation(c, t, dt);
  }

  // Research artwork. All four diagrams share a 260 × 170 coordinate space.
  // Artwork is illustrative. Cache textures only when a card first appears.
  function layer(width = 260, height = 170, density = 2) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    const c = canvas.getContext('2d');
    c.scale(density, density);
    return c;
  }

  // If an image finishes loading while animation is off, update once.
  function refreshStill() {
    if (moving()) return;
    for (const card of cards) {
      if (active(card) && card.view) drawCard(card);
    }
  }

  function lazyScene(build) {
    let draw;
    return (c, t) => {
      if (!draw) draw = build();
      draw(c, t);
    };
  }

  // The distant side of the disk bends above the shadow. Narrow images
  // of that same material curl beneath it at a smaller apparent radius.
  function makeAccretion() {
    const orbitSpeed = 0.3; // 1 = original speed. Only affects the black hole in card 01.
    const rng = generator(3504);
    const sky = layer(260, 170, 2.5);
    const { cos, sin, sqrt } = Math;
    const heat = ['#1056b6', '#248cef', '#3fb9f2', '#91ddff', '#d6f6ff'];
    sky.translate(130, 85);
    sky.rotate(-.21);
    glow(sky, 0, -3, 106, '#0a3883', .52);
    for (let i = 0; i < 440; i++) {
      const x = rng() * 232 - 116, y = rng() * 128 - 64;
      sky.globalAlpha = rng() * .64 * clamp((115 - Math.abs(x)) / 30);
      point(sky, x, y, (.14 + rng() ** 4 * .7) * clamp((Math.hypot(x,y)-35)/18), i % 3 ? '#acd9ff' : '#ffa293');
    }
    sky.globalAlpha = 1;
    sky.globalCompositeOperation = 'lighter';
    sky.save();
    // A thin red haze stays near the outer edge, away from the blue ring.
    const haze = generator(512);
    for (let i = 0; i < 2200; i++) {
      const a = TAU * haze(), r = 78 + haze() * 42;
      const x = r * cos(a), y = r * sin(a) * .29 + sin(x * .09) * 3;
      const w = clamp((Math.abs(x)-42) / 48) * clamp((126 - r) / 27);
      const dy = (haze() + haze() - 1) * 18;
      if (i % 6 === 0) glow(sky, x, y + dy, haze() * 16 + 5, '#bd3444', w * .14);
      sky.globalAlpha = w * haze() * .6;
      point(sky, x, y + dy, .17 + haze() ** 4 * .73, '#fa6160');
      sky.globalAlpha = 1;
    }
    sky.scale(1, .26);
    glow(sky, -32, 0, 96, '#176dcd', .8);
    glow(sky, 43, 0, 80, '#235eaf', .56);
    sky.restore();

    sky.globalCompositeOperation = 'source-over';
    // Faint background stars stretch into tangential arcs near the shadow.
    // Bake them into the static layer, leaving the plasma clock unchanged.
    const lens = generator(746);
    for (let k=0; k<100; k++) {
      const u = lens(), radius = 30.5 + u*u*18, a = TAU*lens();
      sky.lineWidth = .18 + .47*lens();
      sky.strokeStyle = k % 4 ? '#80c9ff' : '#e8f4ff';
      sky.globalAlpha = (.08 + lens()*.45)*(1-u*.85);
      sky.beginPath();
      sky.arc(0,0,radius,a,a+.012+.21*lens()**2*(1-u));
      sky.stroke();
    }
    sky.globalAlpha = 1;
    const shadow = sky.createRadialGradient(0,0,19,0,0,30);
    shadow.addColorStop(0,'#000105');
    shadow.addColorStop(.72,'#020617');
    shadow.addColorStop(1,'#122c55');
    point(sky, 0, 0, 29.5, shadow);
    sky.globalCompositeOperation = 'lighter';

    // Project a ring at radius r. Its leading edge passes in front of the shadow.
    function orbit(a, r, echo) {
      const x = cos(a) * r, y = sin(a);
      if (y >= 0) return [x, y * (.23 * r - 4.2)];
      const apparent = echo ? 29 + .076 * (r - 37) : 31.5 + .26 * (r - 37);
      const bend = apparent * apparent - x * x;
      // Ease through both tangent points instead of stepping between layers.
      const lift = sqrt((bend + sqrt(bend * bend + 9000)) / 2) * clamp(-y * 8);
      const arc = sqrt(lift * lift + (r * .17 * y) ** 2);
      return [x, echo ? arc * .96 : -arc];
    }

    // Static sub-pixel threads give the orbiting knots a deep, textured backdrop.
    for (let n = 0; n < 380; n++) {
      const r = 37 + rng() ** 1.32 * 85;
      const echo = n % 4 === 0;
      const density = (.25 + .75 * rng() ** 2) * clamp((125 - r) / 53);
      const start = rng() * TAU;
      const thickness = .11 + .43 * rng() ** 3;
      const color = heat[Math.floor(rng() ** 1.5 * 5)];
      sky.strokeStyle = r > 95 && n % 3 === 0 ? '#df5059' : color;
      sky.lineWidth = thickness;
      for (let k = 0; k < 36; k++) {
        const a = start + k * TAU / 36;
        sky.globalAlpha = density * (.095 + .3 * rng()) * (1 - .43 * cos(a))
          * (echo ? .53 : 1);
        sky.beginPath();
        for (let j = 0; j <= 5; j++) {
          const p = a + j * TAU / 180;
          const [x, y] = orbit(p, r + sin(3 * p + n) * 1.8, echo);
          const dy = .44 * sin(4 * p + n) + .22 * sin(12 * p + r);
          if (j) sky.lineTo(x, y + dy);
          else sky.moveTo(x, y + dy);
        }
        sky.stroke();
      }
    }

    // Bright photon ring and wispy, asymmetric corona.
    for (let i = 0; i < 17500; i++) {
      const r = 37 + rng() ** 1.25 * 85;
      const a = rng() * TAU;
      const [x, y] = orbit(a, r, i % 6 === 0);
      const d = (rng() + rng() + rng() - 1.5) * (i % 3 ? 5 : 14);
      const hot = clamp((123 - r) / 63);
      sky.globalAlpha = (.13 + .46 * rng()) * hot * (1 - .44 * cos(a));
      const tint = heat[Math.floor(rng() * 5)];
      sky.fillStyle = Math.abs(x) > 85 && i % 3 === 0 ? '#ff656a' : tint;
      const dot = .27 + rng() ** 4 * .82;
      sky.fillRect(x, y + d, dot, dot);
      if (i % 18 === 0) glow(sky, x, y + d, 8, '#247cd9', .19);
    }
    sky.globalAlpha = 1;
    const edge = sky.createLinearGradient(-29,-6,29,6);
    edge.addColorStop(0,'#d2f8ff');
    edge.addColorStop(.45,'#79dfff');
    edge.addColorStop(1,'#3a8fda');
    for (const [w, power] of [[9,.035], [4,.09], [1.65,.21], [.61,.91]]) {
      sky.globalAlpha = power;
      sky.strokeStyle = edge;
      sky.lineWidth = w;
      sky.beginPath();
      sky.arc(0, 0, 29.5, 0, TAU);
      sky.stroke();
    }

    const sparks = Array.from({length: 1710}, (_, i) => {
      const r = 37 + rng() ** 1.12 * 79;
      return {
        r, phase: rng() * TAU, echo: i % 5 === 0,
        drift: (rng() - rng()) * 5, size: .28 + .98 * rng() ** 3,
        turns: r < 52 ? 3 : r < 74 ? 2 : 1,
        color: heat[1 + Math.floor(rng() * 4)]
      };
    });
    return function draw(c, t) {
      c.drawImage(sky.canvas, -130, -85, 260, 170);
      c.rotate(-.21);
      c.globalCompositeOperation = 'lighter';
      const clock = t * orbitSpeed * TAU / 8;
      // Several packets of hot plasma follow the bending light paths at
      // different orbital rates. Each packet stretches into cooler filaments.
      for (let j = 0; j < 5; j++) {
        const r = 45 + j * 12;
        const a = j * 3.87 + .69 - clock * (j === 0 ? 2 : 1);
        const [x, y] = orbit(a, r, false);
        const [x1, y1] = orbit(a + .055, r, false);
        const [x2, y2] = orbit(a - .055, r, false);
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(y1-y2, x1-x2));
        c.scale(1, .57);
        c.globalAlpha = .78 - .2 * cos(a);
        glow(c, 0, 0, 33, '#1976ef', .92);
        glow(c, 0, 0, 17, '#4fceff', .84);
        c.restore();
        for (let k=0; k<9; k++) {
          c.globalAlpha = .33 + .25*cos(3*k + clock);
          c.lineWidth = .36 + .24*(k%3);
          c.strokeStyle = k % 2 ? '#58c4ff' : '#b4edff';
          c.beginPath();
          for (let n=0; n<26; n++) {
            const [px, py] = orbit(a+(n-5)*.024+k*.013, r+(k-4)*1.38+n*.16, false);
            if (n===0) c.moveTo(px,py);
            else c.lineTo(px,py);
          }
          c.stroke();
        }
      }
      for (const s of sparks) {
        const a = s.phase - s.turns * clock;
        const [x, y] = orbit(a, s.r, s.echo);
        const hot = clamp((119 - s.r) / 50) * (.68 + .32 * sin(4*s.phase + s.r*.06));
        c.globalAlpha = hot * (.66 - .33 * cos(a));
        c.fillStyle = s.color;
        c.fillRect(x, y + s.drift, s.size, s.size);
      }
      for (let i = 0; i < 27; i++) {
        const r = 43 + (i * 17) % 59;
        const a = 2.4 * i - clock * (r < 68 ? 2 : 1);
        const [x, y] = orbit(a, r, false);
        c.globalAlpha = .56 - .30 * cos(a);
        // A bright knot shears into a trail as it travels along the projected orbit.
        c.strokeStyle = i % 3 ? '#3ab1fe' : '#97e6ff';
        c.lineWidth = i % 3 ? .53 : .87;
        c.beginPath();
        c.moveTo(x, y);
        for (let k=1; k<=8; k++) {
          const [px, py] = orbit(a + k * .031, r + k * .12, false);
          c.lineTo(px, py);
        }
        c.stroke();
        glow(c, x, y, 8 + i % 8, '#4fbfff', .94);
        glow(c, x, y, 4, '#d1fbff');
      }
    };
  }

  // Geospatial illustration. One nadir-pointing Earth observer, enlarged
  // for readability. The orbit, instrument footprint and time are schematic.
  function earthObserver(R, tilt, pitch, rotationPeriod, groundInk) {
    const {cos,sin,sqrt} = Math;
    const a = -.421, k = .365, d = sqrt(1-k*k);
    const A = [cos(a),sin(a),0], B = [-k*sin(a),k*cos(a),d];
    const N = [d*sin(a),-d*cos(a),k];
    const orbit = 102, period = 18;
    const mul = (v,s) => [v[0]*s,v[1]*s,v[2]*s];
    const sum = (v,w) => [v[0]+w[0],v[1]+w[1],v[2]+w[2]];
    const unit = v => mul(v,1/Math.hypot(...v));
    const mix = (v,s,w,t) => sum(mul(v,s),mul(w,t));
    function line(c,p,q,color,width) {
      c.beginPath();
      c.moveTo(p[0],p[1]); c.lineTo(q[0],q[1]);
      c.lineWidth = width; c.strokeStyle = color; c.stroke();
    }
    function face(c,points,fill,edge,width=.25) {
      c.beginPath();
      points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
      c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
    }
    function gradient(c,p,q,colors) {
      const g = c.createLinearGradient(p[0],p[1],q[0],q[1]);
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    // Emitters live in the orbital frame, so the glow, trailing points
    // and satellite all pass behind the planet on the same half of the orbit.
    const rand = generator(4187);
    const photons = Array.from({length: 196}, (_, i) => ({
      wake: i < 68, angle: TAU*rand(), age: rand(), cycles: 6+Math.floor(rand()*6),
      drift: .23+rand()*.64, radial: (rand()-.46)*18, lift: (rand()-.5)*24,
      radius: .23+.55*rand()**2, strength: .38+.60*rand()
    }));
    function path(c,front,phase) {
      c.save();
      c.rotate(a);
      c.globalCompositeOperation = 'lighter';
      // A fine core and several progressively softer layers. The far arc
      // recedes into the dark while the near one crosses the cloud deck.
      const y0 = orbit*k;
      const ink = c.createLinearGradient(0,-y0,0,y0);
      ink.addColorStop(0,'#3283df60');
      ink.addColorStop(.5,'#4ccaffb8');
      ink.addColorStop(1,'#83ddffff');
      c.beginPath();
      c.ellipse(0,0,orbit,y0,0,front ? 0 : Math.PI,front ? Math.PI : TAU);
      c.strokeStyle = ink;
      for (const [width,power] of [[9,.035],[5,.075],[2.4,.16],[1.25,.22],[.55,.83]]) {
        c.globalAlpha = power;
        c.lineWidth = width;
        c.stroke();
      }
      // Curved pulses travel twice as fast as the observer. Draw each
      // half separately to keep the light on the correct side of the Earth.
      c.save();
      c.beginPath();
      c.rect(-118,front?0:-80,236,80);
      c.clip();
      function pulse(q, arc, strength) {
        const x = orbit*cos(q), y = y0*sin(q);
        const tint = c.createLinearGradient(orbit*cos(q-arc),y0*sin(q-arc),x,y);
        tint.addColorStop(0,'#148bff00');
        tint.addColorStop(.58,'#1cbaff70');
        tint.addColorStop(.91,'#59dcffe0');
        tint.addColorStop(1,'#e0ffff');
        c.strokeStyle=tint;
        c.beginPath();
        c.ellipse(0,0,orbit,y0,0,q-arc,q);
        for (const [w,p] of [[6,.09],[2.5,.29],[.93,.89]]) {
          c.globalAlpha=p*strength;
          c.lineWidth=w;
          c.stroke();
        }
        c.globalAlpha=strength;
        glow(c,x,y,10,'#138cff',.73);
        glow(c,x,y,4.8,'#59ddff',.93);
        point(c,x,y,.98,'#dfffff');
      }
      for(let i=0;i<3;i++) {
        const q=2*phase+.86+i*TAU/3;
        pulse(q,.48,.71+.24*sin(q));
      }
      pulse(phase,.74,.92);
      c.restore();
      for (const p of photons) {
        const age = (p.age+phase*p.cycles/TAU)%1;
        const q = phase + (p.wake ? -p.drift*age : p.angle+.23*age);
        const u = cos(q), v = sin(q);
        const rise = age*age*(p.wake ? 1.25 : .89);
        const r = orbit + p.radial*rise;
        const z = p.lift*rise;
        if ((r*d*v+k*z >= 0) !== front) continue;
        const x = r*u, y = r*k*v-d*z;
        c.globalAlpha = p.strength*sin(Math.PI*age)*(.78+.20*v);
        if(p.radius>.5) glow(c,x,y,p.radius*4.8,'#26baff',.65);
        point(c,x,y,p.radius,p.wake ? '#b4f8ff' : '#6fdfff');
      }
      c.restore();
    }

    // A pushbroom imager reads across the track. Successive lines make a
    // strip on the rotating surface. The detector angles stay fixed in orbit.
    const columns = 8, rowTime = .15, rowCount = 13;
    const detectors = Array.from({length: columns+1}, (_,i) => {
      const angle = .245 * (2*i/columns-1);
      return [R*cos(angle),R*sin(angle)];
    });
    const earthAxis = [sin(tilt)*cos(pitch),cos(tilt)*cos(pitch),-sin(pitch)];
    function rotateGround(v,angle) {
      const [x,y,z] = earthAxis;
      const s = sin(angle), f = cos(angle), dot = x*v[0]+y*v[1]+z*v[2];
      return [
        v[0]*f + (y*v[2]-z*v[1])*s + x*dot*(1-f),
        v[1]*f + (z*v[0]-x*v[2])*s + y*dot*(1-f),
        v[2]*f + (x*v[1]-y*v[0])*s + z*dot*(1-f)
      ];
    }
    function detectorRow(phase,age) {
      const previous = phase - age*TAU/period;
      const spin = age*TAU/rotationPeriod;
      const center = rotateGround(mix(A,cos(previous),B,sin(previous)),spin);
      const across = rotateGround(N,spin);
      return detectors.map(([u,v]) => mix(center,u,across,v));
    }
    // Clip in depth before projection so the ground track can round the limb
    // independently of the spacecraft and leave no mirrored cells behind it.
    function horizon(p,q) {
      const f = p[2]/(p[2]-q[2]);
      return mix(p,1-f,q,f);
    }
    function visibleEdge(points,front=true) {
      const edge = [];
      for (let i=0;i<points.length;i++) {
        const p = points[i], prev = points[i-1];
        if (i && (p[2]>=0) !== (prev[2]>=0)) edge.push(horizon(prev,p));
        if ((p[2]>=0)===front) edge.push(p);
      }
      return edge;
    }
    function strokeEdge(c,edge,color,width) {
      if (edge.length<2) return;
      c.beginPath();
      edge.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
      c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    function drawSurvey(c,t,phase,head) {
      const index = Math.floor(t/rowTime);
      const remainder = t-index*rowTime;
      const oldest = phase-rowCount*rowTime*TAU/period;
      // Even the tips of the detector line are hidden midway through the far pass.
      if (sin(phase)<-.5 && sin(oldest)<-.5) return;
      c.save();
      c.lineJoin = 'round';
      let newer = head;
      for (let i=0;i<rowCount;i++) {
        const age = remainder+i*rowTime;
        const older = detectorRow(phase,age);
        const strength = (1-age/(rowCount*rowTime))**1.5;
        const rowIndex = index-i;
        // A faint contact print: discrete detector returns, with wider
        // registration marks every fourth line. Terrain shows through it.
        c.globalAlpha = strength;
        for (let j=0;j<columns;j++) {
          const cell = [newer[j],newer[j+1],older[j+1],older[j]];
          if (cell.every(p=>p[2]<0)) continue;
          const polygon = cell.every(p=>p[2]>=0) ? cell : visibleEdge([...cell,cell[0]]);
          const sample = mix(older[j],.5,older[j+1],.5);
          face(c,polygon,groundInk(sample,t));
        }
        const edge = visibleEdge(older);
        strokeEdge(c,edge,rowIndex%4===0 ? '#a4fce988' : '#72daca42',rowIndex%4===0 ? .34 : .23);
        for (const j of [0,columns/2,columns]) {
          strokeEdge(c,visibleEdge([newer[j],older[j]]),j===columns/2 ? '#9ef4da44' : '#94ffeea8',.33);
        }
        newer = older;
      }
      c.restore();
    }

    function drawScanLight(c,t,phase,head,front) {
      const tip = mul(mix(A,cos(phase),B,sin(phase)),orbit-8.25);
      if ((tip[2]>=0)!==front && head.every(p=>(p[2]>=0)!==front)) return;
      const mid = head[columns/2];
      // A ray can straddle the limb even when its ground point is out of
      // view. Split the whole fan in depth, including its edges at the lens.
      function fan(rim,fill) {
        const polygon = visibleEdge([tip,...rim,tip],front);
        if (polygon.length>=3) face(c,polygon,fill);
      }
      c.save();
      // Keep the air almost clear. One moving bundle of light meets the
      // detector line, with the highest contrast at the point of contact.
      const light = gradient(c,tip,mid,['#92eeff1c','#58cfff0a','#69f6d82e']);
      fan(head,light);
      const beam = .5+.47*sin(t*3.5+.36);
      const offset = beam*columns, j = Math.floor(offset);
      const hit = mix(head[j],1-(offset-j),head[j+1],offset-j);
      const left = head[Math.max(0,j-1)], right = head[Math.min(columns,j+2)];
      const bundle = [mix(hit,.46,left,.54),hit,mix(hit,.46,right,.54)];
      fan(bundle,gradient(c,tip,hit,['#b6fff141','#69e6ff29','#84ffe477']));
      const core = gradient(c,tip,hit,['#c1fff19e','#b4f9ff56','#b4ffe9ce']);
      strokeEdge(c,visibleEdge([tip,hit],front),core,.53);
      const edge = visibleEdge(head,front);
      strokeEdge(c,edge,'#073d558a',1.45);
      c.globalCompositeOperation = 'lighter';
      strokeEdge(c,edge,'#32e8ca38',2.6);
      strokeEdge(c,edge,'#91ffeac9',.64);
      if ((hit[2]>=0)===front) {
        glow(c,hit[0],hit[1],3.4,'#56ffe2',.8);
        point(c,hit[0],hit[1],.67,'#e9fff6');
      }
      c.restore();
    }
    function satellite(c,phase) {
      // Construct a moving orthonormal frame. +U points away from Earth,
      // V is the solar-array axle and W is transverse to it.
      const U = mix(A,cos(phase),B,sin(phase));
      const T = mix(A,-sin(phase),B,cos(phase));
      const roll = .21;
      const V = mix(N,cos(roll),T,sin(roll));
      const W = mix(T,cos(roll),N,-sin(roll));
      const O = mul(U,orbit);
      const P = (u,v,w) => sum(sum(O,mul(U,u)),mix(V,v,W,w));
      c.save();
      c.lineJoin = 'round';
      c.lineCap = 'round';
      // Gimballed panels. The long axis is fixed to the bus. The cell
      // plane turns about the axle instead of staying face-on to the viewer.
      const S = unit([-.69,-.55,1.02]);
      const H = unit([V[1]*S[2]-V[2]*S[1],V[2]*S[0]-V[0]*S[2],V[0]*S[1]-V[1]*S[0]]);
      function wing(sign) {
        const Q = (v,h) => sum(O,mix(V,v*sign,H,h));
        line(c,Q(2,0),Q(8,0),'#17263f',1.9);
        line(c,Q(2,0),Q(8,0),'#e8c58c',1.1);
        line(c,Q(2,.4),Q(8,.4),'#fff7dc',.4);
        for(const h of [-2.6,2.6]) line(c,Q(5.5,0),Q(7.35,h),'#d9dce3',.49);
        const sheen = (.5+.5*cos(phase*2-.55))**6;
        for (let i=0;i<3;i++) {
          const a = 7.2+i*5.52, b=a+5.25, h=4.06;
          const panel = gradient(c,Q(a,h),Q(b,-h),[
            '#071737','#1e56a4','#1764b5','#0c295c'
          ]);
          const corners = [Q(a,-h),Q(a,h),Q(b,h),Q(b,-h)];
          face(c,corners,panel,'#b1dfff',.39);
          line(c,Q(a,h),Q(b,h),'#e0f4ff',.36);
          line(c,Q(a,0),Q(b,0),'#afdcffcc',.25);
          for (const f of [-.5,.5]) line(c,Q(a,h*f),Q(b,h*f),'#73b6eeaf',.23);
          line(c,Q(a+2.6,-h),Q(a+2.6,h),'#84b6ffb8',.26);
          c.globalAlpha=.68*sheen;
          face(c,corners,gradient(c,Q(a,-h),Q(b,h),['#b6efff00','#90dcff8a','#e9ffff24']));
          c.globalAlpha=1;
        }
        const tip=Q(23.51,4);
        glow(c,tip[0],tip[1],4,'#bdefff',.34+.35*sheen);
      }
      const near = V[2] >= 0 ? 1 : -1;
      wing(-near);
      // Extruded service module with white radiator faces and a foil band.
      function box(x0,x1,b,h,foil) {
        const i = Math.sign(V[2]) || 1, j = Math.sign(W[2]) || 1;
        const end = U[2]>0 ? x1 : x0;
        const materials = foil
          ? ['#fee9ae','#e7a854','#82502d','#dea564']
          : ['#fbfeff','#cddce8','#5b7188','#c3d8e8'];
        const wall = (vertices,colors) =>
          face(c,vertices,gradient(c,vertices[0],vertices[2],colors),'#132236b0',.29);
        wall([P(x0,i*b,-h),P(x1,i*b,-h),P(x1,i*b,h),P(x0,i*b,h)],materials);
        wall([P(x0,-b,j*h),P(x0,b,j*h),P(x1,b,j*h),P(x1,-b,j*h)],materials);
        wall([P(end,b,h),P(end,-b,h),P(end,-b,-h),P(end,b,-h)],
          foil ? ['#fff0bf','#ae7029','#fad594'] : ['#f7fbff','#95b3c9','#536781']);
        if (!foil) {
          for(const f of [-1,1]) line(c,P(x0,b*f,j*h),P(x1,b*f,j*h),'#f6ffffdb',.38);
          for(let n=0;n<4;n++) line(c,P(x1-1.1-.64*n,-2.25,j*h),P(x1-1.1-.64*n,.84,j*h),'#263c54',.34);
        }
      }
      function payload() {
        box(-5.1,-2.2,3.7,3.4,true);
        // Baffled aperture, always aimed at the subsatellite point.
        const radius = 2.58;
        const norm = Math.max(.001,Math.hypot(U[0],U[1]));
        const lx = -U[1] / norm, ly = U[0] / norm;
        // Circular barrel viewed from the side or along its optical axis.
        const edge = (u,r) => sum(P(u,0,0),[r*lx,r*ly,0]);
        const sides = [edge(-5.05,radius),edge(-8.2,radius),edge(-8.2,-radius),edge(-5.05,-radius)];
        face(c,sides,gradient(c,sides[0],sides[3],['#192633','#c9d6da','#4e647b','#182837']),'#0c2037',.24);
        const lens=P(-8.25,0,0);
        line(c,edge(-7.63,radius),edge(-7.63,-radius),'#d9edfc',.55);
        c.beginPath();
        c.ellipse(lens[0],lens[1],radius,radius*Math.abs(U[2]),Math.atan2(ly,lx),0,TAU);
        c.fillStyle='#0d2238'; c.fill();
        c.lineWidth=.38; c.strokeStyle='#8cd6ee'; c.stroke();
        glow(c,lens[0],lens[1],4.1,'#45d8ff',.56);
        point(c,lens[0],lens[1],.88,'#d8ffff');
      }
      function antenna() {
        const base=P(4.3,-1,1.8), end=P(7.7,-1,1.8);
        line(c,base,end,'#bcdeff',.56);
        point(c,end[0],end[1],.7,'#fff1ca');
        line(c,P(4.3,1.4,1.8),P(6.6,1.4,1.8),'#b6c4cf',.42);
      }
      if (U[2]>0) payload(); else antenna();
      box(-2.35,4.6,4.05,3.9,false);
      if (U[2]>0) antenna(); else payload();
      wing(near);
      const highlight = P(4.5,3.9,3.9);
      glow(c,highlight[0],highlight[1],6.7,'#dff9ff',.38);
      point(c,highlight[0],highlight[1],.68,'#f8ffff');
      c.restore();
    }
    return function pass(c,t,front) {
      const phase = 2.18 + t*TAU/period;
      const head = detectorRow(phase,0);
      if (front) drawSurvey(c,t,phase,head);
      drawScanLight(c,t,phase,head,front);
      path(c,front,phase);
      if ((sin(phase)>=0) === front) satellite(c,phase);
    };
  }


  // An orthographic Earth. Inverse projection and lighting are computed once.
  // Rotate the texture below a separate, slightly faster simulated cloud deck.
  function makeEarth() {
    const side = 288, R = 66;
    const world = layer(side, side, 1);
    const frame = world.createImageData(side, side), out = frame.data;
    const cols = new Float32Array(side * side);
    const rows = new Int32Array(side * side);
    const diffuse = new Float32Array(side * side);
    const air = new Float32Array(side * side);
    const gleam = new Float32Array(side * side);
    const twilight = new Float32Array(side * side);
    const samples = [];
    const { sin, cos, asin, atan2, sqrt, max, min } = Math;
    const sky = layer();
    sky.translate(130, 85);
    const rng = generator(711);
    for (let j = 0; j < 200; j++) {
      const x = 242 * (rng() - .5), y = 150 * (rng() - .5);
      sky.globalAlpha = .42 * rng() * clamp((119 - Math.abs(x)) / 42);
      point(sky,x,y,.12 + .48*rng(),'#92d5f9');
    }
    sky.globalAlpha = 1;
    const glowRing = sky.createRadialGradient(0,0,R-1,0,0,R+17);
    glowRing.addColorStop(0,'#9fe9ffdb');
    glowRing.addColorStop(.1,'#46affc83');
    glowRing.addColorStop(.34,'#2485d930');
    glowRing.addColorStop(1,'#155bb200');
    sky.fillStyle = glowRing;
    sky.fillRect(-84,-84,168,168);
    // The atmosphere catches more sunlight along the upper-left limb.
    const limb = sky.createLinearGradient(-48,-45,48,45);
    limb.addColorStop(0,'#fffffff5');
    limb.addColorStop(.52,'#ffffff9e');
    limb.addColorStop(1,'#ffffff48');
    sky.globalCompositeOperation = 'destination-in';
    sky.fillStyle = limb;
    sky.fillRect(-130,-85,260,170);
    sky.globalCompositeOperation = 'source-over';
    const tilt = -.24, pitch = .31, rotationPeriod = 42;
    for (let i=0; i<side*side; i++) {
      const x = (i % side + .5)*2/side - 1;
      const y = 1 - (Math.floor(i / side) + .5)*2/side;
      const z2 = 1-x*x-y*y;
      if (z2 < 0) continue;
      const z = sqrt(z2);
      const east = cos(tilt)*x + sin(tilt)*y;
      const north = cos(tilt)*y - sin(tilt)*x;
      cols[i] = atan2(east, z*cos(pitch)-north*sin(pitch)) / TAU * 1024;
      rows[i] = Math.min(511,Math.floor(256 - asin(north*cos(pitch)+z*sin(pitch)) * 1024/TAU)) * 1024;
      // Precompute the day/night transition and the sliver of blue twilight.
      const sun = .49*z - .69*x + .55*y;
      const day = clamp(sun);
      twilight[i] = Math.exp(-((sun+.04)**2)*33);
      diffuse[i] = .095 + .24*smooth(clamp((sun+.17)/.36)) + .78*sqrt(day);
      air[i] = (1-z)**2.35 * (.24+.98*day);
      gleam[i] = max(0,-.399*x+.318*y+.863*z)**64;
      out[4*i+3] = Math.round(255*clamp(z2*side*.43));
      samples.push(i);
    }
    // Fractal cloud bands. The reference map is a cloud-free NASA mosaic.
    const noise = Float32Array.from({ length: 65536 }, () => rng() - .5);
    function cloud(v,u) {
      const x = v|0, y = u|0, a=smooth(v-x), b=smooth(u-y);
      const k=x+256*y;
      return ((1-a)*noise[k&65535]+a*noise[(k+1)&65535])*(1-b)
        + ((1-a)*noise[(k+256)&65535]+a*noise[(k+257)&65535])*b;
    }
    const clouds = new Uint8Array(1024*512);
    // Generate a single small texture, never a noise field per frame.
    for (let i=0; i<clouds.length; i++) {
      const x=i%1024, y=i>>10;
      const a = 10+x*.012 + .19*sin(.07*y);
      const b = 12+y*.029 + .36*sin(x*.035 + 4*sin(y*.023)) + .12*sin(.077*x);
      const k = cloud(a,b)*.57 + cloud(a*2,b*2)*.39 + cloud(a*5,b*5)*.34
        + cloud(a*11,b*11)*.27 + .33*noise[i&65535];
      clouds[i] = 198*clamp((k-.055)*2.23);
    }
    let tex, localMap;
    readImage('earth', image => {
      tex = pixels(image,1024,512)?.data;
      if (!tex) {
        localMap = image;
        refreshStill();
        return;
      }
      for (let j=0; j<tex.length; j+=4) {
        const r=tex[j], g=tex[j+1], b=tex[j+2];
        const sea = b > g*1.14 && b>r*1.2;
        const vegetation = clamp((g-r*.95)/31);
        const lum = r*.32 + g*.54 + b*.14;
        tex[j] = sea ? 4+.15*r : lum*.72 - 16*vegetation;
        tex[j+1] = sea ? 32+g*.98 : 41+lum*.78+vegetation*63;
        tex[j+2] = sea ? 68+b*.94 : 77+lum*.53+vegetation*31;
        tex[j+3] = sea ? 1 : 0;
      }
      refreshStill();
    });
    const visible = new Int32Array(samples);
    // Look up each detector sample in the same surface map as the globe.
    // Open water, coasts and land cover produce different false-color returns.
    const mapTurn = t => 651 - t*1024/rotationPeriod;
    function groundInk(p,t) {
      if (!tex) return '#42c3c558';
      const x = min(side-1,max(0,Math.floor((1+p[0]/R)*side/2)));
      const y = min(side-1,max(0,Math.floor((1+p[1]/R)*side/2)));
      const i = y*side+x;
      const lon = Math.floor(cols[i]+mapTurn(t)) & 1023;
      const j = (rows[i]+lon)*4;
      if (tex[j+3]) return tex[j+1]>65 ? '#39d4c76b' : '#147cab67';
      if (tex[j]>150) return '#c6ddab72';
      return tex[j+1]-tex[j]>82 ? '#52d6ab84' : '#83e7c484';
    }
    const orbit = earthObserver(R,tilt,pitch,rotationPeriod,groundInk);
    function drawGlobe(c,t) {
      // An opaque-origin local file can draw the map but cannot read pixels.
      if (localMap) {
        c.save();
        c.beginPath();
        c.arc(0, 0, R, 0, TAU);
        c.clip();
        const offset = (t / rotationPeriod % 1) * R * 4;
        c.drawImage(localMap, offset - R * 2, -R, R * 4, R * 2);
        c.drawImage(localMap, offset - R * 6, -R, R * 4, R * 2);
        const shade = c.createRadialGradient(-R*.42,-R*.54,0,0,0,R);
        shade.addColorStop(0, '#9eedff33');
        shade.addColorStop(.76, '#03234f40');
        shade.addColorStop(.97, '#00122bba');
        shade.addColorStop(1, '#6cc3ff80');
        c.fillStyle = shade;
        c.fill();
        c.restore();
        return;
      }
      if (!tex) return;
      const turn = mapTurn(t);
      const drift = turn - t*2.6;
      for (let p=0; p<visible.length; p++) {
        const i=visible[p], j=i*4;
        const u=cols[i]+turn+1048576, left=Math.floor(u), f=u-left;
        const a=(rows[i]+(left&1023))*4, b=(rows[i]+((left+1)&1023))*4;
        const v = cols[i]+drift+1048576, q = v|0;
        const first = clouds[rows[i]+(q&1023)];
        const cloud = first + (v-q)*(clouds[rows[i]+((q+1)&1023)]-first);
        const water = gleam[i]*(tex[a+3]+(tex[b+3]-tex[a+3])*f)*(1-cloud/255);
        // Offset the shadow beneath the moving cloud deck for a little relief.
        const shadow = clouds[max(0,rows[i]-2048)+((q-2)&1023)];
        const d=diffuse[i]*(1-cloud*.0029)*(1-shadow*.00096);
        const shine = cloud*diffuse[i], dusk = twilight[i];
        out[j] = d*(tex[a]+(tex[b]-tex[a])*f)+.8*shine+92*water+air[i]*125+2*dusk;
        out[j+1] = d*(tex[a+1]+(tex[b+1]-tex[a+1])*f)+.94*shine+107*water+air[i]*205+10*dusk;
        out[j+2] = d*(tex[a+2]+(tex[b+2]-tex[a+2])*f)+shine+104*water+air[i]*270+21*dusk;
      }
      world.putImageData(frame,0,0);
      c.drawImage(world.canvas,-R,-R,2*R,2*R);
    }
    return (c,t) => {
      c.drawImage(sky.canvas,-130,-85,260,170);
      if (!tex && !localMap) return;
      orbit(c,t,false);
      drawGlobe(c,t);
      orbit(c,t,true);
    };
  }

  // Light the posed mesh in object space and project it with its scan plane.
  // Keep the profile abstract, with a quiet surface over the eyelids.
  function makeBodyScan() {
    const { sin, cos, abs, min, max, floor, ceil, hypot } = Math;
    const scanCycle = 16;
    const raw = atob($('#body-geometry').textContent);
    const pair = i => raw.charCodeAt(i*2) | raw.charCodeAt(i*2+1)<<8;
    const count = pair(0), cells = pair(1);
    const coord = new Float32Array(count*3), norm = new Float32Array(count*3);
    const quad = new Uint16Array(cells*4);
    for (let i=0; i<coord.length; i++) coord[i]=(pair(2+i)<<16>>16)*.0005;
    for (let i=0; i<quad.length; i++) quad[i]=pair(2+coord.length+i)*3;
    // Raise the waist and hip slightly, then distribute the extra reach
    // along the thigh and shin. The kneecaps, ankles and feet move intact.
    for (let i=0;i<coord.length;i+=3) {
      const y=coord[i+1];
      if (y>=-3.2) continue;
      const trunk=smooth(clamp((3.05-abs(coord[i]))/.65));
      const lift=.18*smooth(clamp((-y-3.2)/3.1));
      const thigh=1.04*smooth(clamp((-y-7.0)/4.25));
      const shin=.78*smooth(clamp((-y-11.6)/3));
      const forearm=.19*smooth(clamp((-y-3.5)/2.85));
      coord[i+1]+=trunk*(lift-thigh-shin)-(1-trunk)*forearm;
    }
    // Close the lids in object space. Merge the upper and lower rims
    // into a shallow arc that turns and scans with the rest of the mesh.
    for (let i=0;i<coord.length;i+=3) {
      const x=abs(coord[i]), y=coord[i+1], z=coord[i+2];
      const d=(x-.31)/.155, v=y-.115;
      if (abs(d)>1.3 || abs(v)>.16 || z<.68) continue;
      const fade=smooth(clamp((1.30-abs(d))/.43))*smooth(clamp((z-.68)/.064));
      const seam=.075+.038*d*d+.009*d;
      const thickness=.05*max(0,1-d*d);
      const close=smooth(clamp((.153-abs(v))/.092))*fade;
      const h=seam+v*1.25;
      coord[i+1]=y+close*(h-1.25*max(-thickness,min(thickness,v))-y);
      coord[i+2]=z+close*(.754-.022*d-.038*d*d-.24*abs(v)-z);
    }
    const random = generator(2601);
    const dots = [];
    for (let i=0; i<quad.length; i+=4) {
      const a=quad[i], b=quad[i+1], c=quad[i+2], d=quad[i+3];
      const x=coord[c]-coord[a], y=coord[c+1]-coord[a+1], z=coord[c+2]-coord[a+2];
      const u=coord[d]-coord[b], v=coord[d+1]-coord[b+1], w=coord[d+2]-coord[b+2];
      const nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u;
      const area=hypot(nx,ny,nz);
      if (!area) continue;
      for (const k of [a,b,c,d]) {
        norm[k]+=nx/area; norm[k+1]+=ny/area; norm[k+2]+=nz/area;
      }
      // Small samples fixed to the surface move with the head, never with
      // the screen. Spacing follows the area of each quad.
      const n = Math.round(area*(coord[a+1]>-1.45 ? 438 : 16));
      for (let j=0; j<n; j++) {
        const s=(j+random()*.33)/n, t=(j*.618034+random()*.19)%1;
        for (let k=0;k<3;k++) {
          dots.push((1-s)*((1-t)*coord[a+k]+t*coord[d+k])+s*((1-t)*coord[b+k]+t*coord[c+k]));
        }
        const y0=dots[dots.length-2], z0=dots[dots.length-1];
        dots.push((.17+random()**3*.83)*(y0 < -1.45 ? .65 : smooth(clamp((z0+1.02)/.81))));
      }
    }
    for (let i=0; i<norm.length; i+=3) {
      const n=hypot(norm[i],norm[i+1],norm[i+2])||1;
      norm[i]/=n; norm[i+1]/=n; norm[i+2]/=n;
    }
    const samples = new Float32Array(dots);
    // Loosen the points toward the rear edge. Use their own 3D coordinates
    // to keep each particle attached to the turning profile.
    const scatter=[];
    for(let i=0;i<samples.length;i+=4) {
      const x=samples[i], y=samples[i+1], z=samples[i+2];
      if(y < -1.3 || x<0 || z>.36 || random()>.46) continue;
      const fade=smooth(clamp((.40-z)*.93));
      const length=(.11+random()**2*.91)*fade;
      const light=(.27+.73*random()**2)*(1-.56*length)*smooth(clamp((y+1.29)/.35));
      scatter.push(x,y,z,random()*TAU,length,light);
    }
    const portrait=new Float32Array(count);
    const bloom=layer(83,85,1);
    let W, H, S, density, buffer, image, rgba, depth, slowFrames=0;
    function resolution(scale) {
      density=scale;
      W=166*scale; H=170*scale;
      buffer=layer(166,170,scale);
      image=buffer.createImageData(W,H);
      rgba=image.data;
      depth=new Float32Array(W*H);
    }
    resolution(4);
    const pos=new Float32Array(coord.length);
    const light=new Float32Array(coord.length);
    // This soft mask follows the model in every pose. No gaze or iris
    // highlights are drawn. Preserve just a suggestion of the closed lid.
    const eyeMask=new Float32Array(count);
    const suit=new Float32Array(coord.length);
    for(let i=0; i<coord.length; i+=3) {
      const x=abs(coord[i]), y=coord[i+1], z=coord[i+2];
      const eye=smooth(clamp((z-.61)*7))*smooth(clamp(1.3-((x-.31)/.22)**2-((y-.108)/.14)**2));
      eyeMask[i/3]=eye;
      // Regular surface coordinates keep the scan suit's weave even where
      // the source mesh has dense topology around individual landmarks.
      suit[i]=coord[i]*(1-.18*z)*6.2;
      suit[i+1]=(y-.145*z)*5.55;
      suit[i+2]=smooth(clamp((-y-1.9)*1.7))*smooth(clamp((y+8.4)*1.55))*
        smooth(clamp((1.82-x)*2.6))*smooth(clamp((z+.28)*2));
      portrait[i/3]=smooth(clamp((y+1.31)/.56))*smooth(clamp((z+.70)/1.34))*(1-eye*.19);
    }
    let beam, bend, intensity, reveal, detail, unit, edgeMask;

    // Rasterize the visible side of each quadrilateral. Its diagonal is
    // used only for interpolation, leaving the original anatomical lines.
    function triangle(a,b,c) {
      const x=pos[a], y=pos[a+1], z=pos[a+2];
      const ex=pos[b]-x, ey=pos[b+1]-y, fx=pos[c]-x, fy=pos[c+1]-y;
      const det=ex*fy-ey*fx;
      if (det>=-.0001) return;
      const x0=max(0,ceil(x+min(0,ex,fx))), x1=min(W-1,floor(x+max(0,ex,fx)));
      const y0=max(0,ceil(y+min(0,ey,fy))), y1=min(H-1,floor(y+max(0,ey,fy)));
      if(x0>x1 || y0>y1) return;
      const fabric=suit[a+2]+suit[b+2]+suit[c+2]>0;
      const db=pos[b+2]-z, dc=pos[c+2]-z;
      const l=light[a], lb=light[b]-l, lc=light[c]-l;
      const rim=light[a+1], rb=light[b+1]-rim, rc=light[c+1]-rim;
      const fall=light[a+2], fb=light[b+2]-fall, fc=light[c+2]-fall;
      const lenB=-det/(hypot(fx,fy)*density), lenC=-det/(hypot(ex,ey)*density);
      const bb=fy/det, bc=-fx/det, cb=-ey/det, cc=ex/det;
      for (let j=y0;j<=y1;j++) {
        const dy=j-y, row=(j-beam)/density;
        const ahead=1-reveal*.65*smooth(clamp((row-4)/36));
        const edgeFade=smooth(clamp((H-j)/(28*density)));
        for (let i=x0;i<=x1;i++) {
          const dx=i-x;
          const s=dx*bb+dy*bc, t=dx*cb+dy*cc;
          if (s<-.0001||t<-.0001||s+t>1.0001) continue;
          const k=j*W+i;
          const front=z+s*db+t*dc;
          if (front<=depth[k]) continue;
          depth[k]=front;
          const strength=(fall+s*fb+t*fc)*ahead*(1-edgeMask*(1-edgeFade));
          const p=k*4, d=row-1.5-(front*bend-1.5)*min(1,strength*1.95);
          const glow=intensity/(1+.11*d*d);
          const line=d*d<1 ? intensity*max(0,1-abs(d)*1.42) : 0;
          const distance=min(s*lenB,t*lenC);
          let wire=max(0,1-distance*2.5);
          if (fabric) {
            const r=1-s-t, u=r*suit[a]+s*suit[b]+t*suit[c];
            const v=r*suit[a+1]+s*suit[b+1]+t*suit[c+1];
            const amount=r*suit[a+2]+s*suit[b+2]+t*suit[c+2];
            const spacing=min(abs(u-Math.round(u)),abs(v-Math.round(v)));
            wire+=amount*(max(0,1-spacing*unit*.47)-wire);
          }
          const shine=rim+s*rb+t*rc;
          const shade=l+s*lb+t*lc;
          const grid=wire*(.28+shade*.65+shine*.28)*(.62+.38*detail);
          rgba[p]=strength*(1+shade*14+shine*73+grid*26+glow*33+line*165);
          rgba[p+1]=strength*(10+shade*74+shine*190+grid*154+glow*95+line*156);
          rgba[p+2]=strength*(32+shade*128+shine*204+grid*168+glow*132+line*150);
          // Fade the rear of the geometry so the beam remains continuous.
          rgba[p+3]=min(255,strength*640);
        }
      }
    }
    return (c,t) => {
      const start=performance.now();
      // One continuous camera shot. Lock the crown in the frame and
      // widen the view as the light crosses the face, torso and feet.
      t=reduced.matches ? 11.8 : t%scanCycle;
      const ease=(a,b)=>smooth(clamp((t-a)/(b-a)));
      const reset=ease(12.3,16);
      const wide=ease(1.5,9.75)*(1-reset);
      const turn=ease(.5,8.7)*(1-reset);
      const body=ease(2.15,5.45)*(1-ease(13,15.75));
      // Frame the longer standing pose from the same crown to the floor.
      unit=55*Math.pow(8.50/55,wide);
      detail=1-wide;
      edgeMask=smooth(clamp(detail*32));
      const yaw=-1.21+1.19*turn+.095*sin(t*TAU/scanCycle);
      const pitch=.135-.10*turn;
      const cy=cos(yaw), sy=sin(yaw), cp=cos(pitch), sp=sin(pitch);
      const cx=W*.5, center=H*.5, offset=1.32*unit-73-3.5*wide;
      const top=center+offset*density;
      S=unit*density;
      bend=unit*.152;
      const travel=.78*clamp(t/11)+.22*ease(0,11);
      beam=center+(-75+153*travel)*density;
      intensity=reduced.matches ? 0 : ease(0,.56)*(1-ease(10.79,11.6));
      reveal=body*(1-ease(10.5,11.25));
      depth.fill(-100);
      rgba.fill(0);
      for(let i=0;i<coord.length;i+=3) {
        const x=coord[i], y=coord[i+1], z=coord[i+2], q=z*cy-x*sy;
        pos[i]=cx+S*(x*cy+z*sy);
        pos[i+1]=top-S*(y*cp+q*sp);
        pos[i+2]=q*cp-y*sp;
        const b=norm[i+2]*cy-norm[i]*sy;
        const nx=norm[i]*cy+norm[i+2]*sy, ny=norm[i+1]*cp+b*sp, nz=b*cp-norm[i+1]*sp;
        const diffuse=max(0,nx*.50+ny*.73+nz*.46);
        const edge=max(0,1-abs(nz));
        const eye=eyeMask[i/3];
        const side=smooth(clamp((cx-abs(pos[i]-cx))/(23*density)));
        const edgeFade=smooth(clamp((H-pos[i+1])/(20*density)));
        light[i+2]=(portrait[i/3]*(1-body)+body*(1-eye*.18))*(1-(1-edgeFade)*detail)*side;
        light[i]=(.065+.59*diffuse+.24*max(0,-.95*nx+.32*ny))*(1-eye)+.44*eye;
        light[i+1]=(edge**2*.91+.42*max(0,nx*.78+ny*.62)**5)*(1-eye);
      }
      for(let i=0;i<quad.length;i+=4) {
        const a=quad[i],b=quad[i+1],d=quad[i+2],e=quad[i+3];
        triangle(b,d,a);
        triangle(e,a,d);
      }
      for(let i=0;i<samples.length;i+=4) {
        const x=samples[i], y=samples[i+1], z=samples[i+2], q=z*cy-x*sy;
        const px=cx+S*(x*cy+z*sy), py=top-S*(y*cp+q*sp);
        const j=floor(py), left=floor(px), k=j*W+left;
        const front=q*cp-y*sp;
        if(front<depth[k]-.025 || j<0 || j>=H-1 || left<0 || left>=W-1)continue;
        const d=(py-beam)/density-front*bend;
        const fade=smooth(clamp((H-py)/(20*density)));
        const side=smooth(clamp((cx-abs(px-cx))/(23*density)));
        const visible=1-reveal*.7*smooth(clamp((d-4)/36));
        const power=samples[i+3]*visible*side*(1+.90*intensity/(1+d*d*.09))*
          (y < -1.45 ? body : (.08+.92*detail)*smooth(clamp((y+1.4+body)/.45)))*(1-(1-fade)*edgeMask);
        const s=px-left, r=py-j;
        for(let m=0;m<4;m++){
          const a=(k+(m&1)+(m>>1)*W)*4;
          const hot=power*(m&1?s:1-s)*(m&2?r:1-r)*density*(y < -1.45 ? 1.08 : .28+.64*detail);
          rgba[a]+=hot*61; rgba[a+1]+=hot*129; rgba[a+2]+=hot*161;
          rgba[a+3]=max(rgba[a+3],hot*255);
        }
      }
      buffer.putImageData(image,0,0);
      c.save();
      // The thin beam sits behind the opaque depth pass. On the figure
      // only its intersection with the visible surface is luminous.
      const y=(beam-center)/density+1.5;
      if (wide > .992) {
        c.save();
        c.translate(0,81); c.scale(1,.052);
        const base=smooth(clamp((wide-.992)/.008));
        glow(c,0,0,65,'#4cd8ff',.26*base);
        const floor=c.createLinearGradient(-62,0,62,0);
        floor.addColorStop(0,'#46cfff00');
        floor.addColorStop(.5,'#95edff99');
        floor.addColorStop(1,'#46cfff00');
        c.fillStyle=floor;c.globalAlpha=base;c.fillRect(-62,-5,124,10);
        c.restore();
      }
      glow(c,1,-6,82,'#007cdf',.29);
      c.globalCompositeOperation='lighter';
      c.save();
      c.globalAlpha=.74*intensity;
      const beamLight=c.createLinearGradient(-112,y,112,y);
      for(const [p,color] of [[0,'#6ddfff00'],[.29,'#80eaffe0'],[.5,'#eafffffa'],[.71,'#80eaffe0'],[1,'#6ddfff00']]) beamLight.addColorStop(p,color);
      c.fillStyle=beamLight;c.fillRect(-112,y-.27,224,.54);
      c.translate(0,y);c.scale(1,.061);
      glow(c,0,0,112,'#2abaff',.75);
      glow(c,-45,0,70,'#009fff',.51);
      glow(c,45,0,70,'#009fff',.51);
      c.restore();
      c.globalCompositeOperation='source-over';
      c.imageSmoothingQuality='high';
      c.drawImage(buffer.canvas,-83,-85,166,170);
      // Bloom the actual highlights rather than the whole bounding box.
      bloom.clearRect(0,0,83,85);
      bloom.drawImage(buffer.canvas,0,0,83,85);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=.042;
      for(const dx of [-.84,.84]) {
        for(const dy of [-.84,.84]) c.drawImage(bloom.canvas,-83+dx,-85+dy,166,170);
      }
      c.globalAlpha=1;
      // A sparse tail breaks the solid silhouette into the star field.
      c.fillStyle='#77d5ff';
      for (let i=0; body<1 && i<scatter.length; i+=6) {
        const x=scatter[i], y=scatter[i+1], z=scatter[i+2];
        const phase=scatter[i+3]+t*TAU/8;
        const trail=scatter[i+4]*(.84+.16*sin(phase));
        const px=unit*(x*cy+z*sy+trail);
        const py=offset-unit*(y*cp+(z*cy-x*sy)*sp+trail*(.16*sin(phase+y*4)+.038));
        const size=.22+.48*scatter[i+5];
        const d=py-(beam-center)/density-1.5;
        c.globalAlpha=(1-body)*min(1,scatter[i+5]*(.76+.9/(1+.13*d*d))*smooth(clamp((114-px)/48))*smooth(clamp((81-abs(py))/20)));
        c.fillRect(px,py,size*(1+1.4*trail),size);
      }
      c.globalAlpha=1;
      // The front silhouette catches a little light from the scanner.
      const scanRow=Math.round(beam+1.5*density)*W;
      let left=0;
      while(left<W && rgba[(scanRow+left)*4+3]<160) left++;
      if(left<W && intensity>0) {
        c.globalAlpha=intensity;
        const x=(left-W*.5)/density;
        glow(c,x,y,10,'#149eff',.59);
        glow(c,x,y,2.6,'#a1f5ff',.82);
      }
      c.restore();
      // Keep motion smooth on slower CPUs. Only reduce supersampling
      // after a sustained overrun, without changing geometry or timing.
      if (density>3) {
        slowFrames=performance.now()-start>42 ? slowFrames+1 : 0;
        if (slowFrames>=8) {
          resolution(3);
          slowFrames=0;
        }
      }
    };
  }

  // Fine translucent barbs provide a natural test of foreground alpha.
  // Build the feather once. Its monochrome pass retains the exact same coverage.
  function makeFeather() {
    const plume = layer(260, 170, 3), mask = layer(260, 170, 3);
    const random = generator(76311);
    const { sin, cos, pow, PI } = Math;
    const noise = () => random() + random() - 1;
    const ramp = t => smooth(clamp(t));
    function shaft(t, d = 0) {
      const s = 1 - t;
      const x = -103*s*s*s - 153*t*s*s + 170*t*t*s + 101*t*t*t;
      const y = 57*s*s*s - 26*t*s*s + 24*t*t*s - 61*t*t*t;
      const a = Math.atan2(-66*s*s + 34*t*s - 69*t*t, 52*s*s + 215*t*s + 44*t*t);
      return [x - d*sin(a), y + d*cos(a)];
    }
    plume.translate(130, 85);
    plume.lineCap = 'round';
    // The narrow and broad vanes have staggered, naturally occurring splits.
    const splits = [[.253,.372,.398,.52,.667,.736,.794,.87],[.314,.337,.46,.58,.607,.718,.811]];
    for (const side of [-1,1]) {
      for (let i=0;i<385;i++) {
        const u = i/385, s = .132 + .865*u;
        const root = shaft(s);
        const bend = .31 * pow(1-u,.78) * ramp(.11+u*6);
        const q = Math.min(.999,s+bend*(1-.15*ramp((u-.6)/.3)));
        const top = side < 0;
        let split = 0, cut = 0;
        for (const notch of splits[+top]) {
          const h = (s-notch)*32;
          const f = Math.exp(-Math.abs(h)*1.45);
          split += Math.sign(h)*f*(.015+.009*cos(notch*191));
          cut += f*f*(.1+.19*sin(notch*83)**2);
        }
        const loose = 1-ramp(u*4);
        const drift = noise()*(.007+.074*loose);
        const d = (top? -41:36) * pow(sin(PI*pow(u,.79)),.76) * (1-.46*ramp((u-.63)/.37)) *
          (1+.04*sin(37*u)+.025*sin(13*u+side)+.018*noise()-cut);
        const tip = shaft(q + drift + split, d*(1+(.039+loose*.27)*noise()));
        const m1 = shaft(s + .11*bend, d*(.48+drift));
        const m2 = shaft(s + .68*bend + drift + .44*split, d*(.89+.08*sin(12*u)));
        const sheen = clamp(.4+.33*cos(10*u-1.7*side)+noise()*.27);
        const silk = plume.createLinearGradient(...root,...tip);
        silk.addColorStop(0,top?'#b2ebff':'#376f9d');
        silk.addColorStop(.14,top?'#3e9cdb':'#17477b');
        silk.addColorStop(.31+.11*sin(u*8),top?'#174884':'#206eaa');
        silk.addColorStop(.62+.11*sin(u*12+side),sheen>.35?'#76d6ff':'#338dc8');
        silk.addColorStop(.9,top?'#47aded':'#144e81');
        silk.addColorStop(1,top?'#ccefff':'#87c8eb');
        plume.beginPath();
        plume.moveTo(...root);
        plume.bezierCurveTo(...m1,...m2,...tip);
        plume.strokeStyle = silk;
        plume.lineWidth = (.33+.52*random())*(1-.45*loose);
        plume.globalAlpha = (.53+.42*random())*(.64+.36*sheen);
        plume.stroke();
        if (i%2 === 0) {
          plume.lineWidth = .18;
          plume.globalAlpha = .12+.51*sheen*random();
          plume.strokeStyle = '#e8fbff';
          plume.stroke();
        }
      }
    }

    // Downy filaments near the quill have secondary branches and curling ends.
    for (let i=0; i<165; i++) {
      const side = i%2 ? -1 : 1;
      const u = .083 + random()*.16;
      const l = .11+.7*(u-.05)+noise()*.083;
      const d = side*(10+random()*23+noise()*6);
      const a=shaft(u), b=shaft(u+.032+noise()*.046,d*.54);
      const tip=shaft(u+l+noise()*.071,d*(1+noise()*.28));
      const k=shaft(u+.62*l,d*(1.2+noise()*.34));
      plume.beginPath();
      plume.moveTo(...a);
      plume.bezierCurveTo(...b,...k,...tip);
      plume.strokeStyle = i%3 ? '#78c6fa' : '#e2f7ff';
      plume.globalAlpha = .14+.52*random();
      plume.lineWidth = .12+.34*random();
      plume.stroke();
      if (i%3 === 0) {
        plume.lineWidth = .14;
        plume.beginPath();
        for (let j=0; j<13; j++) {
          const t=j/18+.17, s=1-t, spread=noise()*12;
          const x=a[0]*s**3+3*b[0]*s*s*t+3*k[0]*s*t*t+tip[0]*t**3;
          const y=a[1]*s**3+3*b[1]*s*s*t+3*k[1]*s*t*t+tip[1]*t**3;
          plume.moveTo(x,y);
          plume.quadraticCurveTo(x+7,y+spread*.72,x+7+random()*11,y+spread*.82-6);
        }
        plume.stroke();
      }
    }
    // Tapered quill, lit along one side.
    for (let j=0;j<3;j++) {
      plume.beginPath();
      for (let i=0;i<=200;i++) {
        const u = i/200, w = pow(1-u,.73);
        const p = shaft(u, (j-1)*w*.74);
        if (!i) plume.moveTo(...p);
        else plume.lineTo(...p);
      }
      plume.globalAlpha = 1;
      plume.strokeStyle = ['#bde9ff','#f8fcff','#46729b'][j];
      plume.lineWidth = [.54,.83,.52][j];
      plume.stroke();
    }
    mask.drawImage(plume.canvas,0,0,260,170);
    mask.globalCompositeOperation='source-in';
    // Keep the true feather coverage. A constant foreground reveals how
    // fine filaments contribute partial opacity in the extracted matte.
    mask.fillStyle='#e2f6ff';
    mask.fillRect(0,0,260,170);
    // Loose filaments move independently; most of the vane stays coherent.
    const wisps = Array.from({length:46},(_,i)=>{
      const u=.078+.11*random(), d=(i%2?-1:1)*(13+24*random());
      return {
        root:shaft(u), mid:shaft(u+noise()*.067,d*.82),
        tip:shaft(u+.14+.18*random(),d*(.83+noise()*.41)),
        phase:TAU*random()
      };
    });
    const motes = Array.from({length:112},()=>({
      x:225*noise(), y:132*noise(), phase:TAU*random(), size:.12+.69*random()**3
    }));
    return function draw(c,t) {
      const clock=t*TAU/11, x=5+83*sin(clock+.38);
      glow(c,1,0,105,'#15447c',.42);
      for (const m of motes) {
        c.globalAlpha=.18+.15*sin(m.phase+clock);
        point(c,m.x+4*cos(clock+m.phase),m.y+4*sin(clock+m.phase),m.size,'#8ad7ff');
      }
      c.globalAlpha=1;
      function drawPart(image,left,right,alpha) {
        c.save();
        c.beginPath(); c.rect(left,-85,right-left,170); c.clip();
        c.translate(3*sin(clock),3.5*sin(clock+.3));
        c.rotate(.04*cos(clock+.6)+.009*sin(2*clock));
        c.scale(1,1+.055*sin(2*clock-.6));
        c.globalAlpha=alpha;
        c.drawImage(image,-130,-85,260,170);
        c.strokeStyle=image===plume.canvas?'#8edaff':'#d8f4ff';
        c.globalAlpha=.5*alpha;
        c.lineWidth=.26;
        c.beginPath();
        for (const {root,mid,tip,phase} of wisps) {
          const drift=sin(clock*2+phase)*3.8, sway=4*cos(clock+phase);
          c.moveTo(...root);
          c.bezierCurveTo(mid[0]+drift,mid[1],tip[0]-16,tip[1]+sway+10,
            tip[0]+sway,tip[1]+drift*1.6);
        }
        c.stroke();
        c.restore();
      }
      drawPart(plume.canvas,-130,x,1);
      drawPart(mask.canvas,x,130,.89);
      // Catch a narrow band of highlights on the barbs themselves, not
      // on a bounding rectangle, and taper the beam off the curved shaft.
      c.save();
      c.globalCompositeOperation='lighter';
      drawPart(mask.canvas,x-2.1,x+2.1,.25);
      c.restore();
      const y = -x*.42 - 4 - .000014*x*x*x;
      const line=c.createLinearGradient(x,y-62,x,y+62);
      line.addColorStop(0,'#61cfff00');
      line.addColorStop(.24,'#82dfffaa');
      line.addColorStop(.5,'#fcffff');
      line.addColorStop(.76,'#82dfffaa');
      line.addColorStop(1,'#61cfff00');
      c.globalCompositeOperation='lighter';
      c.fillStyle=line;
      c.fillRect(x-.4,y-62,.8,124);
      c.translate(x,y);
      c.scale(.092,1);
      glow(c,0,0,75,'#36bbff',.59);
    };
  }

  const scenes = {
    astro: lazyScene(makeAccretion),
    geo: lazyScene(makeEarth),
    health: lazyScene(makeBodyScan),
    vision: lazyScene(makeFeather)
  };

  const cards = all('[data-scene]').map(canvas => ({
    canvas, scene: canvas.dataset.scene, visible: false, time: 0
  }));
  function drawCard(card) {
    const { c, w, h } = card.view;
    const scale = Math.min(w / 260, h / 170);
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(scale, scale);
    scenes[card.scene](c, card.time);
    c.restore();
    card.ready = true;
  }

  // Choose once per page load, before the renderer seeds the selected paths.
  const placeholder = $('.gallery-placeholder');
  const effects = [
    ['cool', 'assets/gallery/01.jpg', 'var(--p-accent)'],
    ['warm', 'assets/gallery/02.jpg', 'var(--warm)'],
    ['lens', 'assets/gallery/03.jpg', '#83f5d5'],
    ['binary', 'assets/gallery/04.jpg', '#ff9eaa'],
    ['helix', 'assets/gallery/05.jpg', '#b8e6ff']
  ];
  // A refresh in the same tab shows a different scene. Browsers that block
  // session storage still get an independent random draw on every page load.
  const sceneKey = 'recursci.gallery.lastScene';
  let lastScene;
  try { lastScene = sessionStorage.getItem(sceneKey); } catch {}
  const choices = effects.filter(([id]) => id !== lastScene);
  const [palette, poster, accent] = choices[Math.floor(Math.random() * choices.length)];
  try { sessionStorage.setItem(sceneKey, palette); } catch {}
  placeholder.querySelector('canvas').dataset.palette = palette;
  placeholder.querySelector('img').src = poster;
  placeholder.style.setProperty('--light', accent);
  // Keep the static poster and the rest of the homepage if the script is offline.
  const galleryDust = typeof createGalleryDust === 'function'
    ? createGalleryDust(all('.gallery-particles'))
    : { tick() {}, refresh() {}, visibility() {}, visible: () => false };

  function createAstroSky() {
    const sky = $('.astro-sky'), canvas = $('.astro-disk');
    // The v9 photograph supplies the entire galaxy. Its transparent overlay
    // carries only the slow dust, in the same tilted plane as the photograph.
    const ctx = canvas.getContext('2d');
    let grains, side, unit, age = 0, delay = 0, visible = false, dirty = true;
    function paint() {
      if (!ctx) return;
      if (dirty) {
        const size = Math.max(1,canvas.clientWidth);
        side = Math.min(1280, Math.round(size * Math.min(devicePixelRatio || 1, 2)));
        if (canvas.width !== side || canvas.height !== side) canvas.width = canvas.height = side;
        unit = (compact.matches ? .78 : 1) * side/size;
        grains = spiralDust(generator(90673), 2);
        dirty = false;
      }
      ctx.clearRect(0,0,side,side);
      const travel = age * SKY_SPEED;
      for (const g of grains) {
        const phase = (g.phase + travel*g.rate) % 1;
        const r = .055 + 1.11*phase;
        const a = armAngle(r,g.arm) + g.scatter;
        const distance = .41*side*armRadius(r,a);
        const x = side*.5 + distance*Math.cos(a), y = side*.5 + distance*Math.sin(a);
        const fade = smooth(clamp(phase*6))*smooth(clamp((1-phase)*3.3));
        const tint = r < .18 ? '#ffe1af' : g.tint;
        ctx.globalAlpha = .55 * fade * g.light;
        if (g.key) glint(ctx,x,y,unit*(1.15+.62*g.size),tint);
        else point(ctx,x,y,unit*g.size*.72,tint);
      }
      ctx.globalAlpha = 1;
    }
    function refresh(reset = false) {
      dirty = true;
      if (reset) age = delay = 0;
      if (visible) paint();
    }
    function tick(dt) {
      if (!visible) return;
      age += dt; delay += dt;
      if (delay < 1/30-.001) return;
      delay = Math.max(0, delay - Math.floor((delay+.001)*30)/30);
      paint();
    }
    function visibility(value) {
      if (visible === value) return;
      visible = value;
      sky.classList.toggle('in-view',visible);
      if (visible) refresh();
    }
    if (window.ResizeObserver) new ResizeObserver(() => refresh()).observe(sky);
    return { tick, refresh, visibility, visible: () => visible };
  }
  const astroSky = createAstroSky();

  // A shared clock drives all four illustrations. Offscreen cards cost no
  // frames. Reduced motion still gets a complete still of every illustration.
  let paused = false, skyVisible = true, skyTime = 0;
  let request = 0, previous = 0, skyDelta = 0;
  // Cap the sky on high-refresh panels and keep elapsed time for chart fades.
  const skyInterval = 1/60;
  const moving = () => !paused && !reduced.matches && !document.hidden;
  const active = card => card.visible;
  function frame(now) {
    request = 0;
    if (!moving()) return;
    const dt = previous ? Math.min((now - previous) / 1000, .1) : 0;
    previous = now;
    if (skyVisible) {
      skyDelta += dt;
      if (!dt || skyDelta >= skyInterval - .001) {
        skyTime += skyDelta;
        drawSky(skyTime, skyDelta);
        skyDelta = 0;
      }
    }
    for (const card of cards) {
      if (!active(card)) continue;
      // Keep the rasterized mesh and the other diagrams on the shared clock.
      const rate = card.scene === 'vision' ? 24 : 30;
      const previousTick = Math.floor(card.time * rate);
      card.time += dt;
      if (Math.floor(card.time * rate) !== previousTick) drawCard(card);
    }
    galleryDust.tick(dt);
    astroSky.tick(dt);
    if (skyVisible || cards.some(active) || galleryDust.visible() || astroSky.visible()) request = requestAnimationFrame(frame);
  }
  function schedule() {
    if (request) cancelAnimationFrame(request);
    request = 0;
    previous = 0;
    if (moving() && (skyVisible || cards.some(active) || galleryDust.visible() || astroSky.visible())) request = requestAnimationFrame(frame);
  }
  function syncMotion() {
    $('.sky-controls').hidden = false;
    motion.hidden = reduced.matches;
    motion.classList.toggle('paused', paused);
    motion.setAttribute('aria-label', paused ? motion.dataset.play : motion.dataset.pause);
    if (reduced.matches || paused) {
      // A pause mid-transition should leave a complete chart and name.
      leaveSky();
      current.instant = true;
      current.age = Math.min(current.age, PATTERN_SECONDS - SKY_FADE);
      current.fade = 0;
      if (reduced.matches) {
        galleryDust.refresh(true);
        astroSky.refresh(true);
        cards.forEach(card => {
          card.time = 0;
          card.ready = false;
          if (card.visible) drawCard(card);
        });
      }
      drawSky(reduced.matches ? 0 : skyTime, 0);
    }
    schedule();
  }
  motion.addEventListener('click', () => { paused = !paused; syncMotion(); });
  nextPattern.addEventListener('click', () => {
    leaveSky();
    autoChart(!moving());
    drawSky(reduced.matches ? 0 : skyTime, 0);
  });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', schedule);

  // Slides occupy the same rectangle. Keep overlapping skies live for the
  // dissolve, then stop the hidden renderer when visibility changes.
  const galleryPin = $('.gallery-pin');
  const galleryArt = all('.astro-sky, .gallery-particles');
  let galleryInView = false;
  function syncGalleryArt() {
    for (const art of galleryArt) {
      const visible = galleryInView && getComputedStyle(art.closest('.gallery-slide')).visibility === 'visible';
      if (art.classList.contains('astro-sky')) astroSky.visibility(visible);
      else galleryDust.visibility(art,visible);
    }
    schedule();
  }
  galleryPin.addEventListener('transitionend', e => {
    if (e.propertyName === 'visibility' && e.target.classList.contains('gallery-slide')) syncGalleryArt();
  });
  reduced.addEventListener('change', syncGalleryArt);
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === hero) {
          skyVisible = entry.isIntersecting;
          if (!skyVisible) leaveSky();
        } else if (entry.target === galleryPin) {
          galleryInView = entry.isIntersecting && entry.intersectionRatio >= .001;
          syncGalleryArt();
        } else {
          const card = cards.find(item => item.canvas === entry.target);
          card.visible = entry.isIntersecting;
          // Initialize a scene when its canvas enters the viewport.
          if (card.visible && (!card.ready || (card.scene === 'health' && !moving()))) drawCard(card);
        }
      }
      schedule();
    }, { threshold: [0, .001] });
    visibility.observe(hero);
    visibility.observe(galleryPin);
    cards.forEach(card => visibility.observe(card.canvas));
  } else {
    cards.forEach(card => { card.visible = true; });
    const checkGallery = () => {
      const box = galleryPin.getBoundingClientRect();
      const visible = box.bottom > 0 && box.top < innerHeight;
      if (visible === galleryInView) return;
      galleryInView = visible;
      syncGalleryArt();
    };
    window.addEventListener('scroll', checkGallery, { passive: true });
    window.addEventListener('resize', checkGallery);
    checkGallery();
  }

  // Align visible ink, including the dot at the end of the sentence. The
  // invisible margins of the first and last glyph differ between fonts.
  const title = $('#hero-h');
  const lead = $('.hero__lead');
  function alignWordmark() {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx?.measureText || !lead.getBoundingClientRect) return;
    const edges = node => {
      const style = getComputedStyle(node);
      const text = node.textContent.trim();
      ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      const first = ctx.measureText(text[0]);
      const last = ctx.measureText(text[text.length - 1]);
      let start = -(first.actualBoundingBoxLeft || 0);
      let end = last.width - (last.actualBoundingBoxRight || last.width);
      // WebKit can report the full advance as ink. Use Instrument Sans
      // side bearings (in em) for the outer letters of these two lines.
      if (!start && !end) {
        const em = parseFloat(style.fontSize);
        if (text.startsWith('r')) start = .073 * em;
        if (text.startsWith('A')) start = .036 * em;
        if (text.endsWith('i')) end = .067 * em;
        if (text.endsWith('.')) end = .076 * em;
      }
      end += parseFloat(style.letterSpacing) || 0;
      return { start, width: node.getBoundingClientRect().width - start - end };
    };
    lead.style.fontSize = lead.style.marginLeft = '';
    lead.classList.add('single-line');
    const word = edges(title);
    const line = edges(lead);
    title.style.marginLeft = -word.start + 'px';
    const fitSize = parseFloat(getComputedStyle(lead).fontSize) * word.width / line.width;
    if (fitSize >= 14 && fitSize <= 64) {
      lead.style.fontSize = fitSize + 'px';
      // Correct rounding of letter spacing at fractional pixel sizes.
      const fitted = edges(lead);
      lead.style.fontSize = fitSize * word.width / fitted.width + 'px';
      lead.style.marginLeft = -fitted.start + 'px';
    } else {
      lead.classList.remove('single-line'); // Let the sentence wrap on narrow screens.
      lead.style.marginLeft = -line.start + 'px';
    }
  }

  function resize() {
    alignWordmark();
    makeSky();
    pointerActive = false;
    drawSky(reduced.matches ? 0 : skyTime, 0);
    cards.forEach(card => {
      card.view = fit(card.canvas);
      card.ready = false;
      if (card.visible) drawCard(card);
    });
    galleryDust.refresh();
    astroSky.refresh();
  }
  resize();
  syncMotion();
  // Font metrics can change after the initial layout. Keep figures off the headline.
  document.fonts?.ready.then(() => {
    alignWordmark();
    releaseChart();
    layoutSky(field.w, field.h);
    Object.assign(current, place(current.chart, current.x, current.y, false));
    drawSky(reduced.matches ? 0 : skyTime, 0);
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    // Avoid repainting the galaxy for every pixel while a window is dragged.
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 130);
  });

  // The original beveled faces are baked into one transparent atlas. Each
  // row below gives its source x, width and left edge in the SVG viewBox.
  // Both r's reuse one texture while occupying separate places in the word.
  function installSignature() {
    const link = $('.signature');
    const parts = all('.signature-part');
    if (!link || !parts.length) return;
    const slices = [
      [0, 312, -2], [316, 523, 280], [843, 502, 817], [1349, 478, 1344],
      [0, 312, 1867], [1831, 451, 2173], [2286, 502, 2632], [2792, 137, 3177]
    ];
    const casts = new Map();
    let current, requested = false;

    function lift(part) {
      const faces = casts.get(part);
      if (!faces) return;
      part.classList.add('raised');
      faces.forEach(face => face.classList.add('raised'));
    }
    function prepare() {
      if (requested) return;
      requested = true;
      const atlas = new Image();
      atlas.decoding = 'async';
      atlas.onload = () => {
        const surfaces = document.createDocumentFragment();
        const wordmarkWidth = link.querySelector('svg').viewBox.baseVal.width;
        let index = 0;
        for (const part of parts) {
          const faces = [];
          for (const cell of part.querySelectorAll('.letter')) {
            const [x, width, left] = slices[index++];
            const face = document.createElement('canvas');
            face.className = 'casting';
            if (cell.classList.contains('ink-blue')) face.classList.add('ink-blue');
            face.setAttribute('aria-hidden', 'true');
            face.width = width;
            face.height = atlas.naturalHeight;
            face.style.width = width * 100 / wordmarkWidth + '%';
            face.style.left = left * 100 / wordmarkWidth + '%';
            const ctx = face.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(atlas, x, 0, width, face.height, 0, 0, width, face.height);
            faces.push(face);
            surfaces.append(face);
          }
          casts.set(part, faces);
        }
        link.append(surfaces);
        if (current) {
          link.getBoundingClientRect();
          lift(current);
        }
      };
      atlas.src = 'assets/wordmark.webp';
    }
    if ('IntersectionObserver' in window && matchMedia('(any-hover: hover)').matches) {
      const near = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        near.disconnect();
        prepare();
      }, { rootMargin: '500px 0px' });
      near.observe(link);
    }

    function reset() {
      if (!current) return;
      current.classList.remove('lit', 'raised');
      casts.get(current)?.forEach(face => face.classList.remove('raised'));
      current = null;
    }
    for (const part of parts) {
      part.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || current === part) return;
        reset();
        current = part;
        part.classList.add('lit');
        prepare();
        lift(part);
      });
      part.addEventListener('pointerleave', () => {
        if (current === part) reset();
      });
    }
    link.addEventListener('pointercancel', reset);
    link.addEventListener('pointerleave', reset);
    link.addEventListener('click', reset);
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
  }
  installSignature();

  // Each additional slide adds one viewport of normal document scroll.
  // There is no global wheel listener or scroll lock at either end.
  function installGallery() {
    const gallery = $('#projects');
    const pin = galleryPin;
    const track = $('.gallery-track');
    const count = $('.gallery-count');
    // Keep the single placeholder last even when a project is appended.
    if (track.lastElementChild !== placeholder) track.append(placeholder);
    const slides = [...track.children].filter(el => el.matches('.gallery-slide'));
    installProjectLinks(slides);
    const last = slides.length - 1;
    const page = n => String(n).padStart(2, '0');
    const limit = n => Math.max(0, Math.min(last, n));
    gallery.style.setProperty('--steps', last);
    count.lastElementChild.textContent = page(slides.length);
    placeholder.setAttribute('aria-label', slides.length + ' of ' + slides.length);
    const prev = $('.gallery-prev');
    const next = $('.gallery-next');
    const steps = slides.map((_, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-step';
      button.setAttribute('aria-label', 'View page ' + (i + 1) + ' of ' + slides.length);
      prev.before(button);
      return button;
    });
    const hold = .1;
    let current = -1, position = -1, frame = 0, drag = null, settle = null;

    function draw(p, destination) {
      if (reduced.matches) p = Math.round(p);
      if (position === p && destination == null) return;
      position = p;
      steps.forEach((step, i) => step.style.setProperty('--fill', clamp(1 - Math.abs(p - i))));
      // Hysteresis at each half-page boundary avoids trackpad flicker.
      const index = destination ?? (current >= 0 && Math.abs(p-current) < .535 ? current : Math.round(p));
      if (index === current) return;
      gallery.classList.toggle('can-dissolve', current >= 0 && galleryInView);
      current = index;
      count.firstElementChild.textContent = page(index + 1);
      prev.setAttribute('aria-disabled', String(index === 0));
      next.setAttribute('aria-disabled', String(index === last));
      slides.forEach((slide, i) => {
        if (i !== index && slide.contains(document.activeElement)) steps[index].focus({ preventScroll: true });
        slide.inert = i !== index;
        slide.setAttribute('aria-hidden', String(i !== index));
        if (index === i) steps[i].setAttribute('aria-current', 'step');
        else steps[i].removeAttribute('aria-current');
      });
      syncGalleryArt();
    }

    function offset() {
      return gallery.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top);
    }
    function travel() {
      return Math.max(1, gallery.offsetHeight - pin.offsetHeight);
    }
    function render(time) {
      frame = 0;
      if (drag && drag.active) return;
      // After a swipe, keep the art, text, arrows and progress in step.
      // A fresh scroll or a preference change takes priority immediately.
      if (settle && !reduced.matches && Math.abs(scrollY - settle.top) < 2) {
        if (settle.start == null) settle.start = time;
        const t = clamp((time - settle.start) / 620);
        draw(settle.from + (settle.to - settle.from) * smooth(t), settle.to);
        if (t < 1) return schedule();
      }
      settle = null;
      const progress = clamp(-offset() / travel()) * last;
      const start = Math.floor(progress);
      const x = clamp((progress - start - hold) / (1 - 2 * hold));
      draw(start + x * (.65 + .35 * x * (3 - 2 * x)));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function go(index) {
      if (index < 0 || index > last || !last) return;
      const start = offset(), length = travel();
      const top = scrollY + start + index * length / last;
      const pinned = start <= 1 && start >= -length - 1;
      if (pinned && !reduced.matches) settle = { from: position, to: index, top };
      window.scrollTo({ top, behavior: pinned || reduced.matches ? 'instant' : 'smooth' });
      schedule();
    }

    steps.forEach((button, i) => button.addEventListener('click', () => go(i)));
    prev.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    document.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (!gallery.contains(e.target) && (e.target !== document.body || offset() > 1 || offset() < -travel() - 1)) return;
      e.preventDefault();
      go(current + (e.key === 'ArrowRight' ? 1 : -1));
    });

    // Only translate predominantly horizontal trackpad gestures while pinned.
    // Vertical wheels, browser zoom and scrolling elsewhere are untouched.
    pin.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !e.cancelable) return;
      const y = -offset(), length = travel();
      if (y < -1 || y > length + 1) return;
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? length / Math.max(1, last) : 1;
      const advance = Math.min(length, Math.max(0, y + e.deltaX * units));
      e.preventDefault();
      window.scrollTo({ top: scrollY - y + advance, behavior: 'instant' });
    }, { passive: false });

    // A horizontal gesture is optional. Vertical pans and pinch zoom stay native.
    track.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('a, button')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: position, active: false };
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.x - e.clientX;
      if (!drag.active) {
        const dy = drag.y - e.clientY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; }
        settle = null;
        drag.at = position;
        drag.active = true;
      }
      draw(limit(drag.at + dx / track.clientWidth));
    });
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { x, at, active } = drag;
      drag = null;
      if (!active) return;
      const distance = x - e.clientX;
      const index = e.type !== 'pointerup' || Math.abs(distance) < Math.min(66, track.clientWidth * .13)
        ? Math.round(at) : limit(Math.round(at) + Math.sign(distance));
      go(index);
    }
    track.addEventListener('pointerup', release);
    track.addEventListener('lostpointercapture', release);
    track.addEventListener('pointercancel', release);

    gallery.classList.add('is-enhanced');
    $('.gallery-controls').hidden = count.hidden = false;
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    reduced.addEventListener('change', schedule);
    render();
  }
  installGallery();

})();

