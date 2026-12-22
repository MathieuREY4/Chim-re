/* =====================================================================
   GPD-OS — Moteur de l'enquête « Orphelinat »
   - Pièces découvertes (ENQ.discover) et journal du carnet
   - Mur d'enquête : on relie deux pièces au fil rouge → déduction
   - Carnet : pistes, journal, clé PVDS reconstituée
   - Dossier Orphelinat (coffre) et écran de fin
   - Intrusions de Fallen, verrouillage automatique, mise à jour système
   Contenu : js/enquete-data.js · Sauvegarde : OSStore
   ===================================================================== */
(function () {
  const D = window.ENQ_DATA;
  const store = window.OSStore;
  const OS = window.OS;
  if (!D || !store || !OS) return;
  const ICONS = window.OS_ICONS || {};
  const TINT = window.APP_TINT || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const norm = (v) => String(v).toUpperCase().replace(/[\s\-_.·]/g, "");
  const hhmm = (ts) => new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  /* =================================================================
     0. FABRIQUE DE FENÊTRES (même structure que celles du HTML)
     ================================================================= */
  const SVG_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>';
  const SVG_MIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg>';
  const SVG_MAX = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /></svg>';
  const SVG_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>';
  function makeWindow({ id, title, ico, size = "l", net = false, cls = "", html = "" }) {
    const sec = document.createElement("section");
    sec.id = id + "-window";
    sec.className = "window hidden";
    sec.dataset.size = size;
    sec.dataset.ico = ico;
    sec.setAttribute("role", "dialog");
    sec.setAttribute("aria-label", title);
    if (net) sec.dataset.net = "";
    sec.innerHTML = `<div class="window-header">
        <button class="window-back" type="button" aria-label="Retour au bureau">${SVG_BACK}</button>
        <span class="window-title"><span class="window-ico" data-ico="${ico}"></span><span class="window-name">${esc(title)}</span></span>
        <div class="window-controls">
          <button class="minimize-btn" type="button" aria-label="Réduire">${SVG_MIN}</button>
          <button class="maximize-btn" type="button" aria-label="Agrandir">${SVG_MAX}</button>
          <button class="close-btn" type="button" aria-label="Fermer">${SVG_X}</button>
        </div>
      </div>
      <div class="window-content ${cls}">${html}</div>
      <div class="resize-handle top-left-handle"></div>
      <div class="resize-handle top-right-handle"></div>
      <div class="resize-handle bottom-left-handle"></div>
      <div class="resize-handle bottom-right-handle"></div>`;
    const last = $$("section.window").pop();
    (last ? last.after(sec) : document.body.appendChild(sec));
    window.paintIcons?.(sec);
    return sec;
  }
  OS.makeWindow = makeWindow;

  /* =================================================================
     1. ÉTAT
     ================================================================= */
  const S = {
    clues: store.get("enqClues", {}), // id → date de découverte
    links: store.get("enqLinks", []), // index des déductions trouvées
    pos: store.get("enqPos", {}), // position des pièces sur le mur
    journal: store.get("enqJournal", []),
    intr: store.get("enqIntr", {}),
    hints: store.get("enqHints", {}),
    tries: store.get("enqTries", 0),
    started: store.get("enqStart", 0),
    seen: store.get("enqSeen", []), // pièces déjà vues sur le mur
  };
  if (!S.started) store.set("enqStart", (S.started = Date.now()));
  const save = (k) => {
    const map = { clues: "enqClues", links: "enqLinks", pos: "enqPos", journal: "enqJournal", intr: "enqIntr", hints: "enqHints", tries: "enqTries", seen: "enqSeen" };
    store.set(map[k], S[k]);
  };
  const emit = () => document.dispatchEvent(new CustomEvent("enq:change"));
  const fire = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

  const parts = () => new Set(S.links.map((i) => D.links[i]?.part).filter(Boolean));
  const unlocked = (key) => S.links.some((i) => D.links[i]?.unlock === key);
  const solved = () => !!store.get("orphelinat", false);

  function log(text, ico = "notebook") {
    S.journal.push({ t: Date.now(), text, ico });
    if (S.journal.length > 120) S.journal.shift();
    save("journal");
  }

  function discover(id, { quiet = false } = {}) {
    const c = D.clues[id];
    if (!c || S.clues[id]) return false;
    S.clues[id] = Date.now();
    save("clues");
    log(`Nouvelle pièce : <strong>${esc(c.title)}</strong>`, c.ico || "pin");
    if (!quiet) OS.toast("Épinglé au mur d’enquête", c.title, "board", () => OS.open("board"));
    emit();
    return true;
  }

  const ENQ = (window.ENQ = {
    discover,
    has: (id) => !!S.clues[id],
    unlocked,
    parts,
    solved,
    log,
    emit: () => emit(),
    on: (fn) => document.addEventListener("enq:change", fn),
  });

  /* =================================================================
     2. MUR D'ENQUÊTE
     ================================================================= */
  const board = makeWindow({
    id: "board",
    title: "Mur d’enquête",
    ico: "board",
    size: "xl",
    cls: "bd-content",
    html: `<div class="bd-bar">
        <p class="bd-bar__help"><span data-ico="link"></span><span>Touchez deux pièces pour les relier au fil rouge.</span></p>
        <p class="bd-bar__stats"><span id="bd-n-clues">0</span> pièces · <span id="bd-n-links">0</span> déductions</p>
        <button type="button" class="bd-btn" id="bd-tidy">Ranger</button>
        <button type="button" class="bd-btn bd-btn--toggle" id="bd-side-btn" aria-expanded="false">Déductions</button>
      </div>
      <div class="bd-main">
        <div class="bd-scroll" id="bd-scroll">
          <div class="bd-canvas" id="bd-canvas">
            <svg class="bd-strings" id="bd-strings" aria-hidden="true"></svg>
            <p class="bd-empty" id="bd-empty">Le mur est vide.<br /><small>Explorez les applications : chaque pièce importante viendra s’épingler ici d’elle-même.</small></p>
          </div>
        </div>
        <aside class="bd-side" id="bd-side" aria-label="Déductions">
          <p class="fx-h">Déductions</p>
          <ol class="bd-deds" id="bd-deds"></ol>
        </aside>
      </div>
      <p class="bd-msg" id="bd-msg" role="status" aria-live="polite"></p>`,
  });
  const canvas = $("#bd-canvas", board);
  const strings = $("#bd-strings", board);
  const msgEl = $("#bd-msg", board);
  const scroller = $("#bd-scroll", board);
  const cardW = () => (matchMedia("(max-width: 599px)").matches ? 146 : 168);
  const KIND = { personne: "Personne", lieu: "Lieu", document: "Document", scelle: "Scellés", video: "Vidéo", audio: "Audio", telephone: "Téléphonie", vehicule: "Véhicule", photo: "Photo" };
  let selected = null;

  const tilt = (id) => {
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return ((Math.abs(h) % 7) - 3) * 0.8;
  };
  // Les pièces se rangent en grille dans la largeur visible du mur : aucune ne se cache à droite
  function layout() {
    const W = Math.max(280, scroller.clientWidth);
    const cw = cardW();
    const pad = W < 500 ? 14 : 28;
    const cols = Math.max(1, Math.floor((W - pad * 2 + 24) / (cw + 24)));
    const gapX = cols > 1 ? Math.min(70, (W - pad * 2 - cols * cw) / (cols - 1)) : 0;
    const used = cols * cw + (cols - 1) * gapX;
    const left = Math.max(pad, (W - used) / 2);
    const rowH = Math.round(cw * 1.32 + 44);
    return { W, cw, cols, gapX, left, rowH };
  }
  function defaultPos(i, L) {
    const col = i % L.cols, row = Math.floor(i / L.cols);
    const jx = ((i * 53) % 17) - 8, jy = ((i * 37) % 21) - 10;
    return { x: Math.round(L.left + col * (L.cw + L.gapX) + jx), y: 34 + row * L.rowH + jy };
  }
  function pinPoint(id) {
    const el = canvas.querySelector(`.bcard[data-id="${id}"]`);
    if (!el) return null;
    return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + 9 };
  }
  const sag = (a, b) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
    return `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
  };
  function drawStrings() {
    strings.setAttribute("width", canvas.scrollWidth);
    strings.setAttribute("height", canvas.scrollHeight);
    strings.innerHTML = S.links
      .map((i) => {
        const l = D.links[i];
        const a = l && pinPoint(l.a), b = l && pinPoint(l.b);
        return a && b ? `<path class="bd-string" d="${sag(a, b)}" />` : "";
      })
      .join("");
  }

  function cardHTML(id, c) {
    const media = c.img
      ? `<img class="bcard__img" src="${c.img}" alt="" loading="lazy" />`
      : `<span class="bcard__ico" style="--tint:${TINT[c.ico] || "#334155"}">${ICONS[c.ico] || ""}</span>`;
    return `<i class="bcard__pin" aria-hidden="true"></i>${media}
      <span class="bcard__k">${KIND[c.kind] || ""}</span>
      <strong class="bcard__t">${esc(c.title)}</strong>
      <small class="bcard__s">${esc(c.sub || "")}</small>`;
  }

  function renderBoard() {
    const ids = Object.keys(S.clues).filter((id) => D.clues[id]);
    $("#bd-empty", board).hidden = ids.length > 0;
    $("#bd-n-clues", board).textContent = ids.length;
    $("#bd-n-links", board).textContent = S.links.length;
    const L = layout();
    let maxY = 0;
    ids.forEach((id, i) => {
      let el = canvas.querySelector(`.bcard[data-id="${id}"]`);
      if (!el) {
        el = document.createElement("button");
        el.type = "button";
        el.className = `bcard bcard--${D.clues[id].kind}`;
        el.dataset.id = id;
        el.style.setProperty("--r", tilt(id) + "deg");
        el.innerHTML = cardHTML(id, D.clues[id]);
        el.setAttribute("aria-label", `${KIND[D.clues[id].kind] || "Pièce"} : ${D.clues[id].title}`);
        canvas.appendChild(el);
        if (Date.now() - S.clues[id] < 4000) el.classList.add("is-new");
      }
      const p = S.pos[id] || defaultPos(i, L);
      // Une pièce déplacée à la main reste dans la largeur visible, même si l'écran rétrécit
      const x = Math.max(6, Math.min(p.x, L.W - L.cw - 6));
      el.style.left = x + "px";
      el.style.top = p.y + "px";
      maxY = Math.max(maxY, p.y + L.rowH);
    });
    canvas.style.minHeight = Math.max(scroller.clientHeight, maxY + 60) + "px";
    revealNew();
    paintBadge();
    renderDeductions();
    requestAnimationFrame(drawStrings);
  }

  const unseen = () => Object.keys(S.clues).filter((id) => D.clues[id] && !S.seen.includes(id));
  function paintBadge() {
    const icon = $('.icon[data-window="board"]');
    if (!icon) return;
    let b = icon.querySelector(".notification");
    if (!b) {
      icon.insertAdjacentHTML("beforeend", '<span class="notification"></span>');
      b = icon.querySelector(".notification");
    }
    const n = board.classList.contains("hidden") ? unseen().length : 0;
    b.textContent = n;
    b.style.display = n ? "" : "none";
  }
  function revealNew() {
    if (board.classList.contains("hidden")) return;
    const fresh = unseen();
    if (!fresh.length) return;
    fresh.forEach((id) => {
      const el = canvas.querySelector(`.bcard[data-id="${id}"]`);
      el?.classList.remove("is-new");
      void el?.offsetWidth;
      el?.classList.add("is-new");
    });
    const last = canvas.querySelector(`.bcard[data-id="${fresh[fresh.length - 1]}"]`);
    setTimeout(() => last?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" }), 120);
    S.seen.push(...fresh);
    save("seen");
    say(fresh.length > 1 ? `${fresh.length} nouvelles pièces épinglées.` : `Nouvelle pièce : ${D.clues[fresh[0]].title}`, "is-good");
  }

  function renderDeductions() {
    const ol = $("#bd-deds", board);
    ol.innerHTML = S.links.length
      ? S.links
          .map((i) => {
            const l = D.links[i];
            const kp = l.part && D.keyParts.find((k) => k.id === l.part);
            return `<li class="bd-ded"><strong>${esc(l.title)}</strong><p>${esc(l.text)}</p>${
              kp ? `<span class="bd-ded__key">${ICONS.key || ""} Élément de clé : ${esc(kp.label)}</span>` : ""
            }</li>`;
          })
          .join("")
      : `<li class="bd-ded bd-ded--empty">Aucune déduction pour l’instant. Reliez deux pièces qui se répondent.</li>`;
  }

  let msgTimer;
  function say(text, tone = "") {
    msgEl.textContent = text;
    msgEl.className = "bd-msg is-in " + tone;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => msgEl.classList.remove("is-in"), 3600);
  }

  function select(id) {
    const el = canvas.querySelector(`.bcard[data-id="${id}"]`);
    if (!selected) {
      selected = id;
      el?.classList.add("is-selected");
      say("Choisissez maintenant la pièce à relier.");
      return;
    }
    if (selected === id) {
      el?.classList.remove("is-selected");
      selected = null;
      return;
    }
    const a = selected;
    canvas.querySelector(".bcard.is-selected")?.classList.remove("is-selected");
    selected = null;
    tryLink(a, id);
  }

  function tryLink(a, b) {
    const i = D.links.findIndex((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
    const pa = pinPoint(a), pb = pinPoint(b);
    if (i < 0) {
      if (pa && pb) {
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", sag(pa, pb));
        p.setAttribute("class", "bd-string is-wrong");
        strings.appendChild(p);
        setTimeout(() => p.remove(), 900);
      }
      const fake = (D.falseLinks || []).find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
      store.set("enqWrong", store.get("enqWrong", 0) + 1);
      if (fake) {
        say(fake.text, "is-bad");
        log(`<em>Fausse piste écartée</em> : ${esc(fake.text.replace(/^Fausse piste : /, ""))}`, "link");
        return;
      }
      say("Aucun lien évident entre ces deux pièces… pour l’instant.", "is-bad");
      return;
    }
    if (S.links.includes(i)) {
      say("Ces deux pièces sont déjà reliées.");
      return;
    }
    S.links.push(i);
    save("links");
    const l = D.links[i];
    log(`Déduction : <strong>${esc(l.title)}</strong>`, "link");
    renderBoard();
    const last = strings.lastElementChild;
    last?.classList.add("is-new");
    say(l.title + " — " + l.text, "is-good");
    canvas.querySelectorAll(`.bcard[data-id="${a}"], .bcard[data-id="${b}"]`).forEach((el) => {
      el.classList.remove("is-linked");
      void el.offsetWidth;
      el.classList.add("is-linked");
    });
    if (l.part) {
      const kp = D.keyParts.find((k) => k.id === l.part);
      log(`Élément de clé trouvé : <strong>${esc(kp.label)}</strong>`, "key");
      setTimeout(() => OS.toast("Élément de clé trouvé", `${kp.label} : ${kp.value}`, "key", () => openCarnet("key")), 700);
    }
    if (l.unlock === "cctv-archives") {
      log("Archives vidéo du parvis Saint-Joseph : <strong>réquisition accordée</strong>", "cctv");
      setTimeout(() => OS.toast("Réquisition accordée", "Les archives vidéo du parvis de Saint-Joseph sont disponibles.", "cctv", () => OS.open("cctv")), 900);
    }
    emit();
    fire("enq:link", { index: i, link: l });
    if (l.part) fire("enq:part", { part: l.part, count: parts().size });
    intrusionCheck();
  }

  // Glisser une pièce / la toucher pour la sélectionner
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".bcard");
    if (!el || e.button > 0) return;
    drag = { el, id: el.dataset.id, sx: e.clientX, sy: e.clientY, ox: el.offsetLeft, oy: el.offsetTop, moved: false };
    el.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    drag.el.classList.add("is-dragging");
    const x = Math.max(4, Math.min(scroller.clientWidth - cardW() - 4, drag.ox + dx));
    const y = Math.max(4, drag.oy + dy);
    drag.el.style.left = x + "px";
    drag.el.style.top = y + "px";
    drawStrings();
  });
  const endDrag = () => {
    if (!drag) return;
    const { el, id, moved } = drag;
    drag = null;
    el.classList.remove("is-dragging");
    if (moved) {
      S.pos[id] = { x: el.offsetLeft, y: el.offsetTop };
      save("pos");
    } else select(id);
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", () => {
    drag?.el.classList.remove("is-dragging");
    drag = null;
  });
  canvas.addEventListener("keydown", (e) => {
    const el = e.target.closest(".bcard");
    if (el && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      select(el.dataset.id);
    }
  });
  canvas.addEventListener("click", (e) => e.preventDefault());

  $("#bd-tidy", board).addEventListener("click", () => {
    S.pos = {};
    save("pos");
    renderBoard();
  });
  $("#bd-side-btn", board).addEventListener("click", (e) => {
    const open = board.classList.toggle("is-side-open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  board.addEventListener("os:open", () => requestAnimationFrame(renderBoard));
  board.addEventListener("os:close", paintBadge);
  if (window.ResizeObserver) new ResizeObserver(() => !board.classList.contains("hidden") && renderBoard()).observe(scroller);
  board.addEventListener("os:resize", drawStrings);

  /* =================================================================
     3. CARNET D'ENQUÊTE
     ================================================================= */
  const carnet = makeWindow({
    id: "carnet",
    title: "Carnet d’enquête",
    ico: "notebook",
    size: "m",
    cls: "cn-content",
    html: `<div class="cn-tabs" role="tablist">
        <button type="button" role="tab" class="cn-tab" data-tab="goals" aria-selected="true">Pistes</button>
        <button type="button" role="tab" class="cn-tab" data-tab="key" aria-selected="false">Clé du dossier</button>
        <button type="button" role="tab" class="cn-tab" data-tab="log" aria-selected="false">Journal</button>
      </div>
      <div class="cn-pane" data-pane="goals"></div>
      <div class="cn-pane" data-pane="key" hidden></div>
      <div class="cn-pane" data-pane="log" hidden></div>`,
  });
  function openCarnet(tab) {
    OS.open("carnet");
    if (tab) setTab(tab);
  }
  function setTab(tab) {
    $$(".cn-tab", carnet).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    $$(".cn-pane", carnet).forEach((p) => (p.hidden = p.dataset.pane !== tab));
  }
  $$(".cn-tab", carnet).forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

  function goalDone(id) {
    if (id === "net") return !!store.get("net", false);
    if (id === "chat") return !!window.FallenChat?.done();
    if (id === "intranet") return !!store.get("intraAuth", false);
    if (id === "hack") return store.get("hackState", "") === "won";
    if (id === "pvds") return !!S.clues["d-pvds"];
    if (id === "open") return solved();
    if (id.startsWith("a2-")) return !!window.ACT2?.goalDone(id);
    return parts().has(id);
  }

  const HINT_DELAY = 150000; // 2 min 30 entre deux indices d'une même piste
  const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const hintLabel = (wait, n) => (wait > 0 ? `Indice ${n + 1} disponible dans ${mmss(wait)}` : `Demander l’indice ${n + 1}`);
  // Compte à rebours des indices, tant que le carnet est ouvert
  setInterval(() => {
    if (carnet.classList.contains("hidden")) return;
    $$(".cn-more[data-ready]", carnet).forEach((b) => {
      const wait = +b.dataset.ready - Date.now();
      const n = +b.textContent.match(/\d+/)?.[0] - 1 || 0;
      b.disabled = wait > 0;
      b.textContent = hintLabel(wait, n);
    });
  }, 1000);

  function renderCarnet() {
    const act2 = !!window.ACT2?.started();
    const hiddenOk = (g) => !g.hidden || store.get(g.id === "a2-hack" ? "hack2State" : "hackState", "");
    const goals = D.goals
      .filter((g) => (act2 ? g.act === 2 : !g.act) && hiddenOk(g))
      .map((g) => ({ ...g, done: goalDone(g.id) }));
    const ready = (id) => goals.find((g) => g.id === id)?.done;
    const PARALLEL = ["nom", "scelle", "heure", "hack"];
    // Indices qui se méritent : disponibles après quelques minutes sur une piste
    const since = store.get("enqActive", {});
    let sinceChanged = false;
    const done = goals.filter((g) => g.done).length;
    const pct = Math.round((done / goals.length) * 100);
    const firstOpen = goals.findIndex((g) => !g.done);
    $('[data-pane="goals"]', carnet).innerHTML = `
      <div class="cn-progress">
        <div><p class="cn-progress__k">Avancement du dossier</p><p class="cn-progress__v">${pct} %</p></div>
        <div class="cn-bar"><i style="width:${pct}%"></i></div>
        <p class="cn-progress__s">${act2 ? "Acte II · Objectif : déchiffrer les trois sous-dossiers <strong>Rivières, Montagnes, Ancres</strong>." : "Objectif : ouvrir le dossier <strong>Orphelinat</strong>."}</p>
      </div>
      <ol class="cn-goals">${goals
        .map((g, i) => {
          const active = !g.done && (act2 ? (g.req || []).every(goalDone) : i === firstOpen || (PARALLEL.includes(g.id) && ready("pvds")));
          if (active && !since[g.id]) {
            since[g.id] = Date.now();
            sinceChanged = true;
          }
          const n = Math.min(g.hints.length, S.hints[g.id] || 0);
          const wait = active && n < g.hints.length ? since[g.id] + HINT_DELAY * (n + 1) - Date.now() : 0;
          return `<li class="cn-goal${g.done ? " is-done" : ""}${active ? " is-active" : ""}">
            <span class="cn-goal__mark">${g.done ? ICONS.check || "" : i + 1}</span>
            <div>
              <p class="cn-goal__t">${esc(g.t)}</p>
              ${
                active
                  ? `${n ? `<ul class="cn-hints">${g.hints.slice(0, n).map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
                     ${
                       n < g.hints.length
                         ? `<button type="button" class="cn-more" data-goal="${g.id}" data-ready="${since[g.id] + HINT_DELAY * (n + 1)}" ${wait > 0 ? "disabled" : ""}>${hintLabel(wait, n)}</button>`
                         : ""
                     }`
                  : ""
              }
            </div>
          </li>`;
        })
        .join("")}</ol>
      <p class="cn-note cn-note--hint">Chaque indice demandé coûte des points à l’évaluation finale.</p>`;
    if (sinceChanged) store.set("enqActive", since);
    $$(".cn-more", carnet).forEach((b) =>
      b.addEventListener("click", () => {
        S.hints[b.dataset.goal] = (S.hints[b.dataset.goal] || 0) + 1;
        save("hints");
        renderCarnet();
      })
    );

    const p = parts();
    const known = !!S.clues["d-pvds"];
    const all = D.keyParts.every((k) => p.has(k.id));
    $('[data-pane="key"]', carnet).innerHTML = `
      <div class="cn-rule${known ? "" : " is-unknown"}">
        <p class="fx-h">Protocole PVDS</p>
        ${
          known
            ? `<p>Clé = <strong>NOM</strong> du responsable légal + <strong>4 derniers chiffres</strong> du scellé principal + <strong>heure des faits</strong> constatée sur pièce (HHMM). Dans cet ordre, sans séparateur.</p>`
            : `<p>Vous ignorez encore comment ce dossier est verrouillé. Les procédures internes sont publiées sur l’intranet.</p>`
        }
      </div>
      <ol class="cn-key">${D.keyParts
        .map(
          (k, i) => `<li class="cn-slot${p.has(k.id) ? " is-found" : ""}">
            <span class="cn-slot__n">${i + 1}</span>
            <div><p class="cn-slot__l">${esc(k.label)}</p>
            <p class="cn-slot__v">${p.has(k.id) ? esc(k.value) : "• ".repeat(Math.max(4, k.value.length)).trim()}</p>
            <p class="cn-slot__h">${p.has(k.id) ? "Établi par déduction sur le mur" : esc(k.hint)}</p></div>
          </li>`
        )
        .join("")}</ol>
      ${
        all
          ? `<div class="cn-assembled"><p>Tous les éléments sont réunis.</p><button type="button" class="cn-go" id="cn-go">${ICONS.lock || ""} Ouvrir le dossier Orphelinat</button></div>`
          : `<p class="cn-note">Chaque élément se révèle en reliant les bonnes pièces sur le mur d’enquête.</p>`
      }`;
    $("#cn-go", carnet)?.addEventListener("click", () => OS.open("orphelinat"));

    $('[data-pane="log"]', carnet).innerHTML = S.journal.length
      ? `<ol class="cn-log">${S.journal
          .slice()
          .reverse()
          .map(
            (j) => `<li><span class="cn-log__ico" style="--tint:${TINT[j.ico] || "#334155"}">${ICONS[j.ico] || ""}</span>
            <p>${j.text}</p><time>${new Date(j.t).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })} · ${hhmm(j.t)}</time></li>`
          )
          .join("")}</ol>`
      : `<p class="cn-note">Le journal se remplira au fil de vos découvertes.</p>`;
  }

  /* =================================================================
     4. DOSSIER ORPHELINAT (coffre PVDS)
     ================================================================= */
  const vaultWin = $("#orphelinat-window");
  const vaultBody = vaultWin?.querySelector(".window-content");
  if (vaultBody) {
    vaultWin.dataset.size = "m";
    vaultBody.classList.add("vault-content");
    vaultBody.innerHTML = `
      <div class="vault" id="vault">
        <div class="vault__lock" aria-hidden="true">${ICONS.lock || ""}</div>
        <p class="vault__k">Dossier sensible · Niveau 4 · PVDS</p>
        <h3 class="vault__t">ORPHELINAT</h3>
        <p class="vault__s">Ce dossier est chiffré selon le protocole de verrouillage des dossiers sensibles. Saisissez sa clé.</p>
        <form class="vault__form" id="vault-form" autocomplete="off">
          <label class="visually-hidden" for="orphelinat-pass">Clé du dossier</label>
          <span class="vault__field">
            <input type="password" id="orphelinat-pass" placeholder="Clé PVDS" autocomplete="off" autocapitalize="characters" spellcheck="false" />
            <button type="button" class="vault__eye" id="vault-eye" aria-label="Afficher la clé">${ICONS.eye || ""}</button>
          </span>
          <button type="submit" id="orphelinat-btn">Déverrouiller</button>
        </form>
        <p id="orphelinat-error" class="vault__err" role="alert"></p>
        <p class="vault__tries" id="vault-tries"></p>
      </div>
      <div class="vault-doc" id="orphelinat-data" hidden>
        <header class="vault-doc__head">
          <p>République de Golza · Direction centrale · UECS</p>
          <p>Classification : <strong>Niveau 4 — Strictement confidentiel</strong></p>
        </header>
        <span class="vault-doc__stamp">Accès autorisé</span>
        <h3>Dossier classifié : Orphelinat de Golza</h3>
        <p class="vault-doc__body">Enfants disparus 2021-2022, projet Chimère.</p>
        <section class="vault-end">
          <p class="vault-end__k">Fin de l’initiation</p>
          <p class="vault-end__t">Vous avez ouvert le dossier d’Aaron Sélina.</p>
          <dl class="vault-end__stats" id="vault-stats"></dl>
          <p class="vault-end__s">Ce que contient vraiment ce dossier, le roman vous le dira.</p>
          <div class="vault-end__cta">
            <a href="./livre.html" class="vault-end__btn">Découvrir le livre</a>
            <a href="./immersion.html" class="vault-end__btn vault-end__btn--ghost">Revenir à l’immersion</a>
            <button type="button" class="vault-end__btn vault-end__btn--ghost" data-restart>Rejouer l’enquête</button>
          </div>
        </section>
      </div>`;
    const form = $("#vault-form", vaultBody);
    const input = $("#orphelinat-pass", vaultBody);
    const err = $("#orphelinat-error", vaultBody);
    const vault = $("#vault", vaultBody);
    const doc = $("#orphelinat-data", vaultBody);

    const paintTries = () => ($("#vault-tries", vaultBody).textContent = S.tries ? `Tentatives journalisées : ${S.tries}` : "Toute tentative est journalisée.");
    function renderStats() {
      const mins = Math.max(1, Math.round((store.get("enqSolvedAt", Date.now()) - S.started) / 60000));
      const dur = mins >= 60 ? `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, "0")}` : `${mins} min`;
      $("#vault-stats", vaultBody).innerHTML = `
        <div><dt>Pièces découvertes</dt><dd>${Object.keys(S.clues).length} / ${Object.keys(D.clues).length}</dd></div>
        <div><dt>Déductions</dt><dd>${S.links.length} / ${D.links.length}</dd></div>
        <div><dt>Tentatives</dt><dd>${S.tries || 1}</dd></div>
        <div><dt>Durée de l’enquête</dt><dd>${dur}</dd></div>`;
    }
    function showDoc(animate) {
      vault.hidden = true;
      doc.hidden = false;
      renderStats();
      if (animate) {
        doc.classList.add("is-opening");
        setTimeout(() => doc.classList.remove("is-opening"), 2400);
      }
    }
    function paintVault() {
      if (solved()) showDoc(false);
      else {
        vault.hidden = false;
        doc.hidden = true;
      }
      paintTries();
    }
    $("#vault-eye", vaultBody).addEventListener("click", () => {
      input.type = input.type === "password" ? "text" : "password";
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = norm(input.value);
      if (!v) return;
      S.tries++;
      save("tries");
      if (v === norm(D.password)) {
        store.set("orphelinat", true);
        store.set("enqSolvedAt", Date.now());
        log("Dossier <strong>Orphelinat</strong> déverrouillé", "lock");
        vault.classList.add("is-open");
        err.textContent = "";
        setTimeout(() => {
          showDoc(true);
          emit();
          fire("enq:solved");
        }, 900);
        return;
      }
      // Les bons éléments, mais pas dans le bon ordre ?
      const found = D.keyParts.filter((k) => v.includes(norm(k.value))).length;
      err.textContent =
        found >= 2 ? "Clé refusée. Certains éléments semblent justes : vérifiez l’ordre et le format." : "Clé refusée.";
      if (S.tries >= 3 && !S.clues["d-pvds"]) err.textContent += " Ce dossier relève du protocole PVDS (Intranet › Notes de service).";
      fire("enq:vaultfail", { tries: S.tries });
      vault.classList.remove("is-shake");
      void vault.offsetWidth;
      vault.classList.add("is-shake");
      input.select();
      paintTries();
    });
    vaultWin.addEventListener("os:open", () => {
      input.value = "";
      err.textContent = "";
      paintVault();
      if (!solved() && !OS.isMobile()) setTimeout(() => input.focus(), 80);
    });
    paintVault();
  }

  /* =================================================================
     5. INTRUSIONS DE FALLEN
     ================================================================= */
  function glitch(ms = 900) {
    document.body.classList.remove("is-glitch");
    void document.body.offsetWidth;
    document.body.classList.add("is-glitch");
    setTimeout(() => document.body.classList.remove("is-glitch"), ms);
    if (OS.muted?.()) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * Math.min(1, ms / 1000);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 0.5 : 0.08);
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = 0.25;
      src.buffer = buf;
      src.connect(g).connect(ctx.destination);
      src.start();
      src.onended = () => ctx.close();
    } catch (_) {}
  }
  ENQ.glitch = glitch;

  function fallenToast(key) {
    if (S.intr[key]) return;
    S.intr[key] = Date.now();
    save("intr");
    glitch();
    setTimeout(() => OS.toast(D.intrusions[key].from, D.intrusions[key].text, "eye"), 500);
    log(`<em>Message non sollicité reçu</em> : « ${esc(D.intrusions[key].text)} »`, "eye");
  }
  ENQ.intrusion = fallenToast;

  function addReadme(animate) {
    if ($("#readme-icon")) return;
    const icons = $(".desktop-icons");
    if (!icons) return;
    const b = document.createElement("button");
    b.className = "icon icon--file" + (animate ? " is-new" : "");
    b.type = "button";
    b.id = "readme-icon";
    b.setAttribute("role", "listitem");
    b.dataset.window = "readme";
    b.dataset.ico = "file-txt";
    b.innerHTML = `<span class="app-ico"></span><span class="icon__label">${esc(D.intrusions.twoParts.file)}</span>`;
    icons.appendChild(b);
    window.paintIcons?.(icons);
  }
  const readme = makeWindow({
    id: "readme",
    title: D.intrusions.twoParts.file,
    ico: "file-txt",
    size: "xs",
    cls: "readme-content",
    html: `<pre class="readme-text">${esc(D.intrusions.twoParts.text)}</pre>`,
  });
  readme.addEventListener("os:open", () => {
    if (!S.intr.readmeOpened) {
      S.intr.readmeOpened = Date.now();
      save("intr");
      log(`Fichier <strong>${esc(D.intrusions.twoParts.file)}</strong> apparu sur le bureau, sans auteur connu`, "file-txt");
      emit();
    }
  });

  function intrusionCheck() {
    if (S.links.length >= 1) fallenToast("firstLink");
  }
  if (S.intr.twoParts) addReadme(false);
  ENQ.addReadme = (animate) => {
    S.intr.twoParts = Date.now();
    save("intr");
    addReadme(animate);
  };

  // Curseur fantôme : une fois par session, une fois le premier fil tiré
  let ghostDone = false;
  function ghost() {
    if (ghostDone || !S.intr.firstLink || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (!document.body.classList.contains("is-session") || document.hidden) return;
    ghostDone = true;
    const c = document.createElement("div");
    c.className = "ghost-cursor";
    c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>';
    document.body.appendChild(c);
    const w = innerWidth, h = innerHeight;
    const anim = c.animate(
      [
        { transform: `translate(${w * 0.82}px, ${h * 0.2}px)`, opacity: 0 },
        { transform: `translate(${w * 0.7}px, ${h * 0.3}px)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${w * 0.46}px, ${h * 0.42}px)`, offset: 0.55 },
        { transform: `translate(${w * 0.44}px, ${h * 0.44}px)`, offset: 0.75 },
        { transform: `translate(${w * 0.2}px, ${h * 0.75}px)`, opacity: 0 },
      ],
      { duration: 4200, easing: "ease-in-out" }
    );
    anim.onfinish = () => c.remove();
  }

  /* =================================================================
     6. CRÉDIBILITÉ : verrouillage automatique, mise à jour système
     ================================================================= */
  const IDLE_MS = 8 * 60 * 1000;
  let idleTimer;
  const autoLock = () => {
    if (!document.body.classList.contains("is-session") || $("#desktop").classList.contains("hidden")) return;
    $("#lock-btn")?.click();
    const card = $("#login-form");
    if (card && !$(".lock__auto", card)) card.querySelector("#login-error")?.insertAdjacentHTML("afterend", '<p class="lock__auto">Session verrouillée automatiquement après inactivité.</p>');
  };
  const bump = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(autoLock, IDLE_MS);
  };
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"].forEach((ev) => addEventListener(ev, bump, { passive: true, capture: true }));

  document.addEventListener("os:login", () => {
    $(".lock__auto")?.remove();
    bump();
    if (!store.get("updToast", false)) {
      setTimeout(() => {
        if (!document.body.classList.contains("is-session")) return;
        store.set("updToast", true);
        OS.toast("Mise à jour en attente", "GPD-OS 4.2.1 · redémarrage planifié ce soir à 23:00.", "reset");
      }, 150000);
    }
    setTimeout(ghost, 75000);
  });

  /* =================================================================
     7. ÉCOUTEURS DES AUTRES APPLICATIONS
     ================================================================= */
  // Fichier central
  document.addEventListener("db:record", (e) => {
    const n = (e.detail?.name || "").toLowerCase();
    if (n === "roberta calvini") discover("p-roberta");
    if (n === "fallen") discover("p-fallen");
  });
  document.addEventListener("db:vehicle", (e) => e.detail?.clue && discover(e.detail.clue));
  // Terminal
  document.addEventListener("term:decrypt", (e) => {
    if (/^SJ_Orphelinat/i.test(e.detail?.file || "")) discover("d-rapport-sj");
  });
  // Carte
  document.addEventListener("map:poi", (e) => {
    if (e.detail?.id === "poi-orphelinat") discover("l-orphelinat");
  });
  // Réseau rétabli : la piste n° 1 est cochée
  document.addEventListener("os:online", () => {
    log("Réseau du commissariat <strong>rétabli</strong>", "wifi");
    emit();
  });

  ENQ.on(() => {
    renderCarnet();
    paintBadge();
    if (!board.classList.contains("hidden")) renderBoard();
  });
  renderCarnet();
  renderBoard();
})();
