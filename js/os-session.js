/* =====================================================================
   GPD-OS — Session : réseau Wi-Fi, zone de notification (son, batterie,
   calendrier, notifications, afficher le bureau), tutoriel, sauvegarde
   des notes et réinitialisation de l'enquête.
   Dépend de os-store.js (OSStore) et window.js (OS).
   ===================================================================== */
(function () {
  const store = window.OSStore;
  const OS = window.OS;
  const ICONS = window.OS_ICONS || {};
  const TINT = window.APP_TINT || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const tile = (ico, size = "") =>
    `<span class="mini-ico ${size}" style="--tint:${TINT[ico] || "#334155"}">${ICONS[ico] || ""}</span>`;

  /* =================================================================
     1. RÉSEAU
     La clé du Wi-Fi est construite selon la note de service de la DSI
     (dans la corbeille) : GOLZA + matricule d'Aaron (menu Démarrer).
     ================================================================= */
  const WIFI_SSID = "GPD-COMMISSARIAT";
  const WIFI_KEY = "GOLZA4471G";
  const normKey = (v) => v.toUpperCase().replace(/[\s\-_.]/g, "");

  const NETWORKS = [
    { ssid: WIFI_SSID, sec: "WPA3 · Entreprise", bars: 2, main: true },
    { ssid: "GPD-INVITES", sec: "Portail captif", bars: 2, msg: "Accès invités suspendu par la DSI depuis le dernier incident de sécurité." },
    { ssid: "DIRECT-2F-Imprimante-Accueil", sec: "WPA2", bars: 1, msg: "Connecté à l’imprimante, mais ce réseau ne donne accès à rien d’autre." },
    { ssid: "Le Comptoir de Golza", sec: "Ouvert", bars: 1, msg: "Connexion bloquée : les réseaux publics sont interdits sur un poste de police." },
  ];

  const trayNet = $("#tray-net");
  const isOnline = () => !!store.get("net", false);

  // Écran « hors ligne » posé sur chaque application qui a besoin du réseau
  $$(".window[data-net]").forEach((win) => {
    const gate = document.createElement("div");
    gate.className = "net-gate";
    gate.innerHTML = `<div class="net-gate__card">
        <span class="net-gate__ico">${ICONS["wifi-off"] || ""}</span>
        <p class="net-gate__t">Aucune connexion réseau</p>
        <p class="net-gate__s">Cette application a besoin du réseau du commissariat. Connectez le poste au Wi-Fi pour y accéder.</p>
        <button type="button" class="net-gate__btn">Ouvrir les paramètres Wi-Fi</button>
      </div>`;
    gate.querySelector("button").addEventListener("click", (e) => {
      e.stopPropagation();
      openFly("net");
    });
    win.querySelector(".window-header").after(gate);
  });

  function paintNet() {
    const on = isOnline();
    document.body.classList.toggle("is-offline", !on);
    const ico = trayNet.querySelector(".tray-ico");
    ico.innerHTML = ICONS[on ? "wifi" : "wifi-off"] || "";
    trayNet.setAttribute("aria-label", on ? `Réseau : connecté à ${WIFI_SSID}` : "Réseau : déconnecté");
    trayNet.classList.toggle("is-off", !on);
    renderNetFly();
  }

  /* =================================================================
     2. PANNEAUX DE LA ZONE DE NOTIFICATION (« flyouts »)
     ================================================================= */
  const flyHost = document.createElement("div");
  flyHost.innerHTML = `
    <div class="flyout" id="fly-net" role="dialog" aria-label="Réseaux Wi-Fi" hidden></div>
    <div class="flyout" id="fly-battery" role="dialog" aria-label="Batterie et affichage" hidden></div>
    <div class="flyout flyout--cal" id="fly-cal" role="dialog" aria-label="Calendrier et notifications" hidden></div>
    <div class="screen-dim" aria-hidden="true"></div>`;
  $("#desktop").append(...flyHost.children);

  const FLY = {
    net: { el: $("#fly-net"), btn: trayNet, render: () => renderNetFly() },
    battery: { el: $("#fly-battery"), btn: $("#tray-battery"), render: () => renderBattery() },
    cal: { el: $("#fly-cal"), btn: $("#tb-clock"), render: () => renderCal() },
  };
  let openName = null;

  function openFly(name) {
    if (openName === name) return closeFly();
    closeFly();
    const f = FLY[name];
    f.render();
    f.el.hidden = false;
    f.btn.setAttribute("aria-expanded", "true");
    f.btn.classList.add("is-open");
    openName = name;
    if (name === "cal") markNotifsRead();
    if (name === "net") trayNet.classList.remove("is-attention");
  }
  function closeFly() {
    if (!openName) return;
    const f = FLY[openName];
    f.el.hidden = true;
    f.btn.setAttribute("aria-expanded", "false");
    f.btn.classList.remove("is-open");
    openName = null;
  }
  OS.openFly = openFly;

  trayNet.addEventListener("click", (e) => (e.stopPropagation(), openFly("net")));
  FLY.battery.btn.addEventListener("click", (e) => (e.stopPropagation(), openFly("battery")));
  FLY.cal.btn.addEventListener("click", (e) => (e.stopPropagation(), openFly("cal")));
  document.addEventListener("click", (e) => {
    // composedPath : le contenu du panneau peut être redessiné pendant le clic
    const inside = e.composedPath().some((n) => n.classList && (n.classList.contains("flyout") || n.classList.contains("net-gate")));
    if (openName && !inside) closeFly();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeFly());

  /* ---------- Panneau Wi-Fi ---------- */
  let netExpanded = null;
  let netBusy = false;

  function bars(n, on = true) {
    return `<span class="net-bars" data-n="${n}" aria-hidden="true"><i></i><i></i><i></i></span>`;
  }

  function renderNetFly() {
    const el = FLY.net.el;
    if (!el || netBusy) return;
    const on = isOnline();
    const fails = store.get("netFails", 0);
    const items = NETWORKS.map((n, i) => {
      const connected = on && n.main;
      const open = netExpanded === i && !connected;
      let body = "";
      if (open && n.main) {
        body = `<form class="net-form" data-i="${i}" autocomplete="off">
            <label for="net-key">Clé de sécurité réseau</label>
            <div class="net-form__row">
              <input id="net-key" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Saisir la clé" />
              <button type="button" class="net-eye" aria-label="Afficher la clé" aria-pressed="false">${ICONS.loupe || ""}</button>
            </div>
            <p class="net-form__err" id="net-err" role="alert"></p>
            ${hintFor(fails)}
            <div class="net-form__act">
              <button type="button" class="net-btn net-btn--ghost" data-cancel>Annuler</button>
              <button type="submit" class="net-btn">Se connecter</button>
            </div>
          </form>`;
      } else if (open && n.msg) {
        body = `<p class="net-msg">${ICONS.alert || ""}<span>${n.msg}</span></p>`;
      }
      return `<li class="net-item${connected ? " is-connected" : ""}${open ? " is-open" : ""}">
          <button type="button" class="net-item__btn" data-i="${i}" ${connected ? "disabled" : ""}>
            ${bars(n.bars)}
            <span class="net-item__txt"><strong>${esc(n.ssid)}</strong><small>${connected ? "Connecté · sécurisé" : n.sec}</small></span>
            ${n.sec === "Ouvert" ? "" : `<span class="net-lock">${ICONS.lock || ""}</span>`}
          </button>
          ${body}
          ${connected ? `<button type="button" class="net-btn net-btn--ghost net-item__off" data-disconnect>Déconnecter</button>` : ""}
        </li>`;
    }).join("");

    el.innerHTML = `
      <div class="flyout__head">
        <p class="flyout__t">${ICONS.wifi || ""}Wi-Fi</p>
        <span class="net-state ${on ? "is-on" : ""}">${on ? "Connecté" : "Hors ligne"}</span>
      </div>
      ${on ? "" : `<p class="net-banner">${ICONS.alert || ""}<span>Le poste n’est plus connecté au réseau du commissariat. Certaines applications sont indisponibles.</span></p>`}
      <ul class="net-list">${items}</ul>
      <p class="flyout__foot">${ICONS.shield || ""}Réseau géré par la DSI du commissariat central de Golza.</p>`;

    el.querySelectorAll(".net-item__btn").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.i);
        netExpanded = netExpanded === i ? null : i;
        renderNetFly();
        el.querySelector("#net-key")?.focus();
      })
    );
    el.querySelector("[data-cancel]")?.addEventListener("click", () => ((netExpanded = null), renderNetFly()));
    el.querySelector("[data-disconnect]")?.addEventListener("click", () => {
      store.set("net", false);
      paintNet();
      OS.toast("Wi-Fi déconnecté", "Le poste n’est plus relié au réseau du commissariat.", "wifi-off");
    });
    const eye = el.querySelector(".net-eye");
    eye?.addEventListener("click", () => {
      const input = el.querySelector("#net-key");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      eye.setAttribute("aria-pressed", String(show));
      eye.setAttribute("aria-label", show ? "Masquer la clé" : "Afficher la clé");
    });
    el.querySelector(".net-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      tryConnect(el.querySelector("#net-key").value);
    });
  }

  function hintFor(fails) {
    if (fails >= 6) return `<p class="net-hint">Indice : la clé suit la règle de la DSI, appliquée au matricule d’Aaron. Son matricule figure sur son profil, dans le menu Démarrer.</p>`;
    if (fails >= 3) return `<p class="net-hint">Indice : la DSI a diffusé une note de service sur les nouvelles clés. Ce genre de note finit souvent… à la corbeille.</p>`;
    return `<p class="net-hint net-hint--soft">Clé oubliée ? Elle suit une règle fixée par le service informatique.</p>`;
  }

  function tryConnect(value) {
    const el = FLY.net.el;
    const form = el.querySelector(".net-form");
    const err = el.querySelector("#net-err");
    if (!value.trim()) {
      err.textContent = "Saisissez la clé de sécurité.";
      return;
    }
    netBusy = true;
    const steps = ["Vérification de la clé…", "Authentification 802.1X…", "Obtention d’une adresse IP…"];
    const ok = normKey(value) === WIFI_KEY;
    form.classList.add("is-busy");
    form.querySelectorAll("input, button").forEach((x) => (x.disabled = true));
    let i = 0;
    const next = () => {
      if (i < (ok ? steps.length : 2)) {
        err.className = "net-form__err is-info";
        err.textContent = steps[i++];
        setTimeout(next, 650);
        return;
      }
      netBusy = false;
      if (ok) {
        netExpanded = null;
        goOnline();
      } else {
        const fails = store.get("netFails", 0) + 1;
        store.set("netFails", fails);
        renderNetFly();
        const e2 = el.querySelector("#net-err");
        const f2 = el.querySelector(".net-form");
        e2.textContent = "Clé de sécurité réseau incorrecte.";
        f2.classList.add("is-error");
        el.querySelector("#net-key").focus();
        setTimeout(() => f2.classList.remove("is-error"), 450);
      }
    };
    next();
  }

  function goOnline() {
    store.set("net", true);
    document.dispatchEvent(new CustomEvent("os:online"));
    paintNet();
    trayNet.classList.add("is-connecting");
    setTimeout(() => trayNet.classList.remove("is-connecting"), 1200);
    OS.toast("Connecté à " + WIFI_SSID, "Accès au réseau du commissariat rétabli.", "wifi-2");
    setTimeout(() => {
      const n = document.querySelector('.icon[data-window="mails"] .notification');
      const count = n && n.style.display !== "none" ? n.textContent.trim() : "";
      OS.toast("Messagerie synchronisée", count ? `${count} message(s) non lu(s).` : "Boîte de réception à jour.", "mail", () => OS.open("mails"));
    }, 1700);
    setTimeout(chatNudge, 3600);
    setTimeout(closeFly, 900);
  }

  function chatNudge() {
    if (!isOnline()) return;
    const badge = document.querySelector('.icon[data-window="chat"] .notification');
    if (badge && badge.style.display !== "none" && badge.textContent.trim()) {
      OS.toast("Messagerie chiffrée", "Nouveau message d’un contact ANONYME.", "chat", () => OS.open("chat"));
    }
  }

  /* ---------- Son ---------- */
  const traySound = $("#tray-sound");
  function paintSound() {
    const muted = OS.muted();
    traySound.querySelector(".tray-ico").innerHTML = ICONS[muted ? "volume-off" : "volume"] || "";
    traySound.setAttribute("aria-pressed", String(muted));
    traySound.setAttribute("aria-label", muted ? "Réactiver le son" : "Couper le son");
    traySound.classList.toggle("is-off", muted);
  }
  traySound.addEventListener("click", (e) => {
    e.stopPropagation();
    store.set("muted", !OS.muted());
    paintSound();
    OS.toast(OS.muted() ? "Son coupé" : "Son activé", OS.muted() ? "Les alertes sonores sont désactivées." : "Les alertes sonores sont actives.", OS.muted() ? "volume-off" : "volume");
  });

  /* ---------- Batterie, luminosité, mode d'alimentation ---------- */
  const battery = { level: 0.82, charging: true, real: false };
  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      const sync = () => {
        battery.level = b.level;
        battery.charging = b.charging;
        battery.real = true;
        paintBatteryIcon();
        if (openName === "battery") renderBattery();
      };
      sync();
      b.addEventListener("levelchange", sync);
      b.addEventListener("chargingchange", sync);
    }).catch(() => {});
  }
  function paintBatteryIcon() {
    const pct = Math.round(battery.level * 100);
    const btn = FLY.battery.btn;
    btn.title = `Batterie ${pct} %${battery.charging ? " · en charge" : ""}`;
    btn.style.setProperty("--batt", pct + "%");
    btn.classList.toggle("is-low", pct <= 20 && !battery.charging);
    btn.classList.toggle("is-charging", battery.charging);
  }
  const dim = $(".screen-dim");
  function applyScreen() {
    const b = store.get("brightness", 100);
    dim.style.opacity = String((100 - b) / 100 * 0.75);
    const mode = store.get("power", "balanced");
    document.body.classList.toggle("is-eco", mode === "eco");
  }
  function renderBattery() {
    const pct = Math.round(battery.level * 100);
    const mode = store.get("power", "balanced");
    const bright = store.get("brightness", 100);
    const left = battery.charging ? "Sur secteur · en charge" : `Sur batterie · environ ${Math.max(1, Math.round(pct * 0.055))} h restantes`;
    FLY.battery.el.innerHTML = `
      <div class="flyout__head"><p class="flyout__t">${ICONS.battery || ""}Alimentation</p><span class="net-state is-on">${pct} %</span></div>
      <div class="batt">
        <div class="batt__gauge" style="--p:${pct}%"><i></i></div>
        <p class="batt__info">${battery.charging ? ICONS.plug || "" : ""}${left}</p>
      </div>
      <p class="fly-h">Mode d’alimentation</p>
      <div class="seg" role="radiogroup" aria-label="Mode d’alimentation">
        ${[["eco", "Économie"], ["balanced", "Équilibré"], ["perf", "Performances"]]
          .map(([k, l]) => `<button type="button" role="radio" aria-checked="${mode === k}" data-power="${k}">${l}</button>`)
          .join("")}
      </div>
      <p class="fly-note">${mode === "eco" ? "Effets de transparence désactivés pour économiser la batterie." : mode === "perf" ? "Toutes les animations sont actives." : "Réglage recommandé pour ce poste."}</p>
      <p class="fly-h">Luminosité de l’écran</p>
      <div class="fly-range">
        <span aria-hidden="true">☀</span>
        <input type="range" min="35" max="100" value="${bright}" id="fly-bright" aria-label="Luminosité de l’écran" style="--p:${((bright - 35) / 65) * 100}%" />
        <output>${bright} %</output>
      </div>`;
    FLY.battery.el.querySelectorAll("[data-power]").forEach((b) =>
      b.addEventListener("click", () => {
        store.set("power", b.dataset.power);
        applyScreen();
        renderBattery();
      })
    );
    const r = FLY.battery.el.querySelector("#fly-bright");
    r.addEventListener("input", () => {
      store.set("brightness", Number(r.value));
      r.style.setProperty("--p", ((r.value - 35) / 65) * 100 + "%");
      r.nextElementSibling.textContent = r.value + " %";
      applyScreen();
    });
  }

  /* ---------- Notifications (historique) ---------- */
  let notifs = store.get("notifs", []);
  const badge = $("#notif-badge");
  function paintBadge() {
    const n = notifs.filter((x) => !x.read).length;
    badge.hidden = !n;
    badge.textContent = n > 9 ? "9+" : String(n);
  }
  document.addEventListener("os:notify", (e) => {
    notifs.unshift({ ...e.detail, read: openName === "cal" });
    notifs = notifs.slice(0, 30);
    store.set("notifs", notifs);
    paintBadge();
    if (openName === "cal") renderNotifs();
  });
  function markNotifsRead() {
    notifs.forEach((n) => (n.read = true));
    store.set("notifs", notifs);
    paintBadge();
  }
  function ago(t) {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "à l’instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `il y a ${h} h`;
    return new Date(t).toLocaleDateString("fr-FR");
  }
  function renderNotifs() {
    const list = FLY.cal.el.querySelector("#notif-list");
    if (!list) return;
    list.innerHTML = notifs.length
      ? notifs
          .map(
            (n, i) => `<li class="notif">
              ${tile(n.ico)}
              <span class="notif__body"><strong>${esc(n.title)}</strong><span>${esc(n.text)}</span><small>${ago(n.time)}</small></span>
              <button type="button" class="notif__x" data-del="${i}" aria-label="Supprimer la notification">×</button>
            </li>`
          )
          .join("")
      : `<li class="notif-empty">Aucune notification.</li>`;
    list.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        notifs.splice(Number(b.dataset.del), 1);
        store.set("notifs", notifs);
        renderNotifs();
      })
    );
  }

  /* ---------- Calendrier + rappels ---------- */
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const DAYS = ["lu", "ma", "me", "je", "ve", "sa", "di"];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let calView = new Date();
  calView.setDate(1);
  let calSel = iso(new Date());
  let calTimer = null;

  function renderCal() {
    const el = FLY.cal.el;
    el.innerHTML = `
      <section class="notif-center">
        <div class="flyout__head"><p class="flyout__t">${ICONS.bell || ""}Notifications</p><button type="button" class="fly-link" id="notif-clear">Tout effacer</button></div>
        <ul class="notif-list" id="notif-list"></ul>
      </section>
      <section class="cal">
        <div class="cal__now">
          <p class="cal__time" id="cal-time"></p>
          <p class="cal__date" id="cal-date"></p>
        </div>
        <div class="cal__nav">
          <button type="button" id="cal-prev" aria-label="Mois précédent">‹</button>
          <button type="button" class="cal__month" id="cal-month" title="Revenir à aujourd’hui"></button>
          <button type="button" id="cal-next" aria-label="Mois suivant">›</button>
        </div>
        <div class="cal__grid" id="cal-grid"></div>
        <div class="cal__agenda">
          <p class="fly-h" id="cal-sel"></p>
          <ul class="cal__events" id="cal-events"></ul>
          <form class="cal__form" id="cal-form" autocomplete="off">
            <label class="visually-hidden" for="cal-input">Nouveau rappel</label>
            <input id="cal-input" maxlength="80" placeholder="Ajouter un rappel…" />
            <button type="submit" aria-label="Ajouter le rappel">${ICONS.plus || "+"}</button>
          </form>
        </div>
      </section>`;
    renderNotifs();
    el.querySelector("#notif-clear").addEventListener("click", () => {
      notifs = [];
      store.set("notifs", notifs);
      renderNotifs();
      paintBadge();
    });
    el.querySelector("#cal-prev").addEventListener("click", () => (calView.setMonth(calView.getMonth() - 1), drawMonth()));
    el.querySelector("#cal-next").addEventListener("click", () => (calView.setMonth(calView.getMonth() + 1), drawMonth()));
    el.querySelector("#cal-month").addEventListener("click", () => {
      calView = new Date();
      calView.setDate(1);
      calSel = iso(new Date());
      drawMonth();
    });
    el.querySelector("#cal-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = el.querySelector("#cal-input");
      const t = input.value.trim();
      if (!t) return;
      const ag = store.get("agenda", {});
      (ag[calSel] = ag[calSel] || []).push(t);
      store.set("agenda", ag);
      input.value = "";
      drawMonth();
    });
    drawMonth();
    tickCal();
    clearInterval(calTimer);
    calTimer = setInterval(() => (FLY.cal.el.hidden ? clearInterval(calTimer) : tickCal()), 1000);
  }
  function tickCal() {
    const now = new Date();
    const t = FLY.cal.el.querySelector("#cal-time");
    if (!t) return;
    t.textContent = now.toLocaleTimeString("fr-FR");
    FLY.cal.el.querySelector("#cal-date").textContent = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function drawMonth() {
    const el = FLY.cal.el;
    const y = calView.getFullYear();
    const m = calView.getMonth();
    el.querySelector("#cal-month").textContent = `${MONTHS[m]} ${y}`;
    const first = (new Date(y, m, 1).getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    const today = iso(new Date());
    const ag = store.get("agenda", {});
    let html = DAYS.map((d) => `<span class="cal__dow">${d}</span>`).join("");
    for (let i = 0; i < first; i++) html += `<span></span>`;
    for (let d = 1; d <= count; d++) {
      const key = iso(new Date(y, m, d));
      const cls = ["cal__day", key === today && "is-today", key === calSel && "is-sel", ag[key]?.length && "has-ev"].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-day="${key}" aria-label="${d} ${MONTHS[m]} ${y}${ag[key]?.length ? ", " + ag[key].length + " rappel(s)" : ""}" aria-pressed="${key === calSel}">${d}</button>`;
    }
    const grid = el.querySelector("#cal-grid");
    grid.innerHTML = html;
    grid.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => ((calSel = b.dataset.day), drawMonth())));
    // Rappels du jour sélectionné
    const [sy, sm, sd] = calSel.split("-").map(Number);
    const selDate = new Date(sy, sm - 1, sd);
    el.querySelector("#cal-sel").textContent =
      (calSel === today ? "Aujourd’hui · " : "") + selDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const list = ag[calSel] || [];
    const evEl = el.querySelector("#cal-events");
    evEl.innerHTML = list.length
      ? list.map((t, i) => `<li><span>${esc(t)}</span><button type="button" data-ev="${i}" aria-label="Supprimer le rappel">×</button></li>`).join("")
      : `<li class="cal__none">Aucun rappel.</li>`;
    evEl.querySelectorAll("[data-ev]").forEach((b) =>
      b.addEventListener("click", () => {
        const a = store.get("agenda", {});
        a[calSel].splice(Number(b.dataset.ev), 1);
        if (!a[calSel].length) delete a[calSel];
        store.set("agenda", a);
        drawMonth();
      })
    );
  }

  /* ---------- Afficher le bureau ---------- */
  let peeked = [];
  $("#tb-peek")?.addEventListener("click", () => {
    const open = $$(".window:not(.hidden)");
    if (open.length) {
      peeked = open;
      open.forEach((w) => w.querySelector(".minimize-btn")?.click());
    } else {
      peeked.forEach((w) => document.getElementById(`taskbar-${w.id}`)?.click());
      peeked = [];
    }
  });

  /* =================================================================
     3. TUTORIEL (briefing)
     ================================================================= */
  const APP = (ico, name, text) =>
    `<li class="tuto-app">${tile(ico)}<span><strong>${name}</strong><small>${text}</small></span></li>`;
  const STEPS = [
    {
      k: "Briefing",
      t: "Vous êtes aux commandes de la session d’Aaron Sélina",
      b: `<p>Chef de l’unité spéciale de Golza, Aaron a laissé sur ce poste tout ce qu’il sait : rapports, pièces à conviction, échanges… et sans doute plus qu’il n’aurait voulu.</p>
          <p>Fouillez, recoupez, décryptez. L’enquête avance au rythme de <em>vos</em> découvertes : personne ne vous donnera les réponses.</p>
          <p class="tuto-goal">Votre objectif : <strong>ouvrir le dossier Orphelinat</strong>.</p>`,
      art: "badge",
    },
    {
      k: "Priorité n° 1",
      t: "Rétablir le réseau",
      b: `<p>Le poste a perdu sa connexion au réseau du commissariat. Sans elle, la messagerie, le chat chiffré, la carte et le fichier central restent muets.</p>
          <p>Touchez l’icône <strong>Wi-Fi</strong> en bas à droite et trouvez la clé. Elle n’est écrite nulle part… <em>officiellement</em>.</p>`,
      art: "wifi",
    },
    {
      k: "Les outils d’enquête",
      t: "Ce dont vous disposez",
      b: `<ul class="tuto-apps">
          ${APP("folder", "Rapports", "Le dossier officiel. Ce qu’on a bien voulu écrire.")}
          ${APP("photo", "Pièces", "Les scellés numériques de l’affaire. Ils ont souffert.")}
          ${APP("scope", "Analyse", "Rendez lisible ce qui ne l’est plus : chaque pièce a ses propres réglages.")}
          ${APP("db", "Fichier central", "Interrogez la base de la police. Encore faut-il connaître le bon nom.")}
          ${APP("terminal", "Terminal", "Le serveur de l’unité, en ligne de commande. Tapez <code>help</code>.")}
          ${APP("globe", "Intranet", "Procédures, main courante, registre des scellés. La mémoire du commissariat.")}
        </ul>`,
    },
    {
      k: "Recouper",
      t: "Relier les pièces entre elles",
      b: `<ul class="tuto-apps">
          ${APP("board", "Mur d’enquête", "Chaque pièce découverte s’y épingle. Touchez-en deux pour les relier au fil rouge.")}
          ${APP("notebook", "Carnet", "Vos pistes, votre journal, et la clé du dossier qui se reconstitue.")}
          ${APP("cctv", "Vidéosurveillance", "Les caméras de la ville. Les archives se méritent.")}
          ${APP("wave", "Écoutes", "La messagerie vocale d’Aaron. Écoutez jusqu’au bout.")}
          ${APP("phone", "Téléphonie", "Fadettes et bornage : qui était où, et quand.")}
        </ul>`,
    },
    {
      k: "Communications",
      t: "Quelqu’un cherche à vous joindre",
      b: `<ul class="tuto-apps">
          ${APP("mail", "Messagerie", "Les mails du service. Méfiez-vous des pièces jointes.")}
          ${APP("chat", "Chat chiffré", "Une messagerie que personne n’est censé connaître. Une fois le réseau rétabli, lisez-la en premier.")}
          ${APP("map", "Carte", "Golza, ses quartiers, ses zones d’ombre.")}
        </ul>
        <p class="tuto-note">Ces trois applications nécessitent le réseau.</p>`,
    },
    {
      k: "Le reste du bureau",
      t: "Les détails comptent",
      b: `<ul class="tuto-apps">
          ${APP("notes", "Notes", "Votre carnet d’enquêteur. Il est sauvegardé.")}
          ${APP("trash", "Corbeille", "On y jette parfois des choses un peu trop vite.")}
          ${APP("shield", "Sentinelle", "La suite de sécurité du poste. Espérons que vous n’en aurez jamais besoin.")}
          ${APP("lock", "Orphelinat", "Votre objectif. Sa clé se cache quelque part dans l’affaire.")}
          ${APP("calc", "Calculatrice · Morpion · Snake", "Pour souffler entre deux pistes.")}
        </ul>`,
    },
    {
      k: "Avant de commencer",
      t: "Votre progression est sauvegardée",
      b: `<p>Tout ce que vous découvrez est enregistré automatiquement sur cet appareil. Fermez la page, revenez demain : l’enquête vous attendra.</p>
          <ul class="tuto-tips">
            <li>${ICONS.calendar || ""}<span>L’horloge ouvre le <strong>calendrier</strong> et l’historique des <strong>notifications</strong>.</span></li>
            <li>${ICONS.help || ""}<span>Ce guide reste disponible dans le <strong>menu Démarrer</strong>.</span></li>
            <li>${ICONS.reset || ""}<span><strong>Recommencer</strong> (menu Démarrer) remet l’enquête à zéro à tout moment.</span></li>
          </ul>`,
      art: "save",
    },
  ];
  const ART = {
    badge: `<div class="tuto-art tuto-art--badge"><img src="assets/web/aaron.webp" alt="" /><span>A. SÉLINA</span><small>Matricule confidentiel</small></div>`,
    wifi: `<div class="tuto-art tuto-art--wifi">${ICONS["wifi-off"] || ""}<span>Aucune connexion</span></div>`,
    save: `<div class="tuto-art tuto-art--save">${ICONS.check || ""}<span>Sauvegarde automatique</span></div>`,
  };

  const tuto = document.createElement("div");
  tuto.className = "tuto";
  tuto.hidden = true;
  tuto.setAttribute("role", "dialog");
  tuto.setAttribute("aria-modal", "true");
  tuto.setAttribute("aria-labelledby", "tuto-t");
  tuto.innerHTML = `<div class="tuto__card">
      <button type="button" class="tuto__skip">Passer</button>
      <div class="tuto__slide" id="tuto-slide"></div>
      <div class="tuto__foot">
        <div class="tuto__dots" aria-hidden="true">${STEPS.map(() => "<i></i>").join("")}</div>
        <div class="tuto__nav">
          <button type="button" class="net-btn net-btn--ghost" data-prev>Précédent</button>
          <button type="button" class="net-btn" data-next>Suivant</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(tuto);
  let step = 0;
  let afterTuto = null;

  function drawStep() {
    const s = STEPS[step];
    $("#tuto-slide", tuto).innerHTML = `${s.art ? ART[s.art] : ""}
      <p class="tuto__k">${s.k} · ${step + 1}/${STEPS.length}</p>
      <h2 class="tuto__t" id="tuto-t">${s.t}</h2>
      <div class="tuto__b">${s.b}</div>`;
    $("#tuto-slide", tuto).classList.remove("is-in");
    void tuto.offsetWidth;
    $("#tuto-slide", tuto).classList.add("is-in");
    $$(".tuto__dots i", tuto).forEach((d, i) => d.classList.toggle("is-on", i === step));
    $("[data-prev]", tuto).style.visibility = step ? "visible" : "hidden";
    $("[data-next]", tuto).textContent = step === STEPS.length - 1 ? "Commencer l’enquête" : "Suivant";
  }
  function showTuto(then) {
    closeFly();
    step = 0;
    afterTuto = then || null;
    tuto.hidden = false;
    drawStep();
    setTimeout(() => $("[data-next]", tuto).focus(), 60);
  }
  function endTuto() {
    tuto.hidden = true;
    store.set("tutoDone", true);
    const cb = afterTuto;
    afterTuto = null;
    cb?.();
  }
  $("[data-next]", tuto).addEventListener("click", () => (step < STEPS.length - 1 ? (step++, drawStep()) : endTuto()));
  $("[data-prev]", tuto).addEventListener("click", () => step > 0 && (step--, drawStep()));
  $(".tuto__skip", tuto).addEventListener("click", endTuto);
  tuto.addEventListener("keydown", (e) => {
    if (e.key === "Escape") endTuto();
    if (e.key === "ArrowRight") $("[data-next]", tuto).click();
    if (e.key === "ArrowLeft") $("[data-prev]", tuto).click();
  });
  OS.tutorial = showTuto;
  $("#guide-btn")?.addEventListener("click", () => showTuto());

  /* =================================================================
     4. RÉINITIALISATION
     ================================================================= */
  const confirmBox = document.createElement("div");
  confirmBox.className = "tuto confirm";
  confirmBox.hidden = true;
  confirmBox.setAttribute("role", "alertdialog");
  confirmBox.setAttribute("aria-modal", "true");
  confirmBox.innerHTML = `<div class="tuto__card confirm__card">
      <span class="confirm__ico">${ICONS.alert || ""}</span>
      <h2 class="tuto__t">Recommencer l’enquête depuis le début ?</h2>
      <p class="tuto__b">Vous serez déconnecté de la session d’Aaron et tout reviendra à l’état d’origine : réseau coupé, chat de Fallen non lu, pièces, déductions, notes, captures… Cette action est définitive.</p>
      <div class="tuto__nav">
        <button type="button" class="net-btn net-btn--ghost" data-no>Annuler</button>
        <button type="button" class="net-btn net-btn--danger" data-yes>Recommencer de zéro</button>
      </div>
    </div>`;
  document.body.appendChild(confirmBox);
  function askRestart() {
    const sm = $("#start-menu");
    if (sm) sm.hidden = true;
    confirmBox.hidden = false;
    $("[data-no]", confirmBox).focus();
  }
  OS.restart = askRestart;
  $("#reset-btn")?.addEventListener("click", askRestart);
  // Tout bouton [data-restart] (écran de verrouillage, fin d'enquête…) propose de recommencer
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-restart]")) {
      e.preventDefault();
      askRestart();
    }
  });
  $("[data-no]", confirmBox).addEventListener("click", () => (confirmBox.hidden = true));
  $("[data-yes]", confirmBox).addEventListener("click", () => {
    store.reset();
    try {
      Object.keys(localStorage).filter((k) => /^gpdos|^chim/i.test(k)).forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    document.body.classList.add("is-restarting");
    setTimeout(() => location.reload(), 350);
  });

  /* =================================================================
     5. NOTES (bloc-notes sauvegardé)
     ================================================================= */
  const notesArea = $("#notes-textarea");
  if (notesArea) {
    notesArea.value = store.get("notes", notesArea.value);
    notesArea.addEventListener("input", () => store.set("notes", notesArea.value));
  }

  /* =================================================================
     6. OUVERTURE DE SESSION
     ================================================================= */
  const resume = $("#lock-resume");
  if (resume) {
    resume.hidden = !store.get("visited", false);
    if (!resume.hidden) resume.insertAdjacentHTML("afterend", '<button type="button" class="lock__restart" data-restart>Recommencer l’enquête depuis le début</button>');
  }

  document.addEventListener("os:login", () => {
    const returning = store.get("visited", false);
    store.set("visited", true);
    setTimeout(
      () =>
        OS.toast(
          returning ? "Bon retour, chef Sélina" : "Session ouverte",
          returning ? "Votre progression a été restaurée." : "Poste GPD-OS sécurisé. Toute action est journalisée.",
          "shield"
        ),
      500
    );
    const afterBrief = () => {
      if (!isOnline()) {
        trayNet.classList.add("is-attention");
        setTimeout(
          () => OS.toast("Aucune connexion réseau", "Touchez l’icône Wi-Fi pour reconnecter le poste.", "wifi-off", () => openFly("net")),
          900
        );
      } else {
        setTimeout(chatNudge, 2200);
      }
    };
    if (!store.get("tutoDone", false)) setTimeout(() => showTuto(afterBrief), 900);
    else afterBrief();
  });

  /* ---------- Démarrage ---------- */
  paintNet();
  paintSound();
  paintBatteryIcon();
  paintBadge();
  applyScreen();
  // Pictogrammes des nouveaux boutons (menu Démarrer, barre des tâches, fenêtre base de données)
  $$("[data-ico]").forEach((el) => {
    const k = el.dataset.ico;
    if (ICONS[k] && !el.innerHTML.trim() && !el.classList.contains("window") && !el.classList.contains("icon")) el.innerHTML = ICONS[k];
  });
})();
