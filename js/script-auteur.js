/* =====================================================================
   CHIMÈRE — Page « Auteur »
   Carte de contact, copie de l'adresse, « tout déplier » de l'entretien.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  /* ---------- Carte de contact ---------- */
  const card = document.querySelector(".contact__card");
  card?.addEventListener("click", () => {
    const open = card.getAttribute("aria-expanded") !== "true";
    card.setAttribute("aria-expanded", String(open));
  });

  /* ---------- Copier l'adresse ---------- */
  const toast = document.getElementById("toast");
  let toastTimer;
  const notify = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2400);
  };

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        notify("Adresse copiée dans le presse-papiers");
      } catch {
        // Repli : sélection manuelle
        const tmp = document.createElement("textarea");
        tmp.value = value;
        tmp.setAttribute("readonly", "");
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        const ok = document.execCommand("copy");
        tmp.remove();
        notify(ok ? "Adresse copiée dans le presse-papiers" : value);
      }
    });
  });

  /* ---------- Entretien : tout déplier / replier ---------- */
  const items = [...document.querySelectorAll(".qa")];
  const toggle = document.querySelector("[data-toggle-all]");
  const sync = () => {
    if (!toggle) return;
    const allOpen = items.every((d) => d.open);
    toggle.textContent = allOpen ? "Tout replier" : "Tout déplier";
    toggle.setAttribute("aria-pressed", String(allOpen));
  };
  toggle?.addEventListener("click", () => {
    const open = !items.every((d) => d.open);
    items.forEach((d) => (d.open = open));
    sync();
  });
  items.forEach((d) => d.addEventListener("toggle", sync));

  // Ouvre la première question pour inviter à la lecture
  if (items[0]) items[0].open = true;
  sync();
});
