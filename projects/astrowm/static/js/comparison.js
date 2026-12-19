/* The table, chart and percentage all read the same benchmark rows from main.js. */
(() => {
  const root = document.getElementById("comparison");
  if (!root) return;

  const tasks = { pretraining: PRETRAIN, ...TASKS };
  const labels = {
    pretraining: "Future brightness", peak: "Time to peak",
    window: "Detectability window", color: "Color evolution",
  };
  const metricNames = {
    NLL: "Negative log-likelihood", RMSE: "Root mean squared error",
    CRPS: "Continuous ranked probability score", MAE: "Mean absolute error",
    IBS: "Integrated Brier score",
  };
  const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  const find = (selector) => root.querySelector(selector);
  let task = "pretraining", subset = 0, metric = 0, model = "ATAT";
  let rows, names, digits;

  root.innerHTML = `
    <div class="cmp-tabs" role="tablist" aria-label="Prediction task">
      ${Object.entries(labels).map(([key, label]) => `
        <button type="button" role="tab" id="tab-${key}" aria-controls="panel" data-tab="${key}">${label}</button>`).join("")}
    </div>
    <div id="panel" role="tabpanel" aria-labelledby="tab-pretraining">
      <p id="task-question"></p>
      <div id="subtabs" role="group" aria-label="Peak magnitude of transients">
        ${PRETRAIN.subsets.map((s, i) => `<button type="button" data-i="${i}">${s}</button>`).join("")}
        <span id="cmp-cut"></span>
      </div>
      <div class="cmp-split">
        <div class="cmp-table-wrap" role="region" aria-label="Full results table" tabindex="0">
          <table id="result-table"></table>
        </div>
        <div class="cmp-chart">
          <div class="cmp-summary">
            <div class="cmp-metrics" role="group" aria-label="Comparison metric"></div>
            <div class="cmp-outcome" role="status" aria-atomic="true"></div>
          </div>
          <div class="cmp-plot"></div>
        </div>
      </div>
    </div>`;

  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const table = find("#result-table");
  const scores = (row) => row[task === "pretraining" ? 4 + subset : 4];

  function rowHTML(row) {
    const [name, venue, photometric, visual] = row;
    const target = venue === "Ours";
    const title = escape(name);
    const label = target ? title :
      `<button type="button" data-model="${title}" aria-label="Compare ${title} with AstroWM">${title}</button>`;
    return `<tr class="${target ? "ours" : "cmp-row"}">
      <th scope="row">${label}</th><td>${escape(venue)}</td>
      <td>${photometric}</td><td>${visual}</td>
      ${scores(row).map(v => `<td>${v.toFixed(digits)}</td>`).join("")}</tr>`;
  }

  function showTask() {
    const data = tasks[task];
    const pretrain = task === "pretraining";
    const groups = pretrain ? [[null, data.rows]] : data.groups;
    rows = groups.flatMap(([, list]) => list);
    names = data.metrics.map(name => name.split(" ")[0]);
    digits = data.digits ?? 2;
    if (!rows.some(row => row[0] === model)) model = "ATAT";

    for (const tab of tabs) {
      const active = tab.dataset.tab === task;
      tab.setAttribute("aria-selected", active);
      tab.tabIndex = active ? 0 : -1;
    }
    find("#panel").setAttribute("aria-labelledby", "tab-" + task);
    find("#task-question").textContent = data.question;
    find("#subtabs").hidden = !pretrain;
    find("#cmp-cut").textContent = PRETRAIN.note[subset];
    for (const button of root.querySelectorAll("[data-i]")) {
      button.setAttribute("aria-pressed", +button.dataset.i === subset);
    }
    find(".cmp-metrics").innerHTML = names.map((name, i) =>
      `<button type="button" data-metric="${i}" title="${metricNames[name]}">${name}</button>`).join("");

    table.setAttribute("aria-label", labels[task] + (pretrain ? " — " + data.subsets[subset] : ""));
    table.innerHTML = `<thead><tr>
      <th scope="col">Model</th><th scope="col">Venue</th>
      <th scope="col">Photometric</th><th scope="col">Visual</th>
      ${data.metrics.map(name => `<th scope="col">${name}</th>`).join("")}</tr></thead>` +
      groups.map(([group, list]) => {
        const heading = group ? `<tr class="cmp-group"><th scope="rowgroup" colspan="${4 + names.length}">${group}</th></tr>` : "";
        return `<tbody>${heading}${list.map(rowHTML).join("")}</tbody>`;
      }).join("");
    table.parentElement.scrollLeft = 0;
    compare();
  }

  function compare() {
    for (const button of table.querySelectorAll("[data-model]")) {
      const active = button.dataset.model === model;
      button.setAttribute("aria-pressed", active);
      button.closest("tr").classList.toggle("cmp-selected", active);
    }
    for (const button of root.querySelectorAll("[data-metric]")) {
      button.setAttribute("aria-pressed", +button.dataset.metric === metric);
    }
    for (const cell of table.querySelectorAll("tr > :nth-child(n+5)")) {
      cell.classList.toggle("cmp-active", cell.cellIndex === 4 + metric);
    }
    const baseline = scores(rows.find(row => row[0] === model))[metric];
    const ours = scores(rows.find(row => row[1] === "Ours"))[metric];
    const reduction = (baseline - ours) / baseline * 100;
    const name = names[metric];
    const percent = Math.abs(reduction).toFixed(2);
    const outcome = find(".cmp-outcome");
    const description = reduction === 0
      ? `AstroWM and ${model} have the same ${name}.`
      : `AstroWM has ${percent}% ${reduction > 0 ? "lower" : "higher"} ${name} than ${model}.`;
    outcome.title = description;
    outcome.innerHTML = `<span class="cmp-announce">${escape(description)}</span>
      <strong aria-hidden="true">${directionIcon(reduction)}${percent}<span>%</span></strong>`;
    find(".cmp-plot").innerHTML = chart(baseline, ours, name);
  }

  // Match the lit top and shaded right faces of the bars.
  function directionIcon(reduction) {
    if (!reduction) return "";
    return `<svg viewBox="0 0 42 50" aria-hidden="true">
      <defs>
        <linearGradient id="cmp-coral" x2=".26" y2="1">
          <stop stop-color="#ffb8aa"/><stop offset=".53" stop-color="var(--cmp-red)"/>
          <stop offset="1" stop-color="#ed4053"/>
        </linearGradient>
      </defs>
      <g transform="rotate(${reduction > 0 ? 0 : 180} 21 25)">
        <path fill="#ffbdb0" d="M13 5l5-3h11l-5 3ZM2 26l5-3h33l-5 3Z"/>
        <path fill="#bc334d" d="M24 5l5-3v24h-5ZM35 26l5-3-16.5 21-5 3Z"/>
        <path fill="url(#cmp-coral)" d="M13 5h11v21h11L18.5 47 2 26h11Z"/>
        <path fill="#fff" opacity=".18" d="M13 5h5.5v42L2 26h11Z"/>
        <path d="M2 26h11V5h11M24 26h11" fill="none" stroke="#ffdfce" stroke-width=".9"/>
      </g>
    </svg>`;
  }

  // Both columns start at zero. Their front faces use a shared linear scale.
  function chart(baseline, ours, name) {
    const max = Math.max(baseline, ours);
    const power = 10 ** Math.floor(Math.log10(max));
    const top = power * [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * power >= max);
    const base = 178, range = 132;
    const grid = Array.from({ length: 5 }, (_, i) => {
      const y = base - i * range / 4;
      const tick = Number((top * i / 4).toPrecision(4));
      return `<path d="M61 ${y}H364l14 -8" stroke="#acc9fa" opacity="${i ? 0.14 : 0.4}" fill="none"/>
        <text x="53" y="${y + 4}" text-anchor="end" fill="#99aec9" font-size="13">${tick}</text>`;
    }).join("");

    const height = value => value * range / top;
    function column(x, value, label, color, shade, id) {
      const h = height(value);
      return `<g transform="translate(${x},${base})" fill="${color}">
        <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="${color}" stop-opacity=".9"/>
          <stop offset="1" stop-color="${shade}" stop-opacity=".32"/>
        </linearGradient></defs>
        <path d="M-43 0v-${h}h72v${h}Z" fill="url(#${id})" stroke="${color}" stroke-opacity=".6"/>
        <path d="M29 0l14 -8v-${h}l-14 8Z" fill="${shade}" fill-opacity=".65" stroke="${color}" stroke-opacity=".45"/>
        <path d="M-43 -${h}l14 -8h72l-14 8Z" stroke="${color}"/>
        <path d="M-43 -${h}h72" stroke="white" opacity=".75"/>
        <text y="-${h + 20}" font-size="18" font-weight="600">${value.toFixed(digits)}</text>
        <text y="26" class="cmp-name">${escape(label)}</text></g>`;
    }

    return `<svg viewBox="0 0 390 216" role="img" aria-label="${name}. ${escape(model)} ${baseline.toFixed(digits)}. AstroWM ${ours.toFixed(digits)}.">
      ${grid}<g text-anchor="middle">
      ${column(138, baseline, model, "#cecece", "#737373", "cmp-baseline")}
      ${column(294, ours, "AstroWM", "#ffdb83", "#b0782d", "cmp-ours")}</g>
      </svg>`;
  }

  function switchTask(key) {
    if (key === task) return;
    task = key;
    metric = 0;
    showTask();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => switchTask(tab.dataset.tab));
    tab.addEventListener("keydown", e => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      switchTask(target.dataset.tab);
      target.focus();
    });
  });
  find("#subtabs").addEventListener("click", e => {
    const button = e.target.closest("[data-i]");
    if (!button || +button.dataset.i === subset) return;
    subset = +button.dataset.i;
    showTask();
  });
  find(".cmp-metrics").addEventListener("click", e => {
    const button = e.target.closest("[data-metric]");
    if (!button) return;
    metric = +button.dataset.metric;
    compare();
  });
  table.addEventListener("click", e => {
    const row = e.target.closest(".cmp-row");
    if (!row) return;
    const cell = e.target.closest("td");
    if (cell && cell.cellIndex >= 4) metric = cell.cellIndex - 4;
    model = row.querySelector("button").dataset.model;
    compare();
    // Scroll only as far as needed to uncover the chart below the fixed nav.
    const chart = find(".cmp-chart");
    const bounds = chart.getBoundingClientRect();
    if (e.detail && bounds.bottom <= table.getBoundingClientRect().top) {
      chart.scrollIntoView({ block: "nearest" });
    }
  });
  showTask();
})();
