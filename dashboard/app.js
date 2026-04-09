const SECTORS = [
  { key: "energy", label: "Energy", color: "var(--accent-a)" },
  { key: "ippu", label: "IPPU", color: "var(--accent-b)" },
  { key: "agriculture", label: "Agriculture", color: "#6d74a7" },
  { key: "lulucf", label: "LULUCF", color: "var(--accent-c)" },
  { key: "waste", label: "Waste", color: "#ea4a94" },
];

const fmtValue = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "N/A";
  return `${value.toLocaleString("en-GB", { maximumFractionDigits: 1 })} kt CO2e`;
};

const fmtPct = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "N/A";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
};

const fmtSigned = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "N/A";
  return `${value >= 0 ? "+" : ""}${value.toLocaleString("en-GB", { maximumFractionDigits: 1 })}`;
};

const byId = (id) => document.getElementById(id);

function buildYearSelect(select, years) {
  select.innerHTML = "";
  for (const year of years) {
    const opt = document.createElement("option");
    opt.value = String(year);
    opt.textContent = String(year);
    select.append(opt);
  }
}

function updateMeta(data) {
  const meta = byId("data-meta");
  meta.textContent = `Source: ${data.source.files} files | Years ${data.source.year_range[0]}-${data.source.year_range[1]} | Generated ${new Date(data.generated_at).toLocaleString()}`;
}

function buildSectorToggles(container) {
  container.innerHTML = "";
  for (const sector of SECTORS) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const swatch = document.createElement("span");
    const text = document.createElement("span");

    input.type = "checkbox";
    input.name = "sector";
    input.value = sector.key;
    input.checked = true;

    swatch.className = "toggle-swatch";
    swatch.style.background = resolveColor(sector.color);

    text.textContent = sector.label;

    label.append(input, swatch, text);
    container.append(label);
  }
}

function getSelectedSectors() {
  return Array.from(document.querySelectorAll('input[name="sector"]:checked')).map((node) => node.value);
}

function filterRecords(records, startYear, endYear) {
  return records.filter((row) => row.year >= startYear && row.year <= endYear);
}

function resolveColor(cssVar) {
  if (!cssVar.startsWith("var(")) return cssVar;
  return getComputedStyle(document.documentElement).getPropertyValue(cssVar.replace("var(", "").replace(")", "")).trim();
}

function setKpis(data, records, selectedSectors) {
  const latest = records[records.length - 1];
  const latestTotal = latest?.total_ghg ?? null;
  const latestYear = latest?.year ?? null;
  byId("kpi-latest-total").textContent = fmtValue(latestTotal);
  byId("kpi-latest-year").textContent = latestYear ? `Year ${latestYear}` : "N/A";

  const baseline = data.records.find((r) => r.year === data.years[0])?.total_ghg ?? null;
  const change1990 = baseline && latestTotal !== null ? ((latestTotal - baseline) / baseline) * 100 : null;
  byId("kpi-change-1990").textContent = fmtPct(change1990);

  let yoy = null;
  if (records.length >= 2) {
    const prev = records[records.length - 2]?.total_ghg;
    if (prev !== null && prev !== undefined && latestTotal !== null && prev !== 0) {
      yoy = ((latestTotal - prev) / prev) * 100;
    }
  }
  byId("kpi-yoy").textContent = fmtPct(yoy);
  byId("kpi-yoy-note").textContent = records.length >= 2 ? `${records.at(-2).year} -> ${records.at(-1).year}` : "Need >= 2 years";

  let dominant = { label: "N/A", share: null };
  if (latest && latestTotal) {
    for (const sector of SECTORS.filter((x) => selectedSectors.includes(x.key))) {
      const val = latest[sector.key];
      if (val === null || val === undefined) continue;
      const share = (val / latestTotal) * 100;
      if (dominant.share === null || share > dominant.share) dominant = { label: sector.label, share };
    }
  }
  byId("kpi-dominant-sector").textContent = dominant.label;
  byId("kpi-dominant-share").textContent = dominant.share === null ? "N/A" : fmtPct(dominant.share);
}

function clearSvg(svg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
}

function drawAxis(svg, width, height, margin, yMin, yMax) {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const stroke = "#8b94a9";

  const xLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
  xLine.setAttribute("x1", String(margin.left));
  xLine.setAttribute("y1", String(height - margin.bottom));
  xLine.setAttribute("x2", String(width - margin.right));
  xLine.setAttribute("y2", String(height - margin.bottom));
  xLine.setAttribute("stroke", stroke);
  g.append(xLine);

  const yLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
  yLine.setAttribute("x1", String(margin.left));
  yLine.setAttribute("y1", String(margin.top));
  yLine.setAttribute("x2", String(margin.left));
  yLine.setAttribute("y2", String(height - margin.bottom));
  yLine.setAttribute("stroke", stroke);
  g.append(yLine);

  const ticks = 5;
  for (let i = 0; i <= ticks; i += 1) {
    const y = margin.top + ((height - margin.top - margin.bottom) * i) / ticks;
    const value = yMax - ((yMax - yMin) * i) / ticks;
    const grid = document.createElementNS("http://www.w3.org/2000/svg", "line");
    grid.setAttribute("x1", String(margin.left));
    grid.setAttribute("y1", String(y));
    grid.setAttribute("x2", String(width - margin.right));
    grid.setAttribute("y2", String(y));
    grid.setAttribute("stroke", "#d9deea");
    svg.append(grid);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(margin.left - 8));
    label.setAttribute("y", String(y + 4));
    label.setAttribute("font-size", "11");
    label.setAttribute("text-anchor", "end");
    label.setAttribute("fill", "#6c7386");
    label.textContent = value.toFixed(0);
    svg.append(label);
  }

  svg.append(g);
}

function drawTotalLineChart(svg, records) {
  clearSvg(svg);
  if (!records.length) return;

  const width = 960;
  const height = 300;
  const margin = { top: 20, right: 20, bottom: 32, left: 66 };
  const points = records.map((d) => ({ x: d.year, y: d.total_ghg })).filter((d) => d.y !== null);
  if (!points.length) return;

  const xMin = points[0].x;
  const xMax = points[points.length - 1].x;
  const yMin = Math.min(...points.map((p) => p.y)) * 0.95;
  const yMax = Math.max(...points.map((p) => p.y)) * 1.05;
  drawAxis(svg, width, height, margin, yMin, yMax);

  const xScale = (x) =>
    margin.left + ((x - xMin) / Math.max(1, xMax - xMin)) * (width - margin.left - margin.right);
  const yScale = (y) =>
    height - margin.bottom - ((y - yMin) / Math.max(1, yMax - yMin)) * (height - margin.top - margin.bottom);

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const d = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"}${xScale(p.x).toFixed(1)} ${yScale(p.y).toFixed(1)}`)
    .join(" ");
  path.setAttribute("d", d);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", resolveColor("var(--accent-b)"));
  path.setAttribute("stroke-width", "2.5");
  svg.append(path);

  for (let i = 0; i < points.length; i += Math.ceil(points.length / 8)) {
    const p = points[i];
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(xScale(p.x)));
    label.setAttribute("y", String(height - 10));
    label.setAttribute("font-size", "11");
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", "#6c7386");
    label.textContent = String(p.x);
    svg.append(label);
  }
}

function drawStackedChart(svg, records, sectors) {
  clearSvg(svg);
  if (!records.length || !sectors.length) return;

  const width = 960;
  const height = 320;
  const margin = { top: 20, right: 20, bottom: 34, left: 66 };
  const maxTotal = Math.max(
    ...records.map((r) => sectors.reduce((sum, key) => sum + (r[key] ?? 0), 0)),
    1,
  );
  drawAxis(svg, width, height, margin, 0, maxTotal * 1.05);

  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const barWidth = innerW / records.length - 2;

  records.forEach((row, idx) => {
    let acc = 0;
    const x = margin.left + (innerW * idx) / records.length + 1;
    sectors.forEach((key) => {
      const sector = SECTORS.find((s) => s.key === key);
      const value = row[key] ?? 0;
      const h = (value / (maxTotal * 1.05)) * innerH;
      const y = height - margin.bottom - (acc / (maxTotal * 1.05)) * innerH - h;
      acc += value;

      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(y));
      rect.setAttribute("width", String(Math.max(1, barWidth)));
      rect.setAttribute("height", String(Math.max(0, h)));
      rect.setAttribute("fill", resolveColor(sector.color));
      svg.append(rect);
    });
  });

  for (let i = 0; i < records.length; i += Math.ceil(records.length / 8)) {
    const row = records[i];
    const x = margin.left + (innerW * i) / records.length + barWidth / 2;
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(x));
    label.setAttribute("y", String(height - 10));
    label.setAttribute("font-size", "11");
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", "#6c7386");
    label.textContent = String(row.year);
    svg.append(label);
  }
}

function updateShareBars(container, latestRow, sectors) {
  container.innerHTML = "";
  if (!latestRow || !latestRow.total_ghg || !sectors.length) {
    const empty = document.createElement("p");
    empty.className = "kpi-note";
    empty.textContent = "No sector data for current selection.";
    container.append(empty);
    return;
  }

  const total = latestRow.total_ghg;
  for (const key of sectors) {
    const sector = SECTORS.find((s) => s.key === key);
    if (!sector) continue;
    const value = latestRow[key];
    const pct = value === null || value === undefined ? null : (value / total) * 100;

    const row = document.createElement("div");
    row.className = "share-row";

    const label = document.createElement("div");
    label.className = "share-label";
    label.innerHTML = `<strong>${sector.label}</strong><span>${pct === null ? "N/A" : `${pct.toFixed(2)}%`}</span>`;

    const track = document.createElement("div");
    track.className = "share-track";
    const fill = document.createElement("div");
    fill.className = "share-fill";
    fill.style.width = `${Math.max(0, Math.min(100, pct ?? 0))}%`;
    fill.style.background = resolveColor(sector.color);

    track.append(fill);
    row.append(label, track);
    container.append(row);
  }
}
function updateMoversTable(body, records, sectors) {
  body.innerHTML = "";
  if (records.length < 2 || !sectors.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = "<td>No data</td><td>N/A</td><td>N/A</td>";
    body.append(tr);
    return;
  }

  const start = records[0];
  const end = records[records.length - 1];

  const rows = sectors
    .map((key) => {
      const sector = SECTORS.find((s) => s.key === key);
      const a = start[key];
      const b = end[key];
      const delta = a !== null && b !== null ? b - a : null;
      const deltaPct = a && a !== 0 && delta !== null ? (delta / a) * 100 : null;
      return { sector: sector.label, a, b, delta, deltaPct };
    })
    .sort((x, y) => Math.abs(y.delta ?? 0) - Math.abs(x.delta ?? 0));

  for (const row of rows) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.sector}</td>
      <td>${fmtSigned(row.delta)}</td>
      <td>${fmtPct(row.deltaPct)}</td>
    `;
    body.append(tr);
  }
}

function initSidebarInteractions() {
  const rail = byId("left-rail");
  const toggle = byId("rail-toggle");

  const closeRail = () => {
    rail.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  };

  const openRail = () => {
    rail.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
  };

  toggle.addEventListener("click", () => {
    if (rail.classList.contains("open")) {
      closeRail();
    } else {
      openRail();
    }
  });

  document.addEventListener("click", (event) => {
    if (window.innerWidth > 1200) return;
    if (!rail.classList.contains("open")) return;
    if (rail.contains(event.target) || toggle.contains(event.target)) return;
    closeRail();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1200) {
      closeRail();
    }
  });

  for (const link of document.querySelectorAll(".rail-link")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      document.querySelector(".rail-link.is-active")?.classList.remove("is-active");
      link.classList.add("is-active");
    });
  }
}

function render(data) {
  updateMeta(data);

  const years = data.years;
  const startSelect = byId("start-year");
  const endSelect = byId("end-year");
  const toggles = byId("sector-toggles");
  buildYearSelect(startSelect, years);
  buildYearSelect(endSelect, years);
  buildSectorToggles(toggles);

  startSelect.value = String(years[0]);
  endSelect.value = String(years[years.length - 1]);

  const draw = () => {
    let startYear = Number(startSelect.value);
    let endYear = Number(endSelect.value);
    if (startYear > endYear) {
      [startYear, endYear] = [endYear, startYear];
      startSelect.value = String(startYear);
      endSelect.value = String(endYear);
    }
    const sectors = getSelectedSectors();
    const filtered = filterRecords(data.records, startYear, endYear);
    setKpis(data, filtered, sectors);
    drawTotalLineChart(byId("total-chart"), filtered);
    drawStackedChart(byId("stacked-chart"), filtered, sectors);
    updateShareBars(byId("share-bars"), filtered[filtered.length - 1], sectors);
    updateMoversTable(byId("movers-body"), filtered, sectors);
  };

  startSelect.addEventListener("change", draw);
  endSelect.addEventListener("change", draw);
  toggles.addEventListener("change", draw);
  draw();
}

async function init() {
  initSidebarInteractions();

  try {
    const res = await fetch("./data/insights.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    render(data);
  } catch (err) {
    byId("data-meta").textContent = `Failed to load data: ${err.message}`;
  }
}

init();
