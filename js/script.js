/* =====================================================================
   CHIMÈRE — Page d'accueil
   - Intro : on frappe à la porte, on tourne la poignée, la porte s'ouvre
   - Parallaxe de la section Fallen
   ===================================================================== */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------
     INTRO
     --------------------------------------------------------------- */
  const intro = document.getElementById("intro");
  const door = document.getElementById("door");
  const handle = document.getElementById("door-handle");
  const skipBtn = document.getElementById("intro-skip");
  const knocks = intro ? intro.querySelectorAll(".intro__knock span") : [];

  let timers = [];
  let opening = false;

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  function knock(i) {
    door.classList.remove("is-knocking");
    void door.offsetWidth; // relance l'animation
    door.classList.add("is-knocking");
    if (knocks[i]) knocks[i].classList.add("is-on");
  }

  function showIntro() {
    if (!intro) return;
    clearTimers();
    opening = false;
    intro.classList.remove("is-done", "is-ready", "is-opening", "is-entering");
    handle.classList.remove("is-turned");
    knocks.forEach((k) => k.classList.remove("is-on"));
    intro.classList.add("is-active");
    document.body.classList.add("intro-open");
    window.scrollTo(0, 0);

    if (reduceMotion) {
      knocks.forEach((k) => k.classList.add("is-on"));
      intro.classList.add("is-ready");
      handle.focus({ preventScroll: true });
      return;
    }

    // Toc. Toc. Toc.
    [700, 1250, 1800].forEach((t, i) => later(() => knock(i), t));
    later(() => {
      intro.classList.add("is-ready");
      handle.focus({ preventScroll: true });
    }, 2600);
  }

  function finishIntro() {
    try {
      sessionStorage.setItem("doorPassed", "true");
    } catch (e) {}
    intro.classList.add("is-done");
    root.classList.remove("intro-pending");
    document.body.classList.remove("intro-open");
    later(() => {
      intro.classList.remove("is-active", "is-opening", "is-entering");
    }, 1000);
    const main = document.getElementById("contenu");
    if (main) main.focus({ preventScroll: true });
  }

  function openDoor() {
    if (opening) return;
    opening = true;
    clearTimers();
    intro.classList.add("is-ready");
    handle.classList.add("is-turned");

    if (reduceMotion) {
      later(finishIntro, 300);
      return;
    }
    later(() => intro.classList.add("is-opening"), 420); // le pêne se libère, la porte pivote
    later(() => intro.classList.add("is-entering"), 2000); // on avance dans l'obscurité
    later(finishIntro, 3400);
  }

  if (intro && door && handle) {
    handle.addEventListener("click", openDoor);
    skipBtn.addEventListener("click", () => {
      clearTimers();
      finishIntro();
    });
    intro.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        clearTimers();
        finishIntro();
      }
    });

    if (root.classList.contains("intro-pending")) showIntro();

    // "Accueil" depuis la page d'accueil : on rejoue la porte
    document.querySelectorAll("[data-replay-intro]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showIntro();
      });
    });
  }

  /* ---------------------------------------------------------------
     PARALLAXE (section Fallen)
     --------------------------------------------------------------- */
  const fallen = document.querySelector(".fallen");
  const fallenImg = document.querySelector(".fallen__bg img");
  if (fallen && fallenImg && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const r = fallen.getBoundingClientRect();
      const progress = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      fallenImg.style.setProperty("--parallax", `${(progress * -60).toFixed(1)}px`);
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }
})();
