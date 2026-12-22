/* =====================================================================
   GPD-OS — Outil d'analyse forensique
   - Chargement : glisser-déposer depuis « Pièces », clic dans la
     bibliothèque, ou ouverture directe depuis la galerie.
   - Visionneuse : zoom (molette, pincement, boutons), déplacement,
     rotation, grille de mesure, loupe, comparaison avant / après.
   - Traitements : exposition, contraste, ombres, saturation, teinte,
     canal R/V/B, netteté, flou, seuil, négatif, contours, luminol.
   - Rapport : histogramme, métadonnées, indices marqués.
   ===================================================================== */
(function () {
  const win = document.getElementById("forensic-analyser-window");
  if (!win) return;

  const $ = (sel, root = win) => root.querySelector(sel);
  const $$ = (sel, root = win) => [...root.querySelectorAll(sel)];
  const content = $(".forensic-analyser-content");
  const viewport = $("#fx-viewport");
  const stage = $("#fx-stage");
  const img = $("#forensic-img");
  const orig = $("#fx-orig");
  const empty = $("#fx-empty");
  const split = $("#fx-split");
  const loupe = $("#fx-loupe");
  const loupeInner = $("#fx-loupe-inner");
  const markersEl = $("#fx-markers");
  const cluesEl = $("#fx-clues");
  const filesEl = $("#fx-files");
  const notesEl = $("#fx-notes");
  const countEl = $("#fx-count");
  const zoomEl = $("#fx-zoom");
  const st = {
    file: $("#fx-st-file"), dim: $("#fx-st-dim"), pos: $("#fx-st-pos"), state: $("#fx-st-state"),
  };
  const photos = document.getElementById("photos-container");
  const icons = window.OS_ICONS || {};

  /* -----------------------------------------------------------------
     Indices cachés (à compléter par l'auteur)
     Clé = nom du fichier image. Chaque indice est un rectangle en % de
     l'image, révélé quand la condition « reveal » est vraie.
     Exemple :
       "enquete1.webp": [
         { x: 62, y: 40, w: 12, h: 8, label: "Trace de semelle",
           reveal: (f) => f.luminol || f.contrast >= 180 },
       ],
     ----------------------------------------------------------------- */
  const CLUES = {};

  /* -----------------------------------------------------------------
     Reconstitution des pièces
     Chaque photo arrive dégradée : pour la rendre lisible, il faut
     retrouver SES réglages (valeurs des curseurs). Tant qu'on en est
     loin, l'image reste sombre, floue, bruitée ou mal colorée.
     Clé = nom du fichier image. Valeurs non citées = valeur neutre
     (luminosité 100, contraste 100, ombres 0, saturation 100,
     teinte 0, netteté 0).
     ----------------------------------------------------------------- */
  const PUZZLES = {
    "enquete1.webp": { brightness: 230, contrast: 150, sharpen: 45 },
    "crime1.webp": { brightness: 85, contrast: 200, saturate: 55, hue: 35 },
    "fallen-rue.webp": { brightness: 190, contrast: 125, shadows: 55 },
    "fallen-silhouette.webp": { contrast: 140, saturate: 40, sharpen: 85 },
    "tyler.webp": { brightness: 150, contrast: 120, hue: -60 },
    "quai7.svg": { brightness: 215, contrast: 160, shadows: 45, sharpen: 60 },
  };
  // Tolérance acceptée pour chaque réglage
  const TOL = { brightness: Math.log(1.1), contrast: Math.log(1.1), shadows: 10, saturate: 15, hue: 10, sharpen: 10 };
  const PUZZLE_KEYS = Object.keys(TOL);
  const store = window.OSStore;
  const validated = new Set(store?.get("fxValid", []) || []);

  /* ---------- État ---------- */
  const DEFAULTS = {
    brightness: 100, contrast: 100, shadows: 0, saturate: 100, hue: 0,
    sharpen: 0, blur: 0, threshold: 0, invert: false, edges: false, luminol: false, channel: "all",
  };
  const PRESETS = {
    normal: {},
    night: { brightness: 210, contrast: 135, shadows: 60, saturate: 40 },
    luminol: { luminol: true, brightness: 90, contrast: 140 },
    edges: { edges: true, contrast: 130 },
    negative: { invert: true, contrast: 120 },
    forensic: { contrast: 240, brightness: 115, saturate: 0, sharpen: 60 },
  };
  let f = { ...DEFAULTS };
  let view = { s: 1, x: 0, y: 0, r: 0, fit: 1 };
  let current = null; // { src, label, desc, w, h }
  const markers = new Map(Object.entries(window.OSStore?.get("fxMarkers", {}) || {})); // src -> [{x, y, n}]
  const saveMarkers = () => window.OSStore?.set("fxMarkers", Object.fromEntries(markers));
  const modes = { compare: false, loupe: false, grid: false, marker: false };
  let splitPos = 50;

  /* ---------- Icônes de l'interface ---------- */
  $$("[data-ico]").forEach((el) => {
    if (icons[el.dataset.ico] && !el.innerHTML.trim()) el.innerHTML = icons[el.dataset.ico];
  });

  /* ---------- Chaîne de filtres ---------- */
  const sharpenNode = document.querySelector("#fx-sharpen feConvolveMatrix");
  const thresholdFuncs = document.querySelectorAll("#fx-threshold feComponentTransfer > *");

  // Cible de la pièce courante (réglages neutres si la pièce n'est pas dégradée)
  const target = () => ({ ...DEFAULTS, ...((current && current.puzzle) || {}) });

  function filterString(v = f) {
    const parts = [];
    const t = target();
    // Le rendu dépend de l'écart entre les curseurs et les réglages de la pièce :
    // au bon réglage, l'image retrouve son aspect d'origine.
    // « Ombres » relève les tons sombres : luminosité + contraste réduit
    const lift = (v.shadows - t.shadows) / 100;
    // Tant que la pièce n’est pas reconstituée, le signal reste brouillé
    // (flou et voile proportionnels à l’écart avec les bons réglages)
    const loss = current && current.puzzle ? 1 - quality(v) : 0;
    parts.push(`brightness(${(v.brightness / t.brightness) * (1 + lift * 0.6)})`);
    parts.push(`contrast(${(v.contrast / t.contrast) * (1 - lift * 0.35) * (1 - loss * 0.55)})`);
    parts.push(`saturate(${(v.saturate + 1) / (t.saturate + 1)})`);
    if (v.hue !== t.hue) parts.push(`hue-rotate(${v.hue - t.hue}deg)`);
    // Netteté insuffisante = flou ; netteté excessive = accentuation
    const soft = Math.max(0, t.sharpen - v.sharpen) * 0.12 + v.blur + Math.pow(loss, 1.3) * 11;
    if (soft) parts.push(`blur(${soft.toFixed(2)}px)`);
    if (v.invert) parts.push("invert(1)");
    if (v.sharpen > t.sharpen) parts.push("url(#fx-sharpen)");
    if (v.channel !== "all") parts.push(`url(#fx-ch-${v.channel})`);
    if (v.edges) parts.push("url(#fx-edges)");
    if (v.threshold > 0) parts.push("url(#fx-threshold)");
    if (v.luminol) parts.push("url(#fx-luminol)");
    return parts.join(" ");
  }

  /* ---------- Qualité de la reconstitution ---------- */
  const qualityEl = $("#fx-quality");
  const qualityBar = $("#fx-quality-bar");
  const qualityVal = $("#fx-quality-val");
  const noiseEl = $("#fx-noise");
  const successEl = $("#fx-success");
  const hintBtn = $("#fx-hint-btn");
  const hintEl = $("#fx-hint");

  function gap(k, v) {
    const t = target();
    if (k === "brightness" || k === "contrast") return Math.abs(Math.log(Math.max(1, v[k]) / t[k]));
    return Math.abs(v[k] - t[k]);
  }
  function specialsOn(v = f) {
    return ["invert", "edges", "luminol"].filter((k) => v[k]).length + (v.threshold > 0) + (v.channel !== "all");
  }
  function quality(v = f) {
    const t = target();
    const keys = PUZZLE_KEYS.filter((k) => t[k] !== DEFAULTS[k] || v[k] !== DEFAULTS[k]);
    if (!keys.length) return 1;
    const c = keys.map((k) => Math.exp(-Math.pow(gap(k, v) / TOL[k], 2) / 8));
    let q = c.reduce((a, b) => a + b, 0) / c.length;
    q *= Math.pow(0.45, specialsOn(v));
    q *= Math.exp(-v.blur / 2);
    return Math.max(0, Math.min(1, q));
  }
  const solved = () => PUZZLE_KEYS.every((k) => gap(k, f) <= TOL[k]) && !specialsOn() && f.blur <= 0.5;

  function evaluate() {
    if (!current || !current.puzzle) {
      qualityEl.hidden = true;
      noiseEl.style.opacity = 0;
      hintBtn.disabled = true;
      return;
    }
    qualityEl.hidden = false;
    hintBtn.disabled = current.validated;
    if (current.validated) {
      qualityEl.classList.add("is-done");
      qualityBar.style.width = "100%";
      qualityVal.textContent = "Validée";
      noiseEl.style.opacity = Math.min(0.55, (1 - quality()) * 0.6);
      return;
    }
    qualityEl.classList.remove("is-done");
    const q = quality();
    const pct = Math.round(q * 100);
    qualityBar.style.width = pct + "%";
    qualityBar.style.setProperty("--h", Math.round(q * 120));
    qualityVal.textContent = pct + " %";
    noiseEl.style.opacity = ((1 - q) * 0.85).toFixed(2);
    if (solved()) succeed();
  }

  function succeed() {
    current.validated = true;
    validated.add(current.file);
    store?.set("fxValid", [...validated]);
    // On cale les curseurs sur les réglages exacts : image parfaitement nette
    const t = target();
    PUZZLE_KEYS.forEach((k) => (f[k] = t[k]));
    applyFilters();
    $("#fx-success-file").textContent = current.label;
    successEl.hidden = false;
    successEl.classList.remove("is-in");
    void successEl.offsetWidth;
    successEl.classList.add("is-in");
    viewport.classList.add("is-solved");
    status("Pièce reconstituée · validée");
    markGallery();
    setTimeout(() => {
      successEl.classList.remove("is-in");
      setTimeout(() => (successEl.hidden = true), 500);
      viewport.classList.remove("is-solved");
    }, 3400);
    window.OS?.toast?.("Pièce reconstituée", `${current.label} est désormais lisible et versée à l’album.`, "check", () => window.OS.open("photos"));
    document.dispatchEvent(new CustomEvent("fx:validated", { detail: { file: current.file } }));
  }
  successEl.addEventListener("click", () => {
    successEl.classList.remove("is-in");
    successEl.hidden = true;
  });

  /* ---------- Avis du labo (indice) ---------- */
  const ADVICE = {
    brightness: ["L’image est sous-exposée : remontez la luminosité.", "L’image est surexposée : baissez la luminosité."],
    contrast: ["Le signal est plat : il manque du contraste.", "Le contraste est trop dur : adoucissez-le."],
    shadows: ["Les ombres sont bouchées : débouchez-les.", "Les ombres sont trop relevées : réduisez-les."],
    saturate: ["Les couleurs sont éteintes : augmentez la saturation.", "Les couleurs bavent : réduisez la saturation."],
    hue: ["Une dominante colorée persiste : décalez la teinte vers les valeurs positives.", "Une dominante colorée persiste : décalez la teinte vers les valeurs négatives."],
    sharpen: ["Les contours sont flous : augmentez la netteté.", "L’accentuation crée des artefacts : réduisez la netteté."],
  };
  let hintLock = false;
  hintBtn.addEventListener("click", () => {
    if (!current || !current.puzzle || current.validated || hintLock) return;
    let msg;
    if (specialsOn()) msg = "Désactivez d’abord les traitements spéciaux (négatif, contours, luminol, seuil, canal) : ils masquent le signal.";
    else if (f.blur > 0.5) msg = "Le flou ajouté gêne la lecture : remettez-le à zéro.";
    else {
      const t = target();
      const worst = PUZZLE_KEYS.map((k) => ({ k, r: gap(k, f) / TOL[k] })).sort((a, b) => b.r - a.r)[0];
      const k = worst.k;
      const dir = f[k] < t[k] ? 0 : 1;
      msg = worst.r <= 1 ? "Vous y êtes presque : affinez chaque réglage." : ADVICE[k][dir] + (worst.r < 3 ? " C’est tout proche." : "");
    }
    hintEl.textContent = "Labo : « " + msg + " »";
    hintLock = true;
    hintBtn.disabled = true;
    let n = 6;
    const label = hintBtn.textContent;
    const iv = setInterval(() => {
      hintBtn.textContent = `Analyse du labo… ${n--}s`;
      if (n < 0) {
        clearInterval(iv);
        hintLock = false;
        hintBtn.textContent = label;
        hintBtn.disabled = !current || !current.puzzle || current.validated;
      }
    }, 1000);
  });

  /* ---------- Album : pièces validées ---------- */
  function markGallery() {
    if (!photos) return;
    photos.querySelectorAll(".file-display").forEach((d) => {
      const src = d.querySelector(".gallery-photo")?.getAttribute("src") || "";
      const file = src.split("/").pop();
      const ok = validated.has(file);
      d.classList.toggle("is-validated", ok);
      if (ok && !d.querySelector(".file-thumb")) {
        d.querySelector(".file-icon")?.insertAdjacentHTML("afterend", `<img class="file-thumb" src="${src}" alt="" />`);
        const desc = d.querySelector(".file-desc");
        if (desc) desc.innerHTML = `<span class="file-ok">${icons.check || ""}Validée</span>`;
      }
    });
    filesEl.querySelectorAll(".fx-file").forEach((b) => b.classList.toggle("is-validated", validated.has((b.dataset.src || "").split("/").pop())));
  }

  function applyFilters() {
    // Netteté : noyau de convolution dont la force suit le curseur
    if (sharpenNode) {
      const a = (Math.max(0, f.sharpen - target().sharpen) / 100) * 1.6;
      sharpenNode.setAttribute("kernelMatrix", `0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`);
    }
    // Seuil : table discrète 0…1 dont la bascule suit le curseur
    if (thresholdFuncs.length) {
      const n = 50;
      const cut = Math.round((f.threshold / 100) * n);
      const table = Array.from({ length: n }, (_, i) => (i < cut ? 0 : 1)).join(" ");
      thresholdFuncs.forEach((fn) => fn.setAttribute("tableValues", table));
    }
    const fs = filterString();
    img.style.filter = fs;
    // Comparaison : à gauche, le signal brut tel qu'il a été saisi
    orig.style.filter = filterString(DEFAULTS);
    loupeInner.querySelectorAll(".fx-img:not(.fx-img--orig)").forEach((el) => (el.style.filter = fs));
    syncControls();
    updateClues();
    scheduleHisto();
    evaluate();
  }

  function syncControls() {
    $$(".fx-slider input").forEach((input) => {
      input.value = f[input.dataset.k];
      const out = input.parentElement.querySelector("output");
      if (out) out.textContent = input.dataset.k === "threshold" && !f.threshold ? "off" : f[input.dataset.k];
      const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
      input.style.setProperty("--p", pct + "%");
    });
    $$(".fx-switch input").forEach((c) => (c.checked = !!f[c.dataset.k]));
    $$("[data-channel]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.channel === f.channel)));
  }

  $$(".fx-slider input").forEach((input) =>
    input.addEventListener("input", () => {
      f[input.dataset.k] = Number(input.value);
      clearPreset();
      applyFilters();
    })
  );
  $$(".fx-switch input").forEach((c) =>
    c.addEventListener("change", () => {
      f[c.dataset.k] = c.checked;
      clearPreset();
      applyFilters();
    })
  );
  $$("[data-channel]").forEach((b) =>
    b.addEventListener("click", () => {
      f.channel = b.dataset.channel;
      clearPreset();
      applyFilters();
    })
  );

  function clearPreset() {
    $$(".fx-chip").forEach((c) => c.classList.remove("is-on"));
  }
  $$(".fx-chip").forEach((chip) =>
    chip.addEventListener("click", () => {
      f = { ...DEFAULTS, ...PRESETS[chip.dataset.preset] };
      $$(".fx-chip").forEach((c) => c.classList.toggle("is-on", c === chip));
      applyFilters();
      if (current) status(`Préréglage « ${chip.textContent} » appliqué`);
    })
  );

  function resetFilters() {
    f = { ...DEFAULTS };
    $$(".fx-chip").forEach((c) => c.classList.toggle("is-on", c.dataset.preset === "normal"));
    applyFilters();
  }
  $("#reset-filters-btn").addEventListener("click", resetFilters);

  /* ---------- Onglets (mobile) ---------- */
  $$(".fx-tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      $$(".fx-tab").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      $$(".fx-pane").forEach((p) => (p.hidden = p.dataset.pane !== tab.dataset.tab));
      if (tab.dataset.tab === "info") drawHisto();
    })
  );

  /* ---------- Vue : zoom / déplacement / rotation ---------- */
  function render() {
    stage.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s}) rotate(${view.r}deg)`;
    zoomEl.textContent = Math.round((view.s / view.fit) * 100) + " %";
    syncLoupeStage();
  }

  function fit() {
    if (!current) return;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const rotated = view.r % 180 !== 0;
    const w = rotated ? current.h : current.w;
    const h = rotated ? current.w : current.h;
    view.fit = Math.min((vw - 32) / w, (vh - 32) / h);
    view.s = view.fit;
    view.x = 0;
    view.y = 0;
    render();
  }

  function zoomAt(factor, cx, cy) {
    if (!current) return;
    const r = viewport.getBoundingClientRect();
    // Point visé, relatif au centre du viewport
    const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2);
    const py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2);
    const ns = Math.min(view.fit * 12, Math.max(view.fit * 0.5, view.s * factor));
    const k = ns / view.s;
    view.x = px - (px - view.x) * k;
    view.y = py - (py - view.y) * k;
    view.s = ns;
    render();
  }

  $$("[data-act]").forEach((b) =>
    b.addEventListener("click", () => {
      const act = b.dataset.act;
      if (act === "fit") fit();
      else if (act === "zoom-in") zoomAt(1.4);
      else if (act === "zoom-out") zoomAt(1 / 1.4);
      else if (act === "rotate") {
        view.r = (view.r + 90) % 360;
        fit();
      } else if (act === "export") exportImage();
    })
  );

  viewport.addEventListener(
    "wheel",
    (e) => {
      if (!current) return;
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
    },
    { passive: false }
  );

  // Pointeurs : déplacement à un doigt / souris, pincement à deux doigts
  const pointers = new Map();
  let pan = null;
  let pinch = null;
  let moved = false;

  viewport.addEventListener("pointerdown", (e) => {
    if (!current || e.target.closest(".fx-marker") || e.target.closest(".fx-split__knob")) return;
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    if (pointers.size === 1) pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      pan = null;
    }
  });
  viewport.addEventListener("pointermove", (e) => {
    updatePointerInfo(e);
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((pinch.s * (d / pinch.d)) / view.s, pinch.cx, pinch.cy);
      moved = true;
    } else if (pan) {
      const dx = e.clientX - pan.x;
      const dy = e.clientY - pan.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      view.x = pan.vx + dx;
      view.y = pan.vy + dy;
      render();
      viewport.classList.toggle("is-panning", moved);
    }
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!pointers.size) {
      // Un simple clic (sans déplacement) en mode marqueur pose un indice
      if (!moved && modes.marker && e.type === "pointerup") addMarker(e);
      pan = null;
      viewport.classList.remove("is-panning");
    }
  };
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.addEventListener("pointerleave", () => {
    loupe.classList.remove("is-on");
    st.pos.textContent = "x — · y —";
  });
  viewport.addEventListener("dblclick", (e) => {
    if (!current || modes.marker) return;
    if (view.s > view.fit * 1.05) fit();
    else zoomAt(2.5, e.clientX, e.clientY);
  });

  // Coordonnées du pointeur dans l'image (en pixels réels)
  function imagePoint(e) {
    const r = img.getBoundingClientRect();
    if (!r.width) return null;
    // Calcul sans rotation, puis correction de la rotation autour du centre
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const a = (-view.r * Math.PI) / 180;
    [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
    const x = dx / view.s + current.w / 2;
    const y = dy / view.s + current.h / 2;
    return { x, y, inside: x >= 0 && y >= 0 && x <= current.w && y <= current.h };
  }

  function updatePointerInfo(e) {
    if (!current) return;
    const p = imagePoint(e);
    st.pos.textContent = p && p.inside ? `x ${Math.round(p.x)} · y ${Math.round(p.y)}` : "x — · y —";
    if (modes.loupe && e.pointerType !== "touch" || modes.loupe && pointers.size === 1) moveLoupe(e);
  }

  /* ---------- Loupe ---------- */
  const LOUPE_ZOOM = 2.6;
  function buildLoupe() {
    loupeInner.innerHTML = "";
    const clone = stage.cloneNode(true);
    clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    clone.classList.add("fx-stage--loupe");
    loupeInner.appendChild(clone);
    syncLoupeStage();
  }
  function syncLoupeStage() {
    const clone = loupeInner.firstElementChild;
    if (!clone) return;
    clone.style.transform = stage.style.transform;
    clone.style.width = viewport.clientWidth + "px";
    clone.style.height = viewport.clientHeight + "px";
    const cl = clone.querySelector(".fx-img:not(.fx-img--orig)");
    if (cl) cl.style.filter = img.style.filter;
  }
  function moveLoupe(e) {
    const r = viewport.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const L = loupe.offsetWidth || 170;
    loupe.style.transform = `translate(${px - L / 2}px, ${py - L / 2}px)`;
    loupeInner.style.width = r.width + "px";
    loupeInner.style.height = r.height + "px";
    loupeInner.style.transform = `translate(${L / 2 - px * LOUPE_ZOOM}px, ${L / 2 - py * LOUPE_ZOOM}px) scale(${LOUPE_ZOOM})`;
    loupe.classList.add("is-on");
  }

  /* ---------- Modes ---------- */
  function setMode(name, on) {
    modes[name] = on;
    $(`[data-mode="${name}"]`)?.setAttribute("aria-pressed", String(on));
    viewport.classList.toggle(`is-${name}`, on);
    if (name === "loupe") {
      if (on) buildLoupe();
      else loupe.classList.remove("is-on");
    }
    if (name === "compare") {
      setSplit(splitPos);
      if (on) status("Comparaison : faites glisser la poignée");
    }
    if (name === "marker" && on) status("Touchez l’image pour marquer un indice");
  }
  $$("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode, !modes[b.dataset.mode])));

  /* ---------- Comparaison avant / après ---------- */
  function setSplit(p) {
    splitPos = Math.max(0, Math.min(100, p));
    split.style.left = splitPos + "%";
    // La partie gauche de l'écran montre l'original
    const r = viewport.getBoundingClientRect();
    const ir = img.getBoundingClientRect();
    const cut = r.left + (r.width * splitPos) / 100;
    const ratio = ir.width ? Math.max(0, Math.min(1, (cut - ir.left) / ir.width)) : 0.5;
    orig.style.clipPath = view.r === 0 && modes.compare ? `inset(0 ${(1 - ratio) * 100}% 0 0)` : modes.compare ? "inset(0 50% 0 0)" : "inset(0 100% 0 0)";
  }
  let splitDrag = false;
  split.querySelector(".fx-split__knob").addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    splitDrag = true;
    e.target.setPointerCapture(e.pointerId);
  });
  split.querySelector(".fx-split__knob").addEventListener("pointermove", (e) => {
    if (!splitDrag) return;
    const r = viewport.getBoundingClientRect();
    setSplit(((e.clientX - r.left) / r.width) * 100);
  });
  split.querySelector(".fx-split__knob").addEventListener("pointerup", () => (splitDrag = false));
  const _render = render;
  render = function () {
    _render();
    if (modes.compare) setSplit(splitPos);
  };

  /* ---------- Marqueurs d'indices ---------- */
  function addMarker(e) {
    const p = imagePoint(e);
    if (!p || !p.inside) return;
    const list = markers.get(current.src) || [];
    const n = list.length ? list[list.length - 1].n + 1 : 1;
    list.push({ x: (p.x / current.w) * 100, y: (p.y / current.h) * 100, n, px: Math.round(p.x), py: Math.round(p.y) });
    markers.set(current.src, list);
    saveMarkers();
    drawMarkers();
    status(`Indice n° ${n} marqué`);
    window.OS?.toast?.("Indice marqué", `${current.label} · x ${Math.round(p.x)}, y ${Math.round(p.y)}`, "scope");
  }
  function drawMarkers() {
    const list = (current && markers.get(current.src)) || [];
    markersEl.innerHTML = list
      .map((m) => `<span class="fx-marker" style="left:${m.x}%;top:${m.y}%" data-n="${m.n}"><span>${m.n}</span></span>`)
      .join("");
    // Les marqueurs restent lisibles quel que soit le zoom
    markersEl.style.setProperty("--inv", 1 / view.s);
    notesEl.innerHTML = list.length
      ? list
          .map(
            (m) => `<li><span class="fx-notes__n">${m.n}</span><span>Indice — x ${m.px}, y ${m.py}</span>
              <button type="button" data-del="${m.n}" aria-label="Supprimer l’indice ${m.n}">×</button></li>`
          )
          .join("")
      : '<li class="fx-notes__empty">Aucun indice. Activez « Marquer » puis touchez l’image.</li>';
    countEl.textContent = list.length;
    if (modes.loupe) buildLoupe();
  }
  notesEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]");
    if (!b || !current) return;
    const list = (markers.get(current.src) || []).filter((m) => m.n !== Number(b.dataset.del));
    markers.set(current.src, list);
    saveMarkers();
    drawMarkers();
  });
  const _render2 = render;
  render = function () {
    _render2();
    markersEl.style.setProperty("--inv", 1 / view.s);
  };

  /* ---------- Indices cachés ---------- */
  function updateClues() {
    if (!current) return;
    const list = CLUES[current.file] || [];
    cluesEl.innerHTML = list
      .map(
        (c) =>
          `<span class="fx-clue${c.reveal(f) ? " is-revealed" : ""}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%"><span>${c.label}</span></span>`
      )
      .join("");
    const found = list.filter((c) => c.reveal(f)).length;
    if (found && !current.foundClues) {
      current.foundClues = true;
      window.OS?.toast?.("Élément révélé", "Le traitement fait apparaître un détail invisible à l’œil nu.", "scope");
    }
  }

  /* ---------- Histogramme ---------- */
  const histo = $("#fx-histo");
  const histoMsg = $("#fx-histo-msg");
  let histoTimer;
  function scheduleHisto() {
    clearTimeout(histoTimer);
    histoTimer = setTimeout(drawHisto, 180);
  }
  function drawHisto() {
    if (!current || $('[data-pane="info"]').hidden) return;
    const ctx = histo.getContext("2d");
    ctx.clearRect(0, 0, histo.width, histo.height);
    try {
      const c = document.createElement("canvas");
      const k = Math.min(1, 240 / Math.max(current.w, current.h));
      c.width = Math.max(1, Math.round(current.w * k));
      c.height = Math.max(1, Math.round(current.h * k));
      const cx = c.getContext("2d", { willReadFrequently: true });
      cx.filter = filterString();
      cx.drawImage(img, 0, 0, c.width, c.height);
      const data = cx.getImageData(0, 0, c.width, c.height).data;
      const bins = [new Uint32Array(64), new Uint32Array(64), new Uint32Array(64)];
      for (let i = 0; i < data.length; i += 4) {
        bins[0][data[i] >> 2]++;
        bins[1][data[i + 1] >> 2]++;
        bins[2][data[i + 2] >> 2]++;
      }
      const max = Math.max(...bins.flatMap((b) => [...b]));
      const colors = ["rgba(239,68,68,.75)", "rgba(34,197,94,.6)", "rgba(59,130,246,.65)"];
      ctx.globalCompositeOperation = "lighter";
      bins.forEach((b, ch) => {
        ctx.fillStyle = colors[ch];
        ctx.beginPath();
        ctx.moveTo(0, histo.height);
        b.forEach((v, i) => ctx.lineTo((i / 63) * histo.width, histo.height - (v / max) * (histo.height - 4)));
        ctx.lineTo(histo.width, histo.height);
        ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";
      histoMsg.hidden = true;
    } catch {
      // Navigateur en local (file://) : lecture des pixels interdite
      histoMsg.hidden = false;
      histoMsg.textContent = "Signal protégé : histogramme indisponible pour ce fichier en mode local.";
    }
  }

  /* ---------- Métadonnées ---------- */
  function fingerprint(str) {
    let h1 = 0x811c9dc5, h2 = 0x1234567;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 16777619);
      h2 = Math.imul(h2 + str.charCodeAt(i), 2246822519);
    }
    return ((h1 >>> 0).toString(16) + (h2 >>> 0).toString(16)).padEnd(16, "0").slice(0, 16).toUpperCase();
  }
  function renderMeta() {
    const ext = (current.file.split(".").pop() || "").toUpperCase();
    const rows = [
      ["Fichier", current.label],
      ["Description", current.desc || "—"],
      ["Format", ext + " · chiffré"],
      ["Dimensions", `${current.w} × ${current.h} px`],
      ["Mégapixels", ((current.w * current.h) / 1e6).toFixed(2) + " Mpx"],
      ["Empreinte", fingerprint(current.src).replace(/(.{4})/g, "$1 ").trim()],
      ["Scellé par", "A. Sélina · Unité spéciale"],
    ];
    $("#fx-meta").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  }

  /* ---------- Export ---------- */
  function exportImage() {
    if (!current) return;
    try {
      const c = document.createElement("canvas");
      c.width = current.w;
      c.height = current.h;
      const cx = c.getContext("2d");
      cx.filter = filterString();
      cx.drawImage(img, 0, 0);
      c.toBlob((blob) => {
        if (!blob) throw new Error("export");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = current.label.replace(".dat", "") + "_analyse.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        status("Image traitée exportée");
      });
    } catch {
      window.OS?.toast?.("Export bloqué", "Le fichier est verrouillé en mode local. Exportez depuis le site en ligne.", "lock");
    }
  }

  /* ---------- Chargement d'une pièce ---------- */
  function status(text) {
    st.state.textContent = text;
  }

  function load(src, label = "Pièce", desc = "") {
    if (!src) return;
    const file = src.split("/").pop().split("?")[0];
    status("Déchiffrement…");
    viewport.classList.add("is-loading");
    const probe = new Image();
    probe.onload = () => {
      current = { src, label, desc, file, w: probe.naturalWidth, h: probe.naturalHeight, puzzle: PUZZLES[file] || null, validated: validated.has(file) };
      hintEl.textContent = "";
      successEl.hidden = true;
      stage.style.setProperty("--w", current.w + "px");
      stage.style.setProperty("--h", current.h + "px");
      img.src = src;
      orig.src = src;
      empty.hidden = true;
      viewport.classList.add("has-image");
      view.r = 0;
      resetFilters();
      if (current.validated) {
        // Pièce déjà reconstituée : elle s'ouvre nette
        Object.assign(f, current.puzzle);
        applyFilters();
      }
      fit();
      drawMarkers();
      renderMeta();
      if (modes.loupe) buildLoupe();
      st.file.textContent = label;
      st.dim.textContent = `${current.w} × ${current.h}`;
      $$(".fx-file").forEach((b) => b.classList.toggle("is-current", b.dataset.src === src));
      // Animation de balayage à l'ouverture
      viewport.classList.remove("is-scanning");
      void viewport.offsetWidth;
      viewport.classList.add("is-scanning");
      setTimeout(() => {
        viewport.classList.remove("is-loading");
        status(current.puzzle && !current.validated ? "Signal dégradé · reconstitution requise" : current.validated ? "Pièce validée" : "Analyse prête");
      }, 900);
    };
    probe.onerror = () => {
      viewport.classList.remove("is-loading");
      status("Fichier illisible");
      window.OS?.toast?.("Lecture impossible", `${label} est endommagé.`, "file-broken");
    };
    probe.src = src;
  }
  // Accessible aux autres applications (galerie)
  window.OS = window.OS || {};
  window.OS.analyse = (src, label, desc) => {
    window.OS.open?.("forensic-analyser");
    requestAnimationFrame(() => load(src, label, desc));
  };

  /* ---------- Bibliothèque de pièces ---------- */
  function collectFiles() {
    if (!photos) return [];
    return [...photos.querySelectorAll(".file-display")].map((d) => ({
      el: d,
      src: d.querySelector(".gallery-photo")?.getAttribute("src") || "",
      label: d.querySelector(".file-label")?.textContent.trim() || "Fichier",
      desc: d.dataset.desc || "",
      broken: d.classList.contains("is-corrupt"),
    }));
  }
  function buildLibrary() {
    filesEl.innerHTML = "";
    collectFiles().forEach((file) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fx-file" + (file.broken ? " is-broken" : "");
      b.dataset.src = file.src;
      b.disabled = file.broken;
      b.innerHTML = `<span class="fx-file__ico">${icons[file.broken ? "file-broken" : "file-img"] || ""}</span>
        <span class="fx-file__txt"><strong>${file.label}</strong><small>${file.desc}</small></span><span class="fx-file__ok">${icons.check || ""}</span>`;
      if (current && current.src === file.src) b.classList.add("is-current");
      b.addEventListener("click", () => load(file.src, file.label, file.desc));
      filesEl.appendChild(b);
    });
  }
  buildLibrary();
  markGallery();
  if (photos) new MutationObserver(() => (buildLibrary(), markGallery())).observe(photos, { childList: true });

  /* ---------- Galerie « Pièces » : ouvrir / glisser ---------- */
  if (photos) {
    photos.addEventListener("dragstart", (e) => {
      const d = e.target.closest(".file-display");
      const src = d?.querySelector(".gallery-photo")?.getAttribute("src");
      if (!src) return e.preventDefault();
      e.dataTransfer.setData("text/plain", JSON.stringify({ src, label: d.querySelector(".file-label").textContent, desc: d.dataset.desc || "" }));
      e.dataTransfer.effectAllowed = "copy";
      document.body.classList.add("is-dragging-file");
    });
    photos.addEventListener("dragend", () => document.body.classList.remove("is-dragging-file"));

    const openFromGallery = (d) => {
      if (!d) return;
      if (d.classList.contains("is-corrupt")) {
        d.classList.remove("is-shake");
        void d.offsetWidth;
        d.classList.add("is-shake");
        window.OS?.toast?.("Fichier endommagé", `${d.querySelector(".file-label").textContent} ne peut pas être reconstitué.`, "file-broken");
        return;
      }
      const src = d.querySelector(".gallery-photo")?.getAttribute("src");
      window.OS.analyse(src, d.querySelector(".file-label").textContent, d.dataset.desc || "");
    };
    photos.addEventListener("dblclick", (e) => openFromGallery(e.target.closest(".file-display")));
    photos.addEventListener("click", (e) => {
      // Sur écran tactile, un simple tap ouvre la pièce
      if (window.matchMedia("(hover: none)").matches) openFromGallery(e.target.closest(".file-display"));
    });
    photos.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFromGallery(e.target.closest(".file-display"));
      }
    });
  }

  // Zone de dépôt : toute la fenêtre d'analyse
  content.addEventListener("dragover", (e) => {
    e.preventDefault();
    content.classList.add("drag-over");
    e.dataTransfer.dropEffect = "copy";
  });
  content.addEventListener("dragleave", (e) => {
    if (!content.contains(e.relatedTarget)) content.classList.remove("drag-over");
  });
  content.addEventListener("drop", (e) => {
    e.preventDefault();
    content.classList.remove("drag-over");
    document.body.classList.remove("is-dragging-file");
    const raw = e.dataTransfer.getData("text/plain");
    if (raw) {
      try {
        const d = JSON.parse(raw);
        load(d.src, d.label, d.desc);
      } catch {
        load(raw, "Pièce externe");
      }
      return;
    }
    // Image déposée depuis l'ordinateur de l'utilisateur
    const file = [...(e.dataTransfer.files || [])].find((x) => x.type.startsWith("image/"));
    if (file) load(URL.createObjectURL(file), file.name, "Import local");
  });

  /* ---------- Clavier ---------- */
  viewport.addEventListener("keydown", (e) => {
    if (!current) return;
    const k = e.key.toLowerCase();
    if (k === "+" || k === "=") zoomAt(1.25);
    else if (k === "-") zoomAt(0.8);
    else if (k === "0") fit();
    else if (k === "r") $('[data-act="rotate"]').click();
    else if (k === "c") setMode("compare", !modes.compare);
    else if (k === "l") setMode("loupe", !modes.loupe);
    else if (k === "g") setMode("grid", !modes.grid);
    else if (k === "m") setMode("marker", !modes.marker);
    else if (k.startsWith("arrow")) {
      const step = 40;
      if (k === "arrowleft") view.x += step;
      if (k === "arrowright") view.x -= step;
      if (k === "arrowup") view.y += step;
      if (k === "arrowdown") view.y -= step;
      render();
    } else return;
    e.preventDefault();
  });

  /* ---------- Fenêtre : ouverture / redimensionnement ---------- */
  win.addEventListener("os:open", () => {
    buildLibrary();
    requestAnimationFrame(() => current && fit());
  });
  win.addEventListener("os:resize", () => current && fit());
  new ResizeObserver(() => {
    if (current) {
      const keep = view.s / view.fit;
      const oldFit = view.fit;
      fit();
      if (Math.abs(keep - 1) > 0.01 && oldFit) {
        view.s = view.fit * keep;
        render();
      }
    }
  }).observe(viewport);

  drawMarkers();
  syncControls();
})();
