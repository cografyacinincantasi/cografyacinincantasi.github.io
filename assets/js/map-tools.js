window.MapTools = (function () {
  const projectFormat = "cografyacinin-cantasi-map";
  const annotationAttributes = new Set([
    "class", "transform", "fill", "stroke", "stroke-width", "stroke-dasharray",
    "font-size", "font-weight", "font-family", "text-anchor", "dominant-baseline",
    "x", "y", "cx", "cy", "r", "rx", "ry", "width", "height", "points", "d"
  ]);
  const annotationElements = new Set(["circle", "ellipse", "g", "path", "polygon", "rect", "text"]);
  const projectMetadataId = "cografyacinin-cantasi-project";

  function trKey(str) {
    return String(str || "").toLocaleLowerCase("tr-TR").trim();
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function serializeAnnotation(node) {
    const attributes = {};
    for (const attribute of node.attributes) {
      if (annotationAttributes.has(attribute.name)) attributes[attribute.name] = attribute.value;
    }

    const annotation = { tag: node.localName, attributes };
    if (node.localName === "text") {
      annotation.text = node.textContent;
    } else {
      annotation.children = Array.from(node.children, serializeAnnotation);
    }
    return annotation;
  }

  function validateAnnotation(annotation, depth, count) {
    if (!isPlainObject(annotation) || !annotationElements.has(annotation.tag) || depth > 4) {
      throw new Error("Proje dosyasında geçersiz bir işaret var.");
    }
    count.value++;
    if (count.value > 1000 || !isPlainObject(annotation.attributes)) {
      throw new Error("Proje dosyasında izin verilenden fazla işaret var.");
    }

    const attributes = {};
    for (const [name, value] of Object.entries(annotation.attributes)) {
      if (!annotationAttributes.has(name) || typeof value !== "string" || value.length > 20000 || /url\s*\(|javascript:/i.test(value)) {
        throw new Error("Proje dosyasında geçersiz işaret bilgisi var.");
      }
      if (name === "class" && value !== "svg-interactive") {
        throw new Error("Proje dosyasında geçersiz işaret sınıfı var.");
      }
      if (name === "transform" && !/^translate\(\s*-?[\d.]+[,\s]+-?[\d.]+\s*\)$/.test(value)) {
        throw new Error("Proje dosyasında geçersiz işaret konumu var.");
      }
      attributes[name] = value;
    }

    if (annotation.tag === "text") {
      if (typeof annotation.text !== "string" || annotation.text.length > 1000 || annotation.children !== undefined) {
        throw new Error("Proje dosyasında geçersiz metin işareti var.");
      }
      return { tag: annotation.tag, attributes, text: annotation.text };
    }

    if (!Array.isArray(annotation.children) || annotation.children.length > 20 || annotation.text !== undefined) {
      throw new Error("Proje dosyasında geçersiz şekil işareti var.");
    }
    const children = annotation.children.map(child => validateAnnotation(child, depth + 1, count));
    const isLegacyPin = annotation.tag === "g"
      && typeof attributes.transform === "string"
      && children.some(child => child.tag === "path" && /^M 0 -?[\d.]+ C /.test(child.attributes.d || ""));
    return {
      tag: annotation.tag,
      attributes,
      children: isLegacyPin
        ? children.filter(child => !(child.tag === "circle" && child.attributes.fill?.toLowerCase() === "#ffffff"))
        : children
    };
  }

  function getAnnotations(labelGroup) {
    return labelGroup ? Array.from(labelGroup.children, serializeAnnotation) : [];
  }

  function restoreAnnotations(labelGroup, annotations, getSvg, getCurrentVB) {
    while (labelGroup.firstChild) labelGroup.firstChild.remove();

    function createNode(annotation) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", annotation.tag);
      for (const [name, value] of Object.entries(annotation.attributes)) node.setAttribute(name, value);
      if (annotation.tag === "text") {
        node.textContent = annotation.text;
      } else {
        annotation.children.forEach(child => node.appendChild(createNode(child)));
      }
      return node;
    }

    annotations.forEach(annotation => {
      const node = createNode(annotation);
      makeInteractive(node, getSvg);
      labelGroup.appendChild(node);
    });
  }

  function parseProjectFile(file, content) {
    const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
    if (!isSvg) return JSON.parse(content);
    if (/<!DOCTYPE|<!ENTITY/i.test(content)) {
      throw new Error("SVG dosyasında desteklenmeyen XML bildirimi var.");
    }

    const parsedDocument = new DOMParser().parseFromString(content, "image/svg+xml");
    const root = parsedDocument.documentElement;
    if (parsedDocument.getElementsByTagName("parsererror").length
      || !root
      || root.localName !== "svg"
      || root.namespaceURI !== "http://www.w3.org/2000/svg") {
      throw new Error("Geçerli bir SVG dosyası seçin.");
    }

    const metadata = Array.from(parsedDocument.getElementsByTagNameNS(
      "http://www.w3.org/2000/svg",
      "metadata"
    )).find(node => node.getAttribute("id") === projectMetadataId);
    if (!metadata) {
      throw new Error("Bu SVG dosyasında harita projesi bilgisi bulunamadı. Haritayı uygulamadaki SVG indirme düğmesiyle kaydedin.");
    }
    return JSON.parse(metadata.textContent);
  }

  function bindProjectPersistence({ mapType, getState, applyState, getLabelGroup, getSvg, getCurrentVB }) {
    const openButton = document.getElementById("open-project");
    const resetButton = document.getElementById("reset-map");
    const fileInput = document.getElementById("project-file");
    const status = document.getElementById("project-save-status");
    const storageKey = `${projectFormat}:${mapType}:v1`;
    let isRestoring = false;
    let skipPageHideSave = false;
    let saveTimer = null;

    function setStatus(message) {
      if (status) status.textContent = message;
    }

    function makeProject() {
      return {
        format: projectFormat,
        version: 1,
        mapType,
        savedAt: new Date().toISOString(),
        state: {
          ...getState(),
          annotations: getAnnotations(getLabelGroup())
        }
      };
    }

    function saveToBrowser() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(makeProject()));
        setStatus("Otomatik kaydedildi (bu tarayıcıda)");
        return true;
      } catch (error) {
        console.error("Harita otomatik kaydedilemedi:", error);
        setStatus("Otomatik kayıt yapılamadı; projeyi dosya olarak kaydedin.");
        return false;
      }
    }

    function scheduleSave() {
      if (isRestoring) return;
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveToBrowser, 400);
    }

    window.addEventListener("pagehide", () => {
      window.clearTimeout(saveTimer);
      if (!skipPageHideSave) saveToBrowser();
    });

    async function loadProject(project, fromAutoSave = false) {
      if (!isPlainObject(project)
        || project.format !== projectFormat
        || project.version !== 1
        || project.mapType !== mapType
        || !isPlainObject(project.state)) {
        throw new Error("Bu dosya seçili harita türüyle uyumlu bir proje dosyası değil.");
      }

      const state = { ...project.state };
      if (!Array.isArray(state.annotations)) throw new Error("Proje dosyasında işaret bilgileri bulunamadı.");
      const count = { value: 0 };
      state.annotations = state.annotations.map(annotation => validateAnnotation(annotation, 0, count));

      isRestoring = true;
      try {
        await applyState(state, fromAutoSave);
        restoreAnnotations(getLabelGroup(), state.annotations, getSvg, getCurrentVB);
      } finally {
        isRestoring = false;
      }
      if (saveToBrowser()) {
        setStatus("Proje açıldı ve bu tarayıcıya kaydedildi");
      } else {
        setStatus("Proje açıldı; otomatik kayıt yapılamadı.");
      }
    }

    openButton.onclick = () => fileInput.click();
    resetButton.onclick = () => {
      if (!window.confirm("Ekrandaki harita ve bu tarayıcıdaki otomatik kayıt silinip varsayılan görünüm yüklenecek. Devam edilsin mi?")) return;
      window.clearTimeout(saveTimer);
      try {
        localStorage.removeItem(storageKey);
        skipPageHideSave = true;
        window.location.reload();
      } catch (error) {
        console.error("Harita sıfırlanamadı:", error);
        setStatus("Harita sıfırlanamadı; tarayıcı kaydına erişilemiyor.");
        alert("Tarayıcıdaki kayıt temizlenemediği için harita sıfırlanamadı.");
      }
    };
    fileInput.onchange = async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
      const maxFileSize = isSvg ? 50 * 1024 * 1024 : 2 * 1024 * 1024;
      if (file.size > maxFileSize) {
        const sizeLimit = isSvg ? "50 MB" : "2 MB";
        setStatus(`Proje dosyası ${sizeLimit} sınırını aşıyor.`);
        alert(`Proje dosyası çok büyük. En fazla ${sizeLimit} boyutunda bir dosya seçin.`);
        return;
      }
      try {
        await loadProject(parseProjectFile(file, await file.text()));
      } catch (error) {
        console.error("Harita projesi açılamadı:", error);
        setStatus(error.message || "Proje dosyası açılamadı.");
        alert(error.message || "Proje dosyası açılamadı.");
      }
    };

    const svg = getSvg();
    if (svg) {
      const observer = new MutationObserver(scheduleSave);
      observer.observe(svg, { attributes: true, childList: true, characterData: true, subtree: true });
    }

    document.querySelectorAll(".control-grid input").forEach(input => {
      input.addEventListener("change", scheduleSave);
      input.addEventListener("input", scheduleSave);
    });
    document.getElementById("cp-ok").addEventListener("click", scheduleSave);

    let savedProject = null;
    try {
      savedProject = localStorage.getItem(storageKey);
    } catch (error) {
      console.error("Tarayıcıdaki proje kaydı okunamadı:", error);
      setStatus("Tarayıcı kaydına erişilemiyor; projeyi dosya olarak kaydedin.");
    }

    if (savedProject) {
      try {
        loadProject(JSON.parse(savedProject), true).catch(error => {
          console.error("Tarayıcıdaki proje geri yüklenemedi:", error);
          setStatus("Önceki proje geri yüklenemedi.");
        });
      } catch (error) {
        console.error("Tarayıcıdaki proje kaydı okunamadı:", error);
        setStatus("Önceki proje kaydı okunamadı.");
      }
    } else if (status && !status.textContent) {
      setStatus("Otomatik kayıt açık (bu tarayıcıda)");
    }

    return { getProject: makeProject };
  }

  function initGitHubVersion(defaultFallback = "v1.0 • Güncel Sürüm") {
    const badge = document.getElementById("version-info");
    if (!badge) return;
    const fileName = location.pathname.split("/").pop() || "index.html";
    fetch(`https://api.github.com/repos/cografyacinincantasi/cografyacinincantasi.github.io/commits?path=${fileName}`)
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(commits => {
        if (commits.length > 0) {
          const lastDate = new Date(commits[0].commit.committer.date);
          const formattedDate = lastDate.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
          badge.textContent = `v1.${commits.length} • Son Güncelleme: ${formattedDate}`;
        }
      })
      .catch(() => {
        badge.textContent = defaultFallback;
      });
  }

  function clientToSvgPoint(svg, clientX, clientY, inverseMatrix = null) {
    const matrix = inverseMatrix || svg?.getScreenCTM()?.inverse();
    if (!svg || !matrix) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(matrix);
  }

  function bindZoomControls(getSvg, getCurrentVB, getInitialVB, applyVB) {
    const mapFrame = document.getElementById("map-frame");
    let spacePressed = false;
    let panState = null;
    let suppressMapClick = false;
    const touchPointers = new Map();
    let touchPanState = null;
    let pinchState = null;

    const navigationHint = mapFrame.querySelector(".map-navigation-hint");
    function updateNavigationHint() {
      if (!navigationHint) return;
      navigationHint.textContent = window.matchMedia("(pointer: coarse)").matches
        ? "Bir parmakla kaydır · İki parmakla yakınlaştır"
        : "Fare tekerleği: imlece göre yakınlaştır · Space + sürükle: kaydır";
    }
    updateNavigationHint();
    window.matchMedia("(pointer: coarse)").addEventListener?.("change", updateNavigationHint);

    function screenToViewBoxPoint(clientX, clientY, inverseMatrix = null) {
      return clientToSvgPoint(getSvg(), clientX, clientY, inverseMatrix);
    }

    function zoomAt(anchorX, anchorY, factor) {
      const vb = getCurrentVB();
      const initialVB = getInitialVB();
      const width = Math.max(initialVB.w / 20, Math.min(initialVB.w * 4, vb.w * factor));
      const appliedFactor = width / vb.w;
      const height = vb.h * appliedFactor;
      const offsetX = (anchorX - vb.x) / vb.w;
      const offsetY = (anchorY - vb.y) / vb.h;
      vb.x = anchorX - offsetX * width;
      vb.y = anchorY - offsetY * height;
      vb.w = width;
      vb.h = height;
      applyVB();
    }

    document.getElementById("zoom-in").onclick = () => {
      const vb = getCurrentVB();
      zoomAt(vb.x + vb.w / 2, vb.y + vb.h / 2, 0.8);
    };

    document.getElementById("zoom-out").onclick = () => {
      const vb = getCurrentVB();
      zoomAt(vb.x + vb.w / 2, vb.y + vb.h / 2, 1.25);
    };

    document.getElementById("zoom-reset").onclick = () => {
      const initVB = getInitialVB();
      const vb = getCurrentVB();
      vb.x = initVB.x;
      vb.y = initVB.y;
      vb.w = initVB.w;
      vb.h = initVB.h;
      applyVB();
    };

    mapFrame.addEventListener("wheel", event => {
      if (event.ctrlKey || event.metaKey || event.target.closest(".zoom-controls")) return;
      const point = screenToViewBoxPoint(event.clientX, event.clientY);
      if (!point) return;
      event.preventDefault();
      const delta = Math.max(-120, Math.min(120, event.deltaY));
      zoomAt(point.x, point.y, Math.exp(delta * 0.0015));
    }, { passive: false });

    window.addEventListener("keydown", event => {
      if (event.code !== "Space" || !mapFrame.matches(":hover")) return;
      event.preventDefault();
      if (event.repeat) return;
      spacePressed = true;
      mapFrame.classList.add("is-space-panning");
    }, true);

    function stopPanning() {
      spacePressed = false;
      mapFrame.classList.remove("is-space-panning", "is-panning");
    }
    window.addEventListener("keyup", event => {
      if (event.code === "Space") stopPanning();
    }, true);
    window.addEventListener("blur", stopPanning);

    mapFrame.addEventListener("pointerdown", event => {
      const svg = getSvg();
      if (event.pointerType !== "touch" || event.target.closest(".zoom-controls")
        || event.target.closest(".svg-interactive") || !svg?.contains(event.target)) return;

      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      mapFrame.setPointerCapture(event.pointerId);

      if (touchPointers.size === 1) {
        const ctm = svg.getScreenCTM();
        touchPanState = ctm ? {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          startViewBox: { ...getCurrentVB() },
          scaleX: ctm.a,
          scaleY: ctm.d,
          moved: false
        } : null;
      } else if (touchPointers.size === 2) {
        const points = Array.from(touchPointers.values());
        const ctm = svg.getScreenCTM();
        const startMidX = (points[0].x + points[1].x) / 2;
        const startMidY = (points[0].y + points[1].y) / 2;
        const startPoint = ctm ? screenToViewBoxPoint(startMidX, startMidY) : null;
        pinchState = ctm && startPoint ? {
          startDistance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y),
          startMidX,
          startMidY,
          anchorX: startPoint.x,
          anchorY: startPoint.y,
          startViewBox: { ...getCurrentVB() }
        } : null;
        touchPanState = null;
        suppressMapClick = true;
      }
      event.preventDefault();
    }, true);

    mapFrame.addEventListener("pointermove", event => {
      if (event.pointerType !== "touch" || !touchPointers.has(event.pointerId)) return;
      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (touchPointers.size === 2 && pinchState) {
        const points = Array.from(touchPointers.values());
        const distance = Math.max(1, Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y));
        const midX = (points[0].x + points[1].x) / 2;
        const midY = (points[0].y + points[1].y) / 2;
        const svg = getSvg();
        const ctm = svg?.getScreenCTM();
        if (!ctm) return;

        const initialVB = getInitialVB();
        const width = Math.max(initialVB.w / 20, Math.min(initialVB.w * 4,
          pinchState.startViewBox.w * pinchState.startDistance / distance));
        const height = pinchState.startViewBox.h * width / pinchState.startViewBox.w;
        const offsetX = (pinchState.anchorX - pinchState.startViewBox.x) / pinchState.startViewBox.w;
        const offsetY = (pinchState.anchorY - pinchState.startViewBox.y) / pinchState.startViewBox.h;
        const panDeltaX = (midX - pinchState.startMidX) / ctm.a;
        const panDeltaY = (midY - pinchState.startMidY) / ctm.d;
        const vb = getCurrentVB();
        vb.x = pinchState.anchorX - offsetX * width - panDeltaX;
        vb.y = pinchState.anchorY - offsetY * height - panDeltaY;
        vb.w = width;
        vb.h = height;
        applyVB();
        suppressMapClick = true;
        event.preventDefault();
        return;
      }

      if (touchPanState && event.pointerId === touchPanState.pointerId) {
        const dx = event.clientX - touchPanState.startClientX;
        const dy = event.clientY - touchPanState.startClientY;
        if (Math.hypot(dx, dy) > 6) {
          touchPanState.moved = true;
          suppressMapClick = true;
        }
        if (!touchPanState.moved) return;
        const vb = getCurrentVB();
        vb.x = touchPanState.startViewBox.x - dx / touchPanState.scaleX;
        vb.y = touchPanState.startViewBox.y - dy / touchPanState.scaleY;
        applyVB();
        event.preventDefault();
      }
    }, { passive: false });

    function finishTouchPointer(event) {
      if (event.pointerType !== "touch" || !touchPointers.has(event.pointerId)) return;
      touchPointers.delete(event.pointerId);
      if (touchPointers.size === 1) {
        const [pointerId, point] = touchPointers.entries().next().value;
        const svg = getSvg();
        const ctm = svg?.getScreenCTM();
        touchPanState = ctm ? {
          pointerId,
          startClientX: point.x,
          startClientY: point.y,
          startViewBox: { ...getCurrentVB() },
          scaleX: ctm.a,
          scaleY: ctm.d,
          moved: false
        } : null;
        pinchState = null;
      } else if (touchPointers.size === 0) {
        touchPanState = null;
        pinchState = null;
        window.setTimeout(() => { suppressMapClick = false; }, 0);
      }
    }
    mapFrame.addEventListener("pointerup", finishTouchPointer);
    mapFrame.addEventListener("pointercancel", finishTouchPointer);

    mapFrame.addEventListener("pointerdown", event => {
      const svg = getSvg();
      if (!spacePressed || event.button !== 0 || !svg?.contains(event.target)) return;
      const point = screenToViewBoxPoint(event.clientX, event.clientY);
      const inverseMatrix = svg.getScreenCTM()?.inverse();
      if (!point || !inverseMatrix) return;

      const vb = getCurrentVB();
      panState = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPoint: point,
        inverseMatrix,
        startViewBox: { ...vb }
      };
      mapFrame.setPointerCapture(event.pointerId);
      mapFrame.classList.add("is-panning");
      event.preventDefault();
      event.stopPropagation();
    }, true);

    mapFrame.addEventListener("pointermove", event => {
      if (!panState || event.pointerId !== panState.pointerId) return;
      const point = screenToViewBoxPoint(event.clientX, event.clientY, panState.inverseMatrix);
      if (!point) return;
      if (Math.hypot(event.clientX - panState.startClientX, event.clientY - panState.startClientY) > 3) {
        suppressMapClick = true;
      }

      const vb = getCurrentVB();
      vb.x = panState.startViewBox.x - (point.x - panState.startPoint.x);
      vb.y = panState.startViewBox.y - (point.y - panState.startPoint.y);
      applyVB();
      event.preventDefault();
    });

    function finishPanning(event) {
      if (!panState || (event && event.pointerId !== panState.pointerId)) return;
      panState = null;
      mapFrame.classList.remove("is-panning");
      window.setTimeout(() => {
        suppressMapClick = false;
      }, 0);
    }
    mapFrame.addEventListener("pointerup", finishPanning);
    mapFrame.addEventListener("pointercancel", finishPanning);
    mapFrame.addEventListener("click", event => {
      if (!suppressMapClick) return;
      suppressMapClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    mapFrame.addEventListener("mousedown", event => {
      if (!spacePressed) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  function makeInteractive(element, getSvg) {
    if (!element.classList.contains("draggable-label")) {
      element.ondblclick = (e) => {
        e.stopPropagation();
        element.remove();
      };
    }

    let isDragging = false;
    let startPointerX, startPointerY, startX, startY;

    element.onpointerdown = (e) => {
      e.stopPropagation();
      const svgElement = getSvg();
      const startPoint = clientToSvgPoint(svgElement, e.clientX, e.clientY);
      if (!startPoint) return;
      isDragging = true;
      element.setPointerCapture?.(e.pointerId);

      startPointerX = startPoint.x;
      startPointerY = startPoint.y;

      const isText = element.tagName === "text";
      const isTransformEl = element.tagName === "polygon" || element.tagName === "path" || element.tagName === "g";
      const rotationMatch = isText
        ? (element.getAttribute("transform") || "").match(/rotate\(\s*([-\d.]+)\s+([-\d.]+)[,\s]+([-\d.]+)\s*\)/)
        : null;

      if (isTransformEl) {
        const match = (element.getAttribute("transform") || "").match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
        startX = match ? parseFloat(match[1]) : 0;
        startY = match ? parseFloat(match[2]) : 0;
      } else {
        startX = parseFloat(element.getAttribute(isText ? "x" : "cx") || element.getAttribute("x") || 0);
        startY = parseFloat(element.getAttribute(isText ? "y" : "cy") || element.getAttribute("y") || 0);
      }

      element.onpointermove = (moveEv) => {
        if (!isDragging) return;
        const point = clientToSvgPoint(svgElement, moveEv.clientX, moveEv.clientY);
        if (!point) return;
        const dx = point.x - startPointerX;
        const dy = point.y - startPointerY;
        moveEv.preventDefault();

        if (isText || element.tagName === "rect") {
          element.setAttribute("x", startX + dx);
          element.setAttribute("y", startY + dy);
          if (rotationMatch) {
            element.setAttribute(
              "transform",
              `rotate(${rotationMatch[1]} ${(parseFloat(rotationMatch[2]) + dx).toFixed(2)} ${(parseFloat(rotationMatch[3]) + dy).toFixed(2)})`
            );
          }
        } else if (isTransformEl) {
          element.setAttribute("transform", `translate(${(startX + dx).toFixed(2)}, ${(startY + dy).toFixed(2)})`);
        } else {
          element.setAttribute("cx", startX + dx);
          element.setAttribute("cy", startY + dy);
        }
      };

      const finishDragging = () => {
        isDragging = false;
        element.onpointermove = null;
        element.onpointerup = null;
        element.onpointercancel = null;
      };
      element.onpointerup = finishDragging;
      element.onpointercancel = finishDragging;
    };
  }

  function bindAnnotations({ colorState, getSvg, getLabelGroup, getSpawnPoint }) {
    const labelSizeInput = document.getElementById("label-size");
    const shapeSizeInput = document.getElementById("shape-size");

    function createSvgLabel(text) {
      const labelGroup = getLabelGroup();
      if (!text.trim() || !labelGroup) return;

      const size = labelSizeInput.value || 14;
      const color = colorState.label;
      const pt = getSpawnPoint();

      const textNode = document.createElementNS("http://www.w3.org/2000/svg", "text");
      textNode.setAttribute("class", "svg-interactive");
      textNode.setAttribute("x", pt.x);
      textNode.setAttribute("y", pt.y);
      textNode.setAttribute("font-size", size);
      textNode.setAttribute("font-weight", "bold");
      textNode.setAttribute("font-family", "Helvetica");
      textNode.setAttribute("fill", color);
      textNode.setAttribute("text-anchor", "middle");
      textNode.setAttribute("dominant-baseline", "central");
      textNode.textContent = text;

      makeInteractive(textNode, getSvg);
      labelGroup.appendChild(textNode);
    }

    function createSvgShape(type) {
      const labelGroup = getLabelGroup();
      if (!labelGroup) return;

      const size = parseFloat(shapeSizeInput.value) || 14;
      const fillCol = colorState.shape;
      const markerColor = fillCol === "none" ? "#173047" : fillCol;
      const strokeCol = fillCol === "none" ? markerColor : "none";
      const strokeW = fillCol === "none" ? "1.5" : "0";
      const pt = getSpawnPoint();
      const cx = pt.x;
      const cy = pt.y;

      let shapeNode = null;
      let isOutlineMarker = false;

      if (type === "dot") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        shapeNode.setAttribute("cx", cx);
        shapeNode.setAttribute("cy", cy);
        shapeNode.setAttribute("r", size / 2);
      } else if (type === "ellipse") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
        shapeNode.setAttribute("cx", cx);
        shapeNode.setAttribute("cy", cy);
        shapeNode.setAttribute("rx", size);
        shapeNode.setAttribute("ry", size / 2);
      } else if (type === "square") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        shapeNode.setAttribute("x", cx - size / 2);
        shapeNode.setAttribute("y", cy - size / 2);
        shapeNode.setAttribute("width", size);
        shapeNode.setAttribute("height", size);
        shapeNode.setAttribute("rx", "2");
      } else if (type === "triangle") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        const r = size / 1.2;
        const p1 = `${cx},${cy - r}`;
        const p2 = `${cx - r * 0.866},${cy + r * 0.5}`;
        const p3 = `${cx + r * 0.866},${cy + r * 0.5}`;
        shapeNode.setAttribute("points", `${p1} ${p2} ${p3}`);
      } else if (type === "pentagon") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        let pts = [];
        const r = size / 1.2;
        for (let i = 0; i < 5; i++) {
          const a = (i * 72 - 90) * Math.PI / 180;
          pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`);
        }
        shapeNode.setAttribute("points", pts.join(" "));
      } else if (type === "star") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        let pts = [];
        const outerR = size / 1.1;
        const innerR = outerR * 0.4;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * 36 - 90) * Math.PI / 180;
          pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
        }
        shapeNode.setAttribute("points", pts.join(" "));
      } else if (type === "hollow-circle") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        shapeNode.setAttribute("cx", cx);
        shapeNode.setAttribute("cy", cy);
        shapeNode.setAttribute("r", size / 2);
        isOutlineMarker = true;
      } else if (type === "earthquake") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
        shapeNode.setAttribute("transform", `translate(${cx}, ${cy})`);
        isOutlineMarker = true;
        [0.38, 0.69, 1].forEach(radius => {
          const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          ring.setAttribute("cx", "0");
          ring.setAttribute("cy", "0");
          ring.setAttribute("r", (size * radius).toFixed(2));
          ring.setAttribute("fill", "none");
          ring.setAttribute("stroke", markerColor);
          ring.setAttribute("stroke-width", Math.max(1, size * 0.08).toFixed(2));
          shapeNode.appendChild(ring);
        });
      } else if (type === "pin") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
        shapeNode.setAttribute("transform", `translate(${cx}, ${cy})`);
        const pin = document.createElementNS("http://www.w3.org/2000/svg", "path");
        pin.setAttribute("d", `M 0 ${size} C ${-size * 0.15} ${size * 0.72} ${-size} ${-size * 0.1} ${-size} ${-size * 0.48} A ${size} ${size} 0 1 1 ${size} ${-size * 0.48} C ${size} ${-size * 0.1} ${size * 0.15} ${size * 0.72} 0 ${size} Z`);
        pin.setAttribute("fill", fillCol === "none" ? "none" : fillCol);
        pin.setAttribute("stroke", markerColor);
        pin.setAttribute("stroke-width", Math.max(1, size * 0.08).toFixed(2));
        shapeNode.appendChild(pin);
      } else if (type === "heritage") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
        shapeNode.setAttribute("transform", `translate(${cx}, ${cy})`);
        shapeNode.setAttribute("fill", "none");
        shapeNode.setAttribute("stroke", markerColor);
        shapeNode.setAttribute("stroke-width", Math.max(1, size * 0.1).toFixed(2));
        const temple = document.createElementNS("http://www.w3.org/2000/svg", "path");
        temple.setAttribute("d", `M ${-size} ${-size * 0.35} L 0 ${-size} L ${size} ${-size * 0.35} Z M ${-size * 0.85} ${-size * 0.2} H ${size * 0.85} M ${-size * 0.9} ${size * 0.65} H ${size * 0.9} M ${-size} ${size * 0.85} H ${size} M ${-size * 0.62} ${-size * 0.1} V ${size * 0.6} M ${-size * 0.21} ${-size * 0.1} V ${size * 0.6} M ${size * 0.21} ${-size * 0.1} V ${size * 0.6} M ${size * 0.62} ${-size * 0.1} V ${size * 0.6}`);
        shapeNode.appendChild(temple);
        isOutlineMarker = true;
      } else if (type === "thermal") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
        shapeNode.setAttribute("transform", `translate(${cx}, ${cy})`);
        shapeNode.setAttribute("fill", "none");
        shapeNode.setAttribute("stroke", markerColor);
        shapeNode.setAttribute("stroke-width", Math.max(1, size * 0.1).toFixed(2));
        const plant = document.createElementNS("http://www.w3.org/2000/svg", "path");
        plant.setAttribute("d", `M ${-size * 0.9} ${size * 0.8} V ${-size * 0.1} L ${-size * 0.25} ${size * 0.2} V ${-size * 0.15} L ${size * 0.45} ${size * 0.2} V ${-size * 0.05} L ${size * 0.9} ${size * 0.2} V ${size * 0.8} Z M ${-size * 0.55} ${-size * 0.15} V ${-size * 0.85} H ${-size * 0.25} V ${size * 0.05} M ${size * 0.35} ${-size * 0.05} V ${-size * 0.65} H ${size * 0.65} V ${size * 0.05} M ${-size * 0.45} ${-size * 0.65} C ${-size * 0.7} ${-size * 0.9} ${-size * 0.15} ${-size * 0.9} ${-size * 0.4} ${-size} M ${size * 0.45} ${-size * 0.95} C ${size * 0.2} ${-size * 1.15} ${size * 0.75} ${-size * 1.15} ${size * 0.5} ${-size * 1.3}`);
        shapeNode.appendChild(plant);
        isOutlineMarker = true;
      } else if (type === "wind") {
        shapeNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
        shapeNode.setAttribute("transform", `translate(${cx}, ${cy})`);
        shapeNode.setAttribute("fill", "none");
        shapeNode.setAttribute("stroke", markerColor);
        shapeNode.setAttribute("stroke-width", Math.max(1, size * 0.1).toFixed(2));
        const hubY = -size * 0.2;
        const blades = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const bladeShapes = [-90, 30, 150].map(angle => {
          const radians = angle * Math.PI / 180;
          const directionX = Math.cos(radians);
          const directionY = Math.sin(radians);
          const perpendicularX = -directionY;
          const perpendicularY = directionX;
          const rootX = directionX * size * 0.12;
          const rootY = hubY + directionY * size * 0.12;
          const tipX = directionX * size;
          const tipY = hubY + directionY * size;
          const halfWidth = size * 0.08;
          return `M ${rootX} ${rootY} L ${tipX + perpendicularX * halfWidth} ${tipY + perpendicularY * halfWidth} L ${tipX - perpendicularX * halfWidth} ${tipY - perpendicularY * halfWidth} Z`;
        });
        blades.setAttribute("d", bladeShapes.join(" "));
        blades.setAttribute("fill", markerColor);
        shapeNode.appendChild(blades);

        const tower = document.createElementNS("http://www.w3.org/2000/svg", "path");
        tower.setAttribute("d", `M 0 ${hubY} L ${-size * 0.2} ${size * 0.9} H ${size * 0.2} Z`);
        shapeNode.appendChild(tower);

        const hub = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        hub.setAttribute("cx", "0");
        hub.setAttribute("cy", hubY);
        hub.setAttribute("r", `${size * 0.12}`);
        hub.setAttribute("fill", markerColor);
        shapeNode.appendChild(hub);
        isOutlineMarker = true;
      }

      if (shapeNode) {
        if (type === "hollow-circle") {
          shapeNode.setAttribute("fill", "none");
          shapeNode.setAttribute("stroke", markerColor);
          shapeNode.setAttribute("stroke-width", Math.max(1, size * 0.1).toFixed(2));
        } else if (type !== "earthquake" && type !== "pin" && type !== "heritage") {
          shapeNode.setAttribute("fill", fillCol);
        }
        if (!isOutlineMarker && strokeCol !== "none") {
          shapeNode.setAttribute("stroke", strokeCol);
          shapeNode.setAttribute("stroke-width", strokeW);
        }
        shapeNode.setAttribute("class", "svg-interactive");
        makeInteractive(shapeNode, getSvg);
        labelGroup.appendChild(shapeNode);
      }
    }

    document.getElementById("add-label-btn").onclick = () => {
      const input = document.getElementById("label-input");
      createSvgLabel(input.value);
      input.value = "";
    };

    document.querySelectorAll(".quick-roman").forEach(btn => {
      btn.onclick = () => createSvgLabel(btn.textContent);
    });

    document.getElementById("add-dot-btn").onclick = () => createSvgShape("dot");
    document.getElementById("add-triangle-btn").onclick = () => createSvgShape("triangle");
    document.getElementById("add-square-btn").onclick = () => createSvgShape("square");
    document.getElementById("add-pentagon-btn").onclick = () => createSvgShape("pentagon");
    document.getElementById("add-ellipse-btn").onclick = () => createSvgShape("ellipse");
    document.getElementById("add-star-btn").onclick = () => createSvgShape("star");
    document.getElementById("add-hollow-circle-btn").onclick = () => createSvgShape("hollow-circle");
    document.getElementById("add-pin-btn").onclick = () => createSvgShape("pin");
    document.getElementById("add-earthquake-btn").onclick = () => createSvgShape("earthquake");
    document.getElementById("add-heritage-btn").onclick = () => createSvgShape("heritage");
    document.getElementById("add-thermal-btn").onclick = () => createSvgShape("thermal");
    document.getElementById("add-wind-btn").onclick = () => createSvgShape("wind");
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) {
        crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function addPngDpiMetadata(blob, dpi) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    if (!signature.every((byte, index) => bytes[index] === byte)) {
      throw new Error("PNG imzası geçersiz.");
    }

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 8;
    let insertOffset = -1;
    let replaceStart = -1;
    let replaceEnd = -1;

    while (offset + 12 <= bytes.length) {
      const end = offset + 12 + view.getUint32(offset, false);
      if (end > bytes.length) throw new Error("PNG parça uzunluğu geçersiz.");
      const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
      if (type === "IHDR") insertOffset = end;
      if (type === "pHYs") {
        replaceStart = offset;
        replaceEnd = end;
        break;
      }
      offset = end;
    }

    if (insertOffset < 0) throw new Error("PNG başlık bilgisi bulunamadı.");

    const chunk = new Uint8Array(21);
    const chunkView = new DataView(chunk.buffer);
    chunkView.setUint32(0, 9, false);
    chunk.set([112, 72, 89, 115], 4);
    const pixelsPerMeter = Math.round(dpi / 0.0254);
    chunkView.setUint32(8, pixelsPerMeter, false);
    chunkView.setUint32(12, pixelsPerMeter, false);
    chunk[16] = 1;
    chunkView.setUint32(17, crc32(chunk.subarray(4, 17)), false);

    const start = replaceStart >= 0 ? replaceStart : insertOffset;
    const end = replaceEnd >= 0 ? replaceEnd : insertOffset;
    const output = new Uint8Array(bytes.length - (end - start) + chunk.length);
    output.set(bytes.subarray(0, start));
    output.set(chunk, start);
    output.set(bytes.subarray(end), start + chunk.length);
    return new Blob([output], { type: "image/png" });
  }

  async function addJpegDpiMetadata(blob, dpi) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      throw new Error("JPEG imzası geçersiz.");
    }

    let offset = 2;
    while (offset + 4 <= bytes.length) {
      const markerStart = offset;
      if (bytes[offset] !== 0xff) break;
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;

      const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
      if (segmentLength < 2 || offset + segmentLength > bytes.length) break;
      const dataOffset = offset + 2;
      const isJfif = marker === 0xe0
        && segmentLength >= 16
        && String.fromCharCode(...bytes.subarray(dataOffset, dataOffset + 5)) === "JFIF\u0000";

      if (isJfif) {
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        view.setUint8(dataOffset + 7, 1);
        view.setUint16(dataOffset + 8, dpi, false);
        view.setUint16(dataOffset + 10, dpi, false);
        return new Blob([bytes], { type: "image/jpeg" });
      }

      offset = markerStart + 2 + segmentLength;
    }

    const jfif = new Uint8Array([
      0xff, 0xe0, 0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00
    ]);
    const jfifView = new DataView(jfif.buffer);
    jfifView.setUint16(14, dpi, false);
    jfifView.setUint16(16, dpi, false);
    const output = new Uint8Array(bytes.length + jfif.length);
    output.set(bytes.subarray(0, 2));
    output.set(jfif, 2);
    output.set(bytes.subarray(2), 2 + jfif.length);
    return new Blob([output], { type: "image/jpeg" });
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = fileName;
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindExports({ filePrefix, getSvg, getCurrentViewBox, getExportViewBox, projectPersistence }) {
    const widthCm = 20;
    const dpi = 600;
    const exportCurrentView = document.getElementById("export-current-view");

    function getOutputViewBox() {
      return exportCurrentView.checked ? getCurrentViewBox() : getExportViewBox();
    }

    function downloadSvg(fileName) {
      const svgElement = getSvg();
      if (!svgElement) return false;

      const cloneSvg = svgElement.cloneNode(true);

      cloneSvg.querySelectorAll("g, text, path").forEach(el => {
        if (el.style && el.style.display === "none") el.remove();
      });

      cloneSvg.querySelectorAll("text").forEach(t => {
        t.setAttribute("font-family", "Helvetica");
        t.setAttribute("font-weight", "bold");
      });

      const vb = getOutputViewBox();
      cloneSvg.setAttribute("width", `${widthCm}cm`);
      cloneSvg.setAttribute("height", `${(widthCm * vb.h / vb.w).toFixed(4)}cm`);
      cloneSvg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);

      const metadata = document.createElementNS("http://www.w3.org/2000/svg", "metadata");
      metadata.setAttribute("id", projectMetadataId);
      metadata.textContent = JSON.stringify(projectPersistence.getProject());
      cloneSvg.insertBefore(metadata, cloneSvg.firstChild);

      const svgString = new XMLSerializer().serializeToString(cloneSvg);
      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      downloadBlob(svgBlob, fileName);
      return true;
    }

    document.getElementById("download-svg").onclick = () => {
      downloadSvg(`${filePrefix}-vektor.svg`);
    };

    async function exportImage(format) {
      const svgElement = getSvg();
      if (!svgElement) return;

      const targetWidth = Math.round((widthCm * dpi) / 2.54);

      const cloneSvg = svgElement.cloneNode(true);

      const styleNode = document.createElementNS("http://www.w3.org/2000/svg", "style");
      styleNode.textContent = `
        text { 
          font-family: Helvetica, Arial, sans-serif !important; 
          font-weight: bold !important;
        }
      `;
      cloneSvg.insertBefore(styleNode, cloneSvg.firstChild);

      const vb = getOutputViewBox();
      const aspectRatio = vb.h / vb.w;
      const targetHeight = Math.round(targetWidth * aspectRatio);

      cloneSvg.setAttribute("width", targetWidth);
      cloneSvg.setAttribute("height", targetHeight);
      cloneSvg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);

      const svgString = new XMLSerializer().serializeToString(cloneSvg);
      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        try {
          const finalCanvas = document.createElement("canvas");
          finalCanvas.width = targetWidth;
          finalCanvas.height = targetHeight;
          const fCtx = finalCanvas.getContext("2d");
          if (!fCtx) throw new Error("Canvas bağlamı oluşturulamadı.");

          fCtx.imageSmoothingEnabled = true;
          fCtx.imageSmoothingQuality = "high";

          if (format === "jpeg") {
            fCtx.fillStyle = "#ffffff";
            fCtx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
          }

          fCtx.drawImage(img, 0, 0, targetWidth, targetHeight);
          URL.revokeObjectURL(url);

          finalCanvas.toBlob(async (blob) => {
            if (!blob) {
              alert("Görsel çıktısı oluşturulamadı. Lütfen sayfayı yenileyip tekrar deneyin.");
              return;
            }

            try {
              const output = format === "png"
                ? await addPngDpiMetadata(blob, dpi)
                : await addJpegDpiMetadata(blob, dpi);
              downloadBlob(output, `${filePrefix}-yuksek-cozunurluk.${format}`);
            } catch (error) {
              console.error("Görsel çıktısı hazırlanamadı:", error);
              alert("Görsel çıktısı hazırlanamadı. Lütfen sayfayı yenileyip tekrar deneyin.");
            }
          }, `image/${format}`, format === "jpeg" ? 0.98 : undefined);
        } catch (error) {
          URL.revokeObjectURL(url);
          console.error("Görsel dışa aktarılamadı:", error);
          alert("Görsel dışa aktarılamadı. Lütfen sayfayı yenileyip tekrar deneyin.");
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        const error = new Error("SVG görseli tarayıcı tarafından çözümlenemedi.");
        console.error("Görsel dışa aktarılamadı:", error);
        alert("Görsel dışa aktarılamadı. Lütfen sayfayı yenileyip tekrar deneyin.");
      };

      img.src = url;
    }

    document.getElementById("download-png").onclick = () => exportImage("png");
    document.getElementById("download-jpeg").onclick = () => exportImage("jpeg");
  }

  return {
    trKey,
    getAnnotations,
    bindProjectPersistence,
    initGitHubVersion,
    bindZoomControls,
    makeInteractive,
    bindAnnotations,
    bindExports
  };
})();
