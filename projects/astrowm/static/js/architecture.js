/* Interactive update–predict loop and the long-term memory demonstration. */
(() => {
  const root = document.getElementById('architecture');
  if (!root) return;

  const series = (length, draw) => Array.from({length}, (_, i) => draw(i)).join('');
  const stages = {
    observation: {
      label: 'Observation',
      compact: 'Observe',
      detail: 'Each visit adds images and a brightness measurement in one filter.',
      art: `
        <path d="M18 58H9V12H55V18M24 64H15V18H61V24" opacity=".5"/>
        <rect x="21" y="24" width="45" height="45" rx="3" fill="#0b1c38"/>
        <g fill="currentColor" stroke="none">
          <circle cx="28" cy="39" r="1.2"/><circle cx="54" cy="31" r="1.3"/>
          <circle cx="34" cy="59" r=".9"/><circle cx="59" cy="54" r="1.3"/>
          <circle cx="30" cy="30" r=".8"/><circle cx="55" cy="62" r=".8"/>
        </g>
        <circle cx="44" cy="46" r="16" stroke="none" fill="url(#arch-starlight)"/>
        <path d="M44 32Q45 45 56 46Q45 47 44 60Q43 47 32 46Q43 45 44 32" fill="white" stroke="none"/>`
    },
    memory: {
      label: 'Memory',
      detail: 'Surprising observations carry more weight. Older observations have less influence over time.',
      art: `
        ${[46,34,22].map(y => `<path d="M9 ${y}l31 -14 31 14v7L40 ${y+21} 9 ${y+7}Z" fill="#362665"/>
          <path d="M9 ${y}l31 -14 31 14 -31 14Z" fill="url(#arch-plate)"/>`).join('')}
        <path d="M24.5 15l31 14M40 8l31 14M24.5 29l31 -14M40 36v7m0 5v7m0 5v7" opacity=".6"/>`
    },
    state: {
      label: 'State update',
      compact: 'Update',
      detail: 'Each observation corrects the predicted state before AstroWM forecasts again.',
      art: `
        <circle cx="40" cy="40" r="28" fill="url(#arch-starlight)" stroke="none"/>
        ${[-55, 0, 55].map(angle => `<ellipse cx="40" cy="40" rx="34" ry="14" transform="rotate(${angle} 40 40)" opacity=".8"/>`).join('')}
        <circle cx="40" cy="40" r="5" fill="white"/>
        <circle cx="21" cy="12" r="2.5" fill="currentColor"/>
        <circle cx="72" cy="45" r="2" fill="currentColor"/>`
    },
    dynamics: {
      label: 'Dynamics',
      detail: 'A single long step and several short steps should reach similar states.',
      art: `
        <path d="M10 55C11 10 56 5 69 26" stroke-width="2"/>
        <path d="M10 55Q20 69 36 61T54 42T69 26" stroke-dasharray="3 4"/>
        <g fill="#102641"><circle cx="36" cy="61" r="3.5"/><circle cx="54" cy="42" r="3.5"/></g>
        <circle cx="10" cy="55" r="4" fill="currentColor"/><circle cx="69" cy="26" r="4" fill="white"/>
        <path d="M34 10l6 3 -2 7" stroke-width="2"/>`
    },
    forecast: {
      label: 'Forecast',
      detail: 'AstroWM predicts future brightness from the current state and observing conditions.',
      art: `
        <path d="M9 11V66H73" opacity=".52"/>
        <path d="M36 32Q47 5 56 14T74 26L74 56Q59 52 52 42T36 32Z" fill="url(#arch-band)" stroke="none"/>
        <path d="M36 32C51 9 53 36 74 41" stroke-width="2.2"/>
        <path d="M15 58Q29 55 36 32" stroke="#f7faff"/>
        ${[[15,58],[24,53],[30,46],[36,32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="white" stroke="none"/>`).join('')}`
    }
  };

  // A curved transient light profile with a variable gap at the latest measurement.
  const profile = peak => `M8 147 C66 147 69 ${peak} 122 ${peak} S192 124 252 145`;
  const reading = profile(20);
  const polar = (day, r) => {
    const a = (day - 15) * Math.PI / 20;
    return [120 + r * Math.sin(a), 109 - r * Math.cos(a)];
  };
  const point = (day, r) => polar(day, r).join(' ');
  const arc = day => `M${point(0, 91)} A91 91 0 ${day > 20 ? 1 : 0} 1 ${point(day, 91)}`;

  // An isometric 10 × 10 plate. Draw back to front for the exposed edges,
  // then order the tiles by screen column for the left-to-right time control.
  const plate = series(100, i => {
    const row = Math.floor(i / 10), column = i % 10;
    const x = 162 + (column - row) * 16, y = 10 + (column + row) * 7.75;
    return `<use href="#arch-tile" class="arch-cell" x="${x}" y="${y}"/>`;
  });
  const key = (weight, label) => `
    <span data-weight="${weight}">
      <span><svg viewBox="-17 -9 34 23" aria-hidden="true"><use href="#arch-tile"/></svg>${label}</span>
      <b></b>
    </span>`;

  root.innerHTML = `
    <svg class="arch-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <radialGradient id="arch-starlight">
          <stop stop-color="#9ed1ff"/><stop offset=".38" stop-color="#709fff" stop-opacity=".5"/><stop offset="1" stop-color="#5796fd" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="arch-plate" x2="1" y2=".8">
          <stop stop-color="#aa99ff"/><stop offset="1" stop-color="#4e3391"/>
        </linearGradient>
        <linearGradient id="arch-band" x2="0" y2="1">
          <stop stop-color="#75caff" stop-opacity=".4"/><stop offset="1" stop-color="#488bff" stop-opacity=".03"/>
        </linearGradient>
        <linearGradient id="arch-sheen" x2=".35" y2="1">
          <stop stop-color="white" stop-opacity=".32"/><stop offset=".45" stop-color="white" stop-opacity="0"/>
          <stop offset="1" stop-color="#291961" stop-opacity=".22"/>
        </linearGradient>
        <g id="arch-tile" stroke-linejoin="round">
          <path fill="currentColor" d="M-14 0L0 -6.75 14 0V5L0 11.75 -14 5Z"/>
          <path fill="#160831" opacity=".51" d="M-14 0L0 6.75V11.75L-14 5Z"/>
          <path fill="#100725" opacity=".72" d="M14 0L0 6.75V11.75L14 5Z"/>
          <path fill="url(#arch-sheen)" stroke="white" stroke-opacity=".32" stroke-width=".65" d="M-14 0L0 -6.75 14 0 0 6.75Z"/>
        </g>
      </defs>
    </svg>
    <div class="arch-flow" role="group" aria-label="Explore the update and prediction loop">
      <div class="arch-return" aria-hidden="true">Next observation</div>
      <svg class="arch-circuit" aria-hidden="true" fill="none"></svg>
      ${Object.entries(stages).map(([name, stage]) => `
        <button type="button" data-stage="${name}" aria-controls="${name === 'memory' ? 'arch-memory' : 'arch-detail'}" aria-label="${stage.label}">
          <svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"
              stroke-linejoin="round" stroke-linecap="round">${stage.art}</svg>
          <span>${stage.compact ? `<span class="arch-full">${stage.label}</span><span class="arch-short">${stage.compact}</span>` : stage.label}</span>
        </button>`).join('')}
    </div>
    <button type="button" class="arch-reset">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.4">
        <path d="M1.8 1.8v4h4m-4 0a6 6 0 1 1 .7 5.4"/>
      </svg>Reset
    </button>
    <div class="arch-explain" id="arch-description" aria-live="polite"></div>
    <div id="arch-memory" class="arch-demo" role="group" aria-label="Illustrated long-term memory update">
      <div class="arch-signal" data-hint="Drag the blue curve away from the white one to give the new observation more weight.">
        <div class="arch-heading" id="arch-surprise-label">Memory surprise</div>
        <div class="arch-art">
          <div class="arch-signal-input">
            <div class="arch-scale">
              <span aria-hidden="true">High</span>
              <input id="arch-surprise" aria-labelledby="arch-surprise-label" aria-orientation="vertical"
                     type="range" min="0" max="100" value="0">
              <span aria-hidden="true">Low</span>
            </div>
            <svg class="arch-graph" viewBox="0 0 260 168" aria-hidden="true">
              <g stroke="currentColor" opacity=".18">
                ${series(5, i => `<path d="M8 ${20 + i*32}h244"/>`)}
                ${series(7, i => `<path d="M${8 + i*40.67} 20v128"/>`)}
              </g>
              <path d="${reading}V148H8Z" fill="url(#arch-band)" opacity=".65"/>
              <path d="${reading}" stroke="#f6faff" stroke-width="3.5" fill="none"/>
              <path class="arch-prediction" stroke="var(--arch-blue)" stroke-width="2.2" fill="none"/>
              <path class="arch-gap" stroke="var(--arch-yellow)" stroke-width="2.5"/>
              <circle class="arch-peak" cx="122" r="5" fill="var(--arch-blue)" stroke="#102641"/>
              <circle cx="122" cy="20" r="4.5" fill="white" stroke="#102641"/>
            </svg>
          </div>
        </div>
        <div class="arch-key">
          <span class="arch-observed">Observed</span><span class="arch-expected">Predicted</span>
        </div>
      </div>
      <div class="arch-memory" data-hint="Dark purple shows how much memory has faded. Light purple shows what remains. Yellow shows the new observation’s weight.">
        <div class="arch-heading">Memory reconfiguration</div>
        <div class="arch-art">
          <svg viewBox="0 0 324 164" aria-hidden="true" class="arch-matrix">${plate}</svg>
        </div>
        <div class="arch-key arch-readings" id="arch-weights" aria-live="polite" aria-atomic="true">
          ${key('dim', 'Decayed')}
          ${key('old', 'Retained')}
          ${key('new', 'New evidence')}
        </div>
      </div>
      <div class="arch-decay" data-hint="Turn the clock forward to dim more purple tiles, or back to brighten them again.">
        <div class="arch-heading">Elapsed time</div>
        <div class="arch-art">
          <svg class="arch-clock" viewBox="0 0 240 216" role="slider" aria-label="Days between observations"
              aria-valuemin="0" aria-valuemax="30" tabindex="0">
            <circle cx="120" cy="109" r="91" stroke="#294363" stroke-width="1" fill="#091629" fill-opacity=".56"/>
            <path d="${arc(30)}" fill="none" stroke="#223c5c" stroke-width="4" stroke-linecap="round"/>
            <path class="arch-interval" fill="none" stroke="var(--arch-blue)" stroke-width="4" stroke-linecap="round"/>
            <g stroke="#aacfff" stroke-linecap="round">
              ${series(31, i => `<path d="M${point(i, 81)}L${point(i, i%5 ? 77 : 73)}" stroke-opacity="${i%5 ? .55 : 1}" stroke-width="${i%5 ? 1.1 : 2}"/>`)}
            </g>
            <g text-anchor="middle" fill="#bcd2ef" font-size="12">
              ${series(7, i => `<text x="${polar(i*5,59)[0]}" y="${polar(i*5,59)[1]+4}">${i*5}</text>`)}
            </g>
            <g class="arch-hand">
              <path d="M117 109L120 63L123 109Z" fill="var(--arch-blue)"/>
              <path d="M120 35V18" stroke="var(--arch-blue)" stroke-width="3"/>
              <circle cx="120" cy="18" r="14" fill="#84beff" fill-opacity=".18"/>
              <circle class="arch-knob" cx="120" cy="18" r="7.5" fill="white" stroke="var(--arch-blue)" stroke-width="3"/>
            </g>
            <circle cx="120" cy="109" r="5" fill="white" stroke="var(--arch-blue)" stroke-width="2"/>
          </svg>
        </div>
        <div class="arch-key arch-readings">
          <span>Days <b class="arch-days"></b></span>
          <span>Decay <b class="arch-loss"></b></span>
        </div>
      </div>
    </div>
    <div id="arch-detail" class="arch-detail" role="group" hidden></div>`;

  const $ = s => root.querySelector(s);
  const flow = $('.arch-flow');
  const buttons = Array.from(flow.querySelectorAll('[data-stage]'));
  const circuit = $('.arch-circuit');
  // Start six units into a 100-unit lap. Offset each dash by its own length
  // so every stroke ends at the head, including on WebKit.
  const light = (color, width, opacity = 1, tail = .01) =>
    `<use href="#arch-route" stroke="${color}" stroke-width="${width}" opacity="${opacity}"
        stroke-dasharray="${tail} ${100 - tail}" style="animation-delay:calc(var(--arch-lap) * ${(tail - 6) / 100})"/>`;
  // Cut the five icon areas out of the whole route, including the glow and
  // tail. Keep the static dashes in pixels and the moving pulse in lap units.
  function drawCircuit() {
    const w = flow.clientWidth, h = flow.clientHeight;
    if (!w || !h) return;
    const size = buttons[0].querySelector('svg').clientWidth;
    const y = parseFloat(getComputedStyle(flow).paddingTop) + size / 2;
    const xs = buttons.map((_, i) => w * (i + .5) / buttons.length);
    const left = xs[0], right = xs[xs.length - 1], top = 4;
    const path = `M${left} ${y}H${right}V${top + 10}q0 -10 -10 -10H${left + 10}q-10 0 -10 10V${y}Z`;
    const r = size * .56, a = w < 500 ? 2.5 : 3.8;
    const forward = xs.slice(1).map(x => `M${x - r - a * 2} ${y - a}l${a} ${a} -${a} ${a}`).join('');
    const back = [.3,.7].map(k => `M${w*k + a} ${top - a}l-${a} ${a} ${a} ${a}`).join('');
    circuit.setAttribute('viewBox', `0 0 ${w} ${h}`);
    circuit.innerHTML = `
      <defs>
        <mask id="arch-route-mask" maskUnits="userSpaceOnUse" x="0" y="-12" width="${w}" height="${h + 12}">
          <rect y="-12" width="${w}" height="${h + 12}" fill="white"/>
          ${xs.map(x => `<rect x="${x-r}" y="${y-r}" width="${r*2}" height="${r*2}" fill="black"/>`).join('')}
        </mask>
        <path id="arch-route" d="${path}" pathLength="100"/>
      </defs>
      <g mask="url(#arch-route-mask)" stroke-linecap="round" stroke-linejoin="round">
        <path d="${path}" stroke="#78abdf" stroke-width="1.1" stroke-dasharray="4 5" opacity=".65"/>
        <path d="${forward}${back}" stroke="#98bde6" stroke-width="1.4"/>
        <g class="arch-stream">
          ${series(9, i => light('#53aaff', 1 + i * .34, .08 + i * .035, (9 - i) * .36))}
          ${light('#408dff', a * 5.4, .14)}
          ${light('#419cff', a * 3.6, .34)}
          ${light('#86caff', a * 2.6)}
          ${light('#f6fdff', a * 1.85)}
        </g>
      </g>`;
  }
  drawCircuit();
  new ResizeObserver(drawCircuit).observe(flow);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      circuit.classList.toggle('arch-paused', !entry.isIntersecting);
    }).observe(flow);
  }
  const memory = $('.arch-demo');
  const detail = $('.arch-detail');
  const description = $('#arch-description');
  let active, panel;
  function describe(text) {
    if (description.textContent !== text) description.textContent = text;
  }
  function select(name) {
    const stage = stages[name];
    describe(stage.detail);
    if (name === active) return;
    panel?.destroy();
    panel = null;
    detail.replaceChildren();
    active = name;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.stage === name));
    }
    memory.hidden = name !== 'memory';
    detail.hidden = !memory.hidden;
    if (memory.hidden) {
      detail.setAttribute('aria-label', stage.label + ' details');
      panel = window.createAstroPanel(detail, name);
    }
    $('.arch-reset').setAttribute('aria-label', 'Reset ' + stage.label.toLowerCase());
  }
  function preview(element, text) {
    const restore = () => describe(stages[active].detail);
    element.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') describe(text);
    });
    element.addEventListener('pointerleave', restore);
    element.addEventListener('focusin', () => describe(text));
    element.addEventListener('focusout', restore);
  }
  buttons.forEach((button, i) => {
    const name = button.dataset.stage;
    preview(button, stages[name].detail);
    button.addEventListener('click', () => select(name));
    button.addEventListener('keydown', e => {
      const keys = {ArrowLeft: i-1, ArrowRight: i+1, Home: 0, End: buttons.length-1};
      if (!Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      const target = buttons[(keys[e.key] + buttons.length) % buttons.length];
      target.focus();
      select(target.dataset.stage);
    });
  });
  for (const module of memory.querySelectorAll('[data-hint]')) preview(module, module.dataset.hint);


  const surprise = $('#arch-surprise');
  const dial = $('.arch-clock');
  const graph = $('.arch-graph');
  const tiles = [...root.querySelectorAll('.arch-cell')]
    .sort((a, b) => a.x.baseVal.value - b.x.baseVal.value);
  const weights = root.querySelectorAll('#arch-weights b');
  let days = 0;
  let lastDimCount = 0, lastOldCount = tiles.length;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hops = new WeakMap();

  // Move only the tiles crossing a color boundary, in step with the color fade.
  function recolor(cell, weight, delay) {
    hops.get(cell)?.cancel();
    cell.style.setProperty('--arch-delay', delay + 'ms');
    if (cell.dataset.weight && !reducedMotion.matches && cell.animate) {
      hops.set(cell, cell.animate([
        {transform: 'translateY(0)'},
        {transform: 'translateY(-3.5px)', offset: .33},
        {transform: 'translateY(.7px)', offset: .68},
        {transform: 'translateY(0)'}
      ], {duration: 300, delay, easing: 'ease-in-out'}));
    }
    cell.dataset.weight = weight;
  }
  const clamp = (n, max) => Math.max(0, Math.min(max, Math.round(n)));
  const percent = n => Math.round(n * 100) + '%';

  function update() {
    const gap = Number(surprise.value) / 100;
    const level = gap < .5 ? 'Low surprise' : 'High surprise';
    const peak = 20 + 100 * gap;
    $('.arch-prediction').setAttribute('d', profile(peak));
    $('.arch-peak').setAttribute('cy', peak);
    $('.arch-gap').setAttribute('d', `M122 20V${peak}`);
    surprise.style.setProperty('--arch-fill', percent(gap));
    surprise.setAttribute('aria-valuetext', `${level}, ${percent(gap)} of the illustrated gap`);

    // astrowm/model/{config,memory}.py. The sketch maps the visual gap to a
    // surprise score of 0–5. Actual surprise depends on the full distribution.
    const write = 1 - Math.pow(1 + 5 * gap, -.31);
    // Of the previous vector's share, elapsed time attenuates a fraction.
    // Round the two boundaries so each tile is 1% and the labels sum to 100%.
    const decay = 1 - Math.exp(-days / 10);
    const oldCount = tiles.length - Math.round(write * tiles.length);
    const dimCount = Math.round(oldCount * decay);
    const counts = [dimCount, oldCount - dimCount, tiles.length - oldCount];
    weights.forEach((label, i) => {
      const value = percent(counts[i] / tiles.length);
      if (label.textContent !== value) label.textContent = value;
    });

    // Each boundary sweeps in the direction of the change, including on rewind.
    const delayAt = (i, from, to) => {
      const rank = from < to ? i - from : from - 1 - i;
      return Math.max(0, rank) * Math.min(24, 240 / Math.max(1, Math.abs(to - from)));
    };
    tiles.forEach((cell, i) => {
      const weight = i >= oldCount ? 'new' : i < dimCount ? 'dim' : 'old';
      const before = cell.dataset.weight;
      if (before === weight) return;
      const delay = weight === 'new' || before === 'new'
        ? delayAt(i, lastOldCount, oldCount) : delayAt(i, lastDimCount, dimCount);
      recolor(cell, weight, delay);
    });
    lastDimCount = dimCount;
    lastOldCount = oldCount;

    const elapsed = `${days} day${days === 1 ? '' : 's'}`;
    $('.arch-interval').setAttribute('d', arc(days));
    $('.arch-hand').setAttribute('transform', `rotate(${(days - 15) * 9} 120 109)`);
    $('.arch-days').textContent = days;
    $('.arch-loss').textContent = percent(decay);
    dial.setAttribute('aria-valuenow', days);
    dial.setAttribute('aria-valuetext', `${elapsed}, ${percent(decay)} decay`);
  }

  function setDays(value) {
    days = clamp(value, 30);
    update();
  }

  // Convert screen to SVG coordinates so drags also work in a narrow layout.
  function drag(svg, change) {
    const move = event => {
      if (!svg.hasPointerCapture(event.pointerId)) return;
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      change(p.x, p.y);
    };
    svg.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      svg.setPointerCapture(event.pointerId);
      move(event);
    });
    svg.addEventListener('pointermove', move);
  }

  drag(dial, (x, y) => {
    if (Math.hypot(x - 120, y - 109) < 12) return;
    const angle = Math.atan2(x - 120, 109 - y) * 180 / Math.PI;
    // Leave a dead zone below the clock so dragging beyond a stop cannot wrap.
    if (Math.abs(angle) < 160) setDays(15 + angle / 9);
  });
  dial.addEventListener('keydown', event => {
    const keys = {ArrowRight: days+1, ArrowUp: days+1, ArrowLeft: days-1, ArrowDown: days-1,
      PageUp: days+5, PageDown: days-5, Home: 0, End: 30};
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      setDays(keys[event.key]);
    }
  });
  drag(graph, (_, y) => {
    surprise.value = clamp(y - 20, 100);
    update();
  });
  surprise.addEventListener('input', update);
  $('.arch-reset').addEventListener('click', () => {
    if (panel) return panel.reset();
    surprise.value = surprise.defaultValue;
    setDays(0);
    select('memory');
  });
  select('memory');
  update();
})();
