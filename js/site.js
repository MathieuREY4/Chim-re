/* =====================================================================
   CHIMÈRE — Script commun à toutes les pages publiques
   - En-tête qui se densifie au défilement
   - Menu mobile plein écran (accessible : Échap, focus, aria-expanded)
   - Apparitions au défilement ([data-reveal])
   - Rideau de sang entre les pages
   ===================================================================== */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- En-tête ---------- */
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Menu mobile ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("mobile-menu");

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const first = menu.querySelector("a");
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 350);
    }
  }

  if (toggle && menu) {
    menu.setAttribute("aria-hidden", "true");
    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });
    // Si on agrandit la fenêtre au-delà du point de rupture, on ferme le menu
    window.matchMedia("(min-width: 1000px)").addEventListener("change", (mq) => {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Apparitions au défilement ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if ("IntersectionObserver" in window && !reduceMotion) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* ---------- Rideau de transition ---------- */
  // Le rideau est présent dans le HTML (classe is-covering) pour éviter tout flash au chargement
  let curtain = document.querySelector(".page-curtain");
  if (document.body.hasAttribute("data-no-curtain") || reduceMotion) {
    if (curtain) curtain.remove();
    return;
  }
  if (!curtain) {
    curtain = document.createElement("div");
    curtain.className = "page-curtain";
    curtain.setAttribute("aria-hidden", "true");
    document.body.appendChild(curtain);
  }

  function reveal() {
    curtain.classList.remove("is-leaving");
    curtain.classList.remove("is-covering");
    curtain.classList.add("is-revealing");
  }
  // On lève le rideau dès que la page est prête
  requestAnimationFrame(() => requestAnimationFrame(reveal));

  // Retour arrière (cache du navigateur) : ne jamais rester bloqué sur un écran noir
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) reveal();
  });

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;

    const url = new URL(link.href, location.href);
    const samePage = url.pathname === location.pathname && url.search === location.search;
    if (url.origin !== location.origin || url.protocol === "mailto:" || (samePage && url.hash)) return;
    if (!/\.html?$|\/$/.test(url.pathname)) return;

    e.preventDefault();
    curtain.classList.remove("is-revealing");
    curtain.classList.add("is-leaving");
    setTimeout(() => {
      location.href = link.href;
    }, 520);
  });
})();
