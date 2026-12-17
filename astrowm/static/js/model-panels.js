/* Detail views of the AstroWM update–predict cycle. */
(() => {
  const date = day => new Date(day * 86400000).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC'
  });
  const range = (name, label, min, max) => `
    <label class="mp-slider">
      <span>${label}<output class="mp-${name}"></output></span>
      <input type="range" name="${name}" min="${min}" max="${max}" aria-label="${label}">
    </label>`;
  const syncRange = (input, value, text) => {
    input.value = value;
    input.setAttribute('aria-valuetext', text);
    input.previousElementSibling.querySelector('output').textContent = text;
    input.style.setProperty('--mp-fill', (value - input.min) / (input.max - input.min) * 100 + '%');
  };
  const heading = sn => `<div class="mp-heading">${sn.name}<small>${sn.id}</small></div>`;
  const blue = 'var(--arch-blue)', violet = 'var(--arch-purple)', orange = 'var(--arch-orange)';

  // Project 63×63 public ZTF alert measurements onto a common asinh scale.
  // Remove the sky level independently, leaving the same contrast at all epochs.
  function plotStamp(canvas, encoded) {
    const raw = atob(encoded);
    const data = new DataView(Uint8Array.from(raw, ch => ch.charCodeAt(0)).buffer);
    const pixels = Array.from({length: raw.length / 2}, (_, i) => data.getInt16(2 * i, true) / 8);
    const valid = pixels.filter(v => v !== -4096).sort((a, b) => a - b);
    const sky = valid[Math.floor(valid.length / 2)];
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(63, 63);
    pixels.forEach((v, i) => {
      const j = 4 * (63 * (62 - Math.floor(i / 63)) + i % 63);
      const t = Math.max(0, Math.min(1, .093 + .24 * Math.asinh((v - sky) / 25)));
      img.data[j] = 4 + t * 251;
      img.data[j + 1] = 11 + t * 244;
      img.data[j + 2] = 24 + t * 231;
      img.data[j + 3] = 255;
    });
    ctx.putImageData(img, 0, 0);
  }

  function observation(root, sn) {
    const { visits, channels } = ztfCutouts;
    const names = ['Science', 'Reference', 'Difference'];
    root.innerHTML = `
      <div class="mp-stage mp-observation">
        <div class="mp-main" role="group" aria-labelledby="mp-vision">
          <div class="mp-sample">
            <div class="mp-stamps">
              ${names.map(name => `<div>
                <div class="mp-stamp"><canvas width="63" height="63" role="img" aria-label="ZTF ${name.toLowerCase()} cutout"></canvas></div>
                ${name} <span>images</span></div>`).join('')}
            </div>
            <div class="mp-dates" role="group" aria-label="ZTF visit">
              ${sn.history.map(([day]) => `<button type="button">${date(day)}</button>`).join('')}
            </div>
          </div>
          <div class="mp-modality" id="mp-vision">Vision data</div>
        </div>
        <div class="mp-side" role="group" aria-labelledby="mp-photometric">
          <div class="mp-sample">
            ${heading(sn)}
            <div class="mp-values" aria-live="polite"></div>
            <svg class="mp-spark" viewBox="0 0 260 68" aria-hidden="true"></svg>
          </div>
          <div class="mp-modality" id="mp-photometric">Photometric data</div>
        </div>
      </div>`;
    const canvases = root.querySelectorAll('canvas');
    const buttons = root.querySelectorAll('.mp-dates button');
    function show(index) {
      buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', i === index));
      const [day, flux] = sn.history[index];
      const record = visits.find(v => Math.abs(v.date - day) < .00001);
      if (record) canvases.forEach((canvas, i) => plotStamp(canvas, record[channels[i]]));
      root.querySelector('.mp-values').innerHTML = `
        <div>Visit<b>${date(day)}, 2024</b></div>
        <div>r-band flux<b>${flux.toFixed(2)} nMgy</b></div>
        ${record ? `<div>Limiting magnitude<b>${record.limitingMag.toFixed(2)}</b></div>` : ''}`;
      const first = sn.history[0][0], span = sn.history[sn.history.length - 1][0] - first;
      const xy = sn.history.map(([d, f]) => [10 + 240 * (d - first) / span, 62 - f * .5]);
      root.querySelector('.mp-spark').innerHTML = `
        <path d="M10 61H250" stroke="#788ea8" opacity=".35"/>
        <polyline points="${xy.join(' ')}" fill="none" stroke="${blue}" stroke-width="1.7"/>
        ${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${index === i ? 5 : 3}" fill="${index === i ? '#fff' : blue}"/>`).join('')}
        <circle cx="${xy[index][0]}" cy="${xy[index][1]}" r="9" stroke="${blue}" fill="none"/>`;
    }
    buttons.forEach((btn, i) => btn.onclick = () => show(i));
    show(0);
    return {reset: () => show(0), destroy() {}};
  }

  function state(root, sn) {
    const history = sn.history;
    root.innerHTML = `
      <div class="mp-stage mp-state">
        <div class="mp-main">
          <svg viewBox="0 0 432 258" role="img" aria-label="Predict the next state, then update it with the next observation">
            <g fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M216 40A89 89 0 0 1 216 218 M291 154l9 6 10-6" stroke="${blue}"/>
              <path d="M216 218A89 89 0 0 1 216 40 M122 105l10-7 9 7" stroke="${violet}"/>
              <circle cx="216" cy="40" r="7" fill="#211636" stroke="${violet}"/>
              <circle cx="216" cy="218" r="7" fill="#0a1d35" stroke="${blue}"/>
              <g class="mp-comet">
                <path d="M145 75A89 89 0 0 1 216 40" stroke-width="4" stroke="currentColor" opacity=".55"/>
                <circle cx="216" cy="40" r="9" fill="currentColor" opacity=".35"/>
                <circle cx="216" cy="40" r="5" fill="#fff" stroke="currentColor"/>
              </g>
            </g>
            <g text-anchor="middle" fill="#e9f1ff" font-size="16">
              <text x="216" y="18">Current state</text>
              <text x="216" y="252">Predicted state</text>
              <text x="60" y="135" fill="${violet}">Update</text>
              <text x="372" y="135" fill="${blue}">Predict</text>
              <text class="mp-phase" x="216" y="126" font-size="19" font-weight="550"></text>
              <text class="mp-next" x="216" y="151" font-size="15"></text>
            </g>
          </svg>
        </div>
        <div class="mp-side">
          ${heading(sn)}
          <div class="mp-values"></div>
          <div class="mp-actions">
            <button type="button" class="mp-play"></button>
            <button type="button" class="mp-step">Next visit <span aria-hidden="true">→</span></button>
          </div>
        </div>
      </div>`;
    const play = root.querySelector('.mp-play');
    const comet = root.querySelector('.mp-comet');
    const phase = root.querySelector('.mp-phase');
    const next = root.querySelector('.mp-next');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let i, progress, playing, last, raf, visible = true, displayed, active = true;
    function paint() {
      const final = i === history.length - 1;
      const correcting = progress >= .5 && !final;
      const color = correcting || final ? violet : blue;
      comet.setAttribute('transform', `rotate(${final ? 0 : progress * 360} 216 129)`);
      comet.style.color = color;
      const key = 2 * i + Number(correcting);
      if (displayed === key) return;
      displayed = key;
      const [day, flux] = history[correcting ? i + 1 : i];
      const [future] = history[final ? i : i + 1];
      phase.textContent = final ? 'Updated' : correcting ? 'Updating' : 'Predicting';
      phase.setAttribute('fill', color);
      next.textContent = date(future);
      root.querySelector('.mp-step').innerHTML = final ? 'Replay' : 'Next visit <span aria-hidden="true">→</span>';
      root.querySelector('.mp-values').innerHTML = `
        <div>${correcting ? 'New visit' : 'Last visit'}<b>${date(day)}</b></div>
        <div>r-band flux<b>${flux.toFixed(2)} nMgy</b></div>
        <div>Visit<b>${i + (correcting ? 2 : 1)} / ${history.length}</b></div>`;
    }
    function advance() {
      i = (i + 1) % history.length;
      progress = 0;
      paint();
    }
    function tick(now) {
      if (last) progress += Math.min(now - last, 100) / (i === history.length - 1 ? 1000 : 4500);
      last = now;
      if (progress >= 1) advance();
      else paint();
      raf = requestAnimationFrame(tick);
    }
    function run(value) {
      playing = value;
      play.textContent = playing ? 'Pause' : 'Play';
      cancelAnimationFrame(raf);
      last = 0;
      if (active && playing && visible) raf = requestAnimationFrame(tick);
    }
    function reset() {
      i = progress = 0;
      paint();
      run(!reduce.matches);
    }
    play.onclick = () => run(!playing);
    root.querySelector('.mp-step').onclick = () => { run(false); advance(); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run(playing);
    });
    observer.observe(root);
    reset();
    return {reset, destroy() { active = false; observer.disconnect(); cancelAnimationFrame(raf); }};
  }

  // One-dimensional illustrations of the paper's two squared state distances.
  // For multi-hop, a quadratic drift 2b(t/10)² gives the exact discrepancy
  // 4bρ(1−ρ) between a 10-day step and a pair of shorter steps.
  function dynamics(root) {
    let multi = false;
    root.innerHTML = `
      <div class="mp-stage mp-dynamics">
        <div class="mp-main">
          <h3 class="mp-consistency" id="mp-consistency-title">Dynamic consistency</h3>
          <div class="mp-tabs" role="group" aria-labelledby="mp-consistency-title">
            <button type="button">Next-hop prediction</button>
            <button type="button">Multi-hop invariance</button>
          </div>
          <svg class="mp-paths" viewBox="0 0 460 182" role="img"></svg>
        </div>
        <div class="mp-side">
          <div class="mp-loss">Illustrative loss <b></b></div>
          ${range('gap', 'State gap', 0, 100)}
          ${range('split', 'Split at', 2, 8)}
        </div>
      </div>`;
    const tabs = root.querySelectorAll('.mp-tabs button');
    const gap = root.querySelector('[name="gap"]');
    const split = root.querySelector('[name="split"]');
    const splitRow = split.parentElement;
    const paths = root.querySelector('.mp-paths');
    function draw() {
      const days = +split.value;
      const rho = days / 10;
      const magnitude = +gap.value / 100;
      const delta = multi ? 4 * magnitude * rho * (1 - rho) : magnitude;
      const target = 64 + 72 * delta;
      const x = 44 + 316 * rho;
      syncRange(gap, gap.value, magnitude.toFixed(2));
      syncRange(split, days, `${days} d + ${10 - days} d`);
      root.querySelector('.mp-loss b').textContent = (delta ** 2).toFixed(4);
      paths.setAttribute('aria-label', multi
        ? `Direct versus split prediction after 10 days, state gap ${delta.toFixed(3)}`
        : `Prediction versus updated state at the next visit, state gap ${delta.toFixed(2)}`);
      paths.innerHTML = `
        <g stroke="#4b698f" fill="none" opacity=".75">
          <path d="M44 36V151 M360 36V151" stroke-dasharray="3 5"/>
          <path d="M44 151H360" />
        </g>
        <path d="M44 96Q172 15 360 64" fill="none" stroke="${blue}" stroke-width="2.3"/>
        ${multi ? `
          <path d="M44 96Q${(44+x)/2} 125 ${x} 127 Q${(360+x)/2} 124 360 ${target}"
            fill="none" stroke="${violet}" stroke-dasharray="5 4" stroke-width="2"/>
          <circle cx="${x}" cy="127" r="5" stroke="${violet}" stroke-width="2" fill="#110e28"/>
          <text x="${x}" y="112" text-anchor="middle" fill="${violet}">Day ${days}</text>`
          : `<path d="M263 ${target}H360" fill="none" stroke="${violet}" stroke-width="1.6" stroke-dasharray="4 4"/>`}
        <circle cx="44" cy="96" r="6" fill="white"/>
        <circle cx="360" cy="64" r="6" fill="${blue}"/>
        <circle cx="360" cy="${target}" r="7" fill="${delta < .13 ? 'none' : '#231331'}" stroke="${violet}" stroke-width="2.2"/>
        <path d="M374 64h9v${target - 64}h-9" stroke="${orange}" stroke-width="1.8" fill="none"/>
        <g font-size="15" text-anchor="middle">
          <text x="170" y="24" fill="${blue}">${multi ? 'Single step' : 'Predicted state'}</text>
          <text x="${multi ? 174 : 186}" y="${multi ? 86 : target + 5}" fill="${violet}">${multi ? 'Two steps' : 'Updated state'}</text>
          <text x="420" y="${(64 + target)/2 + 5}" fill="${orange}">${delta.toFixed(3)}</text>
          <text x="44" y="176" fill="#c7d6ec">Now</text>
          <text x="360" y="176" fill="#c7d6ec">${multi ? 'Day 10' : 'Next visit'}</text>
        </g>`;
    }
    function select(index) {
      multi = index === 1;
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index));
      splitRow.hidden = !multi;
      const label = multi ? 'Drift strength' : 'State gap';
      gap.previousElementSibling.firstChild.textContent = label;
      gap.setAttribute('aria-label', label);
      draw();
    }
    tabs.forEach((btn, i) => btn.onclick = () => select(i));
    gap.oninput = split.oninput = draw;
    function reset() {
      gap.value = 65;
      split.value = 4;
      select(0);
    }
    reset();
    return {reset, destroy() {}};
  }

  function forecast(root, sn) {
    const {points, history, at} = sn;
    const first = history[0][0], end = points[points.length - 1][0];
    const width = 470;
    const x = d => 38 + 407 * (d - first) / (end - first);
    // Now is a measured anchor. Subsequent visits are irregularly spaced in time.
    const visits = [[at, null, history[history.length - 1][1]], ...points];
    const offsets = visits.map(([day]) => day - at);
    let reveal = false;
    root.innerHTML = `
      <div class="mp-stage mp-forecast">
        <div class="mp-main">
          <div class="mp-legend"><span>r-band flux · nMgy</span><span>Forecast</span><span>Observed</span></div>
          <svg class="mp-curve" viewBox="0 0 ${width} 202" role="img" aria-label="Forecast and observed r-band flux"></svg>
          ${range('time', 'Look ahead', 0, end - at)}
        </div>
        <div class="mp-side">
          ${heading(sn)}
          <div class="mp-values" aria-live="polite"></div>
          <button class="mp-reveal" type="button"></button>
        </div>
      </div>`;
    const time = root.querySelector('[name="time"]');
    const toggle = root.querySelector('.mp-reveal');
    const curve = root.querySelector('.mp-curve');
    time.step = 'any';
    time.parentElement.style.marginInline = `${100 * x(at) / width}% ${100 * (1 - x(end) / width)}%`;
    const y = f => 167 - f * 1.19;
    const line = (series, stroke, width = 2) =>
      `<polyline points="${series.map(([d, f]) => x(d) + ',' + y(f)).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
    const dot = (d, f, fill, r) => `<circle cx="${x(d)}" cy="${y(f)}" r="${r}" fill="${fill}" stroke="#0c182c" stroke-width="1.25"/>`;
    let selected;
    function draw(n) {
      selected = n;
      const [day, predicted, actual] = visits[n];
      const horizon = Math.round(day - at);
      syncRange(time, offsets[n], n ? '+' + horizon + ' days' : 'Now');
      toggle.textContent = reveal ? 'Hide observations' : 'Reveal observations';
      toggle.setAttribute('aria-pressed', reveal);
      root.querySelector('.mp-values').innerHTML = `
        <div>Forecast · ${date(day)}<b>${n ? predicted.toFixed(2) + ' nMgy' : '—'}</b></div>
        <div>Observed<b>${!n || reveal ? actual.toFixed(2) + ' nMgy' : '—'}</b></div>`;
      const forecasts = [history[history.length - 1], ...points];
      curve.innerHTML = `
        <defs><linearGradient id="mp-forecast" x2="0" y2="1">
          <stop stop-color="${blue}" stop-opacity=".22"/><stop offset="1" stop-color="${blue}" stop-opacity="0"/>
        </linearGradient></defs>
        <g fill="#b2c4da" font-size="14">
          ${[0, 40, 80, 120].map(f => `
            <path d="M38 ${y(f)}H445" stroke="#87b6eb" stroke-opacity=".16"/>
            <text x="30" y="${y(f)+5}" text-anchor="end">${f}</text>`).join('')}
          <path d="M${x(at)} 5V167" stroke="#ccddf0" stroke-dasharray="3 4"/>
          <text x="${x(at)}" y="195" text-anchor="middle">Now</text>
          ${[5,10,15,20].map(d => `<text x="${x(at+d)}" y="195" text-anchor="middle">+${d}d</text>`).join('')}
        </g>
        <path d="M${x(at)} 167 L${forecasts.map(([d,f]) => x(d)+','+y(f)).join(' ')} V167Z" fill="url(#mp-forecast)"/>
        ${line(history, '#cbdbed', 1.6)}
        ${history.map(([d,f]) => dot(d,f,'white',3.4)).join('')}
        ${line(forecasts, blue, 2.5)}
        <path d="M${x(day)} 5V167" stroke="${blue}" stroke-width="1.6" stroke-opacity=".8"/>
        ${points.map(([d,f],i) => dot(d,f,blue,i + 1 === n ? 6 : 3)).join('')}
        ${reveal ? points.map(([d,,f]) => dot(d,f,'white',3.5)).join('') : ''}
        <circle cx="${x(day)}" cy="${y(predicted ?? actual)}" r="10" fill="none" stroke="${blue}" stroke-width="1.3"/>`;
    }
    time.oninput = () => {
      const target = time.valueAsNumber;
      draw(offsets.reduce((best, d, i) => Math.abs(d - target) < Math.abs(offsets[best] - target) ? i : best, 0));
    };
    time.onkeydown = event => {
      const last = visits.length - 1;
      const keys = {ArrowLeft: selected - 1, ArrowDown: selected - 1, ArrowRight: selected + 1,
        ArrowUp: selected + 1, Home: 0, End: last, PageUp: selected + 2, PageDown: selected - 2};
      if (!(event.key in keys)) return;
      event.preventDefault();
      draw(Math.max(0, Math.min(last, keys[event.key])));
    };
    toggle.onclick = () => { reveal = !reveal; draw(selected); };
    function reset() { reveal = false; draw(2); }
    reset();
    return {reset, destroy() {}};
  }

  window.createAstroPanel = (element, stage) => {
    const sn = supernovaExamples.find(example => example.id === ztfCutouts.id);
    return {observation, state, dynamics, forecast}[stage](element, sn);
  };
})();
