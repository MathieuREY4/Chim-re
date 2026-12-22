/* =====================================================================
   GPD-OS — Fallen
   - Prologue : tant que la conversation avec Fallen n'est pas lue en entier,
     les applications d'enquête restent verrouillées.
   - Intrusions : prises de contrôle de l'écran, icônes brouillées, image
     corrompue, terminal possédé, fausses notifications, intrusions d'ambiance.
   - Relances de Fallen dans le chat chiffré au fil de l'enquête.
   - Piratage du poste, à contrer avec la suite de sécurité Sentinelle.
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
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const body = document.body;
  const chat = () => window.FallenChat;
  const chatDone = () => !!chat()?.done();
  const inSession = () => body.classList.contains("is-session") && !$("#desktop")?.classList.contains("hidden");
  let H = D.hack;

  // Applications d'enquête (verrouillées pendant le prologue et le piratage)
  const GATED = ["reports", "photos", "database", "forensic-analyser", "map", "orphelinat", "terminal", "board", "intranet", "cctv", "ecoutes", "telephonie"];

  // File d'effets : les intrusions s'enchaînent sans se chevaucher
  let chain = Promise.resolve();
  const queue = (fn) => (chain = chain.then(() => waitSession()).then(fn).catch(() => {}));
  async function waitSession() {
    while (!inSession() || document.hidden) await wait(1000);
  }
  const say = (id) => (chat()?.has(id) ? Promise.resolve() : chat()?.push(id));

  /* =================================================================
     1. PROLOGUE : lire le chat de Fallen en premier
     ================================================================= */
  function addGate(win, cls, html, onBtn) {
    const g = document.createElement("div");
    g.className = cls;
    g.innerHTML = html;
    g.querySelector("button")?.addEventListener("click", (e) => {
      e.stopPropagation();
      onBtn();
    });
    win.querySelector(".window-header").after(g);
    window.paintIcons?.(g);
    return g;
  }
  const storyHTML = `<div class="story-gate__card">
      <span class="story-gate__ico">${ICONS.chat || ""}</span>
      <p class="story-gate__t">Quelqu’un vous attend</p>
      <p class="story-gate__s" data-gate-text></p>
      <button type="button" class="story-gate__btn" data-gate-btn></button>
    </div>`;
  function gateWindow(id) {
    const win = document.getElementById(id + "-window");
    if (!win || win.querySelector(".story-gate")) return;
    addGate(win, "story-gate", storyHTML, () => {
      if (body.classList.contains("is-offline")) OS.openFly?.("net");
      else chat()?.open();
    });
    addGate(
      win,
      "hack-gate",
      `<div class="story-gate__card">
        <span class="story-gate__ico story-gate__ico--red">${ICONS.shield || ""}</span>
        <p class="story-gate__t">Poste compromis</p>
        <p class="story-gate__s">Une intrusion est en cours. Sentinelle a suspendu l’accès aux données de l’enquête. Neutralisez la menace.</p>
        <button type="button" class="story-gate__btn story-gate__btn--red">Ouvrir Sentinelle</button>
      </div>`,
      () => OS.open("sentinelle")
    );
  }
  GATED.forEach(gateWindow);
  ENQ.gate = (id) => {
    gateWindow(id);
    paintGates();
  };
  function paintGates() {
    const offline = body.classList.contains("is-offline");
    body.classList.toggle("is-prelude", !chatDone());
    $$("[data-gate-text]").forEach(
      (p) =>
        (p.textContent = offline
          ? "Avant toute chose : rétablissez le réseau du poste. Un message chiffré vous attend dans le chat sécurisé ; lisez-le en entier, l’enquête commence là."
          : "Un contact anonyme vous a écrit sur le chat sécurisé. Lisez toute la conversation avant d’ouvrir les pièces de l’enquête.")
    );
    $$("[data-gate-btn]").forEach((b) => (b.textContent = offline ? "Ouvrir les paramètres Wi-Fi" : "Ouvrir le chat sécurisé"));
  }
  paintGates();
  document.addEventListener("os:online", () => {
    paintGates();
    // Le chat clignote : c'est la première chose à lire
    if (!chatDone()) setTimeout(() => OS.toast("Messagerie chiffrée", "1 conversation non lue · ANONYME", "chat", () => chat()?.open()), 1600);
  });
  document.addEventListener("chat:fallen-done", () => {
    paintGates();
    ENQ.log("Conversation avec <strong>Fallen</strong> lue en entier : l’enquête commence", "chat");
    ENQ.emit?.();
    queue(async () => {
      await wait(1800);
      await takeover(D.takeovers.start, { sub: "Les applications d’enquête sont déverrouillées." });
    });
  });

  /* =================================================================
     2. BIBLIOTHÈQUE D'INTRUSIONS
     ================================================================= */
  const glitch = (ms) => ENQ.glitch?.(ms);

  // Prise de contrôle plein écran : texte tapé lettre par lettre
  function takeover(text, { sub = "", ms = 3200, tone = "" } = {}) {
    return new Promise((resolve) => {
      const o = document.createElement("div");
      o.className = "takeover " + tone;
      o.setAttribute("role", "alert");
      o.innerHTML = `<i class="takeover__noise"></i><p class="takeover__t"></p>${sub ? `<p class="takeover__s">${esc(sub)}</p>` : ""}<span class="takeover__f">— F.</span>`;
      body.appendChild(o);
      glitch(900);
      body.classList.add("is-shake-hard");
      setTimeout(() => body.classList.remove("is-shake-hard"), 700);
      const t = $(".takeover__t", o);
      let i = 0;
      const type = setInterval(() => {
        t.textContent = text.slice(0, ++i);
        if (i >= text.length) clearInterval(type);
      }, 55);
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        clearInterval(type);
        o.classList.add("is-out");
        setTimeout(() => {
          o.remove();
          resolve();
        }, 500);
      };
      setTimeout(end, ms + text.length * 55);
      setTimeout(() => o.addEventListener("click", end), 900);
    });
  }

  // Icônes du bureau brouillées
  const GLYPHS = "█▓▒░#@%&$¤§01ΞΨ";
  function scrambleLabels(ms = 3600) {
    const labels = $$(".desktop-icons .icon__label");
    const orig = labels.map((l) => l.textContent);
    body.classList.add("is-scrambled");
    const iv = setInterval(() => {
      labels.forEach((l, i) => {
        const o = orig[i];
        l.textContent = Math.random() < 0.15 ? "FALLEN" : [...o].map((c) => (c === " " || Math.random() < 0.35 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      });
    }, 90);
    glitch(700);
    return wait(ms).then(() => {
      clearInterval(iv);
      labels.forEach((l, i) => (l.textContent = orig[i]));
      body.classList.remove("is-scrambled");
    });
  }

  // Image corrompue : l'écran se déchire sur un visage de rue et un message
  function corrupt(text = "F.", ms = 2600) {
    const o = document.createElement("div");
    o.className = "fx-corrupt";
    o.setAttribute("aria-hidden", "true");
    o.innerHTML = `${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}<b>${esc(text)}</b>`;
    body.appendChild(o);
    glitch(1200);
    return wait(ms).then(() => {
      o.classList.add("is-out");
      return wait(400).then(() => o.remove());
    });
  }

  // Le terminal s'ouvre tout seul et Fallen y écrit
  async function possessTerminal(lines = D.possess) {
    const out = $("#terminal-output");
    const input = $("#terminal-input");
    if (!out) return;
    OS.open("terminal");
    await wait(500);
    if (input) input.disabled = true;
    const win = $("#terminal-window");
    win?.classList.add("is-possessed");
    for (const line of lines) {
      const p = document.createElement("p");
      p.className = "term-possess";
      out.appendChild(p);
      for (let i = 1; i <= line.length; i++) {
        p.textContent = line.slice(0, i);
        out.scrollTop = out.scrollHeight;
        await wait(38);
      }
      await wait(500);
    }
    await wait(700);
    win?.classList.remove("is-possessed");
    if (input) input.disabled = false;
  }

  // Rafale de fausses notifications
  async function fakeNotifs(lines) {
    for (const l of lines) {
      OS.toast("■■■■■■", l, "eye");
      await wait(650);
    }
  }

  // Bref négatif de l'écran
  function invert() {
    body.classList.add("is-invert");
    glitch(400);
    return wait(260).then(() => body.classList.remove("is-invert"));
  }

  // Les fenêtres ouvertes tremblent et se dédoublent
  function tearWindows() {
    const wins = $$(".window:not(.hidden)");
    wins.forEach((w) => w.classList.add("is-tear"));
    glitch(800);
    return wait(900).then(() => wins.forEach((w) => w.classList.remove("is-tear")));
  }

  /* ---------- Son ---------- */
  let fxAudio = null;
  function fxCtx() {
    if (OS.muted?.()) return null;
    try {
      if (!fxAudio) fxAudio = new (window.AudioContext || window.webkitAudioContext)();
      if (fxAudio.state === "suspended") fxAudio.resume();
      return fxAudio;
    } catch (_) {
      return null;
    }
  }
  function tone(f, dur = 0.2, gain = 0.1, type = "sine", delay = 0) {
    const ctx = fxCtx();
    if (!ctx) return;
    const at = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  function overlay(cls, html = "") {
    const o = document.createElement("div");
    o.className = cls;
    o.setAttribute("aria-hidden", "true");
    o.innerHTML = html;
    body.appendChild(o);
    return o;
  }
  const fadeOut = (o, ms = 400) => {
    o.classList.add("is-out");
    return wait(ms).then(() => o.remove());
  };

  /* ---------- Fausse webcam : « vous » … et quelqu'un derrière ---------- */
  async function fakeWebcam() {
    OS.toast("Caméra activée", "Un processus inconnu utilise la caméra du poste.", "eye");
    await wait(900);
    const o = overlay(
      "fx-cam",
      `<div class="fx-cam__win">
        <p class="fx-cam__bar"><i></i>GPD-CAM0 · flux en direct <span>● REC</span></p>
        <div class="fx-cam__feed">
          <svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice">
            <rect width="320" height="240" fill="#0c0f0c"/>
            <rect x="0" y="0" width="320" height="240" fill="url(#fxcamv)"/>
            <defs><radialGradient id="fxcamv" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#2a332a"/><stop offset="1" stop-color="#050605"/></radialGradient></defs>
            <path class="fx-cam__door" d="M232 40h46v170h-46z" fill="#141a14" stroke="#1f281f"/>
            <g class="fx-cam__other"><ellipse cx="250" cy="96" rx="19" ry="24" fill="#050605"/><path d="M214 176q6-48 36-50q30 2 36 50z" fill="#050605"/><circle cx="244" cy="94" r="1.6" fill="#d9f2d9"/><circle cx="257" cy="94" r="1.6" fill="#d9f2d9"/></g>
            <g class="fx-cam__you"><ellipse cx="150" cy="128" rx="40" ry="50" fill="#1b221b"/><path d="M62 250q12-82 88-86q76 4 88 86z" fill="#1b221b"/></g>
          </svg>
          <p class="fx-cam__t"></p>
        </div>
      </div>`
    );
    const t = $(".fx-cam__t", o);
    await wait(2600);
    o.classList.add("is-other");
    tone(70, 1.4, 0.12, "sawtooth");
    await wait(1600);
    const msg = "VOUS ÊTES SEUL ?";
    for (let i = 1; i <= msg.length; i++) {
      t.textContent = msg.slice(0, i);
      await wait(70);
    }
    await wait(1800);
    glitch(700);
    await fadeOut(o);
  }

  /* ---------- Le bloc-notes s'écrit tout seul ---------- */
  async function notepadPossess(text) {
    const area = $("#notes-textarea");
    if (!area) return;
    OS.open("notes");
    await wait(600);
    const orig = area.value;
    area.readOnly = true;
    const win = $("#notes-window");
    win?.classList.add("is-possessed");
    const base = orig ? orig + "\n\n" : "";
    for (let i = 1; i <= text.length; i++) {
      area.value = base + text.slice(0, i);
      area.scrollTop = area.scrollHeight;
      await wait(text[i - 1] === "\n" ? 260 : 55);
    }
    await wait(2200);
    for (let i = text.length; i >= 0; i -= 2) {
      area.value = base + text.slice(0, i);
      await wait(12);
    }
    area.value = orig;
    area.readOnly = false;
    win?.classList.remove("is-possessed");
  }

  /* ---------- Faux plantage du système ---------- */
  async function bsod() {
    const o = overlay(
      "fx-bsod",
      `<div class="fx-bsod__in"><p class="fx-bsod__face">:(</p>
        <p>Votre poste a rencontré un problème et doit redémarrer. Nous collectons quelques informations relatives à l’erreur.</p>
        <p class="fx-bsod__pct"><b>0</b> % effectué</p>
        <p class="fx-bsod__code">Code d’arrêt : <span>FALLEN_WAS_HERE</span><br>Élément défaillant : aaron.selina</p></div>`
    );
    tone(110, 0.5, 0.12, "square");
    const b = $(".fx-bsod__pct b", o);
    for (let p = 0; p <= 100; p += 4) {
      b.textContent = p;
      await wait(p > 80 ? 160 : 70);
    }
    $(".fx-bsod__in", o).innerHTML = '<p class="fx-bsod__face">:)</p><p>Je plaisante, Aaron.</p>';
    glitch(600);
    await wait(1600);
    await fadeOut(o, 300);
  }

  /* ---------- Faux redémarrage ---------- */
  async function fakeReboot(short = false) {
    const o = overlay("fx-boot", '<pre class="fx-boot__t"></pre>');
    const pre = $(".fx-boot__t", o);
    const lines = short
      ? ["GPD-OS · reprise d’urgence…", "[ !! ] Session distante ouverte sans autorisation", "[ !! ] Sentinelle : signature inconnue"]
      : ["GPD-OS 4.2.1 · redémarrage non planifié…", "[ OK ] Montage des volumes chiffrés", "[ OK ] Service Sentinelle", "[ !! ] fallen.sys chargé depuis un hôte non référencé", "[ OK ] Restauration de la session aaron.selina", "", "Bonsoir, Aaron."];
    await wait(500);
    for (const l of lines) {
      pre.textContent += l + "\n";
      tone(1400, 0.03, 0.03, "square");
      await wait(short ? 420 : 520);
    }
    await wait(900);
    await fadeOut(o, 500);
  }

  /* ---------- Le curseur bouge tout seul ---------- */
  async function cursorHijack(target = "orphelinat") {
    const icon = $(`.desktop-icons .icon[data-window="${target}"]`);
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!icon || !fine || !$("#desktop") || $("#desktop").classList.contains("hidden")) {
      await tearWindows();
      OS.open(target);
      return;
    }
    const r = icon.getBoundingClientRect();
    const c = document.createElement("div");
    c.className = "ghost-cursor";
    c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>';
    body.appendChild(c);
    const tx = r.left + r.width / 2, ty = r.top + r.height / 3;
    const a = c.animate(
      [
        { transform: `translate(${innerWidth * 0.6}px, ${innerHeight * 0.55}px)` },
        { transform: `translate(${tx + 40}px, ${ty + 30}px)`, offset: 0.7 },
        { transform: `translate(${tx}px, ${ty}px)` },
      ],
      { duration: 2200, easing: "ease-in-out", fill: "forwards" }
    );
    await a.finished.catch(() => {});
    icon.classList.add("is-ghost-click");
    tone(900, 0.05, 0.05, "square");
    await wait(220);
    tone(900, 0.05, 0.05, "square");
    OS.open(target);
    await wait(500);
    icon.classList.remove("is-ghost-click");
    const b = c.animate([{ transform: `translate(${tx}px, ${ty}px)`, opacity: 1 }, { transform: `translate(${tx + 220}px, ${ty + 160}px)`, opacity: 0 }], { duration: 1200, easing: "ease-in", fill: "forwards" });
    await b.finished.catch(() => {});
    c.remove();
  }

  /* ---------- Les icônes du bureau se rassemblent ---------- */
  async function iconSwarm() {
    const icons = $$(".desktop-icons .icon").filter((i) => i.offsetParent);
    if (!icons.length) return;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const R = Math.min(innerWidth, innerHeight) * 0.3;
    body.classList.add("is-swarm");
    icons.forEach((ic, i) => {
      const r = ic.getBoundingClientRect();
      const a = (i / icons.length) * Math.PI * 2 - Math.PI / 2;
      ic.style.transition = "transform 1.4s cubic-bezier(.6,0,.2,1)";
      ic.style.transform = `translate(${cx + Math.cos(a) * R - (r.left + r.width / 2)}px, ${cy + Math.sin(a) * R - (r.top + r.height / 2)}px) rotate(${a + Math.PI / 2}rad)`;
    });
    tone(55, 2.6, 0.14, "sawtooth");
    await wait(2600);
    glitch(500);
    icons.forEach((ic) => (ic.style.transform = ""));
    await wait(1500);
    icons.forEach((ic) => (ic.style.transition = ""));
    body.classList.remove("is-swarm");
  }

  /* ---------- Battements de cœur ---------- */
  async function heartbeat(ms = 7000) {
    const o = overlay("fx-heart");
    const t0 = Date.now();
    let i = 0;
    while (Date.now() - t0 < ms) {
      const beat = Math.max(520, 900 - i * 40);
      o.classList.remove("is-beat");
      void o.offsetWidth;
      o.classList.add("is-beat");
      tone(58, 0.18, 0.35);
      tone(52, 0.2, 0.25, "sine", 0.18);
      i++;
      await wait(beat);
    }
    await fadeOut(o);
  }

  /* ---------- Compte à rebours ---------- */
  async function countdown(from = 10) {
    const o = overlay("fx-countdown", '<p class="fx-countdown__k">Effacement du poste dans</p><p class="fx-countdown__n"></p>');
    const n = $(".fx-countdown__n", o);
    for (let i = from; i >= 0; i--) {
      n.textContent = "00:" + String(i).padStart(2, "0");
      tone(i ? 1000 : 300, 0.06, 0.06, "square");
      await wait(1000);
    }
    o.classList.add("is-black");
    $(".fx-countdown__k", o).textContent = "";
    n.textContent = "PAS ENCORE.";
    glitch(800);
    await wait(1800);
    await fadeOut(o);
  }

  /* ---------- Un œil suit le pointeur ---------- */
  async function eyeWatch(ms = 6000) {
    const o = overlay(
      "fx-eye",
      `<svg viewBox="0 0 200 100"><path class="fx-eye__lid" d="M10 50Q100-10 190 50Q100 110 10 50z"/><g class="fx-eye__ball"><circle cx="100" cy="50" r="26" class="fx-eye__iris"/><circle cx="100" cy="50" r="11" class="fx-eye__pupil"/></g></svg>`
    );
    const ball = $(".fx-eye__ball", o);
    const move = (x, y) => {
      const dx = (x / innerWidth - 0.5) * 44, dy = (y / innerHeight - 0.5) * 18;
      ball.setAttribute("transform", `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    };
    const onMove = (e) => {
      const p = e.touches ? e.touches[0] : e;
      move(p.clientX, p.clientY);
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("touchmove", onMove, { passive: true });
    let k = 0;
    const drift = setInterval(() => !matchMedia("(pointer: fine)").matches && move(innerWidth * (0.5 + Math.sin(k++ / 6) * 0.4), innerHeight * 0.5), 120);
    tone(40, ms / 1000, 0.08);
    await wait(ms);
    clearInterval(drift);
    removeEventListener("pointermove", onMove);
    removeEventListener("touchmove", onMove);
    o.classList.add("is-blink");
    await wait(500);
    await fadeOut(o);
  }

  /* ---------- Faux écran de verrouillage : session ouverte par Fallen ---------- */
  async function fakeLock() {
    const o = overlay(
      "fx-lock",
      `<p class="fx-lock__clock">${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
       <div class="fx-lock__card"><span class="fx-lock__av"><svg viewBox="0 0 64 64"><circle cx="32" cy="24" r="12"/><path d="M8 62q2-22 24-24q22 2 24 24z"/></svg></span>
       <p class="fx-lock__u">FALLEN</p><p class="fx-lock__r">Session ouverte à distance</p>
       <p class="fx-lock__pw"></p><p class="fx-lock__m"></p></div>`
    );
    tone(80, 1, 0.1, "sawtooth");
    const pw = $(".fx-lock__pw", o);
    await wait(1200);
    for (let i = 0; i < 9; i++) {
      pw.textContent += "•";
      tone(1200, 0.03, 0.03, "square");
      await wait(140);
    }
    await wait(500);
    $(".fx-lock__m", o).textContent = "Bonne nuit, Aaron.";
    await wait(2400);
    glitch(900);
    await fadeOut(o, 500);
  }

  /* ---------- Messages venus de contacts qui n'écrivent pas ---------- */
  const GHOSTS = [
    ["Kylia Selina", "Aaron, ce n’est pas moi qui t’écris."],
    ["Earl", "Ne réponds pas à mes messages. Ce n’est plus mon compte."],
    ["Accueil du commissariat", "Quelqu’un vous demande à l’accueil. Il dit que vous le connaissez."],
    ["Dr. Emilie Dubois", "La morgue a reçu un corps sans nom. Il porte votre badge."],
  ];
  let ghostI = 0;
  function ghostMessage() {
    const [from, text] = GHOSTS[ghostI++ % GHOSTS.length];
    OS.toast(from, text, "chat");
    tone(520, 0.12, 0.06);
    return wait(600);
  }

  /* ---------- Le texte des fenêtres est envahi ---------- */
  async function textFlood(text = "AIDEZ-NOUS ") {
    const wins = $$(".window:not(.hidden)");
    const ovs = wins.map((w) => {
      const f = document.createElement("div");
      f.className = "fx-flood";
      f.textContent = text.repeat(400);
      w.appendChild(f);
      return f;
    });
    glitch(900);
    tone(90, 1.2, 0.12, "sawtooth");
    await wait(1500);
    ovs.forEach((f) => f.remove());
  }

  /* ---------- Fallen dépose des fichiers sur le bureau ---------- */
  const fileWin = OS.makeWindow({ id: "ffile", title: "Fichier", ico: "file-txt", size: "xs", cls: "readme-content", html: '<pre class="readme-text" id="ffile-text"></pre>' });
  const dropped = store.get("fallenDropped", []);
  function placeFile(key, animate) {
    const F = D.fallenFiles?.[key];
    const host = $(".desktop-icons");
    if (!F || !host || $(`#ffile-${key}`)) return;
    const b = document.createElement("button");
    b.type = "button";
    b.id = `ffile-${key}`;
    b.className = "icon icon--file icon--fallen" + (animate ? " is-new" : "");
    b.setAttribute("role", "listitem");
    b.dataset.ico = "file-txt";
    b.innerHTML = `<span class="app-ico"></span><span class="icon__label">${esc(F.name)}</span>`;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      $(".window-name", fileWin).textContent = F.name;
      $("#ffile-text", fileWin).textContent = F.text;
      OS.open("ffile");
    });
    host.appendChild(b);
    window.paintIcons?.(host);
  }
  function dropFile(key) {
    if (!dropped.includes(key)) {
      dropped.push(key);
      store.set("fallenDropped", dropped);
    }
    placeFile(key, true);
    tone(300, 0.2, 0.06);
    return wait(400);
  }
  dropped.forEach((k) => placeFile(k, false));

  ENQ.fx = { takeover, scrambleLabels, corrupt, possessTerminal, fakeNotifs, invert, tearWindows, fakeWebcam, notepadPossess, bsod, fakeReboot, cursorHijack, iconSwarm, heartbeat, countdown, eyeWatch, fakeLock, ghostMessage, textFlood, dropFile };


  /* =================================================================
     3. DÉCLENCHEURS LIÉS À L'ENQUÊTE (chacun une seule fois)
     ================================================================= */
  const fx = store.get("fallenFx", {});
  const once = (key, fn) => {
    if (fx[key]) return;
    fx[key] = Date.now();
    store.set("fallenFx", fx);
    queue(fn);
  };

  document.addEventListener("intra:login", () =>
    once("intranet", async () => {
      await wait(2500);
      await invert();
      await say("intranet");
    })
  );
  document.addEventListener("map:poi", (e) => {
    if (e.detail?.id !== "poi-orphelinat" || !chatDone()) return;
    once("carte", async () => {
      await wait(1500);
      await tearWindows();
      await say("carte");
    });
  });
  document.addEventListener("enq:link", (e) => {
    const l = e.detail?.link;
    if (l?.a === "d-pvds")
      once("pvds", async () => {
        await wait(1200);
        await scrambleLabels();
        await say("pvds");
      });
  });
  document.addEventListener("enq:part", (e) => {
    const part = e.detail?.part;
    if (part === "nom")
      once("nom", async () => {
        await wait(1200);
        await corrupt("ELLE A SIGNÉ.");
        await say("nom");
      });
    if (part === "heure")
      once("heure", async () => {
        await wait(1200);
        await possessTerminal();
        await takeover(D.takeovers.heure);
        await say("heure");
      });
    if (ENQ.parts().size >= 2) armHack();
  });
  document.addEventListener("enq:vaultfail", (e) => {
    if ((e.detail?.tries || 0) >= 3) once("vault", () => say("vault"));
  });
  document.addEventListener("enq:solved", () =>
    once("end", async () => {
      await wait(2600);
      await takeover(D.takeovers.end, { ms: 4200 });
      await say("end");
    })
  );
  // L'intrus a laissé un fichier dans la quarantaine : le lire est une pièce
  document.addEventListener("term:decrypt", (e) => {
    const f = e.detail?.file || "";
    if (f === "pour_aaron.txt" || f === "intrus_10-66-6-13.log") ENQ.discover("x-intrus");
  });

  // Retour sur le poste après une longue absence
  document.addEventListener("os:login", () => {
    const last = store.get("lastSeen", 0);
    store.set("lastSeen", Date.now());
    if (chatDone() && last && Date.now() - last > 6 * 3600 * 1000 && !ENQ.solved()) {
      queue(async () => {
        await wait(9000);
        await say("retour");
      });
    }
    scheduleAmbient();
    resumeHack();
  });
  setInterval(() => inSession() && store.set("lastSeen", Date.now()), 60000);


  /* ---------- Acte I : quelques sueurs froides de plus ---------- */
  document.addEventListener("enq:part", (e) => {
    if (e.detail?.part === "scelle")
      once("scelle", async () => {
        await wait(2500);
        await heartbeat(6000);
        await notepadPossess(D.notepad.ambient[0]);
      });
  });
  document.addEventListener("intra:login", () =>
    once("ghost1", async () => {
      await wait(20000);
      await ghostMessage();
    })
  );
  document.addEventListener("enq:link", (e) => {
    if (e.detail?.link?.unlock === "cctv-archives")
      once("eye1", async () => {
        await wait(3000);
        await eyeWatch(5000);
      });
  });

  /* ---------- Acte II ---------- */
  const askRiddle = () =>
    once("enigme", async () => {
      await wait(1500);
      await say("enigme");
      chat()?.open();
    });
  document.addEventListener("a2:start", () =>
    once("a2start", async () => {
      await fakeReboot();
      await takeover(D.takeovers.act2, { sub: "Le dossier contient trois sous-dossiers chiffrés." });
      await say("a2start");
      setTimeout(askRiddle, 150000);
    })
  );
  document.addEventListener("a2:ask", (e) => e.detail?.id === "anc" && askRiddle());
  document.addEventListener("a2:chrono", () =>
    once("a2chrono", async () => {
      await wait(1500);
      await notepadPossess(D.notepad.chrono);
      await takeover(D.takeovers.chrono);
      await say("chrono");
    })
  );
  document.addEventListener("a2:shred", () =>
    once("a2shred", async () => {
      await wait(1500);
      await eyeWatch(6500);
    })
  );
  document.addEventListener("a2:voice", () =>
    once("a2voice", async () => {
      await heartbeat(8000);
      await say("voix");
    })
  );
  document.addEventListener("a2:decode", () =>
    once("a2decode", async () => {
      await wait(2500);
      await cursorHijack("photos");
      await say("manifeste");
    })
  );
  document.addEventListener("a2:open", (e) => {
    const { id, count } = e.detail || {};
    if (id === "riv")
      once("a2riv", async () => {
        await wait(2000);
        await fakeWebcam();
        await say("camera");
        await takeover(D.takeovers.riv);
        await dropFile("riv");
        await say("riv");
        setTimeout(() => window.ACT2?.mail("self"), 120000);
      });
    if (id === "mont")
      once("a2mont", async () => {
        await wait(2000);
        await iconSwarm();
        await bsod();
        await dropFile("mont");
        await say("mont");
      });
    if (id === "anc")
      once("a2anc", async () => {
        await wait(2000);
        await countdown(10);
        await takeover(D.takeovers.anc);
        await say("anc");
      });
    if (count >= 2) queue(async () => armHack(2));
  });
  document.addEventListener("a2:final", () =>
    once("a2final", async () => {
      await wait(4000);
      await textFlood();
      await fakeLock();
      await possessTerminal(D.possess2);
      await takeover(D.takeovers.final, { ms: 4500 });
      await dropFile("final");
      await say("final");
    })
  );

  /* =================================================================
     4. INTRUSIONS D'AMBIANCE (toutes les 4 à 8 minutes)
     ================================================================= */
  let ambientTimer = 0;
  const AMBIENT2 = [
    () => takeover(D.takeovers.ambient2[(Math.random() * D.takeovers.ambient2.length) | 0], { ms: 1600 }),
    () => textFlood(),
    () => bsod(),
    () => fakeReboot(true),
    () => iconSwarm(),
    () => countdown(5),
    () => cursorHijack(["orphelinat", "terminal", "chat", "auditions"][(Math.random() * 4) | 0]),
    () => notepadPossess(D.notepad.ambient[(Math.random() * D.notepad.ambient.length) | 0]),
    () => heartbeat(6000),
    () => ghostMessage(),
  ];
  const AMBIENT = [
    () => notepadPossess(D.notepad.ambient[(Math.random() * D.notepad.ambient.length) | 0]),
    () => eyeWatch(4500),
    () => heartbeat(5000),
    () => ghostMessage(),
    () => glitch(1100),
    () => scrambleLabels(2400),
    () => invert(),
    () => tearWindows(),
    () => fakeNotifs([D.takeovers.ambient[(Math.random() * D.takeovers.ambient.length) | 0]]),
    () => takeover(D.takeovers.ambient[(Math.random() * D.takeovers.ambient.length) | 0], { ms: 1600 }),
    () => corrupt("JE VOUS VOIS.", 1600),
  ];
  let lastAmbient = -1;
  function scheduleAmbient() {
    clearTimeout(ambientTimer);
    ambientTimer = setTimeout(() => {
      if (chatDone() && inSession() && !body.classList.contains("is-hacked") && !ENQ.solved() && !document.hidden) {
        const act2 = !!window.ACT2?.started();
        const pool = act2 ? AMBIENT.concat(AMBIENT2) : AMBIENT;
        let i;
        do i = (Math.random() * pool.length) | 0;
        while (i === lastAmbient);
        lastAmbient = i;
        queue(pool[i]);
      }
      scheduleAmbient();
    }, (window.ACT2?.started() ? 3 + Math.random() * 3 : 4 + Math.random() * 4) * 60000);
  }

  /* =================================================================
     5. PIRATAGE + SENTINELLE
     ================================================================= */
  // Deux piratages : n° 1 (acte I, contré avec le matricule) et n° 2 (acte II, code d'urgence DSI)
  const KEY = (n) => (n === 2 ? "hack2State" : "hackState");
  const CFG = (n) => (n === 2 ? D.hack2 : D.hack);
  const stateOf = (n) => store.get(KEY(n), "");
  const hk = {
    n: 1,
    state: store.get("hackState", ""), // "" | pending | active | lost | won
    t0: 0,
    penalty: 0,
    killed: [],
    step: 1,
    timer: 0,
    stream: 0,
  };

  // Sentinelle (toujours disponible : en temps normal, simple tableau de bord)
  const sent = OS.makeWindow({ id: "sentinelle", title: "Sentinelle · sécurité du poste", ico: "shield", size: "l", cls: "st-content", html: `<div class="st" id="st"></div>` });
  const st = $("#st", sent);

  function quarantineFiles() {
    const fs = window.TERMINAL_FS;
    if (!fs || !D.quarantine) return;
    const sys = fs.SYSTEM_FILES?.children || fs;
    Object.assign(sys, D.quarantine);
  }

  function renderSentinel() {
    if (body.classList.contains("is-hacked")) return renderThreat();
    const won = stateOf(1) === "won";
    const nWon = won + (stateOf(2) === "won");
    const lost = stateOf(hk.n) === "lost";
    st.innerHTML = `<header class="st-head is-ok">
        <span class="st-head__ico">${ICONS.shield || ""}</span>
        <div><p class="st-head__t">Poste protégé</p><p class="st-head__s">Sentinelle 7 · définitions du jour · pare-feu actif</p></div>
      </header>
      <dl class="st-stats">
        <div><dt>Dernière analyse</dt><dd>Aujourd’hui · 07:58</dd></div>
        <div><dt>Menaces bloquées</dt><dd>${nWon}</dd></div>
        <div><dt>Quarantaine</dt><dd>${won ? "2 fichiers" : "vide"}</dd></div>
        <div><dt>Pare-feu</dt><dd>${nWon ? nWon + " hôte" + (nWon > 1 ? "s" : "") + " bloqué" + (nWon > 1 ? "s" : "") : "Actif"}</dd></div>
      </dl>
      ${
        lost
          ? `<div class="st-note is-bad"><p><strong>Exfiltration détectée.</strong> L’attaquant a repris la main. Une nouvelle tentative est en cours d’analyse…</p></div>`
          : won
          ? `<div class="st-note"><p><strong>Intrusion neutralisée.</strong> L’hôte ${D.hack.remoteIp}${stateOf(2) === "won" ? " et l’hôte " + D.hack2.remoteIp + " sont bloqués" : " est bloqué"}. Deux fichiers déposés par l’intrus ont été isolés.</p>
             <p class="st-path">Emplacement : <code>SYSTEM_FILES/.quarantaine</code> <small>(dossier masqué)</small></p></div>`
          : lost
            ? `<div class="st-note is-bad"><p><strong>Exfiltration détectée.</strong> L’attaquant a repris la main. Une nouvelle tentative est en cours d’analyse…</p></div>`
            : `<p class="st-muted">Aucune menace détectée. Sentinelle surveille ce poste en continu.</p>`
      }`;
    window.paintIcons?.(st);
  }

  function pct() {
    const el = (Date.now() - hk.t0) / 1000;
    const slow = 1 - hk.killed.filter((n) => H.processes.find((p) => p.n === n)?.bad).length * 0.22;
    return Math.min(100, ((el * slow) / H.duration) * 100 + hk.penalty);
  }

  function renderThreat() {
    const steps = ["Élévation des droits", "Processus suspects", "Pare-feu"];
    st.innerHTML = `<header class="st-head is-bad">
        <span class="st-head__ico">${ICONS.alert || ""}</span>
        <div><p class="st-head__t">Intrusion en cours</p><p class="st-head__s">Connexion distante non autorisée · exfiltration de <code>CONFIDENTIAL/</code></p></div>
      </header>
      <div class="st-bar"><i id="st-bar"></i><span id="st-pct">0 %</span></div>
      <ol class="st-steps">${steps.map((s, i) => `<li class="${i + 1 < hk.step ? "is-done" : i + 1 === hk.step ? "is-on" : ""}"><b>${i + 1}</b>${s}</li>`).join("")}</ol>
      <section class="st-panel" id="st-panel"></section>
      <p class="st-msg" id="st-msg" role="status"></p>`;
    const panel = $("#st-panel", st);
    if (hk.step === 1) {
      panel.innerHTML = `<p>${H.adminLabel || "Les contre-mesures exigent les droits administrateur du poste. Saisissez le <strong>matricule de l’agent titulaire</strong>."}</p>
        <form class="st-form" id="st-admin" autocomplete="off"><input placeholder="Matricule" autocapitalize="characters" spellcheck="false" aria-label="Matricule administrateur" value="${esc(hk.draft || "")}" /><button type="submit">Valider</button></form>`;
      $("#st-admin", panel).addEventListener("submit", (e) => {
        e.preventDefault();
        const v = e.currentTarget.querySelector("input").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (v === H.adminCode) {
          hk.draft = "";
          hk.step = 2;
          renderThreat();
          stMsg("Droits administrateur accordés.", "is-good");
        } else {
          hk.penalty += 4;
          stMsg((hk.n === 2 ? "Code refusé" : "Matricule refusé") + ". L’attaquant gagne du temps (+4 %).", "is-bad");
          shake(panel);
        }
      });
      if (!OS.isMobile()) setTimeout(() => $("input", panel)?.focus(), 60);
      // Ce qui est tapé survit à un aller-retour vers une autre fenêtre
      $("input", panel)?.addEventListener("input", (e) => (hk.draft = e.target.value));
      // Téléphone : quand le clavier s'ouvre, le champ remonte au-dessus de lui
      $("input", panel)?.addEventListener("focus", (e) => {
        if (!OS.isMobile()) return;
        [350, 700].forEach((t) => setTimeout(() => e.target.scrollIntoView({ block: "center", behavior: "smooth" }), t));
      });
    } else if (hk.step === 2) {
      panel.innerHTML = `<p>Terminez les processus qui n’ont rien à faire là. <small>Attention : terminer un processus du système fait perdre du temps.</small></p>
        <div class="st-table-wrap"><table class="st-table"><thead><tr><th>Processus</th><th>Éditeur</th><th>CPU</th><th>Connexion</th><th></th></tr></thead><tbody>${H.processes
          .map((p) => {
            const dead = hk.killed.includes(p.n);
            return `<tr class="${dead ? "is-dead" : ""}"><td class="st-mono">${p.n}</td><td>${esc(p.pub)}</td><td class="st-mono">${dead ? "—" : p.cpu + " %"}</td><td class="st-mono">${dead ? "—" : p.net}</td>
              <td><button type="button" data-kill="${p.n}" ${dead ? "disabled" : ""}>${dead ? "Terminé" : "Terminer"}</button></td></tr>`;
          })
          .join("")}</tbody></table></div>`;
      $$("[data-kill]", panel).forEach((b) =>
        b.addEventListener("click", () => {
          const p = H.processes.find((x) => x.n === b.dataset.kill);
          if (p.bad) {
            hk.killed.push(p.n);
            const left = H.processes.filter((x) => x.bad && !hk.killed.includes(x.n)).length;
            if (!left) {
              hk.step = 3;
              renderThreat();
              stMsg("Processus malveillants terminés. Il reste à couper la connexion de l’attaquant.", "is-good");
            } else {
              renderThreat();
              stMsg(`${p.n} terminé. Exfiltration ralentie.`, "is-good");
            }
          } else {
            hk.penalty += 10;
            renderThreat();
            stMsg(`${p.n} est un processus légitime : il redémarre. L’attaquant en profite (+10 %).`, "is-bad");
          }
        })
      );
    } else {
      panel.innerHTML = `<p>Bloquez l’hôte qui reçoit les données volées.</p>
        <ul class="st-hosts">${H.hosts
          .map((h) => `<li><span class="st-mono">${h.ip}</span><span>${esc(h.n)}</span><button type="button" data-block="${h.ip}" ${h.blocked ? "disabled" : ""}>${h.blocked ? "Déjà bloqué" : "Bloquer"}</button></li>`)
          .join("")}</ul>`;
      $$("[data-block]", panel).forEach((b) =>
        b.addEventListener("click", () => {
          if (b.dataset.block === H.remoteIp) return winHack();
          hk.penalty += 10;
          stMsg("Cet hôte est légitime : le poste perd une ressource et l’attaquant gagne du temps (+10 %).", "is-bad");
          shake(b.closest("li"));
        })
      );
    }
    paintBar();
  }
  function stMsg(t, tone = "") {
    const m = $("#st-msg", st);
    if (!m) return;
    m.textContent = t;
    m.className = "st-msg is-in " + tone;
  }
  function shake(el) {
    el?.classList.remove("is-shake");
    void el?.offsetWidth;
    el?.classList.add("is-shake");
  }
  function paintBar() {
    const p = pct();
    const bar = $("#st-bar", st);
    if (bar) bar.style.width = p.toFixed(1) + "%";
    const t = $("#st-pct", st);
    if (t) t.textContent = Math.floor(p) + " %";
    const hb = $("#hack-hud-bar");
    if (hb) hb.style.width = p.toFixed(1) + "%";
    const hp = $("#hack-hud-pct");
    if (hp) hp.textContent = Math.floor(p) + " %";
    return p;
  }
  sent.addEventListener("os:open", renderSentinel);
  renderSentinel();

  // Bandeau d'alerte et console de l'attaquant
  const hud = document.createElement("div");
  hud.className = "hack-hud";
  hud.hidden = true;
  hud.setAttribute("role", "alert");
  hud.innerHTML = `<span class="hack-hud__ico">${ICONS.alert || ""}</span>
    <div class="hack-hud__txt"><strong>INTRUSION EN COURS</strong><span>Exfiltration de vos données · <b id="hack-hud-pct">0 %</b></span>
      <span class="hack-hud__bar"><i id="hack-hud-bar"></i></span></div>
    <button type="button" class="hack-hud__btn">Lancer Sentinelle</button>`;
  hud.querySelector("button").addEventListener("click", () => OS.open("sentinelle"));
  body.appendChild(hud);
  const con = document.createElement("pre");
  con.className = "hack-stream";
  con.hidden = true;
  con.setAttribute("aria-hidden", "true");
  body.appendChild(con);

  function armHack(n = 1) {
    if (["won", "active", "pending"].includes(stateOf(n))) return;
    store.set(KEY(n), "pending");
    if (hk.n === n) hk.state = "pending";
    ENQ.emit?.();
    queue(async () => {
      await wait(n === 2 ? 8000 : 5000);
      await say(n === 2 ? "hack2" : "hack");
      await wait(2500);
      startHack(n);
    });
  }
  function resumeHack() {
    [1, 2].forEach((n) => {
      const sv = stateOf(n);
      if (sv === "pending" || sv === "lost" || sv === "active") {
        store.set(KEY(n), "pending");
        queue(async () => {
          await wait(12000);
          startHack(n);
        });
      } else if (n === 1 && sv !== "won" && ENQ.parts().size >= 2 && chatDone()) armHack(1);
      else if (n === 2 && !sv && Object.keys(store.get("a2Open", {})).length >= 2) armHack(2);
    });
  }

  async function startHack(n = 1) {
    if (stateOf(n) === "won" || body.classList.contains("is-hacked")) return;
    hk.n = n;
    H = CFG(n);
    hk.state = "active";
    store.set(KEY(n), "active");
    hk.t0 = Date.now();
    hk.penalty = 0;
    hk.killed = [];
    hk.step = 1;
    hk.draft = "";
    if (n === 2) await fakeReboot(true);
    await takeover(n === 2 ? "ILS SONT ENTRÉS." : "ACCÈS DISTANT ÉTABLI.", { ms: 1400, tone: "is-red" });
    body.classList.add("is-hacked");
    hud.hidden = false;
    con.hidden = false;
    con.textContent = "";
    ENQ.log("<strong>Intrusion</strong> sur le poste : un attaquant exfiltre les données", "alert");
    OS.toast("Sentinelle · alerte critique", "Connexion distante non autorisée. Lancez Sentinelle immédiatement.", "shield", () => OS.open("sentinelle"));
    if (!sent.classList.contains("hidden")) renderThreat();
    // La console de l'attaquant s'écrit toute seule
    let li = 0, ci = 0;
    clearInterval(hk.stream);
    hk.stream = setInterval(() => {
      const line = H.stream[li % H.stream.length];
      con.textContent += line[ci] || "";
      ci++;
      if (ci > line.length) {
        con.textContent += "\n";
        li++;
        ci = 0;
        if (li % H.stream.length === 0) con.textContent = "";
      }
      con.scrollTop = con.scrollHeight;
    }, 45);
    clearInterval(hk.timer);
    let tick = 0;
    hk.timer = setInterval(() => {
      const p = paintBar();
      tick++;
      if (tick % 9 === 0) scrambleLabels(700);
      if (tick % 14 === 0) glitch(500);
      if (p >= 100) loseHack();
    }, 1000);
  }
  function stopHack() {
    clearInterval(hk.timer);
    clearInterval(hk.stream);
    body.classList.remove("is-hacked");
    hud.hidden = true;
    con.hidden = true;
  }
  async function winHack() {
    stopHack();
    hk.state = "won";
    store.set(KEY(hk.n), "won");
    if (hk.n === 2) {
      renderSentinel();
      glitch(500);
      ENQ.log(`Seconde intrusion <strong>neutralisée</strong> · hôte ${H.remoteIp} bloqué`, "shield");
      ENQ.emit?.();
      OS.toast("Sentinelle · menace neutralisée", `Hôte ${H.remoteIp} bloqué. Origine : inconnue.`, "shield");
      queue(async () => {
        await wait(2500);
        await say("hack2Won");
      });
      return;
    }
    quarantineFiles();
    renderSentinel();
    glitch(500);
    ENQ.log("Intrusion <strong>neutralisée</strong> avec Sentinelle · hôte 10.66.6.13 bloqué, 2 fichiers en quarantaine", "shield");
    ENQ.emit?.();
    OS.toast("Sentinelle · menace neutralisée", "2 fichiers déposés par l’intrus ont été isolés dans SYSTEM_FILES/.quarantaine.", "shield", () => OS.open("terminal"));
    queue(async () => {
      await wait(2500);
      ENQ.addReadme?.(true);
      await wait(1500);
      await say("hackWon");
    });
  }
  async function loseHack() {
    stopHack();
    hk.state = "lost";
    store.set(KEY(hk.n), "lost");
    store.set("hackLosses", store.get("hackLosses", 0) + 1);
    const n = hk.n;
    renderSentinel();
    ENQ.log("L’attaquant a terminé l’exfiltration avant d’être bloqué", "alert");
    queue(async () => {
      await takeover("TROP LENT, AARON.", { sub: "Une nouvelle tentative suivra.", tone: "is-red" });
      await say(n === 2 ? "hack2Lost" : "hackLost");
      await wait(30000);
      startHack(n);
    });
  }

  if (stateOf(1) === "won") quarantineFiles();
  ENQ.armHack = armHack;
  ENQ.on(() => paintGates());
})();
