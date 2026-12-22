// Définir les données des points d'intérêt
const pointsOfInterest = {
  "poi-orphelinat": {
    title: "Orphelinat de Golza",
    image: "./assets/web/tome5.webp", // Remplacez par le chemin de votre image
    description:
      "Cet orphelinat abandonné a été le dernier lieu de résidence de Fallen avant sa disparition. Les rumeurs disent que d'étranges événements s'y sont produits, mais aucune preuve n'a été trouvée.",
  },
  "poi-industriel": {
    title: "Secteur industriel",
    image: "./assets/industriel-pic.jpg", // Remplacez par le chemin de votre image
    description:
      "La zone industrielle, autrefois un centre d'activité, est maintenant en grande partie à l'abandon. C'est un point de rencontre connu des gangs locaux et des trafiquants. La police y a mené plusieurs opérations.",
  },
  "poi-entrepot": {
    title: "Ancien entrepôt",
    image: "./assets/entrepot-pic.jpg", // Remplacez par le chemin de votre image
    description:
      "Le rapport d'enquête indique que Fallen a été aperçu pour la dernière fois près de cet ancien entrepôt. Le bâtiment est délabré et sert probablement de repaire. Une surveillance accrue est nécessaire.",
  },
  "poi-north": {
    title: "Quartier Nord",
    image: "./assets/quartier-nord-pic.jpg", // Remplacez par le chemin de votre image
    description:
      "Le quartier Nord est connu pour son taux de criminalité élevé. C'est un terrain fertile pour les activités illégales. Il est fort probable que certains indices se trouvent dans ce secteur.",
  },
  "poi-south": {
    title: "Quartier Sud",
    image: "./assets/quartier-sud-pic.jpg", // Remplacez par le chemin de votre image
    description:
      "Le quartier Sud est une zone résidentielle. Les habitants ont signalé des bruits étranges et des allers-retours suspects la nuit. Il est possible que le suspect se soit réfugié dans l'une des maisons abandonnées.",
  },
};

// Sélecteurs d'éléments de la carte
const cityMapImg = document.querySelector(".city-map-img");
const mapOverlay = document.querySelector(".map-overlay");
const poiDetailsContainer = document.getElementById("poi-details-container");
const poiTitle = document.getElementById("poi-title");
const poiImage = document.getElementById("poi-image");
const poiDescription = document.getElementById("poi-description");
const backToMapBtn = document.getElementById("back-to-map-btn");
const pois = document.querySelectorAll(".poi");
const mapContent = document.querySelector(".map-content");

// Mobile : la carte occupe toute la hauteur et défile latéralement ; on la centre à l’ouverture
function centerMap() {
  if (!mapContent) return;
  requestAnimationFrame(() => {
    // Le point de l’orphelinat est cadré dans le premier tiers de l’écran : son nom reste lisible
    const poi = document.getElementById("poi-orphelinat");
    const box = mapContent.querySelector(".map-responsive-container");
    const x = poi && box ? box.offsetLeft + (parseFloat(poi.style.left) / 100) * box.offsetWidth : mapContent.scrollWidth / 2;
    mapContent.scrollLeft = Math.max(0, x - mapContent.clientWidth * 0.3);
  });
}
document.getElementById("map-window")?.addEventListener("os:open", centerMap);
// L'indication « Glissez » disparaît au premier glissement du joueur (pas au cadrage automatique)
["touchstart", "pointerdown", "wheel"].forEach((ev) =>
  mapContent?.addEventListener(ev, () => mapContent.classList.add("is-swiped"), { once: true, passive: true })
);
pois.forEach((poi) =>
  poi.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      poi.click();
    }
  })
);

// Gérer les clics sur les points d'intérêt (POI)
pois.forEach((poi) => {
  poi.addEventListener("click", (event) => {
    const poiId = event.currentTarget.id;
    document.dispatchEvent(new CustomEvent("map:poi", { detail: { id: poiId } }));
    const poiData = pointsOfInterest[poiId];
    if (poiData) {
      // Masquer la carte et l'overlay, et afficher les détails
      cityMapImg.classList.add("hidden");
      mapOverlay.classList.add("hidden");
      poiDetailsContainer.classList.remove("hidden");
      mapContent?.classList.add("is-detail");
      if (mapContent) mapContent.scrollTop = 0;

      // Mettre à jour le contenu de la vue détaillée
      poiTitle.textContent = poiData.title;
      // Photo absente : on masque simplement le cadre au lieu d'afficher une image cassée
      poiImage.hidden = false;
      poiImage.onerror = () => (poiImage.hidden = true);
      poiImage.src = poiData.image;
      poiDescription.textContent = poiData.description;
    }
  });
});

// Gérer le clic sur le bouton de retour
backToMapBtn.addEventListener("click", () => {
  poiDetailsContainer.classList.add("hidden");
  cityMapImg.classList.remove("hidden");
  mapOverlay.classList.remove("hidden");
  mapContent?.classList.remove("is-detail");
  centerMap();
});
