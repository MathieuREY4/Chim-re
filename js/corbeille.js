const trashWindow = document.getElementById("trash-window");
const trashContent = document.querySelector("#trash-window .trash-content");
const fileListView = document.getElementById("file-list-view");
const fileDetailView = document.getElementById("file-detail-view");
const detailTitle = document.getElementById("detail-title");
const detailDate = document.getElementById("detail-date");
const detailContent = document.getElementById("detail-content");
const backToListBtn = document.querySelector(".back-to-list-btn");
const restoreFileBtn = document.getElementById("restore-file-btn");
const fileReaderWindow = document.getElementById("file-reader-window");
const fileReaderTitle = document.getElementById("file-reader-title");
const fileReaderBody = document.getElementById("file-reader-body");

let currentFile = null;

const notes = [
  {
    id: "rapport-313",
    title: "Rapport d'Agent 313",
    date: "14/08/2034",
    content:
      "Une voiture suspecte a été aperçue près du secteur industriel. L'information n'est pas dans le rapport officiel. Agent : 313. Confiance limitée.",
    icon: "file-doc",
    restored: false,
    dataType: "reports",
    fileContent: `<div class="restored-report">
        <h3>[CONFIDENTIEL] Rapport Additionnel - 14/08/2034</h3>
        <p><strong>Sujet :</strong> Anomalie dans le Secteur Industriel</p>
        <p>Une voiture suspecte (Plaque 4X87Z-G) a été aperçue près de l'ancien entrepôt à 02h15. Le véhicule appartient à une entreprise de sécurité privée non listée dans nos registres. Agent 313 a jugé l'information digne d'intérêt.</p>
        <p>Action requise : Vérification des registres financiers de la société.</p>
      </div>`,
  },
  {
    id: "image-crypt",
    title: "Photo de la scène",
    date: "16/08/2034",
    content:
      "Image cryptée. Nécessite l'outil d'analyse forensique pour être visualisée. Détails : Type de fichier inconnu. Poids : 4.2 MB",
    icon: "file-img",
    restored: false,
    dataType: "photos",
    imageURL: "./assets/web/tyler.webp",
  },
  {
    // Note lisible mais non restaurable : elle donne la règle de la clé Wi-Fi
    id: "note-dsi",
    title: "Note de service DSI — Clés Wi-Fi",
    date: "02/08/2034",
    content:
      "DIRECTION DES SYSTÈMES D’INFORMATION — Commissariat central de Golza\n" +
      "Note de service n° DSI-2034-117 · Diffusion : unité spéciale\n\n" +
      "À la suite d’un incident de sécurité, toutes les clés du réseau Wi-Fi GPD-COMMISSARIAT ont été renouvelées. " +
      "Chaque poste dispose désormais d’une clé personnelle, construite selon la règle suivante :\n\n" +
      "GOLZA + matricule de l’agent, sans espace ni tiret.\n\n" +
      "Exemple : pour le matricule 1234-B, la clé est GOLZA1234B.\n\n" +
      "Merci de mémoriser votre clé et de détruire cette note après lecture.\n" +
      "— Le responsable de la sécurité informatique",
    icon: "file-doc",
    restored: false,
    restorable: false,
  },
];
const TRASH_KEY = "trashRestored";

function openFileReader(file) {
  const fileReaderWindow = document.getElementById("file-reader-window");
  const fileReaderTitle = document.getElementById("file-reader-title");
  const fileReaderBody = document.getElementById("file-reader-body");

  if (fileReaderWindow && fileReaderTitle && fileReaderBody) {
    fileReaderTitle.textContent = file.title;
    fileReaderBody.textContent =
      file.fileContent || file.content || "Contenu du fichier non disponible.";
    fileReaderWindow.classList.remove("hidden");
  }
}

function addIconToDesktop(file, silent = false) {
  const container = document.querySelector(".desktop-icons");

  if (!container) {
    console.error("Conteneur des icônes du bureau non trouvé.");
    return;
  }

  const newIcon = document.createElement("button");
  newIcon.type = "button";
  newIcon.classList.add("icon", "icon--restored");
  newIcon.dataset.ico = file.dataType === "photos" ? "photo" : "folder";

  newIcon.setAttribute("data-window", file.dataType);
  newIcon.setAttribute("id", `restored-${file.id}`);

  newIcon.innerHTML = `
    <span class="app-ico"></span>
    <span class="icon__label">${file.title}</span>
  `;

  container.appendChild(newIcon);
  if (!silent) window.OS?.toast?.("Fichier restauré", `« ${file.title} » a été restauré.`, file.dataType === "photos" ? "photo" : "folder");
}

function showFileDetail(note) {
  currentFile = note;

  detailTitle.textContent = note.title;
  detailDate.textContent = note.date;
  detailContent.textContent = note.content;

  if (restoreFileBtn) {
    restoreFileBtn.hidden = note.restorable === false;
    if (note.restored) {
      restoreFileBtn.textContent = "Fichier déjà restauré";
      restoreFileBtn.disabled = true;
    } else {
      restoreFileBtn.textContent = "Restaurer le fichier sur le bureau";
      restoreFileBtn.disabled = false;
    }
  }

  fileListView.classList.add("hidden");
  fileDetailView.classList.remove("hidden");
}

function showFileList() {
  fileListView.classList.remove("hidden");
  fileDetailView.classList.add("hidden");
  currentFile = null;
}

// Restaure un fichier sur le bureau (silent : restauration depuis la sauvegarde)
function restoreFile(file, silent = false) {
    addIconToDesktop(file, silent);

    if (file.dataType === "reports") {
      const reportsContent = document.querySelector(
        "#reports-window .reports-content"
      );
      if (reportsContent) {
        reportsContent.insertAdjacentHTML(
          "afterbegin",
          file.fileContent
        );
      }
    } else if (file.dataType === "photos") {
      const photosContainer = document.getElementById("photos-container");
      if (photosContainer && file.imageURL) {
        // Même structure que les autres fichiers de la galerie (.file-display),
        // sinon la photo restaurée est invisible et ne peut pas être glissée dans l'outil d'analyse
        const fileCount =
          photosContainer.querySelectorAll(".file-display").length + 1;
        const fileDisplay = document.createElement("div");
        fileDisplay.className = "file-display";
        fileDisplay.draggable = true;
        fileDisplay.tabIndex = 0;
        fileDisplay.setAttribute("role", "button");
        fileDisplay.dataset.desc = "Restauré depuis la corbeille";
        fileDisplay.innerHTML = `
          <img src="${file.imageURL}" class="gallery-photo" alt="${file.title}" />
          <span class="file-icon" aria-hidden="true">${(window.OS_ICONS || {})["file-img"] || ""}</span>
          <span class="file-label">FICHIER_${String(fileCount).padStart(3, "0")}.dat</span>
          <span class="file-desc">Restauré depuis la corbeille</span>`;
        const instruction = document.getElementById("photos-instruction");
        photosContainer.insertBefore(fileDisplay, instruction);
      }
    }

    file.restored = true;
    document.querySelector(`.trash-file[data-id="${file.id}"]`)?.remove();
    if (!silent && window.OSStore) {
      const list = window.OSStore.get(TRASH_KEY, []);
      if (!list.includes(file.id)) window.OSStore.set(TRASH_KEY, [...list, file.id]);
    }
}

function initTrash() {
  // Fichiers déjà restaurés lors d'une visite précédente
  const saved = (window.OSStore && window.OSStore.get(TRASH_KEY, [])) || [];
  notes.forEach((n) => saved.includes(n.id) && (n.restored = true));

  if (trashContent) {
    trashContent.innerHTML = "";

    notes.forEach((note) => {
      if (!note.restored) {
        const div = document.createElement("div");
        div.classList.add("trash-file");
        div.setAttribute("data-id", note.id);

        div.innerHTML = `
                <span class="trash-file-icon">${(window.OS_ICONS || {})[note.icon] || ""}</span>
                <span>${note.title}</span>
              `;

        div.addEventListener("click", () => {
          showFileDetail(note);
        });

        trashContent.appendChild(div);
      }
    });
  }

  if (restoreFileBtn) {
    restoreFileBtn.addEventListener("click", () => {
      if (currentFile && !currentFile.restored && currentFile.restorable !== false) {
        restoreFile(currentFile);
        restoreFileBtn.textContent = "Fichier restauré !";
        restoreFileBtn.disabled = true;
        currentFile = null;
        showFileList();
        // Ferme la corbeille (et son bouton dans la barre des tâches)
        trashWindow?.querySelector(".close-btn")?.click();
      }
    });
  }

  if (backToListBtn) {
    backToListBtn.addEventListener("click", showFileList);
  }
}

initTrash();
notes.filter((n) => n.restored).forEach((n) => restoreFile(n, true));


// Fichiers déposés dans la corbeille au fil de l'enquête (ouverture personnalisée)
window.Trash = {
  add({ id, title, icon = "file-doc", onOpen }) {
    if (!trashContent || trashContent.querySelector(`.trash-file[data-id="${id}"]`)) return;
    const div = document.createElement("div");
    div.className = "trash-file trash-file--new";
    div.dataset.id = id;
    div.innerHTML = `<span class="trash-file-icon">${(window.OS_ICONS || {})[icon] || ""}</span><span>${title}</span>`;
    div.addEventListener("click", () => onOpen && onOpen());
    trashContent.prepend(div);
  },
};
