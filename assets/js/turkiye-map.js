const colorState = {
  base: "#cccccc",
  selected: "#d22828",
  boundary: "#000000",
  countryBoundary: "#000000",
  selectedBoundary: "#000000",
  roads: "#dc2626",
  railways: "#000000",
  airports: "#2563eb",
  water: "#0284c7",
  fault: "#dc2626",
  mountain: "#78350f",
  neighbor: "#fffbee",
  sea: "#bae6fd",
  grid: "#64748b",
  allNames: "#000000",
  selectedNames: "#000000",
  label: "#d22828",
  shape: "#d22828"
};

const colorTitles = {
  base: "Harita Rengi Seç",
  selected: "Seçili İl Rengi Seç",
  boundary: "Tüm İl Sınır Çizgisi Rengi Seç",
  countryBoundary: "Türkiye Sınır Çizgisi Rengi Seç",
  selectedBoundary: "Seçili İl Sınır Çizgisi Rengi Seç",
  roads: "Karayolu Rengi Seç",
  railways: "Demir Yolu Rengi Seç",
  airports: "Havalimanı Simgesi Rengi Seç",
  water: "Akarsu & Göl Rengi Seç",
  fault: "Fay Hatları Rengi Seç",
  mountain: "Dağ Sıraları Rengi Seç",
  neighbor: "Komşu Ülkeler Rengi Seç",
  sea: "Deniz Rengi Seç",
  grid: "Koordinat Ağı Rengi Seç",
  allNames: "Tüm İl İsimleri Rengi Seç",
  selectedNames: "Seçili İl İsimleri Rengi Seç",
  label: "Metin & Romen Rakamı Rengi Seç",
  shape: "Şekil Rengi Seç"
};

const allNameSizeInput = document.getElementById("all-name-size");
const selNameSizeInput = document.getElementById("selected-name-size");

const toggleBoundarySwitch = document.getElementById("toggle-boundaries");
const toggleHydrologySwitch = document.getElementById("toggle-hydrology");
const toggleFaultsSwitch = document.getElementById("toggle-faults");
const toggleMountainsSwitch = document.getElementById("toggle-mountains");
const toggleNeighborsSwitch = document.getElementById("toggle-neighbors");
const toggleSeasSwitch = document.getElementById("toggle-seas");
const toggleGridSwitch = document.getElementById("toggle-grid");
const toggleRoadsSwitch = document.getElementById("toggle-roads");
const toggleRailwaysSwitch = document.getElementById("toggle-railways");
const toggleAirportsSwitch = document.getElementById("toggle-airports");
const toggleAllNamesSwitch = document.getElementById("toggle-all-names");
const toggleSelectedNamesSwitch = document.getElementById("toggle-selected-names");
const toggleSelectedBoundarySwitch = document.getElementById("toggle-selected-boundaries");
const toggleCountryBoundarySwitch = document.getElementById("toggle-country-boundary");
const boundaryWidthInput = document.getElementById("boundary-width");
const boundaryWidthOutput = document.getElementById("boundary-width-value");
const selectedBoundaryWidthInput = document.getElementById("selected-boundary-width");
const selectedBoundaryWidthOutput = document.getElementById("selected-boundary-width-value");
const countryBoundaryWidthInput = document.getElementById("country-boundary-width");
const countryBoundaryWidthOutput = document.getElementById("country-boundary-width-value");

const listContainer = document.getElementById("province-list");
const tooltip = document.getElementById("tooltip");
const container = document.getElementById("svg-container");

let showBoundaries = false;
let showHydrology = false;
let showFaults = false;
let showMountains = false;
let showNeighbors = false;
let showSeas = false;
let showGrid = false;
let showAllNames = false;
let showSelectedNames = false;
let showSelectedBoundaries = false;
let showCountryBoundary = false;
let showRoads = false;
let showRailways = false;
let showAirports = false;

let hydrologyLoaded = false;
let roadsLoaded = false;
let railwaysLoaded = false;
let airportsLoaded = false;
let faultsLoaded = false;
let mountainsLoaded = false;
let neighborsLoaded = false;
let seasBuilt = false;
let gridBuilt = false;

const selectedProvinceColors = new Map();
const provinceMap = new Map();

let svgElement = null;
let turkeyClipPath = null;
let seasBgGroup = null;
let countryBoundaryGroup = null;
let countryBoundaryLoaded = false;
let neighborsGroup = null;
let pathGroup = null;
let roadsGroup = null;
let railwaysGroup = null;
let airportsGroup = null;
let mountainsGroup = null;
let hydrologyGroup = null;
let faultsGroup = null;
let gridGroup = null;
let seaLabelsGroup = null;
let allNamesGroup = null;
let selectedNamesGroup = null;
let labelGroup = null;

// Tüm çevreyi, deniz yazılarını ve Kıbrıs'ı rahatça alan çerçeve
let initialViewBox = { x: -45, y: -38, w: 1080, h: 535 };
let currentViewBox = { ...initialViewBox };

// Türkiye gerçek en uç kara sınırları:
// Batı: 25.66°D (x=0), Doğu: 44.82°D (x=1000)
// Kuzey: 42.10°K (y=0), Güney: 35.81°K (y=420)
const lonToX = lon => (lon - 25.66) * (1000 / 19.16);
const latToY = lat => (42.10 - lat) * (420 / 6.29);

function calcRingArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(area) / 2;
}

function getVisualCenter(geometry) {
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

  const ring = targetPolygon[0].map(([lon, lat]) => [lonToX(lon), latToY(lat)]);
  const xs = ring.map(point => point[0]);
  const ys = ring.map(point => point[1]);
  const bounds = {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys)
  };

  function containsPoint(x, y) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function distanceToBoundary(x, y) {
    let minimum = Infinity;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lengthSquared = dx * dx + dy * dy;
      const projection = lengthSquared
        ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared))
        : 0;
      minimum = Math.min(minimum, Math.hypot(x - x1 - projection * dx, y - y1 - projection * dy));
    }
    return minimum;
  }

  let best = null;
  function searchGrid(minX, maxX, minY, maxY, divisions) {
    const stepX = (maxX - minX) / divisions;
    const stepY = (maxY - minY) / divisions;
    for (let row = 0; row < divisions; row++) {
      for (let column = 0; column < divisions; column++) {
        const x = minX + (column + 0.5) * stepX;
        const y = minY + (row + 0.5) * stepY;
        if (!containsPoint(x, y)) continue;
        const clearance = distanceToBoundary(x, y);
        if (!best || clearance > best.clearance) best = { x, y, clearance };
      }
    }
    return { stepX, stepY };
  }

  const initialSteps = searchGrid(bounds.minX, bounds.maxX, bounds.minY, bounds.maxY, 24);
  if (!best) {
    const x = (bounds.minX + bounds.maxX) / 2;
    const y = (bounds.minY + bounds.maxY) / 2;
    return { x, y, clearance: 1 };
  }

  let searchRadiusX = initialSteps.stepX;
  let searchRadiusY = initialSteps.stepY;
  for (let iteration = 0; iteration < 3; iteration++) {
    searchGrid(
      Math.max(bounds.minX, best.x - searchRadiusX),
      Math.min(bounds.maxX, best.x + searchRadiusX),
      Math.max(bounds.minY, best.y - searchRadiusY),
      Math.min(bounds.maxY, best.y + searchRadiusY),
      12
    );
    searchRadiusX /= 12;
    searchRadiusY /= 12;
  }

  return best;
}

function geoJsonToSvgPath(geometry) {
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
  coords.forEach(polygon => {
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
      fetch("assets/data/turkiye-akarsular.geojson"),
      fetch("assets/data/turkiye-goller.geojson")
    ]);

    if (!riversRes.ok || !lakesRes.ok) throw new Error("Yerel akarsu-göl verileri yüklenemedi.");
    const [riversData, lakesData] = await Promise.all([riversRes.json(), lakesRes.json()]);

    riversData.features.filter(f => f.geometry).forEach(f => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", geoJsonToSvgPath(f.geometry));
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", colorState.water);
      p.setAttribute("stroke-width", "1.3");
      p.setAttribute("class", "hydro-river");
      hydrologyGroup.appendChild(p);
    });
    lakesData.features.filter(f => f.geometry).forEach(f => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", geoJsonToSvgPath(f.geometry));
      p.setAttribute("fill", colorState.water);
      p.setAttribute("stroke", colorState.water);
      p.setAttribute("stroke-width", "0.7");
      p.setAttribute("class", "hydro-lake");
      hydrologyGroup.appendChild(p);
    });
    updateStyles();
    hydrologyLoaded = true;
  } catch (err) {
    console.warn("Hidrografya verisi yüklenemedi:", err);
  }
}

async function loadGeoJsonLayer(url, layerName, renderFeature) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${layerName} verisi yüklenemedi.`);
  const data = await response.json();
  if (!Array.isArray(data.features)) throw new Error(`${layerName} verisi geçersiz.`);
  data.features.filter(feature => feature.geometry).forEach(renderFeature);
}

function appendTransportLine(feature, group, className, color, width) {
  const pathData = geoJsonToSvgPath(feature.geometry);
  if (!pathData) return;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathData);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", color);
  path.setAttribute("stroke-width", width);
  path.setAttribute("class", className);
  group.appendChild(path);
}

function offsetRailLine(coordinates, offset) {
  const points = coordinates
    .map(([longitude, latitude]) => ({ x: lonToX(longitude), y: latToY(latitude) }))
    .filter((point, index, line) => index === 0
      || Math.hypot(point.x - line[index - 1].x, point.y - line[index - 1].y) > 0.001);
  if (points.length < 2) return "";

  return points.map((point, index) => {
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const deltaX = next.x - previous.x;
    const deltaY = next.y - previous.y;
    const length = Math.hypot(deltaX, deltaY);
    if (!length) return "";
    const x = point.x - (deltaY / length) * offset;
    const y = point.y + (deltaX / length) * offset;
    return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" ");
}

function appendRailwayLine(feature) {
  const geometry = feature.geometry;
  const lines = geometry.type === "LineString"
    ? [geometry.coordinates]
    : geometry.type === "MultiLineString" ? geometry.coordinates : [];
  [-0.65, 0.65].forEach(offset => {
    const pathData = lines.map(line => offsetRailLine(line, offset)).filter(Boolean).join(" ");
    if (!pathData) return;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", colorState.railways);
    path.setAttribute("stroke-width", "0.8");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("class", "railway-line");
    railwaysGroup.appendChild(path);
  });
}

function appendAirportMarker(feature) {
  if (feature.geometry.type !== "Point") return;
  const [longitude, latitude] = feature.geometry.coordinates;
  const marker = document.createElementNS("http://www.w3.org/2000/svg", "g");
  marker.setAttribute("transform", `translate(${lonToX(longitude)} ${latToY(latitude)})`);
  marker.setAttribute("class", "airport-marker");

  const icon = document.createElementNS("http://www.w3.org/2000/svg", "path");
  icon.setAttribute("d", "M 0 -5.5 L 0.8 -4.6 L 1.2 -1.2 L 4.6 0.8 L 4.6 1.5 L 1.1 0.8 L 1.5 3.5 L 2.5 4.2 L 2.5 4.8 L 0 4 L -2.5 4.8 L -2.5 4.2 L -1.5 3.5 L -1.1 0.8 L -4.6 1.5 L -4.6 0.8 L -1.2 -1.2 L -0.8 -4.6 Z");
  icon.setAttribute("transform", "scale(1.4)");
  icon.setAttribute("fill", colorState.airports);
  icon.setAttribute("class", "airport-icon");
  marker.appendChild(icon);

  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  const name = feature.properties?.name || "Havalimanı";
  const iataCode = feature.properties?.iata_code;
  title.textContent = iataCode ? `${name} (${iataCode})` : name;
  marker.appendChild(title);
  airportsGroup.appendChild(marker);
}

async function loadRoadsLayer() {
  const roadWidths = {
    motorway: "1.5",
    trunk: "1.35",
    primary: "1.1"
  };
  await loadGeoJsonLayer("assets/data/turkiye-karayollari.geojson?v=main-roads-2", "Karayolu", feature => {
    const roadClass = feature.properties?.highway;
    appendTransportLine(feature, roadsGroup, "road-line", colorState.roads, roadWidths[roadClass] || "1");
  });
  roadsLoaded = true;
  updateStyles();
}

async function loadRailwaysLayer() {
  await loadGeoJsonLayer("assets/data/turkiye-demiryollari.geojson", "Demir yolu", feature => {
    appendRailwayLine(feature);
  });
  railwaysLoaded = true;
  updateStyles();
}

async function loadAirportsLayer() {
  await loadGeoJsonLayer("assets/data/turkiye-havalimanlari.geojson", "Havalimanı", appendAirportMarker);
  airportsLoaded = true;
  updateStyles();
}

async function loadFaultsData() {
  if (faultsLoaded || !faultsGroup) return;
  try {
    const response = await fetch("assets/data/turkiye-faylar.geojson");
    if (!response.ok) throw new Error("Türkiye fay verileri yüklenemedi.");
    const data = await response.json();

    data.features.filter(feature => feature.geometry).forEach(feature => {
      const d = geoJsonToSvgPath(feature.geometry);
      if (!d) return;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const slipRate = Number.parseFloat(String(feature.properties?.net_slip_rate || "").replace(/^\s*\(/, ""));
      const strokeWidth = Number.isFinite(slipRate)
        ? slipRate >= 5 ? 2 : slipRate >= 1 ? 1.3 : 0.8
        : 1.2;
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", colorState.fault);
      path.setAttribute("stroke-width", String(strokeWidth));
      path.setAttribute("stroke-dasharray", "5 3");
      path.setAttribute("class", "fault-line");
      faultsGroup.appendChild(path);
    });
    faultsLoaded = true;
    updateStyles();
  } catch (error) {
    console.error("Türkiye fay verileri yüklenemedi:", error);
    toggleFaultsSwitch.checked = false;
    showFaults = false;
    faultsGroup.style.display = "none";
  }
}

function loadMountainsData() {
  if (mountainsLoaded || !mountainsGroup) return;
  mountainsLoaded = true;
  const mountainRanges = [
    [[31.5, 41.3], [33.5, 41.5], [35.2, 41.2]],
    [[36.5, 40.7], [38.5, 40.6], [40.5, 40.8], [42.0, 41.0]],
    [[29.8, 36.6], [31.5, 37.1], [33.0, 36.8], [34.8, 37.3], [36.2, 37.9], [37.5, 38.3]],
    [[38.5, 38.6], [40.5, 38.7], [42.5, 38.4], [44.0, 37.6]],
    [[39.0, 39.6], [41.2, 39.7], [43.5, 39.7]],
    [[27.3, 39.7], [28.5, 39.5], [29.2, 40.0]],
    [[27.4, 38.6], [28.6, 38.5]],
    [[27.6, 38.1], [28.8, 38.0]],
    [[27.5, 37.5], [28.5, 37.4]]
  ];
  mountainRanges.forEach(coords => {
    for (let i = 0; i < coords.length - 1; i++) {
      const x1 = lonToX(coords[i][0]), y1 = latToY(coords[i][1]);
      const x2 = lonToX(coords[i + 1][0]), y2 = latToY(coords[i + 1][1]);
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(1, Math.floor(dist / 12));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t;
        const tri = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        const w = 4.2, h = 5.5;
        tri.setAttribute("points", `${(cx - w).toFixed(1)},${(cy + h * 0.4).toFixed(1)} ${cx.toFixed(1)},${(cy - h * 0.6).toFixed(1)} ${(cx + w).toFixed(1)},${(cy + h * 0.4).toFixed(1)}`);
        tri.setAttribute("fill", colorState.mountain);
        tri.setAttribute("class", "mountain-peak");
        mountainsGroup.appendChild(tri);
      }
    }
  });
  updateStyles();
}

async function loadNeighborsData() {
  if (neighborsLoaded || !neighborsGroup) return;
  try {
    const res = await fetch("assets/data/ulkeler.geojson");
    if (!res.ok) throw new Error("Yerel ülke verileri yüklenemedi.");
    const data = await res.json();
    const targetNeighbors = [
      "Greece", "Bulgaria", "Georgia", "Armenia", "Azerbaijan",
      "Iran", "Iraq", "Syria", "Cyprus", "Northern Cyprus",
      "Republic of Cyprus", "Turkish Republic of Northern Cyprus"
    ];

    data.features.forEach(f => {
      if (!f.geometry) return;
      const adminName = f.properties.ADMIN || f.properties.name || "";
      const isCyprus = adminName.toLowerCase().includes("cyprus");
      if (targetNeighbors.includes(adminName) || isCyprus) {
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", geoJsonToSvgPath(f.geometry));
        p.setAttribute("fill", colorState.neighbor);
        p.style.setProperty("fill", colorState.neighbor, "important");
        p.setAttribute("stroke", isCyprus ? colorState.neighbor : "#94a3b8");
        p.style.setProperty("stroke", isCyprus ? colorState.neighbor : "#94a3b8", "important");
        p.setAttribute("stroke-width", isCyprus ? "0.4" : "0.6");
        p.setAttribute("data-is-cyprus", isCyprus ? "true" : "false");
        p.setAttribute("class", "neighbor-country");
        neighborsGroup.appendChild(p);
      }
    });
    updateStyles();
    neighborsLoaded = true;
  } catch (err) {
    console.warn("Komşu ülkeler yüklenemedi:", err);
  }
}

async function loadCountryBoundaryData() {
  if (countryBoundaryLoaded || !countryBoundaryGroup) return;
  const res = await fetch("assets/data/ulkeler.geojson");
  if (!res.ok) throw new Error("Türkiye sınır verisi yüklenemedi.");
  const data = await res.json();
  const turkey = data.features.find(feature =>
    feature.geometry && (feature.properties?.name === "Turkey" || feature.properties?.ADMIN === "Turkey")
  );
  if (!turkey) throw new Error("Ülke verisinde Türkiye sınırı bulunamadı.");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", geoJsonToSvgPath(turkey.geometry));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", colorState.countryBoundary);
  path.setAttribute("stroke-width", countryBoundaryWidthInput.value);
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("class", "country-outline");
  countryBoundaryGroup.appendChild(path);
  countryBoundaryLoaded = true;
}

function buildSeasLayer() {
  if (seasBuilt || !seasBgGroup || !seaLabelsGroup) return;
  seasBuilt = true;

  const seaRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  seaRect.setAttribute("x", -150);
  seaRect.setAttribute("y", -80);
  seaRect.setAttribute("width", 1300);
  seaRect.setAttribute("height", 620);
  seaRect.setAttribute("fill", colorState.sea);
  seaRect.setAttribute("class", "sea-bg-rect");
  seasBgGroup.appendChild(seaRect);

  const seaLabels = [
    { name: "KARADENİZ", lon: 34.8, lat: 42.38, size: "13", rotate: 0 },
    { name: "EGE DENİZİ", lon: 25.82, lat: 38.65, size: "12", vertical: true },
    { name: "AKDENİZ", lon: 31.4, lat: 35.65, size: "13", rotate: 0 },
    { name: "Marmara Denizi", lon: 28.15, lat: 40.72, size: "7.5", rotate: 0 }
  ];

  seaLabels.forEach(item => {
    const x = lonToX(item.lon);
    const y = latToY(item.lat);
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("font-size", item.size);
    t.setAttribute("font-family", "Helvetica");
    t.setAttribute("font-weight", "bold");
    t.setAttribute("fill", "#000000");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("dominant-baseline", "central");

    let draggableNode = t;
    if (item.vertical) {
      const lineHeight = parseFloat(item.size) * 1.15;
      const characters = [];
      let linePosition = 0;
      Array.from(item.name).forEach(character => {
        if (character === " ") {
          linePosition += 0.7;
          characters.push({ character, linePosition });
          return;
        }
        characters.push({ character, linePosition });
        linePosition += 1;
      });

      t.setAttribute("x", "0");
      t.setAttribute("y", (-characters[characters.length - 1].linePosition * lineHeight / 2).toFixed(2));
      let previousPosition = 0;
      characters.forEach((entry, index) => {
        const span = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        span.setAttribute("x", "0");
        span.setAttribute("dy", index === 0
          ? "0"
          : ((entry.linePosition - previousPosition) * lineHeight).toFixed(2));
        span.textContent = entry.character;
        t.appendChild(span);
        previousPosition = entry.linePosition;
      });

      draggableNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
      draggableNode.setAttribute("class", "draggable-label");
      draggableNode.setAttribute("transform", `translate(${x}, ${y})`);
      draggableNode.setAttribute("aria-label", item.name);
      draggableNode.appendChild(t);
    } else {
      t.setAttribute("x", x);
      t.setAttribute("y", y);
      t.setAttribute("class", "draggable-label");
      t.textContent = item.name;
    }

    MapTools.makeInteractive(draggableNode, () => svgElement);
    seaLabelsGroup.appendChild(draggableNode);
  });

  updateStyles();
}

function buildCoordinateGrid() {
  if (gridBuilt || !gridGroup) return;
  gridBuilt = true;

  // Dış sınır çizgileri (x: 0..1000, y: 0..420) Türkiye'nin en uç noktalarına tam teğet geçer
  const xMin = 0, xMax = 1000;
  const yMin = 0, yMax = 420;

  const lonTicks = [
    { label: "26°D", x: 0, isBorder: true },
    { label: "30°D", x: lonToX(30), isBorder: false },
    { label: "33°D", x: lonToX(33), isBorder: false },
    { label: "36°D", x: lonToX(36), isBorder: false },
    { label: "39°D", x: lonToX(39), isBorder: false },
    { label: "42°D", x: lonToX(42), isBorder: false },
    { label: "45°D", x: 1000, isBorder: true }
  ];

  const latTicks = [
    { label: "42°K", y: 0, isBorder: true },
    { label: "40°K", y: latToY(40), isBorder: false },
    { label: "38°K", y: latToY(38), isBorder: false },
    { label: "36°K", y: 420, isBorder: true }
  ];

  lonTicks.forEach(item => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", item.x); line.setAttribute("y1", yMin);
    line.setAttribute("x2", item.x); line.setAttribute("y2", yMax);
    line.setAttribute("stroke", colorState.grid);
    line.setAttribute("stroke-width", item.isBorder ? "1.1" : "0.75");
    if (!item.isBorder) line.setAttribute("stroke-dasharray", "3 3");
    line.setAttribute("class", "coord-line");
    gridGroup.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", item.x); label.setAttribute("y", yMin - 8);
    label.setAttribute("font-size", "9");
    label.setAttribute("font-family", "Helvetica");
    label.setAttribute("font-weight", "bold");
    label.setAttribute("fill", colorState.grid);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("class", "coord-text");
    label.textContent = item.label;
    gridGroup.appendChild(label);
  });

  latTicks.forEach(item => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", xMin); line.setAttribute("y1", item.y);
    line.setAttribute("x2", xMax); line.setAttribute("y2", item.y);
    line.setAttribute("stroke", colorState.grid);
    line.setAttribute("stroke-width", item.isBorder ? "1.1" : "0.75");
    if (!item.isBorder) line.setAttribute("stroke-dasharray", "3 3");
    line.setAttribute("class", "coord-line");
    gridGroup.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", xMin - 8); label.setAttribute("y", item.y + 3);
    label.setAttribute("font-size", "9");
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
  countryBoundaryWidthInput.disabled = !showCountryBoundary;

  provinceMap.forEach((entry, key) => {
    const isSelected = selectedProvinceColors.has(key);
    const fillColor = isSelected ? selectedProvinceColors.get(key) : defaultFill;
    const hasSelectedBoundary = isSelected && showSelectedBoundaries;
    const hasBoundary = hasSelectedBoundary || showBoundaries;
    const strokeColor = hasSelectedBoundary ? selectedBoundaryCol : boundaryCol;
    const strokeWidth = hasSelectedBoundary ? selectedBoundaryWidth : boundaryWidth;

    entry.path.setAttribute("fill", fillColor);
    if (hasBoundary && strokeColor !== "none") {
      entry.path.setAttribute("stroke", strokeColor);
    } else {
      entry.path.setAttribute("stroke", fillColor === "none" ? "none" : fillColor);
    }
    entry.path.setAttribute("stroke-width", hasBoundary ? strokeWidth : "0.45");

    if (entry.selectedNameText) entry.selectedNameText.style.display = isSelected ? "block" : "none";

    entry.button.classList.toggle("is-selected", isSelected);
    const indicator = entry.button.querySelector(".entity-color-indicator");
    if (indicator) {
      indicator.classList.toggle("is-none", fillColor === "none");
      indicator.style.background = fillColor === "none" ? "#ffffff" : fillColor;
    }
  });

  if (roadsGroup) {
    roadsGroup.querySelectorAll(".road-line").forEach(el => el.setAttribute("stroke", colorState.roads));
  }
  if (railwaysGroup) {
    railwaysGroup.querySelectorAll(".railway-line").forEach(el => el.setAttribute("stroke", colorState.railways));
  }
  if (airportsGroup) {
    airportsGroup.querySelectorAll(".airport-icon").forEach(el => el.setAttribute("fill", colorState.airports));
  }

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
  if (neighborsGroup) {
    const nCol = colorState.neighbor;
    const fillVal = nCol === "none" ? "transparent" : nCol;
    neighborsGroup.querySelectorAll(".neighbor-country").forEach(el => {
      el.setAttribute("fill", nCol);
      el.style.setProperty("fill", fillVal, "important");
      const strokeVal = el.getAttribute("data-is-cyprus") === "true"
        ? (nCol === "none" ? "#94a3b8" : nCol)
        : "#94a3b8";
      el.setAttribute("stroke", strokeVal);
      el.style.setProperty("stroke", strokeVal, "important");
    });
  }
  if (seasBgGroup) seasBgGroup.querySelectorAll(".sea-bg-rect").forEach(el => el.setAttribute("fill", colorState.sea));
  if (gridGroup) {
    gridGroup.querySelectorAll(".coord-line").forEach(el => el.setAttribute("stroke", colorState.grid));
    gridGroup.querySelectorAll(".coord-text").forEach(el => el.setAttribute("fill", colorState.grid));
  }
  if (countryBoundaryGroup) {
    countryBoundaryGroup.style.display = showCountryBoundary ? "block" : "none";
    countryBoundaryGroup.querySelectorAll(".country-outline").forEach(el => {
      el.setAttribute("stroke", colorState.countryBoundary);
      el.setAttribute("stroke-width", countryBoundaryWidthInput.value);
    });
  }
  if (allNamesGroup) {
    const fontSize = allNameSizeInput.value || 8;
    allNamesGroup.querySelectorAll(".auto-province-name").forEach(el => {
      el.setAttribute("fill", colorState.allNames);
      el.setAttribute("font-size", fontSize);
    });
  }
  if (selectedNamesGroup) {
    const selFontSize = selNameSizeInput.value || 10;
    selectedNamesGroup.querySelectorAll(".selected-province-name").forEach(el => {
      el.setAttribute("fill", colorState.selectedNames);
      el.setAttribute("font-size", selFontSize);
    });
  }
}

function toggleProvince(key) {
  if (selectedProvinceColors.has(key)) selectedProvinceColors.delete(key);
  else selectedProvinceColors.set(key, colorState.selected);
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
    selected: Array.from(selectedProvinceColors.entries()),
    layers: {
      "toggle-boundaries": toggleBoundarySwitch.checked,
      "toggle-country-boundary": toggleCountryBoundarySwitch.checked,
      "toggle-selected-boundaries": toggleSelectedBoundarySwitch.checked,
      "toggle-roads": toggleRoadsSwitch.checked,
      "toggle-railways": toggleRailwaysSwitch.checked,
      "toggle-airports": toggleAirportsSwitch.checked,
      "toggle-hydrology": toggleHydrologySwitch.checked,
      "toggle-faults": toggleFaultsSwitch.checked,
      "toggle-mountains": toggleMountainsSwitch.checked,
      "toggle-neighbors": toggleNeighborsSwitch.checked,
      "toggle-seas": toggleSeasSwitch.checked,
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
      "country-boundary-width": countryBoundaryWidthInput.value,
      "selected-boundary-width": selectedBoundaryWidthInput.value
    },
    viewBox: { ...currentViewBox }
  };
}

async function applyProjectState(state, fromAutoSave = false) {
  const validColor = value => value === "none" || (typeof value === "string" && /^#[\da-f]{6}$/i.test(value));
  const colorKeys = Object.keys(colorState);
  const optionalColorKeys = new Set(["countryBoundary", "selectedBoundary", "roads", "railways", "airports"]);
  const requiredColorKeys = colorKeys.filter(key => !optionalColorKeys.has(key));
  if (!state.colors
    || Object.keys(state.colors).some(key => !colorKeys.includes(key))
    || requiredColorKeys.some(key => !Object.hasOwn(state.colors, key))
    || Object.entries(state.colors).some(([, value]) => !validColor(value))) {
    throw new Error("Proje dosyasındaki renk ayarları geçersiz.");
  }
  const projectColors = { ...colorState, ...state.colors };
  if (!Object.hasOwn(state.colors, "countryBoundary")) {
    projectColors.countryBoundary = state.colors.boundary;
  }
  if (!Object.hasOwn(state.colors, "selectedBoundary")) {
    projectColors.selectedBoundary = state.colors.boundary;
  }
  if (fromAutoSave) {
    if (state.colors.railways === "#7c3aed") projectColors.railways = colorState.railways;
    if (state.colors.airports === "#0f766e") projectColors.airports = colorState.airports;
  }

  const layerControls = [
    ["toggle-boundaries", toggleBoundarySwitch],
    ["toggle-country-boundary", toggleCountryBoundarySwitch],
    ["toggle-selected-boundaries", toggleSelectedBoundarySwitch],
    ["toggle-roads", toggleRoadsSwitch],
    ["toggle-railways", toggleRailwaysSwitch],
    ["toggle-airports", toggleAirportsSwitch],
    ["toggle-hydrology", toggleHydrologySwitch],
    ["toggle-faults", toggleFaultsSwitch],
    ["toggle-mountains", toggleMountainsSwitch],
    ["toggle-neighbors", toggleNeighborsSwitch],
    ["toggle-seas", toggleSeasSwitch],
    ["toggle-grid", toggleGridSwitch],
    ["toggle-all-names", toggleAllNamesSwitch],
    ["toggle-selected-names", toggleSelectedNamesSwitch]
  ];
  const optionalLayerIds = new Set([
    "toggle-country-boundary",
    "toggle-selected-boundaries",
    "toggle-roads",
    "toggle-railways",
    "toggle-airports"
  ]);
  const requiredLayerIds = layerControls
    .map(([id]) => id)
    .filter(id => !optionalLayerIds.has(id));
  if (!state.layers
    || requiredLayerIds.some(id => typeof state.layers[id] !== "boolean")
    || Array.from(optionalLayerIds).some(id => state.layers[id] !== undefined
      && typeof state.layers[id] !== "boolean")
    || (state.layers["toggle-all-names"] && state.layers["toggle-selected-names"])) {
    throw new Error("Proje dosyasındaki katman ayarları geçersiz.");
  }
  const projectLayers = { ...state.layers };
  optionalLayerIds.forEach(id => { projectLayers[id] = state.layers[id] === true; });

  const sizeLimits = {
    "label-size": [6, 40],
    "shape-size": [4, 80],
    "all-name-size": [4, 30],
    "selected-name-size": [4, 30]
  };
  if (!state.sizes || Object.entries(sizeLimits).some(([id, [min, max]]) => {
    const size = Number(state.sizes[id]);
    return !Number.isFinite(size) || size < min || size > max;
  }) || ["boundary-width", "country-boundary-width", "selected-boundary-width"].some(id => state.sizes[id] !== undefined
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

  if (!Array.isArray(state.selected) || state.selected.length > provinceMap.size) {
    throw new Error("Proje dosyasındaki il seçimleri geçersiz.");
  }
  const selectedEntries = new Map();
  for (const entry of state.selected) {
    if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string"
      || !provinceMap.has(entry[0]) || !validColor(entry[1]) || selectedEntries.has(entry[0])) {
      throw new Error("Proje dosyasında geçersiz il seçimi var.");
    }
    selectedEntries.set(entry[0], entry[1]);
  }

  colorKeys.forEach(key => {
    const color = projectColors[key];
    colorState[key] = color;
    const preview = document.getElementById(`preview-${key}`);
    if (preview) {
      preview.classList.toggle("is-none", color === "none");
      if (color !== "none") preview.style.background = color;
    }
  });
  selectedProvinceColors.clear();
  selectedEntries.forEach((color, key) => selectedProvinceColors.set(key, color));
  Object.entries(sizeLimits).forEach(([id]) => {
    document.getElementById(id).value = state.sizes[id];
  });
  if (state.sizes["boundary-width"] !== undefined) {
    boundaryWidthInput.value = state.sizes["boundary-width"];
  }
  if (state.sizes["country-boundary-width"] !== undefined) {
    countryBoundaryWidthInput.value = state.sizes["country-boundary-width"];
  }
  if (state.sizes["selected-boundary-width"] !== undefined) {
    selectedBoundaryWidthInput.value = state.sizes["selected-boundary-width"];
  }
  updateBoundaryWidthOutput();
  updateCountryBoundaryWidthOutput();
  updateSelectedBoundaryWidthOutput();
  ["x", "y", "w", "h"].forEach(key => { currentViewBox[key] = viewBox[key]; });

  for (const [id, control] of layerControls) {
    control.checked = projectLayers[id];
    await control.onchange();
  }
  updateStyles();
  applyViewBox();
}

async function initMap() {
  try {
    const res = await fetch("assets/data/turkiye-iller.geojson");
    if (!res.ok) throw new Error("Yerel il haritası verisi yüklenemedi.");
    const data = await res.json();

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgElement = svg;

    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    turkeyClipPath = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
    turkeyClipPath.setAttribute("id", "turkey-land-clip");
    defs.appendChild(turkeyClipPath);
    svg.appendChild(defs);

    seasBgGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    seasBgGroup.setAttribute("class", "seas-bg-layer");
    seasBgGroup.style.display = "none";
    svg.appendChild(seasBgGroup);

    neighborsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    neighborsGroup.setAttribute("class", "neighbors-layer");
    neighborsGroup.style.display = "none";
    svg.appendChild(neighborsGroup);

    pathGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    pathGroup.setAttribute("id", "layer-provinces");
    svg.appendChild(pathGroup);

    roadsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    roadsGroup.setAttribute("class", "roads-layer");
    roadsGroup.setAttribute("clip-path", "url(#turkey-land-clip)");
    roadsGroup.style.display = "none";
    svg.appendChild(roadsGroup);

    railwaysGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    railwaysGroup.setAttribute("class", "railways-layer");
    railwaysGroup.setAttribute("clip-path", "url(#turkey-land-clip)");
    railwaysGroup.style.display = "none";
    svg.appendChild(railwaysGroup);

    airportsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    airportsGroup.setAttribute("class", "airports-layer");
    airportsGroup.style.display = "none";
    svg.appendChild(airportsGroup);

    mountainsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    mountainsGroup.setAttribute("class", "mountains-layer");
    mountainsGroup.style.display = "none";
    svg.appendChild(mountainsGroup);

    hydrologyGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    hydrologyGroup.setAttribute("class", "hydrology-layer");
    hydrologyGroup.setAttribute("clip-path", "url(#turkey-land-clip)");
    hydrologyGroup.style.display = "none";
    svg.appendChild(hydrologyGroup);

    faultsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    faultsGroup.setAttribute("class", "faults-layer");
    faultsGroup.setAttribute("clip-path", "url(#turkey-land-clip)");
    faultsGroup.style.display = "none";
    svg.appendChild(faultsGroup);

    gridGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    gridGroup.setAttribute("class", "grid-layer");
    gridGroup.style.display = "none";
    svg.appendChild(gridGroup);

    countryBoundaryGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    countryBoundaryGroup.setAttribute("class", "country-boundary-layer");
    countryBoundaryGroup.style.display = "none";
    svg.appendChild(countryBoundaryGroup);

    seaLabelsGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    seaLabelsGroup.setAttribute("id", "layer-sea-labels");
    seaLabelsGroup.style.display = "none";
    svg.appendChild(seaLabelsGroup);

    allNamesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    allNamesGroup.style.display = "none";
    svg.appendChild(allNamesGroup);

    selectedNamesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    selectedNamesGroup.style.display = "none";
    svg.appendChild(selectedNamesGroup);

    labelGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    svg.appendChild(labelGroup);

    const features = data.features.sort((a, b) => {
      const nameA = a.properties.name || a.properties.NAME_1 || a.properties.il || "";
      const nameB = b.properties.name || b.properties.NAME_1 || b.properties.il || "";
      return nameA.localeCompare(nameB, "tr-TR");
    });

    features.forEach(feature => {
      const name = feature.properties.name || feature.properties.NAME_1 || feature.properties.il || "İl";
      const key = MapTools.trKey(name);
      const dStr = geoJsonToSvgPath(feature.geometry);

      const clipPoly = document.createElementNS("http://www.w3.org/2000/svg", "path");
      clipPoly.setAttribute("d", dStr);
      turkeyClipPath.appendChild(clipPoly);

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", dStr);
      path.onclick = (e) => { e.stopPropagation(); toggleProvince(key); };
      path.onmousemove = (e) => {
        tooltip.style.display = "block";
        tooltip.style.left = e.pageX + 10 + "px";
        tooltip.style.top = e.pageY - 25 + "px";
        tooltip.textContent = name;
      };
      path.onmouseleave = () => { tooltip.style.display = "none"; };
      pathGroup.appendChild(path);

      const center = getVisualCenter(feature.geometry);

      const allNameText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      allNameText.setAttribute("class", "auto-province-name draggable-label");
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
      selNameText.setAttribute("class", "selected-province-name draggable-label");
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
      btn.onclick = () => toggleProvince(key);
      listContainer.appendChild(btn);

      provinceMap.set(key, { name, path, button: btn, allNameText, selectedNameText: selNameText });
    });

    container.appendChild(svg);
    applyViewBox();
    document.getElementById("loading").classList.add("hidden");
    updateStyles();
    const projectPersistence = MapTools.bindProjectPersistence({
      mapType: "turkiye",
      getState: getProjectState,
      applyState: applyProjectState,
      getLabelGroup: () => labelGroup,
      getSvg: () => svgElement,
      getCurrentVB: () => currentViewBox
    });
    MapTools.bindExports({
      filePrefix: "turkiye-haritasi",
      getSvg: () => svgElement,
      getCurrentViewBox: () => currentViewBox,
      getExportViewBox: () => ({
        x: showGrid ? -45 : -35,
        y: showGrid ? -38 : -25,
        w: showGrid ? 1080 : 1055,
        h: showGrid ? 535 : (showNeighbors ? 515 : 470)
      }),
      projectPersistence
    });
  } catch (e) {
    console.error("Türkiye haritası yüklenemedi:", e);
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
    y: initialViewBox.y + initialViewBox.h * 0.94
  })
});
// Switch Olayları
toggleBoundarySwitch.onchange = () => { showBoundaries = toggleBoundarySwitch.checked; updateStyles(); };
toggleCountryBoundarySwitch.onchange = async () => {
  showCountryBoundary = toggleCountryBoundarySwitch.checked;
  if (showCountryBoundary && !countryBoundaryLoaded) {
    try {
      await loadCountryBoundaryData();
    } catch (error) {
      console.error("Türkiye sınırı yüklenemedi:", error);
      countryBoundaryGroup.replaceChildren();
      toggleCountryBoundarySwitch.checked = false;
      showCountryBoundary = false;
    }
  }
  updateStyles();
};
toggleSelectedBoundarySwitch.onchange = () => {
  showSelectedBoundaries = toggleSelectedBoundarySwitch.checked;
  updateStyles();
};
toggleRoadsSwitch.onchange = async () => {
  showRoads = toggleRoadsSwitch.checked;
  if (showRoads && !roadsLoaded) {
    try {
      await loadRoadsLayer();
    } catch (error) {
      console.error("Karayolu katmanı yüklenemedi:", error);
      roadsGroup.replaceChildren();
      toggleRoadsSwitch.checked = false;
      showRoads = false;
    }
  }
  roadsGroup.style.display = showRoads ? "block" : "none";
};
toggleRailwaysSwitch.onchange = async () => {
  showRailways = toggleRailwaysSwitch.checked;
  if (showRailways && !railwaysLoaded) {
    try {
      await loadRailwaysLayer();
    } catch (error) {
      console.error("Demir yolu katmanı yüklenemedi:", error);
      railwaysGroup.replaceChildren();
      toggleRailwaysSwitch.checked = false;
      showRailways = false;
    }
  }
  railwaysGroup.style.display = showRailways ? "block" : "none";
};
toggleAirportsSwitch.onchange = async () => {
  showAirports = toggleAirportsSwitch.checked;
  if (showAirports && !airportsLoaded) {
    try {
      await loadAirportsLayer();
    } catch (error) {
      console.error("Havalimanı katmanı yüklenemedi:", error);
      airportsGroup.replaceChildren();
      toggleAirportsSwitch.checked = false;
      showAirports = false;
    }
  }
  airportsGroup.style.display = showAirports ? "block" : "none";
};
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
toggleNeighborsSwitch.onchange = async () => {
  showNeighbors = toggleNeighborsSwitch.checked;
  if (showNeighbors && !neighborsLoaded) await loadNeighborsData();
  neighborsGroup.style.display = showNeighbors ? "block" : "none";
};
toggleSeasSwitch.onchange = () => {
  showSeas = toggleSeasSwitch.checked;
  if (showSeas && !seasBuilt) buildSeasLayer();
  seasBgGroup.style.display = showSeas ? "block" : "none";
  seaLabelsGroup.style.display = showSeas ? "block" : "none";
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
function updateSelectedBoundaryWidthOutput() {
  selectedBoundaryWidthOutput.value = Number(selectedBoundaryWidthInput.value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
function updateCountryBoundaryWidthOutput() {
  countryBoundaryWidthOutput.value = Number(countryBoundaryWidthInput.value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
updateBoundaryWidthOutput();
updateSelectedBoundaryWidthOutput();
updateCountryBoundaryWidthOutput();
boundaryWidthInput.oninput = () => {
  updateBoundaryWidthOutput();
  updateStyles();
};
selectedBoundaryWidthInput.oninput = () => {
  updateSelectedBoundaryWidthOutput();
  updateStyles();
};
countryBoundaryWidthInput.oninput = () => {
  updateCountryBoundaryWidthOutput();
  updateStyles();
};
document.getElementById("search-input").oninput = (e) => {
  const q = MapTools.trKey(e.target.value);
  provinceMap.forEach((entry, key) => { entry.button.style.display = key.includes(q) ? "flex" : "none"; });
};

initMap();