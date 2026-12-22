/* =====================================================================
   CHIMÈRE — Page « Personnages »
   Filtres par groupe + dossier détaillé (dialog) avec navigation
   clavier, boutons et glissement tactile.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const suspects = [...document.querySelectorAll(".suspect")];
  const filters = [...document.querySelectorAll(".filter")];
  const dialog = document.getElementById("dossier");
  if (!suspects.length) return;

  /* ---------- Filtres ---------- */
  const inGroup = (el, g) => g === "all" || el.dataset.groups.split(" ").includes(g);

  filters.forEach((btn) => {
    const n = btn.querySelector(".filter__n");
    if (n) n.textContent = suspects.filter((s) => inGroup(s, btn.dataset.filter)).length;

    btn.addEventListener("click", () => {
      filters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      let k = 0;
      suspects.forEach((s) => {
        const show = inGroup(s, btn.dataset.filter);
        s.classList.toggle("is-hidden", !show);
        s.classList.remove("is-entering");
        if (show) {
          s.style.setProperty("--d", k++);
          void s.offsetWidth; // relance l'animation
          s.classList.add("is-entering");
        }
      });
    });
  });

  /* ---------- Dossier ---------- */
  if (!dialog || typeof dialog.showModal !== "function") return;

  const $ = (id) => document.getElementById(id);
  const img = $("dossier-img");
  const ref = $("dossier-ref");
  const nameEl = $("dossier-name");
  const role = $("dossier-role");
  const text = $("dossier-text");
  const stamp = $("dossier-stamp");
  const pos = $("dossier-pos");
  let current = 0;
  let opener = null;

  const visible = () => suspects.filter((s) => !s.classList.contains("is-hidden"));

  const fill = (s) => {
    const list = visible();
    const i = list.indexOf(s);
    const num = suspects.indexOf(s) + 1;
    const photo = s.querySelector(".suspect__photo img");
    img.src = photo.getAttribute("src");
    img.alt = "Portrait de " + s.querySelector(".suspect__name").textContent.replace("?", "").trim();
    ref.textContent = "Dossier n° " + String(num).padStart(3, "0") + " · Affaire Fallen";
    nameEl.innerHTML = s.querySelector(".suspect__name").innerHTML;
    role.textContent = s.querySelector(".suspect__role").textContent;
    text.innerHTML = s.querySelector(".suspect__bio").innerHTML;
    stamp.textContent = s.dataset.status === "deceased" ? s.querySelector(".suspect__photo").dataset.label || "Décédé" : s.dataset.groups.includes("coeur") ? "Prioritaire" : "Confidentiel";
    pos.textContent = `${i + 1} / ${list.length}`;
    current = i;
    dialog.querySelector(".dossier__sheet").scrollTop = 0;
    dialog.querySelector(".dossier__body").scrollTop = 0;
  };

  const open = (s, trigger) => {
    opener = trigger;
    fill(s);
    dialog.classList.remove("is-closing");
    dialog.showModal();
    nameEl.focus();
    document.body.style.overflow = "hidden";
  };

  const close = () => {
    if (!dialog.open) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dialog.classList.add("is-closing");
    setTimeout(() => {
      dialog.close();
      dialog.classList.remove("is-closing");
    }, reduce ? 0 : 280);
  };

  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
    opener?.focus();
  });

  const step = (d) => {
    const list = visible();
    const next = list[(current + d + list.length) % list.length];
    fill(next);
    opener = next.querySelector(".suspect__card");
  };

  suspects.forEach((s, k) => {
    const card = s.querySelector(".suspect__card");
    card.dataset.n = "N° " + String(k + 1).padStart(2, "0");
    card.addEventListener("click", () => open(s, card));
  });

  dialog.querySelector("[data-close]").addEventListener("click", close);
  dialog.querySelectorAll("[data-step]").forEach((b) =>
    b.addEventListener("click", () => step(Number(b.dataset.step)))
  );

  // Clic sur le fond = fermeture
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });
  // Échap : on joue l'animation de sortie
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  });

  // Glissement horizontal sur mobile
  let x0 = null;
  let y0 = null;
  dialog.addEventListener(
    "touchstart",
    (e) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    },
    { passive: true }
  );
  dialog.addEventListener(
    "touchend",
    (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
      x0 = y0 = null;
    },
    { passive: true }
  );
});
