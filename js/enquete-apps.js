/* =====================================================================
   GPD-OS — Applications d'enquête
   Intranet · Vidéosurveillance · Écoutes · Téléphonie
   Contenu : js/enquete-data.js · Moteur : js/enquete.js (window.ENQ)
   ===================================================================== */
(function () {
  const D = window.ENQ_DATA;
  const ENQ = window.ENQ;
  const OS = window.OS;
  if (!D || !ENQ || !OS?.makeWindow) return;
  const store = window.OSStore;
  const ICONS = window.OS_ICONS || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const clock = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(Math.floor(s % 60))}`;
  const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;

  // Écran d'authentification posé au-dessus du contenu d'une application
  function appLock(win, cls, inner) {
    const lock = document.createElement("div");
    lock.className = "app-lock " + cls;
    lock.innerHTML = inner;
    win.querySelector(".window-header").after(lock);
    window.paintIcons?.(lock);
    return lock;
  }
  const changed = () => (ENQ.emit ? ENQ.emit() : document.dispatchEvent(new CustomEvent("enq:change")));
  const shake = (el) => {
    el.classList.remove("is-shake");
    void el.offsetWidth;
    el.classList.add("is-shake");
  };

  /* =================================================================
     1. INTRANET
     ================================================================= */
  const SECTIONS = [
    ["home", "Accueil", "globe"],
    ["notes", "Notes de service", "file-doc"],
    ["mc", "Main courante", "notes"],
    ["scelles", "Registre des scellés", "shield"],
    ["annuaire", "Annuaire", "phone"],
    ["planning", "Permanences", "calendar"],
    ["log", "Journal des connexions", "eye"],
  ];
  const intra = OS.makeWindow({
    id: "intranet",
    title: "Intranet GPD",
    ico: "globe",
    size: "xl",
    net: true,
    cls: "in-content",
    html: `<header class="in-top">
        <span class="in-top__seal" aria-hidden="true">GPD</span>
        <div><p class="in-top__t">Intranet de la police de Golza</p><p class="in-top__s">Réseau interne · Habilitation de la session : <strong>niveau 3</strong></p></div>
      </header>
      <div class="in-body">
        <nav class="in-nav" aria-label="Rubriques">${SECTIONS.map(
          ([id, label, ico]) => `<button type="button" data-sec="${id}" aria-current="${id === "home"}"><span data-ico="${ico}"></span>${label}</button>`
        ).join("")}</nav>
        <main class="in-main" id="in-main" tabindex="-1"></main>
      </div>`,
  });
  const inMain = $("#in-main", intra);
  let section = "home";

  function goSection(id) {
    section = id;
    $$(".in-nav [data-sec]", intra).forEach((b) => b.setAttribute("aria-current", String(b.dataset.sec === id)));
    $(`.in-nav [data-sec="${id}"]`, intra)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    RENDER[id]();
    inMain.scrollTop = 0;
  }
  $(".in-nav", intra).addEventListener("click", (e) => {
    const b = e.target.closest("[data-sec]");
    if (b) goSection(b.dataset.sec);
  });

  const I = D.intranet;
  const RENDER = {
    home() {
      inMain.innerHTML = `<h2 class="in-h">Actualités du service</h2>
        <ul class="in-news">${I.news.map((n) => `<li><time>${esc(n.d)}</time><strong>${esc(n.t)}</strong><p>${esc(n.b)}</p></li>`).join("")}</ul>
        <div class="in-quick">
          <button type="button" data-go="notes"><span data-ico="file-doc"></span>Notes de service</button>
          <button type="button" data-go="mc"><span data-ico="notes"></span>Main courante</button>
          <button type="button" data-go="scelles"><span data-ico="shield"></span>Registre des scellés</button>
        </div>`;
      paint();
      $$("[data-go]", inMain).forEach((b) => b.addEventListener("click", () => goSection(b.dataset.go)));
    },
    notes(openId) {
      if (openId) {
        const n = I.notes.find((x) => x.id === openId);
        inMain.innerHTML = `<button type="button" class="in-back">‹ Toutes les notes</button>
          ${
            n.locked
              ? `<div class="in-denied">${ICONS.lock || ""}<p class="in-denied__t">Accès refusé</p><p>Note ${esc(n.no)} · Habilitation requise : <strong>niveau 4</strong>. Votre habilitation : niveau 3.</p><p class="in-muted">Cette tentative a été journalisée.</p></div>`
              : `<article class="in-note"><p class="in-note__no">${esc(n.no)} · ${esc(n.from)}</p><h2>${esc(n.t)}</h2>${n.body}</article>`
          }`;
        $(".in-back", inMain).addEventListener("click", () => RENDER.notes());
        if (n.clue) ENQ.discover(n.clue);
        return;
      }
      inMain.innerHTML = `<h2 class="in-h">Notes de service</h2>
        <ul class="in-list">${I.notes
          .map(
            (n) => `<li><button type="button" data-note="${n.id}" class="${n.locked ? "is-locked" : ""}">
              <span class="in-list__no">${esc(n.no)}</span><strong>${esc(n.t)}</strong><small>${esc(n.from)}</small>
              ${n.locked ? `<span class="in-tag">Niveau 4</span>` : ""}</button></li>`
          )
          .join("")}</ul>`;
      $$("[data-note]", inMain).forEach((b) => b.addEventListener("click", () => RENDER.notes(b.dataset.note)));
    },
    mc(date) {
      const known = date && I.mainCourante[date];
      inMain.innerHTML = `<h2 class="in-h">Main courante informatisée</h2>
        <form class="in-search" id="mc-form" autocomplete="off">
          <label for="mc-date">Date</label>
          <input id="mc-date" inputmode="numeric" placeholder="JJ/MM/AAAA" value="${esc(date || "")}" />
          <button type="submit">Consulter</button>
        </form>
        <div id="mc-res">${
          !date
            ? `<p class="in-empty">Saisissez la date à consulter. Chaque consultation est journalisée.</p>`
            : known
            ? `<table class="in-table"><thead><tr><th>Heure</th><th>Mention</th></tr></thead><tbody>${known
                .map((r) => `<tr${r.clue ? ' class="is-key"' : ""}><td class="in-mono">${r.h}</td><td>${r.t}</td></tr>`)
                .join("")}</tbody></table>`
            : `<p class="in-empty">Aucune mention enregistrée le ${esc(date)}.</p>`
        }</div>`;
      $("#mc-form", inMain).addEventListener("submit", (e) => {
        e.preventDefault();
        RENDER.mc(normDate($("#mc-date", inMain).value));
      });
      if (known) known.forEach((r) => r.clue && ENQ.discover(r.clue));
    },
    scelles(aff) {
      const key = aff && Object.keys(I.scelles).find((k) => k.replace(/[^A-Z0-9]/g, "").endsWith(aff.replace(/[^A-Z0-9]/g, "")) && aff.replace(/[^A-Z0-9]/g, "").length >= 6);
      const rows = key && I.scelles[key];
      inMain.innerHTML = `<h2 class="in-h">Registre des scellés</h2>
        <form class="in-search" id="sc-form" autocomplete="off">
          <label for="sc-q">N° d’affaire</label>
          <input id="sc-q" placeholder="ex. UECS-2041-01-XX" value="${esc(key || aff || "")}" autocapitalize="characters" />
          <button type="submit">Rechercher</button>
        </form>
        ${
          !aff
            ? `<p class="in-empty">Le registre se consulte par numéro d’affaire, tel qu’il figure sur les rapports d’enquête.</p>`
            : rows
            ? `<p class="in-sub">Affaire <strong>${esc(key)}</strong> · ${rows.length} scellés</p>
               <table class="in-table"><thead><tr><th>N° de scellé</th><th>Objet</th><th>Lieu de saisie</th><th>État</th></tr></thead><tbody>${rows
                 .map((r) => `<tr><td class="in-mono">${r.no}</td><td>${esc(r.o)}</td><td>${esc(r.l)}</td><td><span class="in-state">${esc(r.s)}</span></td></tr>`)
                 .join("")}</tbody></table>`
            : `<p class="in-empty">Aucun scellé enregistré sous « ${esc(aff)} ».</p>`
        }`;
      $("#sc-form", inMain).addEventListener("submit", (e) => {
        e.preventDefault();
        RENDER.scelles($("#sc-q", inMain).value.toUpperCase().trim());
      });
      if (key === "UECS-2056-04-SJ") ENQ.discover("s-registre");
    },
    annuaire() {
      inMain.innerHTML = `<h2 class="in-h">Annuaire interne</h2>
        <table class="in-table"><thead><tr><th>Nom</th><th>Service</th><th>Matricule</th><th>Téléphone</th></tr></thead><tbody>${I.annuaire
          .map((a) => `<tr><td><strong>${esc(a.n)}</strong></td><td>${esc(a.r)}</td><td class="in-mono">${esc(a.p)}</td><td class="in-mono">${esc(a.t)}</td></tr>`)
          .join("")}</tbody></table>`;
    },
    planning() {
      inMain.innerHTML = `<h2 class="in-h">Permanences · semaine en cours</h2>
        <table class="in-table in-table--plan"><thead><tr><th>Jour</th><th>Matin</th><th>Après-midi</th><th>Nuit</th></tr></thead><tbody>${I.planning
          .map((r) => `<tr>${r.map((c, i) => (i ? `<td${/Sélina/.test(c) ? ' class="is-me"' : ""}>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`)
          .join("")}</tbody></table>`;
    },
    log() {
      const now = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      const rows = [...I.connexions, { d: `Aujourd’hui · ${now}`, p: "GPD-4471 (ce poste)", ip: "10.12.4.71", s: "Session ouverte · vous" }];
      inMain.innerHTML = `<h2 class="in-h">Journal des connexions · compte A. Sélina</h2>
        <table class="in-table"><thead><tr><th>Date</th><th>Poste</th><th>Adresse</th><th>Événement</th></tr></thead><tbody>${rows
          .reverse()
          .map((r) => `<tr${r.alert ? ' class="is-alert"' : ""}><td class="in-mono">${esc(r.d)}</td><td>${esc(r.p)}</td><td class="in-mono">${r.ip}</td><td>${r.s}</td></tr>`)
          .join("")}</tbody></table>
        <p class="in-muted">Signalez toute connexion inhabituelle à la DSI (poste 2200).</p>`;
    },
  };
  function normDate(v) {
    const m = String(v).match(/(\d{1,2})\D+(\d{1,2})\D+(\d{2,4})/) || String(v).match(/^(\d{2})(\d{2})(\d{4})$/);
    if (!m) return String(v).trim();
    const y = m[3].length === 2 ? "20" + m[3] : m[3];
    return `${pad(+m[1])}/${pad(+m[2])}/${y}`;
  }
  const paint = () => window.paintIcons?.(intra);
  intra.addEventListener("os:open", () => RENDER[section]());

  // Connexion agent : matricule + mot de passe intranet (distinct de la session du poste)
  const LOG = D.intranetLogin;
  const inLock = appLock(
    intra,
    "in-login",
    `<form class="app-lock__card" autocomplete="off" novalidate>
      <span class="in-top__seal" aria-hidden="true">GPD</span>
      <p class="app-lock__t">Portail intranet · authentification</p>
      <p class="app-lock__s">Accès réservé aux agents. Identifiants réseau distincts de la session du poste.</p>
      <label class="app-lock__f"><span>Matricule</span><input name="id" placeholder="0000-X" autocapitalize="characters" spellcheck="false" autocomplete="off" /></label>
      <label class="app-lock__f"><span>Mot de passe intranet</span><input name="pw" type="password" spellcheck="false" autocomplete="off" /></label>
      <button type="submit" class="app-lock__btn">Se connecter</button>
      <p class="app-lock__err" role="alert"></p>
      <p class="app-lock__hint">Identifiants oubliés : DSI, poste 2200. <em>Rappel : ne conservez jamais vos codes dans un fichier, même masqué.</em></p>
    </form>`
  );
  let inFails = 0;
  const inAuthed = () => !!store.get("intraAuth", false);
  inLock.hidden = inAuthed();
  $("form", inLock).addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const id = f.elements.id.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const pw = f.elements.pw.value.trim().toLowerCase();
    const err = $(".app-lock__err", inLock);
    if (id === LOG.id && pw === LOG.pass) {
      store.set("intraAuth", true);
      inLock.classList.add("is-granted");
      err.textContent = "";
      ENQ.log("Connexion à l’<strong>Intranet</strong> avec les identifiants d’Aaron", "globe");
      setTimeout(() => {
        inLock.hidden = true;
        RENDER[section]();
      }, 700);
      changed();
      document.dispatchEvent(new CustomEvent("intra:login"));
      return;
    }
    inFails++;
    shake($(".app-lock__card", inLock));
    f.elements.pw.value = "";
    err.textContent = !id
      ? "Saisissez votre matricule."
      : id !== LOG.id
        ? "Matricule inconnu de l’annuaire."
        : inFails >= 3
          ? "Mot de passe refusé. Aaron notait tout… y compris ce qu’il n’aurait pas dû."
          : "Mot de passe refusé.";
  });
  intra.addEventListener("os:open", () => {
    if (!inAuthed() && !OS.isMobile()) setTimeout(() => $("[name=id]", inLock).focus(), 80);
  });
  RENDER.home();
  paint();

  /* =================================================================
     2. ÉCOUTES — messagerie vocale (sons générés avec Web Audio)
     ================================================================= */
  const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], "*": [941, 1209], 0: [941, 1336], "#": [941, 1477] };
  const TONE_T0 = 16.2, TONE_LEN = 0.42, TONE_GAP = 0.3;
  const toneAt = (i) => TONE_T0 + i * (TONE_LEN + TONE_GAP);

  const ecoutes = OS.makeWindow({
    id: "ecoutes",
    title: "Écoutes · messagerie vocale",
    ico: "wave",
    size: "l",
    net: true,
    cls: "vm-content",
    html: `<aside class="vm-list" aria-label="Messages"><p class="fx-h">Ligne 4471 · messages</p><ul id="vm-list"></ul></aside>
      <section class="vm-player" id="vm-player"></section>`,
  });
  const vmPlayed = store.get("vmPlayed", {});
  let cur = null, playing = false, pos = 0, raf = 0, actx = null, nodes = [], startedAt = 0;

  function renderVmList() {
    $("#vm-list", ecoutes).innerHTML = D.voicemails
      .map(
        (v) => `<li><button type="button" data-vm="${v.id}" class="${cur?.id === v.id ? "is-on" : ""}${vmPlayed[v.id] ? "" : " is-unread"}">
        <span class="vm-dot" aria-hidden="true"></span><span><strong>${esc(v.from)}</strong><small>${esc(v.d)} · ${mmss(v.dur)}</small></span></button></li>`
      )
      .join("");
    $$("[data-vm]", ecoutes).forEach((b) => b.addEventListener("click", () => selectVm(b.dataset.vm)));
  }
  function selectVm(id) {
    stopVm();
    cur = D.voicemails.find((v) => v.id === id);
    pos = 0;
    ecoutes.classList.add("is-reading");
    renderVmList();
    const tones = !!cur.dtmf;
    $("#vm-player", ecoutes).innerHTML = `
      <button type="button" class="vm-back">‹ Messages</button>
      <header class="vm-head"><p class="vm-head__from">${esc(cur.from)}</p><p class="vm-head__meta">${esc(cur.num)} · ${esc(cur.d)}</p></header>
      <canvas class="vm-wave" id="vm-wave" height="90"></canvas>
      <div class="vm-ctrl">
        <button type="button" class="vm-play" id="vm-play" aria-label="Lecture">${ICONS.play || ""}</button>
        <span class="vm-time" id="vm-time">00:00 / ${mmss(cur.dur)}</span>
      </div>
      <div class="vm-trans"><p class="fx-h">Transcription automatique</p><ol id="vm-lines">${cur.lines.map((l) => `<li data-t="${l[0]}">${esc(l[1])}</li>`).join("")}</ol></div>
      ${
        cur.spectro
          ? `<div class="vm-spec vm-spec--hidden"><p class="fx-h">Analyse spectrale · 0 → 8 000 Hz</p><canvas id="vm-spec" height="210"></canvas></div>`
          : ""
      }
      ${
        tones
          ? `<div class="vm-spec"><p class="fx-h">Analyse spectrale · segment ${mmss(TONE_T0 - 0.2)} → ${mmss(toneAt(cur.dtmf.length) + 0.2)}</p>
             <canvas id="vm-spec" height="210"></canvas>
             <details class="vm-dtmf"><summary>Table des fréquences DTMF (norme UIT-T Q.23)</summary>
               <table><thead><tr><th>Hz</th><th>1209</th><th>1336</th><th>1477</th></tr></thead><tbody>
               <tr><th>697</th><td>1</td><td>2</td><td>3</td></tr><tr><th>770</th><td>4</td><td>5</td><td>6</td></tr>
               <tr><th>852</th><td>7</td><td>8</td><td>9</td></tr><tr><th>941</th><td>*</td><td>0</td><td>#</td></tr></tbody></table>
             </details></div>`
          : ""
      }`;
    $(".vm-back", ecoutes).addEventListener("click", () => {
      stopVm();
      ecoutes.classList.remove("is-reading");
    });
    $("#vm-play", ecoutes).addEventListener("click", () => (playing ? stopVm() : playVm()));
    $("#vm-wave", ecoutes).addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const was = playing;
      stopVm();
      pos = Math.max(0, Math.min(cur.dur, ((e.clientX - r.left) / r.width) * cur.dur));
      drawVm();
      if (was) playVm();
    });
    requestAnimationFrame(drawVm);
  }

  // Amplitude pseudo-aléatoire stable (même dessin à chaque affichage)
  const amp = (t) => {
    const x = Math.sin(t * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const isVoice = (v, t) => {
    const idx = v.lines.findIndex((l, i) => t >= l[0] && t < (v.lines[i + 1]?.[0] ?? v.dur));
    return idx >= 0 && !/^\[/.test(v.lines[idx][1]);
  };
  const isTone = (v, t) => v.dtmf && [...v.dtmf].some((_, i) => t >= toneAt(i) && t < toneAt(i) + TONE_LEN);

  function sizeCanvas(c) {
    const w = c.clientWidth || 300;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(c.getAttribute("height") * dpr);
    }
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w, h: c.height / dpr };
  }
  function drawVm() {
    if (!cur) return;
    const c = $("#vm-wave", ecoutes);
    if (!c) return;
    const { g, w, h } = sizeCanvas(c);
    g.clearRect(0, 0, w, h);
    const bars = Math.floor(w / 4);
    for (let i = 0; i < bars; i++) {
      const t = (i / bars) * cur.dur;
      let a = 0.05 + amp(i) * 0.06;
      if (isVoice(cur, t)) a = 0.18 + amp(i * 1.7) * 0.62 * (0.6 + 0.4 * Math.sin(t * 5));
      if (isTone(cur, t)) a = 0.72;
      const bh = Math.max(2, a * (h - 10));
      g.fillStyle = t <= pos ? (isTone(cur, t) ? "#ffb347" : "#ff4452") : "rgba(255,255,255,.22)";
      g.fillRect(i * 4, (h - bh) / 2, 2.4, bh);
    }
    $("#vm-time", ecoutes).textContent = `${mmss(pos)} / ${mmss(cur.dur)}`;
    $$("#vm-lines li", ecoutes).forEach((li, i) => {
      const t0 = +li.dataset.t;
      const t1 = cur.lines[i + 1]?.[0] ?? cur.dur;
      li.classList.toggle("is-now", pos >= t0 && pos < t1);
      li.classList.toggle("is-past", pos >= t1);
    });
    drawSpec();
  }
  // Spectrogramme d'un message « sans voix » : un texte se dessine dans les fréquences
  let specMask = null;
  function textMask(text) {
    if (specMask && specMask.text === text) return specMask;
    const W = 240, H = 60;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#fff";
    g.font = "bold 40px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, W / 2, H / 2 + 2);
    const d = g.getImageData(0, 0, W, H).data;
    specMask = { text, W, H, on: (x, y) => d[(y * W + x) * 4] > 110 };
    return specMask;
  }
  function drawHidden(c) {
    const { g, w, h } = sizeCanvas(c);
    const heard = Math.max(pos, store.get("vmHeard", {})[cur.id] || 0);
    const L = 44, B = 18;
    const t0 = 4, t1 = cur.dur - 4;
    g.fillStyle = "#05070a";
    g.fillRect(0, 0, w, h);
    const m = textMask(cur.spectro);
    const cols = Math.floor((w - L - 8) / 3), rows = Math.floor((h - B - 8) / 3);
    for (let i = 0; i < cols; i++) {
      const t = (i / cols) * cur.dur;
      if (t > heard) break;
      for (let j = 0; j < rows; j++) {
        const mx = Math.floor(((t - t0) / (t1 - t0)) * m.W);
        const my = Math.floor((j / rows) * m.H * 1.6 - m.H * 0.3);
        let a = amp(i * 31.7 + j * 7.3) * 0.16 + (j > rows * 0.8 ? 0.12 : 0);
        if (mx >= 0 && mx < m.W && my >= 0 && my < m.H && m.on(mx, my)) a = 0.65 + amp(i + j) * 0.35;
        g.fillStyle = a > 0.5 ? `rgba(255,${190 + Math.round(a * 60)},120,${a})` : `rgba(90,130,255,${a})`;
        g.fillRect(L + i * 3, 8 + j * 3, 3, 3);
      }
    }
    g.font = "10px JetBrains Mono, monospace";
    g.fillStyle = "rgba(255,255,255,.45)";
    g.textAlign = "right";
    ["8k", "6k", "4k", "2k", "0"].forEach((f, i) => g.fillText(f, L - 5, 12 + (i * (h - B - 12)) / 4));
    g.textAlign = "center";
    if (heard < 1) g.fillText("Lancez la lecture : le spectre se dessine au fil du message.", (w + L) / 2, h / 2);
  }
  function drawSpec() {
    const c = $("#vm-spec", ecoutes);
    if (c && cur?.spectro) return drawHidden(c);
    if (!c || !cur?.dtmf) return;
    const { g, w, h } = sizeCanvas(c);
    const heard = Math.max(pos, store.get("vmHeard", {})[cur.id] || 0);
    const t0 = TONE_T0 - 0.2, t1 = toneAt(cur.dtmf.length) + 0.2;
    const f0 = 620, f1 = 1560, L = 44, B = 18;
    const X = (t) => L + ((t - t0) / (t1 - t0)) * (w - L - 8);
    const Y = (f) => h - B - ((f - f0) / (f1 - f0)) * (h - B - 8);
    g.fillStyle = "#05070a";
    g.fillRect(0, 0, w, h);
    // bruit de fond
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(80,120,255,${amp(i * 3.1) * 0.12})`;
      g.fillRect(L + amp(i) * (w - L), amp(i * 7.7) * (h - B), 2, 2);
    }
    g.font = "10px JetBrains Mono, monospace";
    g.textAlign = "right";
    [697, 770, 852, 941, 1209, 1336, 1477].forEach((f) => {
      g.strokeStyle = "rgba(255,255,255,.07)";
      g.beginPath();
      g.moveTo(L, Y(f));
      g.lineTo(w, Y(f));
      g.stroke();
      g.fillStyle = "rgba(255,255,255,.5)";
      g.fillText(f, L - 5, Y(f) + 3);
    });
    g.textAlign = "left";
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillText("Hz", 4, 12);
    [...cur.dtmf].forEach((d, i) => {
      const a = toneAt(i), b = a + TONE_LEN;
      if (heard < a) return;
      const end = Math.min(b, heard);
      DTMF[d].forEach((f) => {
        const grd = g.createLinearGradient(0, Y(f) - 5, 0, Y(f) + 5);
        grd.addColorStop(0, "rgba(255,180,71,0)");
        grd.addColorStop(0.5, "rgba(255,214,120,1)");
        grd.addColorStop(1, "rgba(255,180,71,0)");
        g.fillStyle = grd;
        g.fillRect(X(a), Y(f) - 5, X(end) - X(a), 10);
      });
      g.fillStyle = "rgba(255,255,255,.45)";
      g.fillText(`#${i + 1}`, X(a) + 2, h - 5);
    });
    if (heard < TONE_T0) {
      g.fillStyle = "rgba(255,255,255,.45)";
      g.textAlign = "center";
      g.fillText("Écoutez le message jusqu’au bout pour analyser ce segment.", (w + L) / 2, h / 2);
    }
  }

  function audio() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function noiseBuf(ctx, secs) {
    const n = Math.ceil(ctx.sampleRate * secs);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function playVm() {
    if (!cur) return;
    if (pos >= cur.dur - 0.05) pos = 0;
    playing = true;
    $("#vm-play", ecoutes).innerHTML = ICONS.pause || "";
    $("#vm-play", ecoutes).setAttribute("aria-label", "Pause");
    if (!vmPlayed[cur.id]) {
      vmPlayed[cur.id] = 1;
      store.set("vmPlayed", vmPlayed);
      renderVmList();
      paintVmBadge();
    }
    startedAt = performance.now() - pos * 1000;
    if (!OS.muted?.()) {
      try {
        const ctx = audio();
        const now = ctx.currentTime;
        const rest = cur.dur - pos;
        const master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        nodes.push(master);
        // souffle de ligne
        const hiss = ctx.createBufferSource();
        hiss.buffer = noiseBuf(ctx, rest + 0.1);
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2500;
        const hg = ctx.createGain();
        hg.gain.value = 0.035;
        hiss.connect(hp).connect(hg).connect(master);
        hiss.start(now);
        nodes.push(hiss);
        // « voix » brouillée : bruit filtré modulé
        for (let t = Math.floor(pos * 10) / 10; t < cur.dur; t += 0.1) {
          if (!isVoice(cur, t)) continue;
          const at = now + (t - pos);
          if (at < now) continue;
          const src = ctx.createBufferSource();
          src.buffer = noiseBuf(ctx, 0.12);
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 380 + amp(t * 9) * 900;
          bp.Q.value = 3;
          const g = ctx.createGain();
          const a = 0.15 + amp(t * 3) * 0.5;
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(a, at + 0.03);
          g.gain.linearRampToValueAtTime(0, at + 0.11);
          src.connect(bp).connect(g).connect(master);
          src.start(at);
          nodes.push(src);
        }
        if (cur.spectro) {
          const hum = ctx.createOscillator();
          const hg = ctx.createGain();
          hum.type = "sine";
          hum.frequency.value = 48;
          hg.gain.value = 0.18;
          hum.connect(hg).connect(master);
          hum.start(now);
          hum.stop(now + rest);
          nodes.push(hum);
          const tune = [659, 587, 523, 587, 659, 659, 659, 587, 587, 587, 659, 784, 784];
          tune.forEach((f, i) => {
            const at = now + 3 + i * 0.62 - pos;
            if (at < now || 3 + i * 0.62 > 26) return;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "triangle";
            o.frequency.value = f * (1 + (amp(i) - 0.5) * 0.02);
            g.gain.setValueAtTime(0, at);
            g.gain.linearRampToValueAtTime(0.035, at + 0.05);
            g.gain.exponentialRampToValueAtTime(0.0008, at + 0.58);
            o.connect(g).connect(master);
            o.start(at);
            o.stop(at + 0.6);
            nodes.push(o);
          });
        }
        // tonalités DTMF
        if (cur.dtmf)
          [...cur.dtmf].forEach((d, i) => {
            const at = now + (toneAt(i) - pos);
            if (at + TONE_LEN < now) return;
            DTMF[d].forEach((f) => {
              const o = ctx.createOscillator();
              const g = ctx.createGain();
              o.frequency.value = f;
              g.gain.setValueAtTime(0, Math.max(now, at));
              g.gain.linearRampToValueAtTime(0.12, Math.max(now, at) + 0.01);
              g.gain.setValueAtTime(0.12, at + TONE_LEN - 0.02);
              g.gain.linearRampToValueAtTime(0, at + TONE_LEN);
              o.connect(g).connect(master);
              o.start(Math.max(now, at));
              o.stop(at + TONE_LEN + 0.02);
              nodes.push(o);
            });
          });
      } catch (_) {}
    }
    const step = () => {
      pos = Math.min(cur.dur, (performance.now() - startedAt) / 1000);
      if (cur.dtmf || cur.spectro) {
        const h = store.get("vmHeard", {});
        if ((h[cur.id] || 0) < pos) {
          h[cur.id] = pos;
          store.set("vmHeard", h);
        }
        if (cur.dtmf && pos >= toneAt(cur.dtmf.length)) cur.clue && ENQ.discover(cur.clue);
        if (cur.spectro && pos >= cur.dur - 3) cur.clue && ENQ.discover(cur.clue);
      }
      drawVm();
      if (pos >= cur.dur) return stopVm();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stopVm() {
    playing = false;
    cancelAnimationFrame(raf);
    nodes.forEach((n) => {
      try {
        n.stop ? n.stop() : n.disconnect();
      } catch (_) {}
    });
    nodes = [];
    const b = $("#vm-play", ecoutes);
    if (b) {
      b.innerHTML = ICONS.play || "";
      b.setAttribute("aria-label", "Lecture");
    }
  }
  function paintVmBadge() {
    const icon = $('.icon[data-window="ecoutes"]');
    if (!icon) return;
    const n = D.voicemails.filter((v) => !vmPlayed[v.id]).length;
    let b = icon.querySelector(".notification");
    if (!b) icon.insertAdjacentHTML("beforeend", '<span class="notification"></span>');
    b = icon.querySelector(".notification");
    b.textContent = n;
    b.style.display = n ? "" : "none";
  }
  ecoutes.addEventListener("os:open", () => {
    renderVmList();
    if (cur) requestAnimationFrame(drawVm);
  });
  ecoutes.addEventListener("os:close", stopVm);
  ecoutes.addEventListener("os:resize", () => drawVm());
  renderVmList();
  paintVmBadge();
  window.ENQ_APPS = window.ENQ_APPS || {};
  window.ENQ_APPS.addVoicemail = (v) => {
    if (D.voicemails.some((x) => x.id === v.id)) return;
    D.voicemails.unshift(v);
    renderVmList();
    paintVmBadge();
  };
  $("#vm-player", ecoutes).innerHTML = `<div class="vm-idle">${ICONS.wave || ""}<p>Sélectionnez un message.</p></div>`;

  // Code de la messagerie vocale (4 chiffres)
  const PIN = D.voicemailPin;
  const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
  const vmLock = appLock(
    ecoutes,
    "vm-pin",
    `<div class="app-lock__card">
      <span class="vm-pin__ico" data-ico="wave"></span>
      <p class="app-lock__t">Messagerie vocale · ligne 4471</p>
      <p class="app-lock__s">Composez votre code confidentiel.</p>
      <div class="vm-pin__dots" aria-live="polite">${"<i></i>".repeat(4)}</div>
      <div class="vm-pin__pad">${KEYS.map((k) => `<button type="button" data-k="${k}" aria-label="${k === "⌫" ? "Effacer" : k === "C" ? "Tout effacer" : k}">${k}</button>`).join("")}</div>
      <p class="app-lock__err" role="alert"></p>
    </div>`
  );
  let pinBuf = "", pinFails = 0;
  vmLock.hidden = !!store.get("vmAuth", false);
  function beep(k) {
    if (OS.muted?.() || !DTMF[k]) return;
    try {
      const ctx = audio();
      const g = ctx.createGain();
      g.gain.value = 0.08;
      g.connect(ctx.destination);
      DTMF[k].forEach((f) => {
        const o = ctx.createOscillator();
        o.frequency.value = f;
        o.connect(g);
        o.start();
        o.stop(ctx.currentTime + 0.12);
      });
    } catch (_) {}
  }
  function pinPaint() {
    $$(".vm-pin__dots i", vmLock).forEach((d, i) => d.classList.toggle("is-on", i < pinBuf.length));
  }
  function pinKey(k) {
    const err = $(".app-lock__err", vmLock);
    if (k === "⌫") pinBuf = pinBuf.slice(0, -1);
    else if (k === "C") pinBuf = "";
    else if (pinBuf.length < 4) {
      pinBuf += k;
      beep(k);
    }
    pinPaint();
    if (pinBuf.length < 4) return;
    if (pinBuf === PIN) {
      store.set("vmAuth", true);
      vmLock.classList.add("is-granted");
      err.textContent = "";
      ENQ.log("Messagerie vocale d’Aaron <strong>déverrouillée</strong>", "wave");
      setTimeout(() => (vmLock.hidden = true), 600);
      changed();
      return;
    }
    pinFails++;
    shake($(".vm-pin__dots", vmLock));
    err.textContent = pinFails >= 3 ? "Code erroné. Aaron l’a choisi pour ne pas l’oublier : une heure qui l’obsède." : "Code erroné.";
    setTimeout(() => {
      pinBuf = "";
      pinPaint();
    }, 380);
  }
  $(".vm-pin__pad", vmLock).addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-k]");
    if (b) pinKey(b.dataset.k);
  });
  ecoutes.addEventListener("keydown", (ev) => {
    if (vmLock.hidden) return;
    if (/^\d$/.test(ev.key)) pinKey(ev.key);
    else if (ev.key === "Backspace") pinKey("⌫");
  });
  ecoutes.addEventListener("os:open", () => {
    if (!vmLock.hidden) setTimeout(() => $("[data-k='1']", vmLock).focus({ preventScroll: true }), 80);
  });

  /* =================================================================
     3. TÉLÉPHONIE — réquisitions opérateurs
     ================================================================= */
  const tel = OS.makeWindow({
    id: "telephonie",
    title: "Téléphonie · réquisitions",
    ico: "phone",
    size: "xl",
    net: true,
    cls: "tl-content",
    html: `<aside class="tl-list" aria-label="Réquisitions"><p class="fx-h">Consulter une réquisition</p>
        <form class="tl-search" id="tl-search" autocomplete="off"><label class="visually-hidden" for="tl-q">Numéro de réquisition</label>
          <input id="tl-q" placeholder="R-AAAA-NNNN" spellcheck="false" autocapitalize="characters" /><button type="submit">Consulter</button></form>
        <p class="tl-msg" id="tl-msg" role="status"></p>
        <p class="fx-h">Consultées sur ce poste</p><ul id="tl-list"></ul>
        <p class="tl-note">Fadettes et bornage fournis par l’opérateur dans le cadre d’une procédure judiciaire.</p></aside>
      <section class="tl-view" id="tl-view"><div class="vm-idle">${ICONS.phone || ""}<p>Saisissez le numéro d’une réquisition : il figure dans la procédure ou la main courante.</p></div></section>`,
  });
  let telCur = null;
  const telSeen = store.get("telSeen", []);
  function renderTelList() {
    const seen = D.requisitions.filter((r) => telSeen.includes(r.id));
    if (!seen.length) {
      $("#tl-list", tel).innerHTML = '<li class="tl-empty">Aucune pour l’instant.</li>';
      return;
    }
    $("#tl-list", tel).innerHTML = seen
      .map((r) => `<li><button type="button" data-req="${r.id}" class="${telCur === r.id ? "is-on" : ""}"><strong class="in-mono">${r.id}</strong><small>${esc(r.line)} · ${esc(r.type)}</small></button></li>`)
      .join("");
    $$("[data-req]", tel).forEach((b) => b.addEventListener("click", () => showReq(b.dataset.req)));
  }
  $("#tl-search", tel).addEventListener("submit", (ev) => {
    ev.preventDefault();
    const q = $("#tl-q", tel).value;
    const digits = q.replace(/\D/g, "");
    const msg = $("#tl-msg", tel);
    const r = digits.length >= 8 && D.requisitions.find((x) => x.id.replace(/\D/g, "") === digits.slice(-8));
    if (!r) {
      msg.className = "tl-msg is-bad";
      msg.textContent = digits.length < 8 ? "Format attendu : R-AAAA-NNNN." : "Aucune réquisition à ce numéro dans les procédures de l’unité.";
      shake($("#tl-search", tel));
      return;
    }
    msg.className = "tl-msg";
    msg.textContent = "";
    $("#tl-q", tel).value = "";
    if (!telSeen.includes(r.id)) {
      telSeen.push(r.id);
      store.set("telSeen", telSeen);
      ENQ.log(`Réquisition <strong>${r.id}</strong> consultée`, "phone");
    }
    showReq(r.id);
  });
  function showReq(id) {
    telCur = id;
    tel.classList.add("is-reading");
    renderTelList();
    const r = D.requisitions.find((x) => x.id === id);
    const pts = r.rows.filter((x) => r.relays[x.r]);
    $("#tl-view", tel).innerHTML = `
      <button type="button" class="vm-back">‹ Réquisitions</button>
      <header class="tl-head">
        <p class="tl-head__id in-mono">${r.id}</p>
        <h3>${esc(r.line)}</h3>
        <p>${esc(r.type)}</p>
        <p class="tl-head__m">Motif : ${esc(r.motif)}</p>
      </header>
      <div class="tl-grid">
        <div class="tl-fadette"><p class="fx-h">Détail des communications (fadette)</p>
          <table class="in-table"><thead><tr><th>Date · heure</th><th>Événement</th><th>Correspondant</th><th>Relais</th><th>Durée</th></tr></thead><tbody>${r.rows
            .map((x) => `<tr><td class="in-mono">${x.d}</td><td>${esc(x.e)}</td><td>${esc(x.c)}</td><td>${r.relays[x.r] ? esc(r.relays[x.r].n) : "—"}</td><td class="in-mono">${x.dur}</td></tr>`)
            .join("")}</tbody></table></div>
        <div class="tl-map"><p class="fx-h">Bornage</p>
          <div class="tl-map__box">
            <img src="./assets/web/map.webp" alt="Carte de Golza" />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((x) => `${r.relays[x.r].x},${r.relays[x.r].y}`).join(" ")}" /></svg>
            ${Object.values(r.relays)
              .map((p) => {
                const times = pts.filter((x) => r.relays[x.r] === p).map((x) => x.d.split("· ")[1]);
                return `<span class="tl-relay" style="left:${p.x}%;top:${p.y}%"><i></i><b>${esc(p.n)}</b><small>${times.join(" · ")}</small></span>`;
              })
              .join("")}
          </div>
        </div>
      </div>`;
    $(".vm-back", tel).addEventListener("click", () => tel.classList.remove("is-reading"));
    if (r.clue) ENQ.discover(r.clue);
  }
  renderTelList();

  /* =================================================================
     4. VIDÉOSURVEILLANCE
     ================================================================= */
  const C = D.cctv;
  const cctv = OS.makeWindow({
    id: "cctv",
    title: "Vidéosurveillance",
    ico: "cctv",
    size: "xl",
    net: true,
    cls: "cv-content",
    html: `<div class="cv-tabs" role="tablist">
        <button type="button" role="tab" data-cv="live" aria-selected="true"><i class="cv-rec"></i>Direct</button>
        <button type="button" role="tab" data-cv="arch" aria-selected="false">${ICONS.lock || ""}Archives</button>
      </div>
      <div class="cv-pane" data-pane="live"><div class="cv-grid">${C.live
        .map(
          (c) => `<figure class="cv-cam"><img src="${c.img}" alt="" loading="lazy" /><i class="cv-noise"></i>
            <figcaption><span class="cv-cam__rec"><i class="cv-rec"></i>REC</span><span class="cv-cam__n">${esc(c.n)}</span><span class="cv-cam__t" data-live-clock></span></figcaption></figure>`
        )
        .join("")}</div></div>
      <div class="cv-pane" data-pane="arch" hidden></div>`,
  });
  const archPane = $('[data-pane="arch"]', cctv);
  $$("[data-cv]", cctv).forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-cv]", cctv).forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      $$(".cv-pane", cctv).forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.cv));
      if (b.dataset.cv === "arch") renderArch();
      else stopArch();
    })
  );
  // Horloge des caméras en direct
  setInterval(() => {
    if (cctv.classList.contains("hidden")) return;
    const d = new Date();
    const s = `${d.toLocaleDateString("fr-FR")} ${d.toLocaleTimeString("fr-FR")}`;
    $$("[data-live-clock]", cctv).forEach((el) => (el.textContent = s));
  }, 1000);

  let cam = "SJ01", vt = C.start, vplay = false, speed = 8, vraf = 0, vlast = 0;
  const caps = store.get("cvCaps", []);

  /* Projection d'une rue en perspective : caméra en hauteur (mât), point de fuite VP.
     X = décalage latéral (px à z = 1), h = hauteur au-dessus du sol, z = profondeur. */
  const VP = { x: 340, y: 118 }, CAM_H = 190;
  const px = (X, z) => (VP.x + X / z).toFixed(1);
  const py = (z, h = 0) => (VP.y + (CAM_H - h) / z).toFixed(1);
  const quad = (X1, X2, z1, z2, h1 = 0, h2 = 0) => `${px(X1, z1)},${py(z1, h1)} ${px(X2, z1)},${py(z1, h2)} ${px(X2, z2)},${py(z2, h2)} ${px(X1, z2)},${py(z2, h1)}`;
  const wallQ = (X, z1, z2, h) => `${px(X, z1)},${py(z1)} ${px(X, z1)},${py(z1, h)} ${px(X, z2)},${py(z2, h)} ${px(X, z2)},${py(z2)}`;

  function sceneSJ01() {
    const Z0 = 0.74, ZF = 40;
    // Marquage central en tirets (de plus en plus serrés vers le point de fuite)
    const dashes = [];
    for (let z = 0.8; z < 14; z *= 1.32) dashes.push(`<polygon points="${quad(-46, -38, z, z * 1.14)}"/>`);
    // Barreaux de la grille de l'orphelinat (mur de gauche)
    const bars = [];
    for (let z = 1.55; z < 9; z *= 1.06) bars.push(`<line x1="${px(-300, z)}" y1="${py(z, 20)}" x2="${px(-300, z)}" y2="${py(z, 128)}"/>`);
    // Lampadaires (trottoir de droite) et leur flaque de lumière
    const lamps = [1.6, 3.4, 7.5]
      .map(
        (z) => `<ellipse class="cv-pool" cx="${px(150, z)}" cy="${py(z)}" rx="${(150 / z).toFixed(1)}" ry="${(34 / z).toFixed(1)}"/>
        <line x1="${px(240, z)}" y1="${py(z)}" x2="${px(240, z)}" y2="${py(z, 250)}" stroke="#2c3138" stroke-width="${(7 / z).toFixed(1)}"/>
        <line x1="${px(240, z)}" y1="${py(z, 250)}" x2="${px(190, z)}" y2="${py(z, 254)}" stroke="#2c3138" stroke-width="${(5 / z).toFixed(1)}"/>
        <circle cx="${px(190, z)}" cy="${py(z, 248)}" r="${(46 / z).toFixed(1)}" fill="url(#lamp)" class="cv-lamp"/>`
      )
      .join("");
    // Façades de droite, quelques fenêtres allumées
    const facades = [];
    [[0.74, 2.2], [2.4, 4.6], [4.8, 9], [9.4, 40]].forEach(([a, b], i) => {
      facades.push(`<polygon points="${wallQ(330, a, b, 300)}" fill="${i % 2 ? "#15181d" : "#191c22"}" stroke="#23272e"/>`);
      [0.3, 0.7].forEach((f, j) => {
        const z1 = a + (b - a) * (f - 0.12), z2 = a + (b - a) * (f + 0.08);
        const lit = (i + j) % 3 === 1;
        facades.push(`<polygon points="${px(330, z1)},${py(z1, 200)} ${px(330, z1)},${py(z1, 250)} ${px(330, z2)},${py(z2, 250)} ${px(330, z2)},${py(z2, 200)}" fill="${lit ? "#6b6550" : "#0c0e11"}" opacity="${lit ? 0.75 : 1}"/>`);
      });
    });
    const plate = "GZ-417-AK".split("");
    return `<svg class="cv-scene cv-scene--ir" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="lamp"><stop offset="0" stop-color="#fff8e0" stop-opacity=".95"/><stop offset=".25" stop-color="#fff2c4" stop-opacity=".45"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/></radialGradient>
        <radialGradient id="pool"><stop offset="0" stop-color="#d9d2b4" stop-opacity=".28"/><stop offset="1" stop-color="#d9d2b4" stop-opacity="0"/></radialGradient>
        <radialGradient id="bloom"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".18" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a0c0f"/><stop offset=".45" stop-color="#1c2128"/><stop offset=".5" stop-color="#4a525c"/><stop offset=".56" stop-color="#1a1e24"/><stop offset="1" stop-color="#07080a"/></linearGradient>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6e9"/><stop offset="1" stop-color="#a9adb3"/></linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
        <filter id="mud" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
        <filter id="mblur" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur id="mblur-k" stdDeviation="0 0"/></filter>
      </defs>
      <rect width="640" height="360" fill="#07090b"/>
      <path d="M0 ${VP.y}V70l40-8v-20h26v30l40 6v-34h34v40l50-10v28h30v-46h20v54h46V${VP.y}z M440 ${VP.y}v-38h30v-22h40v30h44v-40h30v50h46v20z" fill="#0d1014"/>
      <polygon points="${quad(-260, 180, Z0, ZF)}" fill="#1b1e23"/>
      <polygon points="${quad(-300, -260, Z0, ZF, 0, 0)}" fill="#24272c"/>
      <polygon points="${quad(180, 330, Z0, ZF)}" fill="#25282d"/>
      <g fill="#8d9096" opacity=".55">${dashes.join("")}</g>
      <polygon points="${quad(-262, -258, Z0, ZF)}" fill="#3a3e44"/>
      <polygon points="${quad(178, 182, Z0, ZF)}" fill="#3a3e44"/>
      ${facades.join("")}
      <polygon points="${wallQ(-300, 1.55, ZF, 20)}" fill="#2a2d33"/>
      <polygon points="${wallQ(-300, Z0, 1.05, 140)}" fill="#22252a" stroke="#30343a"/>
      <polygon points="${wallQ(-300, 1.4, 1.55, 150)}" fill="#22252a" stroke="#30343a"/>
      <g stroke="#454950" stroke-width="1.4">${bars.join("")}<line x1="${px(-300, 1.55)}" y1="${py(1.55, 128)}" x2="${px(-300, 9)}" y2="${py(9, 128)}"/></g>
      <g id="parked" transform="translate(${px(120, 3.2)} ${py(3.2)}) scale(${(1 / 3.2).toFixed(3)})">
        <ellipse cx="0" cy="0" rx="100" ry="10" fill="#000" opacity=".6"/>
        <path d="M-92 -8v-50q0-14 14-16l20-34h116l20 34q14 2 14 16v50z" fill="#121418"/>
        <path d="M-50 -104h100l16 28h-132z" fill="#22272e"/>
        <rect x="-88" y="-58" width="22" height="9" fill="#5a1215"/><rect x="66" y="-58" width="22" height="9" fill="#5a1215"/>
      </g>
      ${lamps}
      <g id="van-rear" opacity="0">
        <ellipse cx="0" cy="2" rx="112" ry="13" fill="#000" opacity=".7"/>
        <rect x="-86" y="-26" width="28" height="28" rx="5" fill="#050506"/><rect x="58" y="-26" width="28" height="28" rx="5" fill="#050506"/>
        <path d="M-98 -196h196v176q0 8-8 8h-180q-8 0-8-8z" fill="url(#body)"/>
        <path d="M-98 -196h196v10h-196z" fill="#f1f2f4"/>
        <path d="M-1 -186v160" stroke="#7d8187" stroke-width="2"/>
        <rect x="-84" y="-176" width="74" height="46" rx="4" fill="#15181d"/><rect x="10" y="-176" width="74" height="46" rx="4" fill="#15181d"/>
        <rect x="-96" y="-120" width="12" height="36" rx="2" fill="#3a2b2b"/><rect x="84" y="-120" width="12" height="36" rx="2" fill="#3a2b2b"/>
        <rect x="-102" y="-40" width="204" height="18" rx="4" fill="#34373c"/>
        <g transform="translate(-39 -64)">
          <rect width="78" height="18" rx="2" fill="#f5f5f2" stroke="#1d1f22"/>
          <rect width="9" height="18" rx="1.5" fill="#24408e"/>
          ${plate.map((c, i) => `<text x="${12.6 + i * 7.15}" y="13.6" class="cv-plate-ch">${c}</text>`).join("")}
          <ellipse cx="${12.6 + 4 * 7.15 + 3.4}" cy="9.6" rx="4.6" ry="7.2" fill="#3b3226" filter="url(#mud)"/>
          <ellipse cx="${12.6 + 7 * 7.15 + 3.2}" cy="9" rx="4.4" ry="7.4" fill="#3b3226" filter="url(#mud)"/>
        </g>
      </g>
      <g id="van" opacity="0">
        <polygon class="cv-beam" points="-82,-70 82,-70 260,120 -260,120" fill="url(#beam)"/>
        <ellipse cx="0" cy="2" rx="118" ry="14" fill="#000" opacity=".7"/>
        <g id="van-body" filter="url(#mblur)">
          <rect x="-90" y="-28" width="30" height="30" rx="5" fill="#050506"/><rect x="60" y="-28" width="30" height="30" rx="5" fill="#050506"/>
          <path d="M-100 -112h200v84q0 10-10 10h-180q-10 0-10-10z" fill="url(#body)"/>
          <path d="M-92 -112 L-80 -182 Q-77 -198 -60 -198 H60 Q77 -198 80 -182 L92 -112 Z" fill="#d6d9dd"/>
          <path d="M-64 -198 H64 Q74 -198 76 -190 H-76 Q-74 -198 -64 -198Z" fill="#f1f2f4"/>
          <path d="M-74 -178 H74 L86 -118 H-86 Z" fill="url(#glass)"/>
          <path d="M-74 -178 L-86 -118" stroke="#0b0d10" stroke-width="3"/><path d="M74 -178 L86 -118" stroke="#0b0d10" stroke-width="3"/>
          <rect x="-118" y="-132" width="16" height="24" rx="3" fill="#2a2d32"/><rect x="102" y="-132" width="16" height="24" rx="3" fill="#2a2d32"/>
          <rect x="-54" y="-82" width="108" height="26" rx="4" fill="#1a1c20"/>
          <g stroke="#2e3238" stroke-width="2"><line x1="-50" y1="-75" x2="50" y2="-75"/><line x1="-50" y1="-69" x2="50" y2="-69"/><line x1="-50" y1="-63" x2="50" y2="-63"/></g>
          <path d="M-94 -88h34l6 22h-40z" fill="#f4f4f0"/><path d="M94 -88h-34l-6 22h40z" fill="#f4f4f0"/>
          <rect x="-104" y="-44" width="208" height="22" rx="5" fill="#34373c"/>
          <g id="van-plate" transform="translate(-39 -51)">
            <rect width="78" height="18" rx="2" fill="#f5f5f2" stroke="#1d1f22" stroke-width="1"/>
            <rect width="9" height="18" rx="1.5" fill="#24408e"/>
            ${plate.map((c, i) => `<text x="${12.6 + i * 7.15}" y="13.6" class="cv-plate-ch">${c}</text>`).join("")}
            <ellipse cx="${12.6 + 4 * 7.15 + 3.4}" cy="9.6" rx="4.6" ry="7.2" fill="#3b3226" filter="url(#mud)"/>
            <ellipse cx="${12.6 + 7 * 7.15 + 3.2}" cy="9" rx="4.4" ry="7.4" fill="#3b3226" filter="url(#mud)"/>
            <path d="M14 15q10 3 22 0q12-3 30 1" stroke="#5a4c38" stroke-width="2" fill="none" opacity=".6" filter="url(#mud)"/>
          </g>
        </g>
        <circle class="cv-bloom" cx="-76" cy="-77" r="52" fill="url(#bloom)"/>
        <circle class="cv-bloom" cx="76" cy="-77" r="52" fill="url(#bloom)"/>
        <rect class="cv-streak" x="-320" y="-79" width="640" height="4" rx="2" fill="#fff" filter="url(#soft)"/>
      </g>
    </svg>`;
  }

  function sceneSJ02() {
    const win = (x, y, w, h, id) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0d1014" stroke="#2c3038"/>${id ? `<rect class="cv-fire-win" id="${id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#fireWin)" opacity="0"/>` : ""}`;
    return `<svg class="cv-scene cv-scene--cam2" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb24a" stop-opacity=".9"/><stop offset=".5" stop-color="#ff7a1a" stop-opacity=".35"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
        <linearGradient id="fireWin" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#ff9a2e"/><stop offset="1" stop-color="#b8320a"/></linearGradient>
        <radialGradient id="puff"><stop offset="0" stop-color="#6b6f76" stop-opacity=".75"/><stop offset=".6" stop-color="#3d4046" stop-opacity=".45"/><stop offset="1" stop-color="#2a2c30" stop-opacity="0"/></radialGradient>
        <filter id="flame" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence id="flame-t" type="fractalNoise" baseFrequency=".06 .12" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
      </defs>
      <rect width="640" height="360" fill="#090b0e"/>
      <path d="M0 140h640" stroke="#111419" stroke-width="2"/>
      <path d="M60 330V120l120-70 120 70v210z" fill="#171a1f" stroke="#262a31"/>
      <path d="M300 330V150h280v180z" fill="#14171b" stroke="#22262c"/>
      <path d="M180 50v-30M170 30h20" stroke="#2a2e35" stroke-width="5"/>
      <path d="M145 300v-90a35 35 0 0170 0v90z" fill="#0d1014" stroke="#2c3038"/>
      <g id="chapel-win" class="cv-fire-win" opacity="0" filter="url(#flame)">
        <path d="M145 300v-90a35 35 0 0170 0v90z" fill="url(#fireWin)"/>
        <path d="M180 175v125M145 240h70" stroke="#3a1408" stroke-width="3"/>
      </g>
      ${win(330, 180, 40, 50)}${win(400, 180, 40, 50)}${win(470, 180, 40, 50)}${win(540, 180, 30, 50)}
      ${win(330, 255, 40, 50)}${win(400, 255, 40, 50)}${win(470, 255, 40, 50, "w2")}
      <circle id="fire-glow" cx="180" cy="250" r="140" fill="url(#glow)" opacity="0"/>
      <path id="fire-ground" d="M40 330h300l40 30H0z" fill="#ff8a2a" opacity="0"/>
      <g id="smoke"></g>
      <g id="embers" fill="#ffc46b"></g>
      <rect y="330" width="640" height="30" fill="#121418"/>
      <text id="cv-flash" x="320" y="190" text-anchor="middle" font-family="Special Elite, monospace" font-size="52" fill="#fff" opacity="0">${esc(D.intrusions.camFlash)}</text>
    </svg>`;
  }

  // Trajectoire du fourgon (CAM-SJ-01) : il arrive du fond, ralentit et marque l'arrêt
  // devant la grille, puis tourne vers l'entrée et sort du champ par la gauche.
  function vanState(t) {
    const k = (t - C.vanFrom) / (C.vanTo - C.vanFrom);
    if (k < 0 || k > 1) return null;
    let z, X = -120, turn = 0, speed;
    if (k < 0.5) {
      const u = k / 0.5;
      z = 11 - 9.6 * (1 - (1 - u) * (1 - u));
      speed = 1 - u;
    } else if (k < 0.78) {
      z = 1.4 - ((k - 0.5) / 0.28) * 0.22;
      speed = 0.04;
    } else {
      turn = (k - 0.78) / 0.22;
      z = 1.18 - turn * 0.3;
      X = -120 - turn * turn * 520;
      speed = 0.35 + turn * 0.4;
    }
    return { s: 1 / z, x: VP.x + X / z, y: VP.y + CAM_H / z, turn, speed };
  }
  // Départ du fourgon (CAM-SJ-01, 02:03:40 → 02:04:30) : il ressort de l'enceinte
  // par la gauche, feux éteints, puis s'éloigne dans la voie de droite.
  const OUT_FROM = 2 * 3600 + 3 * 60 + 40, OUT_TO = 2 * 3600 + 4 * 60 + 30;
  function vanOutState(t) {
    const k = (t - OUT_FROM) / (OUT_TO - OUT_FROM);
    if (k < 0 || k > 1) return null;
    let z, X, turn = 0;
    if (k < 0.22) {
      turn = 1 - k / 0.22;
      z = 0.98 + (k / 0.22) * 0.12;
      X = 60 - turn * turn * 480;
    } else {
      const u = (k - 0.22) / 0.78;
      z = 1.1 + u * u * 11;
      X = 60;
    }
    return { s: 1 / z, x: VP.x + X / z, y: VP.y + CAM_H / z, turn, speed: k < 0.22 ? 0.4 : 0.5 + (k - 0.22) };
  }

  // Fumée et braises (CAM-SJ-02) : particules déterministes, rejouables à l'identique
  const rnd = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  function fireParticles(vt) {
    const age = vt - C.fireAt;
    const smoke = $("#smoke", archPane), embers = $("#embers", archPane);
    if (!smoke) return;
    if (age < 0) {
      smoke.innerHTML = embers.innerHTML = "";
      return;
    }
    const n = Math.min(18, 2 + Math.floor(age / 14));
    let sm = "";
    for (let i = 0; i < n; i++) {
      const life = 90, p = ((age + i * (life / n)) % life) / life;
      const x = 180 + (rnd(i) - 0.5) * 40 + p * 120 + Math.sin(p * 6 + i) * 14;
      const y = 200 - p * 260;
      const r = 26 + p * 110;
      sm += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#puff)" opacity="${((1 - p) * Math.min(1, age / 60)).toFixed(2)}"/>`;
    }
    smoke.innerHTML = sm;
    let em = "";
    const ne = age < 30 ? 0 : Math.min(26, Math.floor((age - 30) / 8));
    for (let i = 0; i < ne; i++) {
      const life = 12 + rnd(i + 9) * 10, p = ((age + rnd(i) * life) % life) / life;
      const x = 170 + (rnd(i + 3) - 0.5) * 70 + p * (40 + rnd(i + 5) * 60);
      const y = 230 - p * (150 + rnd(i + 7) * 90);
      em += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 - p).toFixed(2)}" opacity="${(1 - p).toFixed(2)}"/>`;
    }
    embers.innerHTML = em;
  }

  function renderArch() {
    if (!ENQ.unlocked("cctv-archives")) {
      archPane.innerHTML = `<div class="cv-locked">${ICONS.lock || ""}
          <p class="cv-locked__t">Archives sous scellé judiciaire</p>
          <p>La consultation des enregistrements archivés n’est possible que sur réquisition motivée.</p>
          <p class="in-muted">Aucune réquisition en cours pour ce poste.</p></div>`;
      return;
    }
    ENQ.intrusion("archive");
    archPane.innerHTML = `<div class="cv-arch">
        <div class="cv-arch__bar">
          <p class="cv-arch__t">Parvis de l’orphelinat Saint-Joseph · ${C.archiveDate}</p>
          <div class="cv-camsel" role="tablist">
            <button type="button" data-cam="SJ01" aria-selected="${cam === "SJ01"}">CAM-SJ-01 · Grille</button>
            <button type="button" data-cam="SJ02" aria-selected="${cam === "SJ02"}">CAM-SJ-02 · Chapelle</button>
          </div>
        </div>
        <div class="cv-screen" id="cv-screen">
          <div id="cv-scene-host"></div><i class="cv-noise"></i><i class="cv-scan"></i><i class="cv-vignette"></i>
          <span class="cv-osd cv-osd--tl" id="cv-osd-t"></span>
          <span class="cv-osd cv-osd--bl" id="cv-osd-n"></span>
          <span class="cv-osd cv-osd--tr"><i class="cv-rec"></i>ARCHIVE · 6 IPS</span>
          <span class="cv-osd cv-osd--br" id="cv-osd-f"></span>
          <span class="cv-flashcap" id="cv-flashcap"></span>
        </div>
        <div class="cv-ctrl">
          <button type="button" class="vm-play" id="cv-play" aria-label="Lecture">${ICONS.play || ""}</button>
          <div class="cv-steps">
            <button type="button" data-step="-10">−10 s</button><button type="button" data-step="-1">−1 s</button>
            <button type="button" data-step="1">+1 s</button><button type="button" data-step="10">+10 s</button>
          </div>
          <div class="cv-speed" role="group" aria-label="Vitesse">${[1, 8, 32].map((s) => `<button type="button" data-speed="${s}" aria-pressed="${s === speed}">×${s}</button>`).join("")}</div>
          <button type="button" class="cv-cap" id="cv-cap">${ICONS.photo || ""}Capturer</button>
        </div>
        <input type="range" class="cv-range" id="cv-range" min="${C.start}" max="${C.end}" step="1" value="${vt}" aria-label="Position dans l’enregistrement" />
        <div class="cv-range__lbl"><span>${clock(C.start).slice(0, 5)}</span><span id="cv-range-now"></span><span>${clock(C.end).slice(0, 5)}</span></div>
        <p class="cv-msg" id="cv-msg" role="status"></p>
        <div class="cv-caps"><p class="fx-h">Captures versées au dossier</p><ul id="cv-caps"></ul></div>
      </div>`;
    setCam(cam);
    $$("[data-cam]", archPane).forEach((b) => b.addEventListener("click", () => setCam(b.dataset.cam)));
    $("#cv-play", archPane).addEventListener("click", () => (vplay ? stopArch() : playArch()));
    $$("[data-step]", archPane).forEach((b) => b.addEventListener("click", () => seek(vt + +b.dataset.step)));
    $$("[data-speed]", archPane).forEach((b) =>
      b.addEventListener("click", () => {
        speed = +b.dataset.speed;
        $$("[data-speed]", archPane).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      })
    );
    $("#cv-range", archPane).addEventListener("input", (e) => seek(+e.target.value));
    $("#cv-cap", archPane).addEventListener("click", capture);
    renderCaps();
  }
  function setCam(id) {
    cam = id;
    $$("[data-cam]", archPane).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cam === id)));
    $("#cv-scene-host", archPane).innerHTML = id === "SJ01" ? sceneSJ01() : sceneSJ02();
    $("#cv-osd-n", archPane).textContent = id === "SJ01" ? "CAM-SJ-01 · GRILLE NORD · IR" : "CAM-SJ-02 · FAÇADE CHAPELLE";
    $("#cv-screen", archPane).dataset.cam = id;
    frame();
  }
  function seek(t) {
    vt = Math.max(C.start, Math.min(C.end, t));
    frame();
  }
  function frame() {
    if (!$("#cv-screen", archPane)) return;
    $("#cv-osd-t", archPane).textContent = `${C.archiveDate}  ${clock(vt)}`;
    $("#cv-range", archPane).value = Math.floor(vt);
    $("#cv-range-now", archPane).textContent = clock(vt);
    $("#cv-osd-f", archPane).textContent = "IMG " + String(Math.floor((vt - C.start) * 6)).padStart(6, "0");
    if (cam === "SJ01") {
      const van = $("#van", archPane);
      const v = vanState(vt);
      if (!v) van.setAttribute("opacity", "0");
      else {
        // Léger tangage du châssis, écrasement horizontal quand il tourne
        const bob = Math.sin(vt * 9) * v.speed * 1.4;
        const sx = v.s * (1 - v.turn * 0.55);
        van.setAttribute("opacity", "1");
        van.setAttribute("transform", `translate(${v.x.toFixed(1)} ${(v.y + bob).toFixed(1)}) scale(${sx.toFixed(3)} ${v.s.toFixed(3)})`);
        $("#mblur-k", archPane).setAttribute("stdDeviation", `0 ${(v.speed * 3.2).toFixed(2)}`);
        const glare = Math.min(1, 0.35 + v.s * 0.7);
        $$(".cv-bloom", van).forEach((b) => b.setAttribute("opacity", glare.toFixed(2)));
        $(".cv-streak", van).setAttribute("opacity", (Math.max(0, v.s - 0.45) * 0.9).toFixed(2));
        $(".cv-beam", van).setAttribute("opacity", (0.4 + v.s * 0.4).toFixed(2));
      }
      const rear = $("#van-rear", archPane);
      const o = vanOutState(vt);
      if (!o) rear.setAttribute("opacity", "0");
      else {
        rear.setAttribute("opacity", "1");
        rear.setAttribute("transform", `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) scale(${(o.s * (1 - o.turn * 0.55)).toFixed(3)} ${o.s.toFixed(3)})`);
      }
      const fl = 0.92 + Math.sin(vt * 3.1) * 0.05 + (rnd(Math.floor(vt * 6)) < 0.04 ? -0.25 : 0);
      $$(".cv-lamp", archPane).forEach((l) => l.setAttribute("opacity", fl.toFixed(2)));
    } else {
      const f = Math.max(0, Math.min(1, (vt - C.fireAt) / 420));
      const flick = vt >= C.fireAt ? 0.85 + Math.sin(vt * 7.3) * 0.15 : 0;
      const first = vt >= C.fireAt ? Math.min(1, 0.18 + f * 1.6) * flick : 0;
      $("#chapel-win", archPane).setAttribute("opacity", first.toFixed(3));
      $("#fire-glow", archPane).setAttribute("opacity", (vt >= C.fireAt ? Math.min(0.95, 0.1 + f * 1.4) * flick : 0).toFixed(3));
      $("#w2", archPane)?.setAttribute("opacity", (Math.max(0, f - 0.45) * 1.6 * flick).toFixed(3));
      $("#fire-ground", archPane).setAttribute("opacity", (vt >= C.fireAt ? Math.min(0.35, f * 0.6) * flick : 0).toFixed(3));
      $("#flame-t", archPane)?.setAttribute("seed", String(Math.floor(vt * 6) % 50));
      fireParticles(vt);
      const flash = vt >= 2 * 3600 + 5 * 60 && vt < 2 * 3600 + 5 * 60 + 2;
      $("#cv-flash", archPane).setAttribute("opacity", flash ? "0.9" : "0");
    }
  }
  function playArch() {
    if (vt >= C.end) vt = C.start;
    vplay = true;
    const b = $("#cv-play", archPane);
    b.innerHTML = ICONS.pause || "";
    b.setAttribute("aria-label", "Pause");
    vlast = performance.now();
    let lastPaint = 0;
    const step = (now) => {
      vt = Math.min(C.end, vt + ((now - vlast) / 1000) * speed);
      vlast = now;
      if (now - lastPaint > 66 || vt >= C.end) {
        lastPaint = now;
        frame();
      }
      if (vt >= C.end) return stopArch();
      vraf = requestAnimationFrame(step);
    };
    vraf = requestAnimationFrame(step);
  }
  function stopArch() {
    vplay = false;
    cancelAnimationFrame(vraf);
    const b = $("#cv-play", archPane);
    if (b) {
      b.innerHTML = ICONS.play || "";
      b.setAttribute("aria-label", "Lecture");
    }
  }
  function cvSay(t, tone = "") {
    const m = $("#cv-msg", archPane);
    m.textContent = t;
    m.className = "cv-msg is-in " + tone;
  }
  function capture() {
    stopArch();
    const t = Math.floor(vt);
    const fl = $("#cv-flashcap", archPane);
    fl.classList.remove("is-on");
    void fl.offsetWidth;
    fl.classList.add("is-on");
    if (!caps.some((c) => c.cam === cam && c.t === t)) {
      caps.unshift({ cam, t });
      if (caps.length > 8) caps.pop();
      store.set("cvCaps", caps);
      renderCaps();
    }
    if (cam === "SJ01") {
      const v = vanState(t);
      if (v && v.turn < 0.15 && v.s >= 0.55 && v.s <= 0.95) {
        cvSay("Capture nette : fourgon clair arrêté devant la grille. Plaque avant « GZ-4?7-?K » : deux caractères masqués par de la boue.", "is-good");
        ENQ.discover("v-vehicule");
      } else if (v && v.s < 0.55) cvSay("Un véhicule approche, mais il est encore trop loin : la plaque n’est qu’une tache claire.");
      else if (v) cvSay("Le véhicule tourne vers l’entrée et sort du champ : plaque illisible.");
      else {
        const o = vanOutState(t);
        if (o && o.turn < 0.2 && o.s >= 0.5 && o.s <= 0.92) {
          cvSay("Capture nette : à 02:04, le même fourgon ressort de l’enceinte, feux éteints, et s’éloigne vers le sud.", "is-good");
          ENQ.discover("v-depart");
        } else if (o && o.s > 0.92) cvSay("Le véhicule sort tout juste de l’enceinte : image floue, en mouvement.");
        else if (o) cvSay("Un véhicule s’éloigne, déjà trop loin pour être identifié.");
        else cvSay("Rien d’exploitable sur cette image.");
      }
    } else {
      if (t >= C.fireAt && t < C.fireAt + 48) {
        cvSay(`Premier signe du feu derrière le vitrail de la chapelle : ${clock(t)}.`, "is-good");
        ENQ.discover("v-feu");
      } else if (t >= C.fireAt + 48) cvSay("Le feu est déjà installé sur cette image : remontez jusqu’au tout premier signe.");
      else cvSay("Rien d’anormal sur cette image.");
    }
  }
  function renderCaps() {
    const ul = $("#cv-caps", archPane);
    if (!ul) return;
    ul.innerHTML = caps.length
      ? caps.map((c) => `<li><button type="button" data-cap="${c.cam}|${c.t}"><span class="in-mono">${c.cam === "SJ01" ? "CAM-SJ-01" : "CAM-SJ-02"}</span><strong class="in-mono">${clock(c.t)}</strong></button></li>`).join("")
      : `<li class="in-muted">Aucune capture.</li>`;
    $$("[data-cap]", ul).forEach((b) =>
      b.addEventListener("click", () => {
        const [c, t] = b.dataset.cap.split("|");
        stopArch();
        if (c !== cam) setCam(c);
        seek(+t);
      })
    );
  }
  cctv.addEventListener("os:close", stopArch);
  ENQ.on(() => {
    const tab = $('[data-cv="arch"]', cctv);
    tab.innerHTML = (ENQ.unlocked("cctv-archives") ? "" : ICONS.lock || "") + "Archives";
    if (!archPane.hidden && !$("#cv-screen", archPane)) renderArch();
  });
  if (ENQ.unlocked("cctv-archives")) $('[data-cv="arch"]', cctv).textContent = "Archives";
})();
