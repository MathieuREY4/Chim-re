/* =====================================================================
   GPD-OS — Gestionnaire du bureau d'Aaron Sélina
   Icônes, fenêtres (ouvrir, réduire, agrandir, déplacer, redimensionner),
   barre des tâches, menu Démarrer, horloge, notifications.
   Mobile first : en dessous de 760px les applications s'ouvrent en plein écran.
   ===================================================================== */

/* ---------- Icônes (SVG en ligne, aucune ressource externe) ---------- */
const OS_ICONS = (() => {
  const s = (d, extra = "") =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  return {
    folder: s('<path d="M3 7.5A1.5 1.5 0 014.5 6h4l2 2h9A1.5 1.5 0 0121 9.5v8A1.5 1.5 0 0119.5 19h-15A1.5 1.5 0 013 17.5z"/><path d="M7 13h10M7 16h6"/>'),
    mail: s('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
    chat: s('<path d="M4 5h16v11H9l-5 4z"/><rect x="9.5" y="9" width="5" height="4" rx=".8"/><path d="M10.5 9V8a1.5 1.5 0 013 0v1"/>'),
    photo: s('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/>'),
    scope: s('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/><path d="M8 10.5h5M10.5 8v5"/>'),
    map: s('<path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5z"/><path d="M9 4v13M15 6.5v13"/>'),
    lock: s('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.3"/>'),
    terminal: s('<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>'),
    notes: s('<path d="M6 3.5h9l4 4V20a.5.5 0 01-.5.5h-12A.5.5 0 016 20z"/><path d="M15 3.5V8h4M9 12h7M9 15.5h7"/>'),
    calc: s('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/>'),
    grid: s('<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/>'),
    snake: s('<path d="M5 18c0-3 3-3 3-6s-3-3-3-6M5 6h.01"/><path d="M8 12h6c2.5 0 4 1.5 4 3.5S16.5 19 14 19H9"/>'),
    trash: s('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>'),
    wifi: s('<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19" r=".6" fill="currentColor"/>'),
    battery: s('<rect x="2.5" y="7.5" width="17" height="9" rx="2"/><path d="M21.5 10.5v3"/><rect x="4.5" y="9.5" width="11" height="5" rx=".6" fill="currentColor" stroke="none"/>'),
    power: s('<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1011.4 0"/>'),
    logout: s('<path d="M14 4h4.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H14"/><path d="M10 8l-4 4 4 4M6 12h10"/>'),
    bell: s('<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 004 0"/>'),
    shield: s('<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>'),
    "file-img": s('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><circle cx="10" cy="11" r="1.5"/><path d="M6.5 19l4-4 2.5 2.5L15 16l3 3"/>'),
    "file-broken": s('<path d="M6 3h8l4 4v6M6 3v18h6"/><path d="M14 3v4h4"/><path d="M14.5 16.5l5 5M19.5 16.5l-5 5"/>'),
    "file-doc": s('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15h6M9 18h4"/>'),
    fit: s('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    minus: s('<path d="M5 12h14"/>'),
    rotate: s('<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>'),
    split: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18"/>'),
    loupe: s('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/><circle cx="11" cy="11" r="2.5"/>'),
    pin: s('<path d="M12 21s-6-5.5-6-11a6 6 0 0112 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'),
    download: s('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>'),
    db: s('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>'),
    search: s('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),
    "wifi-off": s('<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0" opacity=".35"/><circle cx="12" cy="19" r=".6" fill="currentColor"/><path d="M4 3.5l16 16"/>'),
    "wifi-1": s('<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0" opacity=".3"/><path d="M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19" r=".6" fill="currentColor"/>'),
    "wifi-2": s('<path d="M2.5 9a14 14 0 0119 0" opacity=".3"/><path d="M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19" r=".6" fill="currentColor"/>'),
    volume: s('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>'),
    "volume-off": s('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    help: s('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2V14"/><path d="M12 17.2h.01"/>'),
    reset: s('<path d="M4 12a8 8 0 102.3-5.7"/><path d="M4 4v5h5"/>'),
    check: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    calendar: s('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    plug: s('<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 01-11 0zM12 16.5V21"/>'),
    alert: s('<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3h.01"/>'),
    router: s('<rect x="3" y="13" width="18" height="6.5" rx="1.5"/><path d="M7 16.3h.01M10.5 16.3h.01M8 13l-2-6M16 13l2-6"/>'),
    notebook: s('<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M12 8h4M12 12h4"/>'),
    board: s('<rect x="3" y="4" width="18" height="15" rx="1.5"/><circle cx="7.5" cy="9" r="1.3"/><circle cx="16.5" cy="8.5" r="1.3"/><circle cx="11" cy="15" r="1.3"/><path d="M7.5 9l9-.5L11 15z"/>'),
    globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>'),
    cctv: s('<path d="M3 8l12-3.5 2 6-12 3.5z"/><path d="M15.8 9.6l4.2 1-1 3-3.6-1"/><path d="M7.5 13l1 3.5H4.5V20"/>'),
    wave: s('<path d="M3 12h1.5M7 8.5v7M10.5 5v14M14 8v8M17.5 10v4M21 12h-1"/>'),
    phone: s('<path d="M5.5 3.5h3.5l2 5-2.5 1.6a11 11 0 005.4 5.4l1.6-2.5 5 2v3.5a1.5 1.5 0 01-1.5 1.5A16.5 16.5 0 014 5a1.5 1.5 0 011.5-1.5z"/>'),
    car: s('<path d="M3 16.5v-4.3L5.2 7h13.6l2.2 5.2v4.3z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/><path d="M4 12.2h16"/>'),
    eye: s('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
    play: s('<path d="M8 5.5l10.5 6.5L8 18.5z" fill="currentColor"/>'),
    pause: s('<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="2.6"/>'),
    link: s('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    key: s('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2"/>'),
    "file-txt": s('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15h6M9 18h3"/>'),
  };
})();
window.OS_ICONS = OS_ICONS;

/* Couleur de tuile par application */
const APP_TINT = {
  folder: "#c9a227", mail: "#2f7de1", chat: "#14a37f", photo: "#8a5cf6", scope: "#d3121a",
  map: "#e3742b", lock: "#6b7685", terminal: "#1f2937", notes: "#e0b84a", calc: "#475569",
  grid: "#3b82f6", snake: "#16a34a", trash: "#64748b", db: "#4f46e5",
  shield: "#047857", "wifi-2": "#0e7490", alert: "#b45309", check: "#15803d", calendar: "#be123c",
  notebook: "#a16207", board: "#9a3412", globe: "#0369a1", cctv: "#0f766e", wave: "#7c3aed", phone: "#059669",
  car: "#475569", eye: "#7f1d1d", key: "#b45309", "file-doc": "#64748b", "file-txt": "#64748b",
};
window.APP_TINT = APP_TINT;

function paintIcons(root = document) {
  root.querySelectorAll("[data-ico]").forEach((el) => {
    const key = el.dataset.ico;
    if (!OS_ICONS[key] || el.classList.contains("window")) return;
    // Bouton d'application : l'icône va dans sa tuile .app-ico
    const target = el.classList.contains("icon") ? el.querySelector(".app-ico") : el;
    if (!target || target.dataset.painted === key) return;
    if (target.classList.contains("app-ico") || target.classList.contains("window-ico")) {
      target.style.setProperty("--tint", APP_TINT[key] || "#334155");
    }
    target.innerHTML = OS_ICONS[key];
    target.dataset.painted = key;
  });
}

/* ---------- État ---------- */
const OS = (window.OS = {
  z: 200,
  isMobile: () => window.matchMedia("(max-width: 759px)").matches,
  desktop: document.getElementById("desktop"),
  lockScreen: document.getElementById("login-screen"),
  taskbarIcons: document.getElementById("taskbar-icons"),
});

const SIZES = { xs: [320, 470], s: [440, 520], m: [720, 520], l: [900, 600], xl: [1180, 720] };
let cascade = 0;

/* ---------- Fenêtres ---------- */
function focusWindow(win) {
  if (!win) return;
  document.querySelectorAll(".window.is-focused").forEach((w) => w.classList.remove("is-focused"));
  win.style.zIndex = String(++OS.z);
  win.classList.add("is-focused");
  document.querySelectorAll(".tb-app").forEach((b) => b.classList.toggle("is-active", b.dataset.win === win.id));
}
window.focusWindow = focusWindow;

function placeWindow(win) {
  if (win.dataset.placed || OS.isMobile()) return;
  const [w, h] = SIZES[win.dataset.size] || SIZES.m;
  const vw = window.innerWidth;
  const vh = window.innerHeight - 56; // barre des tâches
  const gap = vw < 1024 ? 12 : 20; // tablette : on exploite toute la largeur
  const width = Math.min(w, vw - gap * 2);
  const height = Math.min(h, vh - gap * 2);
  const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));
  // Cascade légère, mais la fenêtre ne doit jamais déborder de l’écran
  const left = clamp((vw - width) / 2 + (cascade % 5) * 28 - 56, gap, vw - width - gap);
  const top = clamp((vh - height) / 2 + (cascade % 5) * 24 - 40, gap, vh - height - gap);
  cascade++;
  Object.assign(win.style, { width: width + "px", height: height + "px", left: left + "px", top: top + "px" });
  win.dataset.placed = "1";
}

function taskbarButton(win) {
  let btn = document.getElementById(`taskbar-${win.id}`);
  if (btn) return btn;
  btn = document.createElement("button");
  btn.type = "button";
  btn.id = `taskbar-${win.id}`;
  btn.className = "tb-app taskbar-item";
  btn.dataset.win = win.id;
  const name = win.querySelector(".window-name")?.textContent || "Application";
  btn.title = name;
  btn.setAttribute("aria-label", name);
  btn.innerHTML = `<span class="tb-app__ico" style="--tint:${APP_TINT[win.dataset.ico] || "#334155"}">${OS_ICONS[win.dataset.ico] || ""}</span><span class="tb-app__name">${name}</span>`;
  btn.addEventListener("click", () => {
    if (win.classList.contains("hidden")) restoreWindow(win);
    else if (win.classList.contains("is-focused") && !OS.isMobile()) minimizeWindow(win);
    else focusWindow(win);
  });
  OS.taskbarIcons.appendChild(btn);
  return btn;
}

function openWindow(win) {
  if (!win) return;
  closeStart();
  placeWindow(win);
  win.classList.remove("hidden", "is-minimized");
  win.classList.add("is-opening");
  setTimeout(() => win.classList.remove("is-opening"), 260);
  taskbarButton(win).classList.add("is-running");
  focusWindow(win);
  win.dispatchEvent(new CustomEvent("os:open"));
}
OS.open = (id) => openWindow(document.getElementById(id.endsWith("-window") ? id : id + "-window"));

function minimizeWindow(win) {
  win.classList.add("hidden", "is-minimized");
  win.classList.remove("is-focused");
  document.getElementById(`taskbar-${win.id}`)?.classList.remove("is-active");
}
function restoreWindow(win) {
  win.classList.remove("hidden", "is-minimized");
  focusWindow(win);
}
function closeWindow(win) {
  win.classList.add("hidden");
  win.classList.remove("is-focused", "is-minimized", "is-max");
  document.getElementById(`taskbar-${win.id}`)?.remove();
  win.dispatchEvent(new CustomEvent("os:close"));
}
function toggleMaximize(win) {
  if (OS.isMobile()) return;
  win.classList.toggle("is-max");
  win.querySelector(".maximize-btn")?.setAttribute("aria-label", win.classList.contains("is-max") ? "Restaurer" : "Agrandir");
  focusWindow(win);
}

/* Contrôles de fenêtre (délégation : fonctionne aussi pour les fenêtres ajoutées plus tard) */
document.addEventListener("click", (e) => {
  const win = e.target.closest(".window");
  if (!win) return;
  if (e.target.closest(".close-btn") || e.target.closest(".window-back")) closeWindow(win);
  else if (e.target.closest(".minimize-btn")) minimizeWindow(win);
  else if (e.target.closest(".maximize-btn")) toggleMaximize(win);
});
document.addEventListener("pointerdown", (e) => {
  const win = e.target.closest(".window");
  if (win && !win.classList.contains("is-focused")) focusWindow(win);
});
document.addEventListener("dblclick", (e) => {
  const header = e.target.closest(".window-header");
  if (header && !e.target.closest("button")) toggleMaximize(header.closest(".window"));
});

/* Ouverture depuis les icônes (bureau + icônes restaurées par la corbeille) */
const desktopIcons = document.querySelector(".desktop-icons");
desktopIcons?.addEventListener("click", (e) => {
  const icon = e.target.closest(".icon[data-window]");
  if (!icon) return;
  const win = document.getElementById(icon.dataset.window + "-window");
  if (win) openWindow(win);
});
// Les icônes ajoutées dynamiquement reçoivent aussi leur pictogramme
if (desktopIcons) {
  new MutationObserver(() => paintIcons(desktopIcons)).observe(desktopIcons, { childList: true });
}

/* ---------- Déplacement (souris, stylet, doigt sur tablette) ---------- */
let drag = null;
document.addEventListener("pointerdown", (e) => {
  const header = e.target.closest(".window-header");
  if (!header || e.target.closest("button") || OS.isMobile() || e.button > 0) return;
  const win = header.closest(".window");
  if (win.classList.contains("is-max")) return;
  const r = win.getBoundingClientRect();
  drag = { win, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
  header.setPointerCapture(e.pointerId);
  win.classList.add("is-dragging");
});
document.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { win } = drag;
  const maxL = window.innerWidth - 80;
  const maxT = window.innerHeight - 56 - 40;
  win.style.left = Math.min(maxL, Math.max(-win.offsetWidth + 120, e.clientX - drag.dx)) + "px";
  win.style.top = Math.min(maxT, Math.max(0, e.clientY - drag.dy)) + "px";
});
const endDrag = () => {
  if (!drag) return;
  drag.win.classList.remove("is-dragging");
  drag = null;
};
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

/* ---------- Redimensionnement par les coins ---------- */
let rs = null;
document.addEventListener("pointerdown", (e) => {
  const h = e.target.closest(".resize-handle");
  if (!h || OS.isMobile()) return;
  e.preventDefault();
  const win = h.closest(".window");
  if (win.classList.contains("is-max")) return;
  rs = {
    win, dir: [...h.classList].find((c) => c.endsWith("-handle")),
    x: e.clientX, y: e.clientY, w: win.offsetWidth, h: win.offsetHeight, l: win.offsetLeft, t: win.offsetTop,
  };
  h.setPointerCapture(e.pointerId);
  focusWindow(win);
});
document.addEventListener("pointermove", (e) => {
  if (!rs) return;
  const dx = e.clientX - rs.x;
  const dy = e.clientY - rs.y;
  const minW = 300, minH = 220;
  let { w, h, l, t } = rs;
  if (rs.dir.includes("right")) w = Math.max(minW, rs.w + dx);
  if (rs.dir.includes("left")) { w = Math.max(minW, rs.w - dx); l = rs.l + (rs.w - w); }
  if (rs.dir.includes("bottom")) h = Math.max(minH, rs.h + dy);
  if (rs.dir.includes("top")) { h = Math.max(minH, rs.h - dy); t = Math.max(0, rs.t + (rs.h - h)); }
  Object.assign(rs.win.style, { width: w + "px", height: h + "px", left: l + "px", top: t + "px" });
  rs.win.dispatchEvent(new CustomEvent("os:resize"));
});
document.addEventListener("pointerup", () => (rs = null));

/* ---------- Menu Démarrer ---------- */
const startBtn = document.getElementById("start-btn");
const startMenu = document.getElementById("start-menu");
const startApps = document.getElementById("start-apps");

function closeStart() {
  if (!startMenu || startMenu.hidden) return;
  startMenu.hidden = true;
  startBtn.setAttribute("aria-expanded", "false");
}
function openStart() {
  startMenu.hidden = false;
  startBtn.setAttribute("aria-expanded", "true");
  startApps.querySelector("button")?.focus({ preventScroll: true });
}
if (startBtn && startMenu && startApps) {
  // Les applications du menu reprennent les icônes du bureau
  document.querySelectorAll(".desktop-icons .icon[data-window]").forEach((icon) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "start-app";
    b.setAttribute("role", "menuitem");
    const key = icon.dataset.ico;
    b.innerHTML = `<span class="app-ico" style="--tint:${APP_TINT[key] || "#334155"}">${OS_ICONS[key] || ""}</span><span>${icon.querySelector(".icon__label").textContent}</span>`;
    b.addEventListener("click", () => icon.click());
    startApps.appendChild(b);
  });
  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    startMenu.hidden ? openStart() : closeStart();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#start-menu")) closeStart();
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeStart();
});

/* ---------- Horloge ---------- */
function tick() {
  const now = new Date();
  const time = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const short = now.toLocaleDateString("fr-FR");
  document.querySelectorAll("[data-clock]").forEach((el) => {
    el.textContent = { time, date, short }[el.dataset.clock];
  });
}
tick();
setInterval(tick, 10000);

/* ---------- Notifications ---------- */
OS.toast = (title, text = "", ico = "bell", onClick) => {
  const box = document.getElementById("toasts");
  if (!box) return;
  const t = document.createElement(onClick ? "button" : "div");
  if (onClick) t.type = "button";
  t.className = "toast";
  t.innerHTML = `<span class="toast__ico" style="--tint:${APP_TINT[ico] || "#334155"}">${OS_ICONS[ico] || ""}</span><span class="toast__body"><strong></strong><span></span></span>`;
  t.querySelector("strong").textContent = title;
  t.querySelector(".toast__body span").textContent = text;
  // Historique pour le centre de notifications (zone d’horloge)
  document.dispatchEvent(new CustomEvent("os:notify", { detail: { title, text, ico, time: Date.now() } }));
  // Un toucher ferme la notification (et ouvre l’application liée, s’il y en a une)
  t.addEventListener("click", () => { onClick?.(); t.remove(); });
  // Deux notifications maximum à l’écran
  while (box.children.length >= 2) box.firstElementChild.remove();
  box.appendChild(t);
  requestAnimationFrame(() => t.classList.add("is-in"));
  setTimeout(() => {
    t.classList.remove("is-in");
    setTimeout(() => t.remove(), 400);
  }, OS.isMobile() ? 3800 : 5200);
};

/* ---------- Session : verrouiller / éteindre ---------- */
function showLock() {
  closeStart();
  OS.desktop.classList.add("hidden");
  OS.lockScreen.classList.remove("hidden", "is-leaving");
  document.body.classList.remove("is-session");
  const input = document.getElementById("password-input");
  if (input) {
    input.value = "";
    setTimeout(() => input.focus(), 50);
  }
  const err = document.getElementById("login-error");
  if (err) err.textContent = "";
}
OS.lock = showLock;

document.getElementById("lock-btn")?.addEventListener("click", () => {
  // Les fenêtres restent ouvertes derrière l'écran de verrouillage
  document.querySelectorAll(".window:not(.hidden)").forEach((w) => w.classList.add("is-locked-away", "hidden"));
  showLock();
});
document.getElementById("shutdown-btn")?.addEventListener("click", () => {
  document.querySelectorAll(".window").forEach((w) => {
    w.classList.add("hidden");
    w.classList.remove("is-max", "is-focused", "is-locked-away");
  });
  OS.taskbarIcons.innerHTML = "";
  showLock();
});

/* Son global (bouton haut-parleur de la barre des tâches) */
OS.muted = () => !!window.OSStore?.get("muted", false);

OS.onLogin = () => {
  document.body.classList.add("is-session");
  // Restaure les fenêtres laissées ouvertes avant le verrouillage
  document.querySelectorAll(".window.is-locked-away").forEach((w) => w.classList.remove("hidden", "is-locked-away"));
  // La suite (réseau, tutoriel, notifications) est gérée par os-session.js
  document.dispatchEvent(new CustomEvent("os:login"));
};

/* Passage mobile ⇄ bureau : on replace les fenêtres */
window.matchMedia("(max-width: 759px)").addEventListener?.("change", () => {
  document.querySelectorAll(".window").forEach((w) => {
    w.classList.remove("is-max");
    delete w.dataset.placed;
    if (!OS.isMobile() && !w.classList.contains("hidden")) placeWindow(w);
  });
});

paintIcons();
