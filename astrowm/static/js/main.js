/* ---------- star field ---------- */
(function () {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const colors = ["#e5f3ff", "#c2e0ff", "#80baff", "#79e0dc", "#ffda9e", "#ffad89"];
  // Illustrative labels for the simulated sky, independent of sky coordinates.
  const labels = [
    "Vega · α Lyr", "Sirius · α CMa", "Deneb · α Cyg", "Altair · α Aql",
    "Polaris · α UMi", "Rigel · β Ori", "Betelgeuse · α Ori", "Spica · α Vir",
    "Antares · α Sco", "Arcturus · α Boo", "Aldebaran · α Tau", "Capella · α Aur",
    "M31 · Andromeda", "M33 · Triangulum", "M51 · Whirlpool", "M104 · Sombrero"
  ];
  let labelIndex = Math.floor(Math.random() * labels.length);
  const labelDuration = 3.2;
  const tau = 2 * Math.PI;
  const driftX = 4.2, driftY = 1.1;
  const clamp = v => Math.max(0, Math.min(1, v));
  let stars = [], w = 0, h = 0, raf = 0, lastFrame = 0, elapsed = 0;
  let focus = null, clearFocus;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(w < 640 ? 450 : 1900, Math.round(w * h / 1050));
    let seed = 20261214;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    stars = Array.from({ length: n }, () => {
      const light = rnd();
      return {
        x: rnd() * w, y: rnd() * h, r: .32 + 1.48 * light ** 5,
        alpha: .20 + .36 * light, phase: rnd() * tau,
        color: colors[Math.floor(rnd() ** 1.65 * colors.length)]
      };
    });
    focus = null;
    syncAnimation();
  }

  function glow(x, y, r, color, opacity) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(.26, color + "50");
    g.addColorStop(1, color + "00");
    ctx.globalAlpha = opacity;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function star(x, y, r, color, alpha) {
    if (r > 1.1) glow(x, y, r * 7, color, alpha * .24 * clamp((r - 1.1) * 2));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    if (r < .8) {
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    if (r > 1.55) {
      ctx.globalAlpha = alpha * .42 * clamp((r - 1.55) * 3);
      ctx.fillStyle = "#f4fbff";
      ctx.fillRect(x - .46, y - r * 3.5, .92, r * 7);
      ctx.fillRect(x - r * 3, y - .46, r * 6, .92);
    }
  }

  function drawLabel(x, y, age) {
    const fade = clamp((labelDuration - age) / .85);
    const radius = w < 640 ? 20 : 26;
    const settle = (1 - clamp(age / .35)) ** 3;
    const ring = radius + 7 * settle;

    ctx.fillStyle = ctx.strokeStyle = "#fff";
    ctx.globalAlpha = .46 * fade;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, tau);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.globalAlpha = .32 * fade;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * tau / 4;
      const dx = Math.cos(a), dy = Math.sin(a);
      ctx.moveTo(x + dx * (ring - 4), y + dy * (ring - 4));
      ctx.lineTo(x + dx * (ring + 5), y + dy * (ring + 5));
      ctx.moveTo(x + Math.cos(a + .2) * ring, y + Math.sin(a + .2) * ring);
      ctx.arc(x, y, ring, a + .2, a + tau / 4 - .2);
    }
    ctx.stroke();

    // Keep the caption inside the visible sky, including taps near the edges.
    ctx.font = '12px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const margin = ctx.measureText(focus.label).width / 2 + 12;
    const tx = Math.min(w - margin, Math.max(margin, x));
    const offset = radius + 21;
    const ty = y + offset < h - 14 ? y + offset : y - offset;
    ctx.globalAlpha = .6 * fade * (1 - settle);
    ctx.fillText(focus.label, tx, ty);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const age = focus ? elapsed - focus.start : 0;
    if (age >= labelDuration) focus = null;
    // A single drift keeps the angular separation of neighboring stars stable.
    const dx = elapsed * driftX, dy = elapsed * driftY;
    const fx = focus && focus.x + age * driftX;
    const fy = focus && focus.y - age * driftY;

    for (const s of stars) {
      const x = s.screenX = (s.x + dx + 12) % (w + 24) - 12;
      const y = s.screenY = h + 12 - (h - s.y + dy + 12) % (h + 24);
      const twinkle = .88 + .12 * Math.sin(elapsed * (s.r + .4) + s.phase);
      const shade = .42 + .58 * clamp((Math.abs(x / w - .5) - .12) * 4);
      // Crossfade the selected star into the white marker instead of stacking light.
      const visibility = s === focus?.source ? clamp(1 - (labelDuration - age) / .85) : 1;
      star(x, y, s.r * (.86 + .14 * shade), s.color, s.alpha * twinkle * shade * visibility);
    }
    if (focus) drawLabel(fx, fy, motion.matches ? .45 : age);
  }

  function animate(now) {
    raf = requestAnimationFrame(animate);
    const delta = now - lastFrame;
    if (delta < 1000 / 24 - 1) return;
    elapsed += Math.min(delta, 100) / 1000;
    lastFrame = now;
    draw();
  }
  function syncAnimation() {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    draw();
    lastFrame = performance.now();
    if (!motion.matches) raf = requestAnimationFrame(animate);
  }

  // Listen through the transparent layout so links, video and text selection
  // retain their native behavior.
  document.addEventListener("click", e => {
    if (e.defaultPrevented || !e.detail || !window.getSelection().isCollapsed) return;
    if (!e.target.matches("html, body, main, section, .buttons, .cards, .tabs, .subtabs, .footer, .hero-content, .credits, .author-row, .section, .credits > div")) return;
    // Prefer a visible source near the tap. Empty sky reveals a new one.
    let source = null, best = 0;
    for (const s of stars) {
      const distance = Math.hypot(s.screenX - e.clientX, s.screenY - e.clientY);
      const score = (16 - distance) * s.r;
      if (score > best && s.screenX >= 0 && s.screenX < w && s.screenY >= 0 && s.screenY < h) {
        source = s;
        best = score;
      }
    }
    labelIndex = (labelIndex + 1 + Math.floor(Math.random() * (labels.length - 1))) % labels.length;
    focus = {
      source, x: source?.screenX ?? e.clientX, y: source?.screenY ?? e.clientY,
      start: elapsed, label: labels[labelIndex]
    };
    clearTimeout(clearFocus);
    if (motion.matches) {
      draw();
      clearFocus = setTimeout(() => { focus = null; draw(); }, labelDuration * 1000);
    }
  });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", syncAnimation);
  motion.addEventListener("change", () => { focus = null; syncAnimation(); });
  resize();
})();

/* ---------- result tables (values as printed in the paper) ---------- */
const P = "✓";
const PRETRAIN = {
  question: "How bright will the transient appear through a chosen filter at a future time?",
  subsets: ["All transients", "Saturated", "Bright-end", "Nominal"],
  note: ["peak magnitude m ≤ 18.5", "m < 13", "13 ≤ m < 14.5", "14.5 ≤ m ≤ 18.5"],
  metrics: ["NLL ↓", "RMSE ↓", "CRPS ↓"],
  rows: [
    ["ODE-RNN", "NeurIPS 19", P, "", [3.77, 140.66, 13.81], [9.14, 3266.35, 1725.93], [7.23, 636.21, 275.14], [3.74, 34.34, 9.54]],
    ["Neural Flows", "NeurIPS 21", P, "", [4.24, 213.86, 43.22], [11.32, 4531.87, 17282.70], [11.31, 1268.77, 449.28], [4.18, 68.29, 14.49]],
    ["ATAT", "A&A 24", P, "", [3.73, 122.79, 13.04], [8.83, 2795.66, 1387.93], [7.49, 584.85, 261.56], [3.70, 34.08, 9.37]],
    ["SELDON", "AAAI 26", P, "", [3.78, 152.04, 14.98], [9.94, 3519.46, 2053.11], [7.43, 711.53, 318.33], [3.75, 35.84, 9.95]],
    ["MOSES", "ICLR 26", P, "", [3.87, 140.89, 15.87], [9.53, 3242.29, 1725.69], [7.44, 637.83, 292.15], [3.84, 38.33, 11.51]],
    ["TiRex-2", "NeurIPS 26", P, "", [79.80, 221.22, 34.86], [55.68, 4905.94, 2251.99], [101.80, 1011.97, 522.58], [79.70, 79.31, 28.38]],
    ["NightLANP", "arXiv 26", P, "", [8.12, 142.67, 25.55], [10.60, 3046.08, 1835.05], [91.96, 734.76, 441.37], [7.58, 54.74, 20.15]],
    ["I-JEPA", "CVPR 23", P, P, [4.06, 143.18, 16.81], [9.35, 3266.82, 1780.66], [7.61, 679.28, 323.14], [4.03, 39.16, 12.18]],
    ["BTSbot", "ApJ 24", P, P, [4.21, 143.23, 15.91], [9.33, 3305.34, 1800.57], [7.28, 656.22, 290.74], [4.18, 36.90, 11.45]],
    ["DreamerV3", "Nature 25", P, P, [4.31, 142.23, 16.99], [9.88, 3270.72, 1941.19], [8.03, 652.52, 317.10], [4.28, 38.05, 12.15]],
    ["ORACLE-2O", "arXiv 26", P, P, [4.09, 141.93, 15.22], [9.31, 3276.56, 1751.33], [7.44, 653.58, 295.03], [4.06, 36.02, 10.80]],
    ["AstroWM", "Ours", P, P, [3.51, 114.69, 11.46], [8.46, 2622.68, 1232.93], [6.91, 528.03, 217.72], [3.48, 32.36, 8.29]],
  ],
};
const TASKS = {
  peak: {
    question: "How many days until this Type Ia supernova reaches peak brightness?",
    metrics: ["CRPS ↓", "MAE ↓"], digits: 3,
    note: "Time-to-peak prediction, in days. Linear probing: the pretrained model is frozen and only a task-specific head is trained.",
    groups: [
      ["Task-specific retraining", [["SALT3", "ApJ 21", P, "", [1.282, 1.734]], ["Rainbow", "A&A 24", P, "", [1.771, 2.353]], ["Superphot+", "ApJ 24", P, "", [3.315, 3.768]]]],
      ["Linear probing", [["ATAT", "A&A 24", P, "", [0.986, 1.281]], ["MOSES", "ICLR 26", P, "", [1.371, 1.715]], ["BTSbot", "ApJ 24", P, P, [1.529, 1.941]], ["ORACLE-2O", "arXiv 26", P, P, [1.536, 1.938]]]],
      [null, [["AstroWM", "Ours", P, P, [0.908, 1.239]]]],
    ],
  },
  window: {
    question: "How much longer can the telescope detect this transient as it fades?",
    metrics: ["NLL ↓", "IBS ↓"], digits: 3,
    note: "Detectability window estimation. NLL of the window duration and integrated Brier score (IBS); both are dimensionless.",
    groups: [
      ["Task-specific retraining", [["NFM-PF", "NeurIPS 23", P, "", [0.360, 0.059]], ["CoxSig", "ICML 24", P, "", [0.563, 0.115]], ["ConSurv", "NeurIPS 24", P, "", [0.313, 0.036]], ["ICALD", "ICLR 26", P, "", [0.277, 0.036]], ["cenreg", "ICML 26", P, "", [0.376, 0.033]]]],
      ["Linear probing", [["ATAT", "A&A 24", P, "", [0.312, 0.034]], ["MOSES", "ICLR 26", P, "", [0.329, 0.040]], ["BTSbot", "ApJ 24", P, P, [0.844, 0.044]], ["ORACLE-2O", "arXiv 26", P, P, [0.324, 0.038]]]],
      [null, [["AstroWM", "Ours", P, P, [0.237, 0.020]]]],
    ],
  },
  color: {
    question: "How red or blue will the transient appear at a future time?",
    metrics: ["CRPS ↓", "MAE ↓"], digits: 3,
    note: "We measure color as g − r, the difference in magnitude between the g and r bands.",
    groups: [
      ["Task-specific retraining", [["Rainbow", "A&A 24", P, "", [0.327, 0.428]], ["ProFITi", "AAAI 25", P, "", [0.150, 0.195]], ["LLapDiff", "ICML 26", P, "", [0.317, 0.348]]]],
      ["Linear probing", [["ATAT", "A&A 24", P, "", [0.122, 0.169]], ["MOSES", "ICLR 26", P, "", [0.180, 0.237]], ["BTSbot", "ApJ 24", P, P, [0.203, 0.228]], ["ORACLE-2O", "arXiv 26", P, P, [0.271, 0.288]]]],
      [null, [["AstroWM", "Ours", P, P, [0.108, 0.150]]]],
    ],
  },
};

/* ---------- copy BibTeX ---------- */
(function () {
  const btn = document.getElementById("copy"), bib = document.getElementById("bib");
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(bib.textContent); btn.textContent = "Copied"; }
    catch { const r = document.createRange(); r.selectNodeContents(bib); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = "Press ⌘C / Ctrl+C"; }
    setTimeout(() => (btn.textContent = "Copy BibTeX"), 2200);
  });
})();

/* -------- Navigation, chapters, benchmark statistics -------- */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = $('.nav'), menu = $('.menu-toggle');
  const compact = matchMedia('(max-width: 860px)');
  const benchNav = $('.bench-nav'), toggle = $('.bench-toggle'), submenu = $('#bench-links');
  const setSubmenu = open => {
    submenu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    setSubmenu(open && compact.matches);
  };
  compact.addEventListener('change', () => setMenu(false));
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  toggle.addEventListener('click', () => setSubmenu(submenu.hidden));
  benchNav.addEventListener('pointerenter', e => {
    if (!compact.matches && e.pointerType === 'mouse') setSubmenu(true);
  });
  benchNav.addEventListener('pointerleave', e => {
    if (!compact.matches && e.pointerType === 'mouse' && !submenu.contains(document.activeElement)) setSubmenu(false);
  });
  benchNav.addEventListener('focusout', e => {
    if (!compact.matches && !benchNav.contains(e.relatedTarget)) setSubmenu(false);
  });
  benchNav.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    setSubmenu(true);
    const items = [...submenu.querySelectorAll('a')];
    const i = items.indexOf(e.target);
    const next = e.key === 'ArrowDown' ? i + 1 : (i < 0 ? items.length : i) - 1;
    items[(next + items.length) % items.length].focus();
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!submenu.hidden && (!compact.matches || benchNav.contains(document.activeElement))) {
      if (submenu.contains(document.activeElement)) toggle.focus();
      setSubmenu(false);
    } else if (nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });
  const links = $$('#sections a[href^="#"]');
  const sections = links.map(a => $(a.hash));
  const mosaic = $('.mosaic'), wall = $('.wall');
  const peakWallScale = 6.2;
  function updateWall() {
    if (motion.matches) { wall.style.removeProperty('--zoom'); return; }
    const rect = mosaic.getBoundingClientRect();
    // The two centers coincide at 0. At 1 the mosaic just touches either edge.
    const distance = Math.min(1, Math.abs(2 * rect.top + rect.height - innerHeight) / (innerHeight + rect.height));
    const focus = (1 + Math.cos(Math.PI * distance)) / 2;
    // Interpolate the visible span of the picture so the large tiles
    // come into view near the center, then recede along the same path.
    const visibleSpan = (1 - focus) + focus / peakWallScale;
    wall.style.setProperty('--zoom', 1 / visibleSpan);
  }

  const progress = $('.progress'), brand = $('.brand');
  let pending = false, current;
  function update() {
    pending = false;
    const height = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / (height || 1))) + ')';
    const idx = scrollY <= 0 ? -1 : sections.reduce((j, section, i) => section.getBoundingClientRect().top < innerHeight * .36 ? i : j, -1);
    if (idx !== current) {
      current = idx;
      brand.classList.toggle('is-short', idx >= 0);
      brand.setAttribute('aria-label', (idx < 0 ? 'Astronomical World Model' : 'AstroWM') + ' home');
      links.forEach((a,i) => i === idx ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
      benchNav.classList.toggle('is-current', idx >= 0 && benchNav.contains(links[idx]));
    }
    updateWall();
  }
  function schedule(){if (!pending){ pending = true; requestAnimationFrame(update); }}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize', schedule);
  addEventListener('load',schedule);
  motion.addEventListener('change', updateWall);
  schedule();

  const player = $('#film-player'), start = $('#film-start'), chapters = $$('.chapters button');
  if (location.protocol !== 'file:') {
    for (const [code, label] of [['en','English'],['zh','简体中文']]) {
      const track = document.createElement('track');
      Object.assign(track, {kind:'subtitles', src:'static/media/'+code+'.vtt?v=11', srclang:code, label});
      player.append(track);
    }
  }
  const play = async () => {
    try { await player.play(); }
    catch { player.controls = true; start.hidden = false; }
  };
  player.addEventListener('play', () => { start.hidden = true; });
  player.addEventListener('ended', () => { start.hidden = false; });
  start.addEventListener('click',play);
  let pendingTime = null;
  function seek() {
    if (pendingTime === null || !player.readyState) return;
    player.currentTime = pendingTime;
    pendingTime = null;
  }
  player.addEventListener('loadedmetadata', seek);
  for (const chapter of chapters) chapter.addEventListener('click', () => {
    pendingTime = Number(chapter.dataset.time);
    seek();
    play();
    if (player.getBoundingClientRect().top < 60) player.scrollIntoView({block:'center'});
  });
  player.addEventListener('timeupdate', () => {
    const t = player.currentTime;
    chapters.forEach((b,i) => t >= +b.dataset.time && (!chapters[i+1] || t < +chapters[i+1].dataset.time)
      ? b.setAttribute('aria-current','true') : b.removeAttribute('aria-current'));
  });

  const stats = {
    events:'The pretraining dataset includes 2,870 transients for training, 537 for validation and 1,234 for testing.',
    visits:'ZTF recorded 124,097 observations from June 2018 to March 2026. Each forecast uses only earlier observations.',
    models:'We compared AstroWM with 21 other models across four tasks. The models vary by task.',
    tasks:'How bright will it get? When will it peak? How long will it stay visible? How will its color change?'
  };
  const choices = $$('.stats a'), detail = $('.stat-detail');
  function select(link) {
    const text = stats[link.dataset.stat];
    if (detail.textContent === text) return;
    choices.forEach(el => el.classList.toggle('is-active', el === link));
    detail.textContent = text;
  }
  for (const link of choices) {
    link.addEventListener('pointerenter', () => select(link));
    link.addEventListener('focus', () => select(link));
  }
  select(choices[0]);
})();
