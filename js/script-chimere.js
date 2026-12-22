/* =====================================================================
   CHIMÈRE — Page « L'univers »
   Galerie cinéma : flèches, miniatures, clavier, glissement tactile.
   Parallaxe douce sur la bannière de la fable.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.getElementById("stage");
  const slides = [...document.querySelectorAll(".slide")];
  const thumbs = document.getElementById("thumbs");
  const nEl = document.getElementById("stage-n");
  const totalEl = document.getElementById("stage-total");
  const textEl = document.getElementById("stage-text");
  const pad = (n) => String(n).padStart(2, "0");
  let index = 0;

  if (stage && slides.length) {
    totalEl.textContent = pad(slides.length);

    // Fond flou de chaque planche + miniatures
    slides.forEach((s, i) => {
      const src = s.querySelector("img").getAttribute("src");
      s.style.setProperty("--bg", `url("${s.querySelector("img").src}")`); // URL absolue : sinon résolue depuis css/
      s.setAttribute("role", "group");
      s.setAttribute("aria-roledescription", "illustration");
      s.setAttribute("aria-label", `${i + 1} sur ${slides.length}`);

      const b = document.createElement("button");
      b.type = "button";
      b.className = "thumb";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", `Illustration ${i + 1}`);
      b.innerHTML = `<img src="${src}" alt="" loading="lazy" decoding="async" />`;
      b.addEventListener("click", () => go(i));
      thumbs?.appendChild(b);
    });
    const thumbBtns = [...(thumbs?.children || [])];

    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, k) => {
        s.classList.toggle("is-active", k === index);
        s.setAttribute("aria-hidden", String(k !== index));
        // Charge l'image active et la suivante
        if (k === index || k === (index + 1) % slides.length) s.querySelector("img").loading = "eager";
      });
      thumbBtns.forEach((t, k) => {
        t.setAttribute("aria-selected", String(k === index));
        t.tabIndex = k === index ? 0 : -1;
      });
      const t = thumbBtns[index];
      if (t && thumbs.scrollWidth > thumbs.clientWidth) {
        thumbs.scrollTo({ left: t.offsetLeft - thumbs.clientWidth / 2 + t.offsetWidth / 2, behavior: "smooth" });
      }
      nEl.textContent = pad(index + 1);
      textEl.textContent = slides[index].dataset.caption || "";
      textEl.classList.remove("is-changing");
      void textEl.offsetWidth;
      textEl.classList.add("is-changing");
    };

    stage.querySelector(".stage__arrow--prev").addEventListener("click", () => go(index - 1));
    stage.querySelector(".stage__arrow--next").addEventListener("click", () => go(index + 1));

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      }
    });
    thumbs?.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        go(index + (e.key === "ArrowRight" ? 1 : -1));
        thumbBtns[index].focus({ preventScroll: true });
      }
    });

    // Glissement tactile
    let x0 = null;
    let y0 = null;
    const vp = stage.querySelector(".stage__viewport");
    vp.addEventListener(
      "touchstart",
      (e) => {
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
      },
      { passive: true }
    );
    vp.addEventListener(
      "touchend",
      (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        const dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
        x0 = y0 = null;
      },
      { passive: true }
    );

    go(0);
  }

  /* ---------- Parallaxe de la fable ---------- */
  const banner = document.querySelector(".fable__banner");
  const img = banner?.querySelector("img");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (banner && img && !reduce) {
    let ticking = false;
    const update = () => {
      const r = banner.getBoundingClientRect();
      const progress = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      if (progress > -0.1 && progress < 1.1) {
        img.style.setProperty("--parallax", `${(-progress * 16).toFixed(2)}%`);
      }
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

  /* ---------- Liens pas encore renseignés ---------- */
  document.querySelectorAll('a[aria-disabled="true"]').forEach((a) =>
    a.addEventListener("click", (e) => e.preventDefault())
  );
});
