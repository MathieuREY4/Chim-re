/* =====================================================================
   GPD-OS — Sauvegarde de la progression (localStorage)
   Tout l'état de la session d'Aaron est rangé sous une seule clé :
   réseau, tutoriel, mails, chat, corbeille, pièces validées, notes…
   Le visiteur peut fermer ou actualiser la page sans rien perdre.
   ===================================================================== */
(function () {
  const KEY = "gpdos:save:v1";
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    data = {};
  }

  let timer = null;
  let frozen = false; // après une remise à zéro : plus aucune écriture avant le rechargement
  const write = () => {
    clearTimeout(timer);
    timer = null;
    if (frozen) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* stockage plein ou navigation privée : on continue sans sauvegarde */
    }
  };
  const persist = () => {
    clearTimeout(timer);
    timer = setTimeout(write, 150);
  };

  window.OSStore = {
    get(key, fallback) {
      return key in data ? data[key] : fallback;
    },
    set(key, value) {
      data[key] = value;
      persist();
    },
    /* Fusionne un objet dans une entrée existante */
    patch(key, obj) {
      data[key] = { ...(data[key] || {}), ...obj };
      persist();
    },
    has(key) {
      return key in data;
    },
    flush: write,
    reset() {
      frozen = true;
      data = {};
      clearTimeout(timer);
      try {
        localStorage.removeItem(KEY);
      } catch {}
    },
  };

  // Dernière écriture avant de quitter la page
  window.addEventListener("pagehide", () => timer && write());
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && timer && write());
})();
