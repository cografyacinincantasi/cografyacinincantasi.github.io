const colorState = {
  base: "#cccccc",
  selected: "#d22828",
  boundary: "#000000",
  selectedBoundary: "#000000",
  water: "#0284c7",
  fault: "#dc2626",
  mountain: "#78350f",
  ocean: "#bae6fd",
  grid: "#64748b",
  allNames: "#000000",
  selectedNames: "#000000",
  label: "#d22828",
  shape: "#d22828"
};

const colorTitles = {
  base: "Harita Rengi Seç",
  selected: "Seçili Ülke Rengi Seç",
  boundary: "Ülke Sınır Çizgisi Rengi Seç",
  selectedBoundary: "Seçili Ülke Sınır Çizgisi Rengi Seç",
  water: "Akarsu & Göl Rengi Seç",
  fault: "Levha / Fay Hatları Rengi Seç",
  mountain: "Dağ Sıraları Rengi Seç",
  ocean: "Okyanus & Deniz Rengi Seç",
  grid: "Koordinat Ağı Rengi Seç",
  allNames: "Tüm Ülke İsimleri Rengi Seç",
  selectedNames: "Seçili Ülke İsimleri Rengi Seç",
  label: "Metin & Romen Rakamı Rengi Seç",
  shape: "Şekil Rengi Seç"
};

const allNameSizeInput = document.getElementById("all-name-size");
const selNameSizeInput = document.getElementById("selected-name-size");

const toggleBoundarySwitch = document.getElementById("toggle-boundaries");
const toggleSmallIslandsSwitch = document.getElementById("toggle-small-islands");
const toggleHydrologySwitch = document.getElementById("toggle-hydrology");
const toggleFaultsSwitch = document.getElementById("toggle-faults");
const toggleMountainsSwitch = document.getElementById("toggle-mountains");
const toggleOceansSwitch = document.getElementById("toggle-oceans");
const toggleGridSwitch = document.getElementById("toggle-grid");
const toggleAllNamesSwitch = document.getElementById("toggle-all-names");
const toggleSelectedNamesSwitch = document.getElementById("toggle-selected-names");
const toggleSelectedBoundarySwitch = document.getElementById("toggle-selected-boundaries");
const boundaryWidthInput = document.getElementById("boundary-width");
const boundaryWidthOutput = document.getElementById("boundary-width-value");
const selectedBoundaryWidthInput = document.getElementById("selected-boundary-width");
const selectedBoundaryWidthOutput = document.getElementById("selected-boundary-width-value");

const listContainer = document.getElementById("country-list");
const tooltip = document.getElementById("tooltip");
const container = document.getElementById("svg-container");

let showBoundaries = false;
let showSelectedBoundaries = false;
let showSmallIslands = false;
let showHydrology = false;
let showFaults = false;
let showMountains = false;
let showOceans = false;
let showGrid = false;
let showAllNames = false;
let showSelectedNames = false;

let hydrologyLoaded = false;
let faultsLoaded = false;
let mountainsLoaded = false;
let oceansBuilt = false;
let gridBuilt = false;

const selectedCountryColors = new Map();
const countryMap = new Map();

let svgElement = null;
let worldClipPath = null;
let oceansBgGroup = null;
let pathGroup = null;
let mountainsGroup = null;
let hydrologyGroup = null;
let faultsGroup = null;
let gridGroup = null;
let oceanLabelsGroup = null;
let allNamesGroup = null;
let selectedNamesGroup = null;
let labelGroup = null;

let initialViewBox = { x: -55, y: -22, w: 1070, h: 540 };
let currentViewBox = { ...initialViewBox };

const COUNTRY_TR_NAMES = {
  "Turkey": "Türkiye", "United States of America": "ABD", "United States": "ABD",
  "Germany": "Almanya", "France": "Fransa", "United Kingdom": "İngiltere", "Italy": "İtalya",
  "Spain": "İspanya", "Russia": "Rusya", "China": "Çin", "Japan": "Japonya", "India": "Hindistan",
  "Brazil": "Brezilya", "Canada": "Kanada", "Australia": "Avustralya", "Egypt": "Mısır",
  "Greece": "Yunanistan", "Iran": "İran", "Iraq": "Irak", "Saudi Arabia": "Suudi Arabistan",
  "Syria": "Suriye", "Azerbaijan": "Azerbaycan", "Georgia": "Gürcistan", "Bulgaria": "Bulgaristan",
  "Romania": "Romanya", "Ukraine": "Ukrayna", "Poland": "Polonya", "Netherlands": "Hollanda",
  "Belgium": "Belçika", "Sweden": "İsveç", "Norway": "Norveç", "Finland": "Finlandiya",
  "Argentina": "Arjantin", "Mexico": "Meksika", "South Africa": "Güney Afrika", "Kazakhstan": "Kazakistan",
  "Uzbekistan": "Özbekistan", "Turkmenistan": "Türkmenistan", "Pakistan": "Pakistan", "Afghanistan": "Afganistan",
  "Indonesia": "Endonezya", "Malaysia": "Malezya", "Thailand": "Tayland", "Vietnam": "Vietnam",
  "South Korea": "Güney Kore", "North Korea": "Kuzey Kore", "Mongolia": "Moğolistan", "Algeria": "Cezayir",
  "Libya": "Libya", "Morocco": "Fas", "Tunisia": "Tunus", "Nigeria": "Nijerya", "Kenya": "Kenya",
  "Ethiopia": "Etiyopya", "Sudan": "Sudan", "South Sudan": "Güney Sudan", "Democratic Republic of the Congo": "Kongo DC",
  "Angola": "Angola", "Namibia": "Namibya", "Botswana": "Botsvana", "Madagascar": "Madagaskar",
  "Chile": "Şili", "Peru": "Peru", "Colombia": "Kolombiya", "Venezuela": "Venezuela", "Bolivia": "Bolivya",
  "New Zealand": "Yeni Zelanda", "Greenland": "Grönland", "Iceland": "İzlanda", "Ireland": "İrlanda",
  "Portugal": "Portekiz", "Switzerland": "İsviçre", "Austria": "Avusturya", "Czechia": "Çekya",
  "Czech Republic": "Çekya", "Hungary": "Macaristan", "Serbia": "Sırbistan", "Croatia": "Hırvatistan",
  "Bosnia and Herzegovina": "Bosna-Hersek", "Albania": "Arnavutluk", "North Macedonia": "Kuzey Makedonya",
  "Denmark": "Danimarka", "Estonia": "Estonya", "Latvia": "Letonya", "Lithuania": "Litvanya",
  "Belarus": "Belarus", "Moldova": "Moldova", "Armenia": "Ermenistan", "Jordan": "Ürdün",
  "Lebanon": "Lübnan", "Israel": "İsrail", "Palestine": "Filistin", "Yemen": "Yemen", "Oman": "Umman",
  "United Arab Emirates": "BAE", "Qatar": "Katar", "Kuwait": "Kuveyt", "Cuba": "Küba", "Antarctica": "Antarktika"
};

const COUNTRY_OFFSETS = {
  "abd": { dx: 15, dy: 25 },
  "kanada": { dx: -15, dy: 25 },
  "rusya": { dx: 0, dy: 15 },
  "norveç": { dx: -8, dy: 15 },
  "şili": { dx: -4, dy: 0 },
  "japonya": { dx: 14, dy: 4 },
  "endonezya": { dx: 0, dy: 10 },
  "malezya": { dx: 0, dy: 8 },
  "ingiltere": { dx: -10, dy: 0 },
  "yeni zelanda": { dx: 14, dy: 4 },
  "küba": { dx: 0, dy: -8 }
};

const lonToX = lon => (lon + 180) * (1000 / 360);
const latToY = lat => (90 - lat) * (500 / 180);

function calcRingArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(area) / 2;
}

function getCountryTotalArea(geometry) {
  if (geometry.type === "Polygon") return calcRingArea(geometry.coordinates[0]);
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.reduce((sum, poly) => sum + calcRingArea(poly[0]), 0);
  }
  return 0;
}

function getVisualCenter(key, geometry) {
  let targetPolygon = geometry.coordinates;
  if (geometry.type === "MultiPolygon") {
    let maxArea = 0;
    geometry.coordinates.forEach(poly => {
      const area = calcRingArea(poly[0]);
      if (area > maxArea) {
        maxArea = area;
        targetPolygon = [poly[0]];
      }
    });
  }

  let totalX = 0, totalY = 0, count = 0;
  targetPolygon[0].forEach(coord => {
    totalX += lonToX(coord[0]);
    totalY += latToY(coord[1]);
    count++;
  });

  let cx = totalX / count;
  let cy = totalY / count;

  if (COUNTRY_OFFSETS[key]) {
    cx += COUNTRY_OFFSETS[key].dx;
    cy += COUNTRY_OFFSETS[key].dy;
  }
  return { x: cx, y: cy };
}

function geoJsonToSvgPath(geometry, filterTinyIslands = false) {
  let d = "";
  if (geometry.type === "LineString") {
    geometry.coordinates.forEach((coord, i) => {
      const x = lonToX(coord[0]), y = latToY(coord[1]);
      d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
    });
    return d;
  }
  if (geometry.type === "MultiLineString") {
    geometry.coordinates.forEach(line => {
      line.forEach((coord, i) => {
        const x = lonToX(coord[0]), y = latToY(coord[1]);
        d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      });
    });
    return d;
  }
  const coords = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const totalArea = filterTinyIslands ? getCountryTotalArea(geometry) : 0;

  coords.forEach((polygon, idx) => {
    if (filterTinyIslands && geometry.type === "MultiPolygon" && idx > 0) {
      const polyArea = calcRingArea(polygon[0]);
      if (polyArea < 0.35 && polyArea < totalArea * 0.02) return;
    }
    polygon.forEach(ring => {
      ring.forEach((coord, i) => {
        const x = lonToX(coord[0]), y = latToY(coord[1]);
        d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      });
      d += " Z ";
    });
  });
  return d;
}

async function loadHydrologyData() {
  if (hydrologyLoaded || !hydrologyGroup) return;
  try {
    const [riversRes, lakesRes] = await Promise.all([
      fetch("assets/data/dunya-akarsular.geojson"),
      fetch("assets/data/dunya-goller.geojson")
    ]);
    if (!riversRes.ok || !lakesRes.ok) throw new Error("Yerel akarsu-göl verileri yüklenemedi.");
    const [riversData, lakesData] = await Promise.all([riversRes.json(), lakesRes.json()]);

    riversData.features.forEach(f => {
      if (!f.geometry) return;
      const dStr = geoJsonToSvgPath(f.geometry, false);
      if (!dStr) return;
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", dStr);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", colorState.water);
      p.setAttribute("stroke-width", "1.1");
      p.setAttribute("class", "hydro-river");
      hydrologyGroup.appendChild(p);
    });
    lakesData.features.forEach(f => {
      if (!f.geometry) return;
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", geoJsonToSvgPath(f.geometry, false));
      p.setAttribute("fill", colorState.water);
      p.setAttribute("stroke", colorState.water);
      p.setAttribute("stroke-width", "0.6");
      p.setAttribute("class", "hydro-lake");
      hydrologyGroup.appendChild(p);
    });
    updateStyles();
    hydrologyLoaded = true;
  } catch (err) {
    console.warn("Hidrografya verisi yüklenemedi:", err);
  }
}

function loadFaultsData() {
  if (faultsLoaded || !faultsGroup) return;
  faultsLoaded = true;
  const tectonicBelts = [
    [[-165, 55], [-150, 61], [-138, 59], [-125, 49], [-122, 38], [-115, 32], [-105, 20], [-92, 14], [-80, 5], [-78, -5], [-71, -18], [-71, -33], [-74, -46], [-70, -55]],
    [[160, 55], [150, 46], [142, 38], [135, 33], [122, 24], [122, 14], [127, 2], [140, -5], [155, -8], [168, -16], [178, -22], [175, -38], [170, -45]],
    [[-10, 36], [5, 44], [14, 46], [20, 41], [27, 40.5], [36, 38], [44, 38.5], [52, 36], [62, 34], [74, 35], [85, 28], [95, 26], [96, 16], [100, 2], [108, -7], [120, -8.5]],
    [[36, 32], [35, 25], [39, 14], [40, 8], [37, -1], [35, -10], [34, -18]],
    [[-28, 70], [-19, 64], [-29, 52], [-30, 38], [-42, 22], [-44, 10], [-25, 0], [-14, -15], [-13, -35], [-15, -52]]
  ];
  tectonicBelts.forEach(line => {
    let d = "";
    line.forEach((c, i) => {
      const x = lonToX(c[0]), y = latToY(c[1]);
      d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", colorState.fault);
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-dasharray", "4 2.5");
    p.setAttribute("class", "fault-line");
    faultsGroup.appendChild(p);
  });
  updateStyles();
}

function loadMountainsData() {
  if (mountainsLoaded || !mountainsGroup) return;
  mountainsLoaded = true;
  const mountainRanges = [
    [[-145, 62], [-130, 56], [-118, 49], [-111, 42], [-106, 36], [-103, 28]],
    [[-84, 35], [-79, 39], [-73, 44]],
    [[-74, 8], [-77, -3], [-75, -12], [-69, -20], [-70, -32], [-72, -45], [-70, -53]],
    [[6, 45.5], [11, 47], [15, 47.5], [22, 48], [25, 45.5]],
    [[7, 61], [13, 65], [19, 69]],
    [[59, 66], [59, 60], [58, 54]],
    [[40, 43.5], [47, 41.5]], [[30, 41], [41, 40.5]], [[30, 37], [42, 38]],
    [[46, 36], [52, 31], [56, 28]],
    [[72, 36], [79, 31], [87, 28], [95, 28.5]],
    [[73, 40], [82, 42.5], [92, 43]],
    [[86, 49], [96, 47.5], [105, 46]],
    [[-7, 31.5], [1, 34.5], [8, 36]],
    [[145, -17], [150, -26], [149, -35]]
  ];
  mountainRanges.forEach(coords => {
    for (let i = 0; i < coords.length - 1; i++) {
      const x1 = lonToX(coords[i][0]), y1 = latToY(coords[i][1]);
      const x2 = lonToX(coords[i + 1][0]), y2 = latToY(coords[i + 1][1]);
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(1, Math.floor(dist / 10));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t;
        const tri = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        const w = 3.8, h = 5.0;
        tri.setAttribute("points", `${(cx - w).toFixed(1)},${(cy + h * 0.4).toFixed(1)} ${cx.toFixed(1)},${(cy - h * 0.6).toFixed(1)} ${(cx + w).toFixed(1)},${(cy + h * 0.4).toFixed(1)}`);
        tri.setAttribute("fill", colorState.mountain);
        tri.setAttribute("class", "mountain-peak");
        mountainsGroup.appendChild(tri);
      }
    }
  });
  updateStyles();
}

function buildOceansLayer() {
  if (oceansBuilt || !oceansBgGroup || !oceanLabelsGroup) return;
  oceansBuilt = true;

  // Dışa aktarma çerçevesini tam dolduran okyanus zemini (siyah boşluk kalmaz)
  const oceanRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  oceanRect.setAttribute("x", -150);
  oceanRect.setAttribute("y", -80);
  oceanRect.setAttribute("width", 1300);
  oceanRect.setAttribute("height", 660);
  oceanRect.setAttribute("fill", colorState.ocean);
  oceanRect.setAttribute("class", "ocean-bg-rect");
  oceansBgGroup.appendChild(oceanRect);

  const oceanLabels = [
    { name: "BÜYÜK (PASİFİK)\nOKYANUSU", lon: -145, lat: 8, size: "11" },
    { name: "BÜYÜK (PASİFİK)\nOKYANUSU", lon: 162, lat: 12, size: "10" },
    { name: "ATLAS\nOKYANUSU", lon: -32, lat: 24, size: "11" },
    { name: "ATLAS\nOKYANUSU", lon: -18, lat: -22, size: "10" },
    { name: "HİNT\nOKYANUSU", lon: 76, lat: -16, size: "11" },
    { name: "KUZEY BUZ DENİZİ", lon: 0, lat: 82, size: "9.5" },
    { name: "GÜNEY OKYANUSU", lon: 20, lat: -62, size: "9.5" },
    { name: "Akdeniz", lon: 17, lat: 35, size: "7.5" }
  ];

  oceanLabels.forEach(item => {
    const lines = item.name.split("\n");
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "draggable-label");
    g.setAttribute("transform", "translate(0, 0)");

    const baseX = lonToX(item.lon), baseY = latToY(item.lat);
    lines.forEach((lineText, idx) => {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", baseX);
      t.setAttribute("y", baseY + idx * (parseFloat(item.size) + 2));
      t.setAttribute("font-size", item.size);
      t.setAttribute("font-family", "Helvetica");
      t.setAttribute("font-weight", "bold");
      t.setAttribute("fill", "#000000");
      t.setAttribute("text-anchor", "middle");
      t.textContent = lineText;
      g.appendChild(t);
    });

    MapTools.makeInteractive(g, () => svgElement);
    oceanLabelsGroup.appendChild(g);
  });

  updateStyles();
}

function buildCoordinateGrid() {
  if (gridBuilt || !gridGroup) return;
  gridBuilt = true;

  const lons = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  const lats = [
    { lat: 66.5, label: "66°33'K", special: false },
    { lat: 45, label: "45°K", special: false },
    { lat: 23.5, label: "23°27'K", special: false },
    { lat: 0, label: "0° Ekvator", special: true },
    { lat: -23.5, label: "23°27'G", special: false },
    { lat: -45, label: "45°G", special: false },
    { lat: -66.5, label: "66°33'G", special: false }
  ];

  lons.forEach(lon => {
    const x = lonToX(lon);
    const isPrime = lon === 0;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x); line.setAttribute("y1", 0);
    line.setAttribute("x2", x); line.setAttribute("y2", 500);
    line.setAttribute("stroke", colorState.grid);
    line.setAttribute("stroke-width", isPrime ? "1.1" : "0.65");
    if (!isPrime) line.setAttribute("stroke-dasharray", "3 3");
    line.setAttribute("class", "coord-line");
    gridGroup.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x); label.setAttribute("y", -5);
    label.setAttribute("font-size", "8.5");
    label.setAttribute("font-family", "Helvetica");
    label.setAttribute("font-weight", "bold");
    label.setAttribute("fill", colorState.grid);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("class", "coord-text");
    label.textContent = lon === 0 ? "0°" : (lon < 0 ? `${Math.abs(lon)}°B` : `${lon}°D`);
    gridGroup.appendChild(label);
  });

  lats.forEach(item => {
    const y = latToY(item.lat);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", 0); line.setAttribute("y1", y);
    line.setAttribute("x2", 1000); line.setAttribute("y2", y);
    line.setAttribute("stroke", colorState.grid);
    line.setAttribute("stroke-width", item.special ? "1.1" : "0.65");
    if (!item.special) line.setAttribute("stroke-dasharray", "3 3");
    line.setAttribute("class", "coord-line");
    gridGroup.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", -5); label.setAttribute("y", y + 3);
    label.setAttribute("font-size", "8.5");
    label.setAttribute("font-family", "Helvetica");
    label.setAttribute("font-weight", "bold");
    label.setAttribute("fill", colorState.grid);
    label.setAttribute("text-anchor", "end");
    label.setAttribute("class", "coord-text");
    label.textContent = item.label;
    gridGroup.appendChild(label);
  });

  updateStyles();
}

function updateStyles() {
  if (!svgElement) return;
  const defaultFill = colorState.base;
  const boundaryCol = colorState.boundary;
  const boundaryWidth = boundaryWidthInput.value;
  const selectedBoundaryCol = colorState.selectedBoundary;
  const selectedBoundaryWidth = selectedBoundaryWidthInput.value;
  boundaryWidthInput.disabled = !showBoundaries;
  selectedBoundaryWidthInput.disabled = !showSelectedBoundaries;

  countryMap.forEach((entry, key) => {
    const isSelected = selectedCountryColors.has(key);
    const hasSelectedBoundary = isSelected && showSelectedBoundaries;
    const hasBoundary = hasSelectedBoundary || showBoundaries;
    const fillColor = isSelected ? selectedCountryColors.get(key) : defaultFill;
    const isVisible = !entry.isSmallIsland || showSmallIslands;

    entry.path.style.display = isVisible ? "block" : "none";
    entry.button.style.display = (isVisible && entry.matchesSearch) ? "flex" : "none";

    entry.path.setAttribute("fill", fillColor);
    const strokeColor = hasSelectedBoundary ? selectedBoundaryCol : boundaryCol;
    if (hasBoundary && strokeColor !== "none") {
      entry.path.setAttribute("stroke", strokeColor);
    } else {
      entry.path.setAttribute("stroke", fillColor === "none" ? "none" : fillColor);
    }
    const strokeWidth = hasSelectedBoundary ? selectedBoundaryWidth : boundaryWidth;
    entry.path.setAttribute("stroke-width", hasBoundary ? strokeWidth : "0.45");

    if (entry.allNameText) entry.allNameText.style.display = isVisible ? "block" : "none";
    if (entry.selectedNameText) entry.selectedNameText.style.display = (isVisible && isSelected) ? "block" : "none";

    entry.button.classList.toggle("is-selected", isSelected);
    const indicator = entry.button.querySelector(".entity-color-indicator");
    if (indicator) {
      indicator.classList.toggle("is-none", fillColor === "none");
      indicator.style.background = fillColor === "none" ? "#ffffff" : fillColor;
    }
  });

  if (hydrologyGroup) {
    const wCol = colorState.water;
    hydrologyGroup.querySelectorAll(".hydro-river").forEach(el => el.setAttribute("stroke", wCol));
    hydrologyGroup.querySelectorAll(".hydro-lake").forEach(el => {
      el.setAttribute("fill", wCol);
      el.setAttribute("stroke", wCol);
    });
  }
  if (faultsGroup) faultsGroup.querySelectorAll(".fault-line").forEach(el => el.setAttribute("stroke", colorState.fault));
  if (mountainsGroup) mountainsGroup.querySelectorAll(".mountain-peak").forEach(el => el.setAttribute("fill", colorState.mountain));
  if (oceansBgGroup) oceansBgGroup.querySelectorAll(".ocean-bg-rect").forEach(el => el.setAttribute("fill", colorState.ocean));
  if (gridGroup) {
    gridGroup.querySelectorAll(".coord-line").forEach(el => el.setAttribute("stroke", colorState.grid));
    gridGroup.querySelectorAll(".coord-text").forEach(el => el.setAttribute("fill", colorState.grid));
  }
  if (allNamesGroup) {
    const fontSize = allNameSizeInput.value || 8;
    allNamesGroup.querySelectorAll(".auto-country-name").forEach(el => {
      el.setAttribute("fill", colorState.allNames);
      el.setAttribute("font-size", fontSize);
    });
  }
  if (selectedNamesGroup) {
    const selFontSize = selNameSizeInput.value || 10;
    selectedNamesGroup.querySelectorAll(".selected-country-name").forEach(el => {
      el.setAttribute("fill", colorState.selectedNames);
      el.setAttribute("font-size", selFontSize);
    });
  }
}

function toggleCountry(key) {
  if (selectedCountryColors.has(key)) selectedCountryColors.delete(key);
  else selectedCountryColors.set(key, colorState.selected);
  updateStyles();
}

function applyViewBox() {
  if (svgElement) {
    svgElement.setAttribute("viewBox", `${currentViewBox.x} ${currentViewBox.y} ${currentViewBox.w} ${currentViewBox.h}`);
  }
}

function getProjectState() {
  return {
    colors: { ...colorState },
    selected: Array.from(selectedCountryColors.entries()),
    layers: {
      "toggle-boundaries": toggleBoundarySwitch.checked,
      "toggle-selected-boundaries": toggleSelectedBoundarySwitch.checked,
      "toggle-small-islands": toggleSmallIslandsSwitch.checked,
      "toggle-hydrology": toggleHydrologySwitch.checked,
      "toggle-faults": toggleFaultsSwitch.checked,
      "toggle-mountains": toggleMountainsSwitch.checked,
      "toggle-oceans": toggleOceansSwitch.checked,
      "toggle-grid": toggleGridSwitch.checked,
      "toggle-all-names": toggleAllNamesSwitch.checked,
      "toggle-selected-names": toggleSelectedNamesSwitch.checked
    },
    sizes: {
      "label-size": document.getElementById("label-size").value,
      "shape-size": document.getElementById("shape-size").value,
      "all-name-size": allNameSizeInput.value,
      "selected-name-size": selNameSizeInput.value,
      "boundary-width": boundaryWidthInput.value,
      "selected-boundary-width": selectedBoundaryWidthInput.value
    },
    viewBox: { ...currentViewBox }
  };
}

async function applyProjectState(state) {
  const validColor = value => value === "none" || (typeof value === "string" && /^#[\da-f]{6}$/i.test(value));
  const colorKeys = Object.keys(colorState);
  const requiredColorKeys = colorKeys.filter(key => key !== "selectedBoundary");
  if (!state.colors || Object.keys(state.colors).some(key => !colorKeys.includes(key))
    || requiredColorKeys.some(key => !Object.hasOwn(state.colors, key))
    || Object.values(state.colors).some(color => !validColor(color))) {
    throw new Error("Proje dosyasındaki renk ayarları geçersiz.");
  }

  const layerControls = [
    ["toggle-boundaries", toggleBoundarySwitch],
    ["toggle-selected-boundaries", toggleSelectedBoundarySwitch],
    ["toggle-small-islands", toggleSmallIslandsSwitch],
    ["toggle-hydrology", toggleHydrologySwitch],
    ["toggle-faults", toggleFaultsSwitch],
    ["toggle-mountains", toggleMountainsSwitch],
    ["toggle-oceans", toggleOceansSwitch],
    ["toggle-grid", toggleGridSwitch],
    ["toggle-all-names", toggleAllNamesSwitch],
    ["toggle-selected-names", toggleSelectedNamesSwitch]
  ];
  const optionalLayerIds = new Set(["toggle-selected-boundaries"]);
  if (!state.layers || layerControls.some(([id]) => !optionalLayerIds.has(id) && typeof state.layers[id] !== "boolean")
    || layerControls.some(([id]) => optionalLayerIds.has(id)
      && state.layers[id] !== undefined && typeof state.layers[id] !== "boolean")
    || (state.layers["toggle-all-names"] && state.layers["toggle-selected-names"])) {
    throw new Error("Proje dosyasındaki katman ayarları geçersiz.");
  }

  const sizeLimits = {
    "label-size": [6, 40],
    "shape-size": [4, 80],
    "all-name-size": [4, 30],
    "selected-name-size": [4, 30]
  };
  if (!state.sizes || Object.entries(sizeLimits).some(([id, [min, max]]) => {
    const size = Number(state.sizes[id]);
    return !Number.isFinite(size) || size < min || size > max;
  }) || ["boundary-width", "selected-boundary-width"].some(id => state.sizes[id] !== undefined
    && (!Number.isFinite(Number(state.sizes[id]))
      || Number(state.sizes[id]) < 0.25
      || Number(state.sizes[id]) > 2.5))) {
    throw new Error("Proje dosyasındaki boyut veya sınır kalınlığı ayarı geçersiz.");
  }

  const viewBox = state.viewBox;
  if (!viewBox || !["x", "y", "w", "h"].every(key => Number.isFinite(viewBox[key]))
    || viewBox.w <= 0 || viewBox.h <= 0
    || ["x", "y", "w", "h"].some(key => Math.abs(viewBox[key]) > 1000000)) {
    throw new Error("Proje dosyasındaki harita görünümü geçersiz.");
  }

  if (!Array.isArray(state.selected) || state.selected.length > countryMap.size) {
    throw new Error("Proje dosyasındaki ülke seçimleri geçersiz.");
  }
  const selectedEntries = new Map();
  for (const entry of state.selected) {
    if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string"
      || !countryMap.has(entry[0]) || !validColor(entry[1]) || selectedEntries.has(entry[0])) {
      throw new Error("Proje dosyasında geçersiz ülke seçimi var.");
    }
    selectedEntries.set(entry[0], entry[1]);
  }

  colorKeys.forEach(key => {
    const color = state.colors[key] ?? (key === "selectedBoundary" ? state.colors.boundary : undefined);
    colorState[key] = color;
    const preview = document.getElementById(`preview-${key}`);
    if (preview) {
      preview.classList.toggle("is-none", color === "none");
      if (color !== "none") preview.style.background = color;
    }
  });
  selectedCountryColors.clear();
  selectedEntries.forEach((color, key) => selectedCountryColors.set(key, color));
  Object.entries(sizeLimits).forEach(([id]) => {
    document.getElementById(id).value = state.sizes[id];
  });
  if (state.sizes["boundary-width"] !== undefined) {
    boundaryWidthInput.value = state.sizes["boundary-width"];
  }
  if (state.sizes["selected-boundary-width"] !== undefined) {
    selectedBoundaryWidthInput.value = state.sizes["selected-boundary-width"];
  }
  updateBoundaryWidthOutput();
  updateSelectedBoundaryWidthOutput();
  ["x", "y", "w", "h"].forEach(key => { currentViewBox[key] = viewBox[key]; });

  for (const [id, control] of layerControls) {
    control.checked = state.layers[id] ?? false;
    await control.onchange();
  }
  updateStyles();
  applyViewBox();
}

async function initMap() {
  try {
    const res = await fetch("assets/data/ulkeler.geojson");
    if (!res.ok) throw new Error("Yerel ülke haritası verisi yüklenemedi.");
    const data = await res.json();

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgElement = svg;

    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    worldClipPath = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
    worldClipPath.setAttribute("id", "world-land-clip");
    defs.appendChild(worldClipPath);
    svg.appendChild(defs);

    oceansBgGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    oceansBgGroup.setAttribute("class", "oceans-bg-layer");
    oceansBgGroup.style.display = "none";
    svg.appendChild(oceansBgGroup);

    pathGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    pathGroup.setAttribute("id", "layer-countries");
    svg.appendChild(pathGroup);

    mountainsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    mountainsGroup.setAttribute("class", "mountains-layer");
    mountainsGroup.style.display = "none";
    svg.appendChild(mountainsGroup);

    hydrologyGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    hydrologyGroup.setAttribute("class", "hydrology-layer");
    hydrologyGroup.setAttribute("clip-path", "url(#world-land-clip)");
    hydrologyGroup.style.display = "none";
    svg.appendChild(hydrologyGroup);

    faultsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    faultsGroup.setAttribute("class", "faults-layer");
    faultsGroup.style.display = "none";
    svg.appendChild(faultsGroup);

    gridGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    gridGroup.setAttribute("class", "grid-layer");
    gridGroup.style.display = "none";
    svg.appendChild(gridGroup);

    oceanLabelsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    oceanLabelsGroup.setAttribute("id", "layer-ocean-labels");
    oceanLabelsGroup.style.display = "none";
    svg.appendChild(oceanLabelsGroup);

    allNamesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    allNamesGroup.style.display = "none";
    svg.appendChild(allNamesGroup);

    selectedNamesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    selectedNamesGroup.style.display = "none";
    svg.appendChild(selectedNamesGroup);

    labelGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    svg.appendChild(labelGroup);

    const features = data.features.sort((a, b) => {
      const nameA = COUNTRY_TR_NAMES[a.properties.ADMIN || a.properties.name] || a.properties.ADMIN || "";
      const nameB = COUNTRY_TR_NAMES[b.properties.ADMIN || b.properties.name] || b.properties.ADMIN || "";
      return nameA.localeCompare(nameB, "tr-TR");
    });

    features.forEach(feature => {
      if (!feature.geometry) return;
      const rawName = feature.properties.ADMIN || feature.properties.name || "Ülke";
      const name = COUNTRY_TR_NAMES[rawName] || rawName;
      const key = MapTools.trKey(name);

      const totalArea = getCountryTotalArea(feature.geometry);
      const isSmallIsland = totalArea < 0.9;

      const dStr = geoJsonToSvgPath(feature.geometry, true);
      if (!dStr) return;

      const clipPoly = document.createElementNS("http://www.w3.org/2000/svg", "path");
      clipPoly.setAttribute("d", dStr);
      worldClipPath.appendChild(clipPoly);

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", dStr);
      path.onclick = (e) => { e.stopPropagation(); toggleCountry(key); };
      path.onmousemove = (e) => {
        tooltip.style.display = "block";
        tooltip.style.left = e.pageX + 10 + "px";
        tooltip.style.top = e.pageY - 25 + "px";
        tooltip.textContent = name;
      };
      path.onmouseleave = () => { tooltip.style.display = "none"; };
      pathGroup.appendChild(path);

      const center = getVisualCenter(key, feature.geometry);

      const allNameText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      allNameText.setAttribute("class", "auto-country-name draggable-label");
      allNameText.setAttribute("x", center.x);
      allNameText.setAttribute("y", center.y);
      allNameText.setAttribute("font-size", "8");
      allNameText.setAttribute("text-anchor", "middle");
      allNameText.setAttribute("dominant-baseline", "central");
      allNameText.setAttribute("fill", colorState.allNames);
      allNameText.textContent = name;
      MapTools.makeInteractive(allNameText, () => svgElement);
      allNamesGroup.appendChild(allNameText);

      const selNameText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      selNameText.setAttribute("class", "selected-country-name draggable-label");
      selNameText.setAttribute("x", center.x);
      selNameText.setAttribute("y", center.y);
      selNameText.setAttribute("font-size", "10");
      selNameText.setAttribute("text-anchor", "middle");
      selNameText.setAttribute("dominant-baseline", "central");
      selNameText.setAttribute("fill", colorState.selectedNames);
      selNameText.style.display = "none";
      selNameText.textContent = name;
      MapTools.makeInteractive(selNameText, () => svgElement);
      selectedNamesGroup.appendChild(selNameText);

      const btn = document.createElement("button");
      btn.className = "entity-row";
      btn.innerHTML = `<span>${name}</span> <span class="entity-color-indicator" style="background:${colorState.base}"></span>`;
      btn.onclick = () => toggleCountry(key);
      listContainer.appendChild(btn);

      countryMap.set(key, {
        name, path, button: btn, allNameText, selectedNameText: selNameText,
        isSmallIsland, matchesSearch: true
      });
    });

    container.appendChild(svg);
    applyViewBox();
    document.getElementById("loading").classList.add("hidden");
    updateStyles();
    const projectPersistence = MapTools.bindProjectPersistence({
      mapType: "dunya",
      getState: getProjectState,
      applyState: applyProjectState,
      getLabelGroup: () => labelGroup,
      getSvg: () => svgElement,
      getCurrentVB: () => currentViewBox
    });
    MapTools.bindExports({
      filePrefix: "dunya-haritasi",
      getSvg: () => svgElement,
      getCurrentViewBox: () => currentViewBox,
      getExportViewBox: () => ({
        x: showGrid ? -55 : -10,
        y: showGrid ? -22 : -10,
        w: showGrid ? 1070 : 1020,
        h: showGrid ? 540 : 520
      }),
      projectPersistence
    });
  } catch (e) {
    console.error("Dünya haritası yüklenemedi:", e);
    document.getElementById("loading").textContent = "Harita yüklenemedi. Lütfen sayfayı yenileyip tekrar deneyin.";
  }
}

// Ortak Modülleri Bağla
MapColorPicker.init({ state: colorState, titles: colorTitles, onChange: updateStyles });
MapTools.initGitHubVersion("v1.5 • Güncel Sürüm");
MapTools.bindZoomControls(() => svgElement, () => currentViewBox, () => initialViewBox, applyViewBox);
MapTools.bindAnnotations({
  colorState,
  getSvg: () => svgElement,
  getLabelGroup: () => labelGroup,
  getSpawnPoint: () => ({
    x: initialViewBox.x + initialViewBox.w * 0.50,
    y: initialViewBox.y + initialViewBox.h * 0.74
  })
});
// Switch Olayları
toggleBoundarySwitch.onchange = () => { showBoundaries = toggleBoundarySwitch.checked; updateStyles(); };
toggleSelectedBoundarySwitch.onchange = () => {
  showSelectedBoundaries = toggleSelectedBoundarySwitch.checked;
  updateStyles();
};
toggleSmallIslandsSwitch.onchange = () => { showSmallIslands = toggleSmallIslandsSwitch.checked; updateStyles(); };
toggleHydrologySwitch.onchange = async () => {
  showHydrology = toggleHydrologySwitch.checked;
  if (showHydrology && !hydrologyLoaded) await loadHydrologyData();
  hydrologyGroup.style.display = showHydrology ? "block" : "none";
};
toggleFaultsSwitch.onchange = () => {
  showFaults = toggleFaultsSwitch.checked;
  if (showFaults && !faultsLoaded) loadFaultsData();
  faultsGroup.style.display = showFaults ? "block" : "none";
};
toggleMountainsSwitch.onchange = () => {
  showMountains = toggleMountainsSwitch.checked;
  if (showMountains && !mountainsLoaded) loadMountainsData();
  mountainsGroup.style.display = showMountains ? "block" : "none";
};
toggleOceansSwitch.onchange = () => {
  showOceans = toggleOceansSwitch.checked;
  if (showOceans && !oceansBuilt) buildOceansLayer();
  oceansBgGroup.style.display = showOceans ? "block" : "none";
  oceanLabelsGroup.style.display = showOceans ? "block" : "none";
};
toggleGridSwitch.onchange = () => {
  showGrid = toggleGridSwitch.checked;
  if (showGrid && !gridBuilt) buildCoordinateGrid();
  gridGroup.style.display = showGrid ? "block" : "none";
};
toggleAllNamesSwitch.onchange = () => {
  showAllNames = toggleAllNamesSwitch.checked;
  allNamesGroup.style.display = showAllNames ? "block" : "none";
  if (showAllNames && showSelectedNames) {
    showSelectedNames = false;
    toggleSelectedNamesSwitch.checked = false;
    selectedNamesGroup.style.display = "none";
  }
};
toggleSelectedNamesSwitch.onchange = () => {
  showSelectedNames = toggleSelectedNamesSwitch.checked;
  selectedNamesGroup.style.display = showSelectedNames ? "block" : "none";
  if (showSelectedNames && showAllNames) {
    showAllNames = false;
    toggleAllNamesSwitch.checked = false;
    allNamesGroup.style.display = "none";
  }
  updateStyles();
};

allNameSizeInput.oninput = updateStyles;
selNameSizeInput.oninput = updateStyles;
function updateBoundaryWidthOutput() {
  boundaryWidthOutput.value = Number(boundaryWidthInput.value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
boundaryWidthInput.oninput = () => {
  updateBoundaryWidthOutput();
  updateStyles();
};
function updateSelectedBoundaryWidthOutput() {
  selectedBoundaryWidthOutput.value = Number(selectedBoundaryWidthInput.value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
selectedBoundaryWidthInput.oninput = () => {
  updateSelectedBoundaryWidthOutput();
  updateStyles();
};
document.getElementById("search-input").oninput = (e) => {
  const q = MapTools.trKey(e.target.value);
  countryMap.forEach((entry, key) => { entry.matchesSearch = key.includes(q); });
  updateStyles();
};

initMap();