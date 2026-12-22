/* =====================================================================
   CHIMÈRE — Page « Le Livre »
   Génère l'étagère des tomes, gère le retournement des livres 3D
   et le carrousel tactile (mobile / tablette).
   ===================================================================== */

// Pour ajouter le résumé d'un tome, remplissez simplement « resume ».
// Un tome sans résumé s'affiche comme un dossier « scellé ».
const TOMES = [
  {
    numero: "I",
    titre: "Tuer, tu hais, tu es",
    image: "assets/web/tome1.webp",
    statut: "Disponible",
    resume:
      "Dans l’obscurité de la ville de Golza, la nuit devient le théâtre de l’horreur. <em>Chimère</em> nous plonge dans un monde où les cicatrices du passé et la quête de justice se croisent…",
  },
  { numero: "II", titre: "Des roses et du sang", image: "assets/web/tome2.webp", statut: "Dossier scellé", resume: "" },
  { numero: "III", titre: "Une bougie dans les ténèbres", image: "assets/web/tome3.webp", statut: "Dossier scellé", resume: "" },
  { numero: "IV", titre: "Le jeu des ancres", image: "assets/web/tome4.webp", statut: "Dossier scellé", resume: "" },
  { numero: "V", titre: "Le jour où le soleil s’est enrhumé", image: "assets/web/tome5.webp", statut: "Dossier scellé", resume: "" },
  { numero: "VI", titre: "Et le loup dit à l’agneau", image: "assets/web/tome6.webp", statut: "Dossier scellé", resume: "" },
  { numero: "VII", titre: "Ceux qui tissent la nuit", image: "assets/web/tome7.webp", statut: "Dossier scellé", resume: "" },
  { numero: "VIII", titre: "La galerie des larmes", image: "assets/web/tome8.webp", statut: "Dossier scellé", resume: "" },
];

document.addEventListener("DOMContentLoaded", () => {
  const list = document.querySelector(".shelf__list");
  const track = document.getElementById("shelf-track");
  const count = document.getElementById("shelf-count");
  const bar = document.getElementById("shelf-bar");
  const prev = document.querySelector('[data-shelf="prev"]');
  const next = document.querySelector('[data-shelf="next"]');

  /* ---------- Construction de l'étagère ---------- */
  if (list) {
    list.innerHTML = TOMES.map((t, i) => {
      const back = t.resume
        ? `<span class="book3d__face book3d__back">
             <span class="book3d__back-kicker">Tome ${t.numero}</span>
             <span>${t.resume}</span>
             <span class="book3d__back-sign">Nexx</span>
           </span>`
        : `<span class="book3d__face book3d__back book3d__back--sealed">
             <span class="book3d__back-kicker">Tome ${t.numero}</span>
             <span class="seal-stamp">Scellé</span>
             <span>Le contenu de ce dossier n’a pas encore été rendu public.</span>
           </span>`;
      return `<li class="tome${i === 0 ? " is-current" : ""}" data-index="${i}">
          <button class="book3d" type="button" aria-pressed="false"
            aria-label="Tome ${t.numero}, ${t.titre} : retourner le livre pour lire la quatrième de couverture">
            <span class="book3d__obj">
              <span class="book3d__face book3d__front">
                <img src="${t.image}" alt="" width="800" height="1200" decoding="async" />
              </span>
              <span class="book3d__face book3d__spine" aria-hidden="true"><span>CHIMÈRE · ${t.numero}</span></span>
              <span class="book3d__face book3d__pages" aria-hidden="true"></span>
              ${back}
            </span>
            <span class="book3d__shadow" aria-hidden="true"></span>
          </button>
          <p class="tome__meta">
            <span class="tome__num">Tome ${t.numero}</span>
            <span class="tome__title">${t.titre}</span>
            <span class="tome__status${t.resume ? " tome__status--live" : ""}">${t.statut}</span>
          </p>
        </li>`;
    }).join("");
  }

  /* ---------- Retournement ---------- */
  const flip = (book, force) => {
    const on = book.classList.toggle("is-flipped", force);
    book.setAttribute("aria-pressed", String(on));
    return on;
  };

  const tomes = [...document.querySelectorAll(".tome")];
  let current = 0;

  tomes.forEach((tome, i) => {
    const book = tome.querySelector(".book3d");
    book.addEventListener("click", () => {
      // Sur mobile, un tap sur un livre voisin le centre d'abord
      if (isCarousel() && i !== current) {
        goTo(i);
        return;
      }
      flip(book);
    });
  });

  // Livre à la une : bouton + clic direct sur le livre
  const heroBook = document.querySelector(".book3d--hero");
  const heroBtn = document.querySelector("[data-flip-hero]");
  if (heroBook && heroBtn) {
    const label = heroBtn.querySelector("span");
    const sync = (on) => {
      heroBtn.setAttribute("aria-pressed", String(on));
      label.textContent = on ? "Voir la couverture" : "Lire la quatrième";
    };
    heroBtn.addEventListener("click", () => sync(flip(heroBook)));
    heroBook.addEventListener("click", () => sync(flip(heroBook)));
  }

  /* ---------- Carrousel (< 1000px) ---------- */
  const isCarousel = () => window.matchMedia("(max-width: 999px)").matches;

  const update = (i) => {
    current = i;
    tomes.forEach((t, k) => t.classList.toggle("is-current", k === i));
    if (count) count.textContent = `${String(i + 1).padStart(2, "0")} / ${String(tomes.length).padStart(2, "0")}`;
    if (bar) bar.style.transform = `translateX(${i * 100}%)`;
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === tomes.length - 1;
  };

  const goTo = (i) => {
    const tome = tomes[Math.max(0, Math.min(tomes.length - 1, i))];
    if (!tome || !track) return;
    const left = tome.offsetLeft + tome.offsetWidth / 2 - track.clientWidth / 2;
    track.scrollTo({ left, behavior: "smooth" });
  };

  if (track && tomes.length) {
    let raf = 0;
    track.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          if (!isCarousel()) return;
          const mid = track.scrollLeft + track.clientWidth / 2;
          let best = 0;
          let dist = Infinity;
          tomes.forEach((t, k) => {
            const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid);
            if (d < dist) {
              dist = d;
              best = k;
            }
          });
          if (best !== current) {
            // Un livre qui quitte le centre se referme
            const old = tomes[current].querySelector(".book3d");
            if (old.classList.contains("is-flipped")) flip(old, false);
            update(best);
          }
        });
      },
      { passive: true }
    );

    track.addEventListener("keydown", (e) => {
      if (!isCarousel()) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(current - 1);
      }
    });

    prev?.addEventListener("click", () => goTo(current - 1));
    next?.addEventListener("click", () => goTo(current + 1));
    update(0);
  }
});
