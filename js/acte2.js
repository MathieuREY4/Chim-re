/* =====================================================================
   GPD-OS — Acte II : « Les Rivières, les Montagnes et les Ancres »
   Après l'ouverture du dossier Orphelinat : trois sous-dossiers chiffrés,
   une chronologie à reconstituer, des auditions à confronter, un document
   déchiqueté, un message sans voix, un manifeste chiffré, une photo à
   reconstituer… puis le fragment CHIMÈRE et le rang de l'enquêteur.
   Contenu : js/acte2-data.js · Effets de Fallen : js/fallen.js
   ===================================================================== */
(function () {
  const D = window.ENQ_DATA;
  const ENQ = window.ENQ;
  const OS = window.OS;
  if (!D || !D.act2 || !ENQ || !OS?.makeWindow) return;
  const store = window.OSStore;
  const ICONS = window.OS_ICONS || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fire = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const changed = () => ENQ.emit?.();
  const norm = (v) => String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const shake = (el) => {
    el?.classList.remove("is-shake");
    void el?.offsetWidth;
    el?.classList.add("is-shake");
  };
  const shuffle = (arr, seed = 7) => {
    const a = arr.slice();
    let s = seed;
    for (let i = a.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* =================================================================
     1. ÉTAT
     ================================================================= */
  const st = {
    start: store.get("a2Start", 0),
    open: store.get("a2Open", {}),
    fails: store.get("a2Fails", 0),
    chrono: store.get("a2Chrono", null),
    chronoOk: store.get("a2ChronoOk", false),
    checks: store.get("a2Checks", 0),
    shred: store.get("a2Shred", null),
    shredOk: store.get("a2ShredOk", false),
    pv: store.get("a2Pv", {}),
    pvWrong: store.get("a2PvWrong", 0),
    decode: store.get("a2Decode", false),
    quai: store.get("a2Quai", false),
    final: store.get("a2Final", 0),
    mails: store.get("a2Mails", []),
  };
  const KEYS = { start: "a2Start", open: "a2Open", fails: "a2Fails", chrono: "a2Chrono", chronoOk: "a2ChronoOk", checks: "a2Checks", shred: "a2Shred", shredOk: "a2ShredOk", pv: "a2Pv", pvWrong: "a2PvWrong", decode: "a2Decode", quai: "a2Quai", final: "a2Final", mails: "a2Mails" };
  const save = (k) => store.set(KEYS[k], st[k]);
  const started = () => !!st.start;
  const pvCount = () => D.auditions.filter((a) => st.pv[a.id]).length;
  const openCount = () => D.act2.folders.filter((f) => st.open[f.id]).length;

  function goalDone(id) {
    switch (id) {
      case "a2-chrono": return st.chronoOk;
      case "a2-dechi": return st.shredOk;
      case "a2-riv": return !!st.open.riv;
      case "a2-pv": return pvCount() >= D.auditions.length;
      case "a2-voix": return ENQ.has("a-voix");
      case "a2-mont": return !!st.open.mont;
      case "a2-enigme": return !!store.get("a2Riddle", false);
      case "a2-decode": return st.decode;
      case "a2-quai": return st.quai;
      case "a2-anc": return !!st.open.anc;
      case "a2-hack": return store.get("hack2State", "") === "won";
      case "a2-fin": return !!st.final;
    }
    return false;
  }

  /* Score et rang de fin de partie */
  function score() {
    const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
    const hints = sum(store.get("enqHints", {}));
    const wrong = store.get("enqWrong", 0);
    const tries = Math.max(0, store.get("enqTries", 1) - 1);
    const losses = store.get("hackLosses", 0);
    const mins = Math.round(((st.final || Date.now()) - store.get("enqStart", Date.now())) / 60000);
    const lines = [
      ["Indices demandés", hints, hints * 15],
      ["Fils tirés à tort", wrong, wrong * 8],
      ["Clés du dossier refusées", tries + st.fails, (tries + st.fails) * 15],
      ["Chronologies incorrectes", st.checks, st.checks * 8],
      ["Déclarations mal contestées", st.pvWrong, st.pvWrong * 5],
      ["Intrusions perdues", losses, losses * 40],
      ["Durée de l’enquête", `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, "0")}`, Math.min(200, Math.max(0, mins - 75))],
    ];
    const total = Math.max(0, 1000 - lines.reduce((a, l) => a + l[2], 0));
    const RANKS = [
      [900, "Chef d’unité", "Rien ne vous échappe. Fallen a trouvé son enquêteur."],
      [760, "Inspecteur principal", "Méthodique et tenace. Quelques détours, aucun renoncement."],
      [580, "Inspecteur", "Vous êtes allé au bout. Golza n’en demandait pas tant."],
      [380, "Enquêteur stagiaire", "Vous avez beaucoup tâtonné, mais vous avez regardé. C’est déjà plus que les autres."],
      [0, "Recrue", "Vous avez survécu à la nuit. Recommencez : vous irez plus vite."],
    ];
    const r = RANKS.find((x) => total >= x[0]);
    return { total, lines, rank: r[1], verdict: r[2] };
  }
  window.ACT2 = { started, goalDone, score };

  /* =================================================================
     2. DÉMARRAGE DE L'ACTE II
     ================================================================= */
  // Applications de l'acte II : cachées avant (bureau et menu Démarrer)
  const ACT2_APPS = ["chronologie", "auditions"];
  function markAct2Apps() {
    ACT2_APPS.forEach((id) => {
      $(`.desktop-icons .icon[data-window="${id}"]`)?.classList.add("act2-only");
      const label = $(`.desktop-icons .icon[data-window="${id}"] .icon__label`)?.textContent;
      $$(".start-app").forEach((b) => b.textContent.trim() === label && b.classList.add("act2-only"));
    });
  }
  markAct2Apps();
  const paintAct = () => document.body.classList.toggle("is-act2", started());

  function startAct2(fromEvent) {
    if (started()) return;
    st.start = Date.now();
    save("start");
    paintAct();
    ENQ.log("<strong>Acte II</strong> · le dossier Orphelinat contient trois sous-dossiers chiffrés", "lock");
    changed();
    fire("a2:start", { fromEvent });
    setTimeout(() => sendMail("earl"), 45000);
    setTimeout(() => OS.toast("Nouvelles applications", "Chronologie et Auditions sont disponibles sur le bureau.", "calendar", () => OS.open("chronologie")), 9000);
  }
  document.addEventListener("enq:solved", () => setTimeout(() => startAct2(true), 9500));

  /* ---------- Mails qui arrivent en cours de partie ---------- */
  function sendMail(key) {
    if (st.mails.includes(key) || !D.mails2[key] || !window.OSMail) return;
    st.mails.push(key);
    save("mails");
    window.OSMail.push("a2-" + key, D.mails2[key]);
  }
  window.ACT2.mail = sendMail;
  document.addEventListener("enq:change", () => {
    if (store.get("hackState", "") === "won") sendMail("dsi");
  });

  /* =================================================================
     3. LES TROIS SOUS-DOSSIERS (dans le dossier Orphelinat)
     ================================================================= */
  const doc = $("#orphelinat-data");
  const end = doc?.querySelector(".vault-end");
  const hub = document.createElement("section");
  hub.className = "a2-hub";
  if (doc && end) {
    end.before(hub);
    end.classList.add("is-pending");
  }
  let asking = null;
  function renderHub() {
    if (!doc) return;
    end?.classList.toggle("is-pending", !st.final);
    if (!started()) {
      hub.innerHTML = `<p class="a2-hub__wait">${ICONS.lock || ""}<span>Déchiffrement du contenu du dossier…</span></p>`;
      return;
    }
    const all = openCount() === D.act2.folders.length;
    hub.innerHTML = `<p class="a2-hub__k">Contenu du dossier</p>
      <p class="a2-hub__intro">${esc(D.act2.intro)}</p>
      <div class="a2-folders">${D.act2.folders
        .map((f) => {
          const open = !!st.open[f.id];
          return `<article class="a2-folder${open ? " is-open" : ""}${asking === f.id ? " is-asking" : ""}" data-f="${f.id}">
            <button type="button" class="a2-folder__head" data-fold="${f.id}" aria-expanded="${open || asking === f.id}">
              <span class="a2-folder__ico">${ICONS[open ? "folder" : "lock"] || ""}</span>
              <span><strong>${esc(f.name)}</strong><small>${open ? esc(f.sub) + " · déchiffré" : "Chiffré · " + esc(f.sub)}</small></span>
            </button>
            ${
              open
                ? `<div class="a2-doc">${f.doc}</div>`
                : asking === f.id
                  ? `<form class="a2-lock" data-lock="${f.id}" autocomplete="off">
                      <label for="a2-k-${f.id}">${esc(f.ask)}</label>
                      <span class="a2-lock__row"><input id="a2-k-${f.id}" spellcheck="false" autocapitalize="characters" /><button type="submit">Déchiffrer</button></span>
                      <p class="a2-lock__err" role="alert"></p>
                    </form>`
                  : ""
            }
          </article>`;
        })
        .join("")}</div>
      ${
        all
          ? st.final
            ? `<div class="a2-doc a2-doc--final">${D.act2.final}</div>`
            : `<button type="button" class="a2-final-btn" id="a2-final-btn">${ICONS.eye || ""}Lire le fragment CHIMÈRE</button>`
          : `<p class="a2-hub__left">${openCount()} / 3 sous-dossiers déchiffrés</p>`
      }`;
    $$("[data-fold]", hub).forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.fold;
        if (st.open[id]) return;
        asking = asking === id ? null : id;
        if (asking === "anc") fire("a2:ask", { id });
        renderHub();
        if (asking && !OS.isMobile()) $(`#a2-k-${asking}`, hub)?.focus();
      })
    );
    $$("[data-lock]", hub).forEach((form) =>
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = D.act2.folders.find((x) => x.id === form.dataset.lock);
        const v = norm(form.querySelector("input").value);
        if (f.keys.includes(v)) {
          st.open[f.id] = Date.now();
          save("open");
          asking = null;
          ENQ.log(`Sous-dossier <strong>${esc(f.name)}</strong> déchiffré`, "folder");
          renderHub();
          const card = $(`.a2-folder[data-f="${f.id}"]`, hub);
          card?.classList.add("is-opening");
          changed();
          fire("a2:open", { id: f.id, count: openCount() });
        } else {
          st.fails++;
          save("fails");
          shake(form);
          form.querySelector(".a2-lock__err").textContent = v ? "Clé refusée. La tentative est journalisée." : "Saisissez une clé.";
          form.querySelector("input").select();
        }
      })
    );
    $("#a2-final-btn", hub)?.addEventListener("click", readFinal);
    if (st.final) renderRank();
  }

  function readFinal() {
    if (st.final) return;
    st.final = Date.now();
    save("final");
    ENQ.log("Fragment <strong>CHIMÈRE</strong> lu : fin de l’enquête", "eye");
    renderHub();
    changed();
    fire("a2:final");
    setTimeout(() => sendMail("earl2"), 60000);
  }

  function renderRank() {
    if (!end) return;
    const s = score();
    let box = $(".a2-rank", end);
    if (!box) {
      end.querySelector(".vault-end__stats")?.insertAdjacentHTML("afterend", '<div class="a2-rank"></div>');
      box = $(".a2-rank", end);
    }
    $(".vault-end__k", end).textContent = "Fin de l’enquête";
    $(".vault-end__t", end).textContent = "Vous avez lu ce que Golza voulait oublier.";
    box.innerHTML = `<p class="a2-rank__k">Évaluation de l’enquêteur</p>
      <p class="a2-rank__v"><strong>${s.total}</strong><span>/ 1000</span></p>
      <p class="a2-rank__r">${esc(s.rank)}</p>
      <p class="a2-rank__s">${esc(s.verdict)}</p>
      <details class="a2-rank__d"><summary>Détail des pénalités</summary><ul>${s.lines
        .map((l) => `<li><span>${esc(l[0])}</span><b>${esc(l[1])}</b><em>${l[2] ? "−" + l[2] : "0"}</em></li>`)
        .join("")}</ul></details>`;
  }

  /* =================================================================
     4. CHRONOLOGIE
     ================================================================= */
  const chronoWin = OS.makeWindow({
    id: "chronologie",
    title: "Chronologie · nuit du 11 au 12/11/2056",
    ico: "calendar",
    size: "l",
    cls: "ch-content",
    html: `<header class="ch-head"><p class="ch-head__t">Remettez les événements de la nuit dans l’ordre</p>
        <p class="ch-head__s">Aucune heure n’est donnée : retrouvez-les dans les pièces (fadettes, vidéos, main courante, rapport). Touchez un événement puis sa nouvelle place, ou utilisez les flèches.</p></header>
      <ol class="ch-list" id="ch-list"></ol>
      <footer class="ch-foot"><button type="button" class="ch-check" id="ch-check">Vérifier la chronologie</button><p class="ch-msg" id="ch-msg" role="status"></p></footer>`,
  });
  const chList = $("#ch-list", chronoWin);
  if (!st.chrono) {
    st.chrono = shuffle(D.chrono.map((e) => e.id), 11);
    save("chrono");
  }
  let chSel = null;
  function renderChrono() {
    const byId = Object.fromEntries(D.chrono.map((e) => [e.id, e]));
    chronoWin.classList.toggle("is-done", st.chronoOk);
    chList.innerHTML = st.chrono
      .map((id, i) => {
        const e = byId[id];
        return `<li class="ch-item${chSel === i ? " is-sel" : ""}" data-i="${i}">
          <span class="ch-item__n">${st.chronoOk ? e.t : i + 1}</span>
          <button type="button" class="ch-item__body" data-pick="${i}" ${st.chronoOk ? "disabled" : ""}><strong>${esc(e.e)}</strong><small>${esc(e.s)}</small></button>
          ${
            st.chronoOk
              ? ""
              : `<span class="ch-item__mv"><button type="button" data-mv="${i}" data-d="-1" aria-label="Monter" ${i ? "" : "disabled"}>▲</button><button type="button" data-mv="${i}" data-d="1" aria-label="Descendre" ${i < st.chrono.length - 1 ? "" : "disabled"}>▼</button></span>`
          }
        </li>`;
      })
      .join("");
    $("#ch-check", chronoWin).hidden = st.chronoOk;
    if (st.chronoOk) {
      const m = $("#ch-msg", chronoWin);
      m.className = "ch-msg is-good";
      m.textContent = "Chronologie établie. Entre 01:46 et 02:04, le fourgon est resté dix-huit minutes dans l’enceinte.";
    }
  }
  function move(from, to) {
    const [x] = st.chrono.splice(from, 1);
    st.chrono.splice(to, 0, x);
    save("chrono");
  }
  chList.addEventListener("click", (e) => {
    if (st.chronoOk) return;
    const mv = e.target.closest("[data-mv]");
    if (mv) {
      const i = +mv.dataset.mv, to = i + +mv.dataset.d;
      if (to < 0 || to >= st.chrono.length) return;
      move(i, to);
      chSel = null;
      renderChrono();
      $(`.ch-item[data-i="${to}"] [data-mv][data-d="${mv.dataset.d}"]`, chList)?.focus();
      return;
    }
    const pick = e.target.closest("[data-pick]");
    if (!pick) return;
    const i = +pick.dataset.pick;
    if (chSel === null) chSel = i;
    else {
      if (chSel !== i) move(chSel, i);
      chSel = null;
    }
    renderChrono();
  });
  $("#ch-check", chronoWin).addEventListener("click", () => {
    const right = st.chrono.filter((id, i) => D.chrono[i].id === id).length;
    const m = $("#ch-msg", chronoWin);
    if (right === D.chrono.length) {
      st.chronoOk = true;
      save("chronoOk");
      ENQ.discover("c-chrono");
      ENQ.log("Chronologie de la nuit <strong>reconstituée</strong> : dix-huit minutes", "calendar");
      renderChrono();
      changed();
      fire("a2:chrono");
      addShred(true);
      return;
    }
    st.checks++;
    save("checks");
    m.className = "ch-msg is-bad";
    m.textContent = `${right} événement${right > 1 ? "s" : ""} sur ${D.chrono.length} à la bonne place.`;
    shake(chList);
  });
  chronoWin.addEventListener("os:open", renderChrono);
  renderChrono();

  /* =================================================================
     5. DOCUMENT DÉCHIQUETÉ (déposé dans la Corbeille)
     ================================================================= */
  const shredWin = OS.makeWindow({
    id: "dechiquete",
    title: D.shred.file,
    ico: "file-doc",
    size: "m",
    cls: "dq-content",
    html: `<p class="dq-help" id="dq-help">Document passé au destructeur, récupéré en ${D.shred.strips} bandes. Touchez deux bandes pour les échanger.</p>
      <div class="dq-board" id="dq-board"></div>
      <p class="dq-msg" id="dq-msg" role="status"></p>`,
  });
  const board = $("#dq-board", shredWin);
  if (!st.shred) {
    st.shred = shuffle([...Array(D.shred.strips).keys()], 5);
    if (st.shred.every((v, i) => v === i)) st.shred.reverse();
    save("shred");
  }
  let dqSel = null;
  function renderShred() {
    shredWin.classList.toggle("is-solved", st.shredOk);
    board.style.setProperty("--n", D.shred.strips);
    board.innerHTML = st.shred
      .map(
        (p, i) => `<button type="button" class="dq-strip${dqSel === i ? " is-sel" : ""}" data-s="${i}" style="--i:${p};--r:${(((p * 37) % 7) - 3) * 0.6}deg" aria-label="Bande ${i + 1}" ${st.shredOk ? "disabled" : ""}>
          <div class="dq-doc">${D.shred.html}</div></button>`
      )
      .join("");
    $("#dq-help", shredWin).textContent = st.shredOk ? "Document reconstitué." : `Document passé au destructeur, récupéré en ${D.shred.strips} bandes. Touchez deux bandes pour les échanger.`;
  }
  board.addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]");
    if (!b || st.shredOk) return;
    const i = +b.dataset.s;
    if (dqSel === null) dqSel = i;
    else {
      [st.shred[dqSel], st.shred[i]] = [st.shred[i], st.shred[dqSel]];
      dqSel = null;
      save("shred");
      if (st.shred.every((v, k) => v === k)) {
        st.shredOk = true;
        save("shredOk");
        ENQ.discover("d-convoi");
        ENQ.log("Document déchiqueté <strong>reconstitué</strong> : consignes du convoi « Rivières »", "file-doc");
        const m = $("#dq-msg", shredWin);
        m.textContent = "Les bandes se raccordent. Signé : R.C.";
        changed();
        fire("a2:shred");
      }
    }
    renderShred();
  });
  shredWin.addEventListener("os:open", renderShred);
  renderShred();

  function addShred(fresh) {
    if (!window.Trash) return;
    window.Trash.add({ id: "a2-shred", title: D.shred.file, icon: "file-doc", onOpen: () => OS.open("dechiquete") });
    if (fresh) {
      const ic = $('.icon[data-window="trash"]');
      ic?.classList.add("is-bump");
      setTimeout(() => ic?.classList.remove("is-bump"), 1600);
    }
  }

  /* =================================================================
     6. AUDITIONS
     ================================================================= */
  const pvWin = OS.makeWindow({
    id: "auditions",
    title: "Auditions · procès-verbaux",
    ico: "file-doc",
    size: "xl",
    cls: "pv-content",
    html: `<aside class="pv-list" aria-label="Procès-verbaux"><p class="fx-h">Affaire UECS-2056-04-SJ</p><ul id="pv-list"></ul>
        <p class="pv-count" id="pv-count"></p>
        <p class="pv-note">Touchez la déclaration qu’une pièce du dossier contredit.</p></aside>
      <section class="pv-view" id="pv-view"><div class="vm-idle">${ICONS["file-doc"] || ""}<p>Sélectionnez une audition.</p></div></section>`,
  });
  let pvCur = null;
  function renderPvList() {
    $("#pv-list", pvWin).innerHTML = D.auditions
      .map((a) => `<li><button type="button" data-pv="${a.id}" class="${pvCur === a.id ? "is-on" : ""}${st.pv[a.id] ? " is-done" : ""}"><strong>${esc(a.who)}</strong><small>${esc(a.role)}</small></button></li>`)
      .join("");
    $("#pv-count", pvWin).textContent = `Contradictions relevées : ${pvCount()} / ${D.auditions.length}`;
  }
  function showPv(id) {
    pvCur = id;
    pvWin.classList.add("is-reading");
    renderPvList();
    const a = D.auditions.find((x) => x.id === id);
    $("#pv-view", pvWin).innerHTML = `<button type="button" class="vm-back">‹ Auditions</button>
      <article class="pv-doc">
        <header class="pv-doc__head"><p>Police de Golza · Unité spéciale</p><h3>Procès-verbal d’audition</h3>
          <dl><div><dt>Personne entendue</dt><dd>${esc(a.who)}</dd></div><div><dt>Qualité</dt><dd>${esc(a.role)}</dd></div>
          <div><dt>Date</dt><dd>${esc(a.when)}</dd></div><div><dt>Officier</dt><dd>${esc(a.opj)}</dd></div></dl></header>
        <ol class="pv-qa">${a.qa
          .map(
            ([q, r, lie], i) => `<li><p class="pv-q"><b>Question :</b> ${esc(q)}</p>
            <button type="button" class="pv-r${st.pv[a.id] && lie ? " is-lie" : ""}" data-r="${i}"><b>Réponse :</b> ${esc(r)}</button>
            ${st.pv[a.id] && lie ? `<p class="pv-proof"><span>Contredit par</span> ${esc(a.proof)}</p>` : ""}</li>`
          )
          .join("")}</ol>
        <p class="pv-sign">Lecture faite, persiste et signe.</p>
      </article>
      <p class="pv-msg" id="pv-msg" role="status"></p>`;
    $(".vm-back", pvWin).addEventListener("click", () => pvWin.classList.remove("is-reading"));
    $$("[data-r]", pvWin).forEach((b) =>
      b.addEventListener("click", () => {
        const [, , lie] = a.qa[+b.dataset.r];
        const m = $("#pv-msg", pvWin);
        if (st.pv[a.id]) {
          m.textContent = lie ? "Contradiction déjà relevée." : "La contradiction de cette audition est déjà relevée.";
          return;
        }
        if (lie) {
          st.pv[a.id] = Date.now();
          save("pv");
          ENQ.discover(a.clue);
          ENQ.log(`Contradiction relevée dans l’audition de <strong>${esc(a.who)}</strong>`, "file-doc");
          showPv(a.id);
          $("#pv-msg", pvWin).className = "pv-msg is-good";
          $("#pv-msg", pvWin).textContent = "Contradiction relevée et versée au mur d’enquête.";
          changed();
          fire("a2:pv", { count: pvCount() });
          if (pvCount() === D.auditions.length) setTimeout(() => sendMail("labo"), 90000);
        } else {
          st.pvWrong++;
          save("pvWrong");
          shake(b);
          m.className = "pv-msg is-bad";
          m.textContent = "Rien, dans le dossier, ne contredit cette déclaration.";
        }
      })
    );
  }
  $("#pv-list", pvWin).addEventListener("click", (e) => {
    const b = e.target.closest("[data-pv]");
    if (b) showPv(b.dataset.pv);
  });
  pvWin.addEventListener("os:open", renderPvList);
  renderPvList();

  /* =================================================================
     7. MESSAGE SANS VOIX · MANIFESTE · PHOTO DU QUAI
     ================================================================= */
  function addVoiceless() {
    window.ENQ_APPS?.addVoicemail?.(D.voiceless);
  }
  document.addEventListener("a2:pv", (e) => {
    if (e.detail.count === D.auditions.length) setTimeout(() => {
      addVoiceless();
      fire("a2:voice");
    }, 6000);
  });

  function addManifest() {
    const fs = window.TERMINAL_FS;
    const sj = fs?.ENQUETES?.children?.SAINT_JOSEPH?.children;
    if (!sj || sj[D.manifest.file]) return;
    sj[D.manifest.file] = { type: "file", cipher: true, content: "" };
  }
  document.addEventListener("chat:riddle", (e) => {
    if (e.detail?.id !== "enigme") return;
    store.set("a2Riddle", true);
    addManifest();
    ENQ.log("Énigme de Fallen résolue : <strong>CHIMÈRE</strong>", "chat");
    changed();
  });

  function addQuaiPhoto(animate) {
    const host = $("#photos-container");
    const P = D.quaiPhoto;
    if (!host || host.querySelector(`img[src="${P.src}"]`)) return;
    const d = document.createElement("div");
    d.className = "file-display" + (animate ? " is-new" : "");
    d.draggable = true;
    d.tabIndex = 0;
    d.setAttribute("role", "button");
    d.setAttribute("aria-label", `${P.label}, ${P.desc} : ouvrir dans l’outil d’analyse`);
    d.dataset.desc = P.desc;
    d.innerHTML = `<img src="${P.src}" class="gallery-photo" alt="" />
      <span class="file-icon" aria-hidden="true">${ICONS["file-img"] || ""}</span>
      <span class="file-label">${P.label}</span><span class="file-desc">${esc(P.desc)}</span>`;
    host.insertBefore(d, $("#photos-instruction"));
  }
  document.addEventListener("term:decode", (e) => {
    if (!e.detail?.ok || e.detail.file !== D.manifest.file) return;
    if (!st.decode) {
      st.decode = true;
      save("decode");
      ENQ.discover("d-manifeste");
      ENQ.log("Manifeste du quai 7 <strong>déchiffré</strong>", "terminal");
      setTimeout(() => {
        addQuaiPhoto(true);
        OS.toast("Nouvelle pièce", "La photo du quai 7 a été versée dans Pièces.", "photo", () => OS.open("photos"));
      }, 1800);
      changed();
      fire("a2:decode");
    }
  });
  document.addEventListener("fx:validated", (e) => {
    if (e.detail?.file !== D.quaiPhoto.file || st.quai) return;
    st.quai = true;
    save("quai");
    ENQ.discover("p-quai");
    changed();
    fire("a2:quai");
  });

  /* =================================================================
     8. RESTAURATION D'UNE PARTIE EN COURS
     ================================================================= */
  paintAct();
  ["chronologie", "auditions", "dechiquete"].forEach((id) => ENQ.gate?.(id));
  if (store.get("a2Riddle", false)) addManifest();
  if (st.chronoOk) addShred(false);
  if (pvCount() === D.auditions.length) addVoiceless();
  if (st.decode) addQuaiPhoto(false);
  if (!started() && ENQ.solved()) document.addEventListener("os:login", () => setTimeout(() => startAct2(false), 6000), { once: true });
  document.addEventListener("os:login", () => {
    if (store.get("hackState", "") === "won") sendMail("dsi");
  });
  ENQ.on(() => {
    paintAct();
    if (!$("#orphelinat-window")?.classList.contains("hidden")) return;
    renderHub();
  });
  $("#orphelinat-window")?.addEventListener("os:open", renderHub);
  renderHub();
})();
