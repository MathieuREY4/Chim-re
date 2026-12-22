/* =====================================================================
   GPD-OS — FCI : Fichier central des individus
   On interroge la base avec un nom, un prénom ou un alias : la fiche ne
   sort que si le nom est juste (aucune liste complète n'est affichée).
   Les fiches viennent de js/db-data.js (personnages du roman).
   ===================================================================== */
(function () {
  const win = document.getElementById("database-window");
  const DB = window.GPD_DB || [];
  if (!win || !DB.length) return;

  const store = window.OSStore;
  const ICONS = window.OS_ICONS || {};
  const $ = (s) => win.querySelector(s);
  const form = $("#db-form");
  const input = $("#db-q");
  const result = $("#db-result");
  const historyEl = $("#db-history");
  const countEl = $("#db-count");

  const norm = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  // Identités complètes et homonymes (js/enquete-data.js)
  const ED = window.ENQ_DATA || {};
  Object.entries(ED.dbOverrides || {}).forEach(([name, o]) => {
    const p = DB.find((x) => x.name === name);
    if (p) Object.assign(p, o);
  });
  const SILHOUETTE =
    "data:image/svg+xml," +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100"><rect width="80" height="100" fill="#1b222b"/><circle cx="40" cy="38" r="17" fill="#3a4654"/><path d="M10 100c2-24 14-34 30-34s28 10 30 34z" fill="#3a4654"/></svg>');
  (ED.dbExtras || []).forEach((x) => {
    if (!DB.some((p) => p.name === x.name)) DB.push({ groups: ["Habitants de Golza"], status: "", photo: SILHOUETTE, ...x });
  });

  // Clés de recherche : l'identité complète ouvre la fiche ; un prénom ou un nom seul liste les homonymes
  DB.forEach((p, i) => {
    p.id = i;
    p.full = p.last ? [norm(p.first + " " + p.last), norm(p.last + " " + p.first)] : [norm(p.first)];
    p.parts = [norm(p.first), p.last && norm(p.last)].filter(Boolean);
    p.keys = [...p.full, ...p.parts];
    p.dossier = "GPD-" + String(1031 + ((i * 7919) % 8900)).padStart(4, "0") + "-" + "ABCDEFGHJK"[i % 10];
  });

  function lev(a, b) {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }

  function search(q) {
    const nq = norm(q);
    if (!nq) return { type: "empty" };
    const all = DB.filter((p) => p.full.includes(nq) || p.parts.includes(nq));
    const full = all.filter((p) => p.full.includes(nq));
    // Fiche directe : identité complète (prénom + nom), ou alias unique sans homonyme
    if (full.length === 1 && (nq.includes(" ") || all.length === 1)) return { type: "one", p: full[0] };
    if (all.length) return { type: "many", list: all };
    // Faute de frappe légère : on propose, sans jamais lister la base
    if (nq.length >= 5) {
      let best = null;
      DB.forEach((p) =>
        p.full.forEach((k) => {
          const d = lev(nq, k);
          if (d <= (k.length >= 8 ? 2 : 1) && (!best || d < best.d)) best = { d, p };
        })
      );
      if (best) return { type: "suggest", p: best.p };
    }
    return { type: "none" };
  }

  /* ---------- Rendu ---------- */
  const seen = new Set(store.get("dbSeen", []));
  function renderHistory() {
    const list = [...seen].map((id) => DB[id]).filter(Boolean);
    countEl.textContent = list.length;
    historyEl.innerHTML = list.length
      ? list
          .map(
            (p) => `<li><button type="button" data-id="${p.id}">
              <img src="${p.photo}" alt="" loading="lazy" /><span><strong>${p.name}</strong><small>${p.dossier}</small></span>
            </button></li>`
          )
          .join("")
      : `<li class="db-history__empty">Aucune fiche consultée.</li>`;
    historyEl.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => showRecord(DB[b.dataset.id])));
  }

  function idle() {
    result.innerHTML = `<div class="db-idle">
        <span class="db-idle__ico">${ICONS.db || ""}</span>
        <p class="db-idle__t">Interrogation nominative</p>
        <p class="db-idle__s">Saisissez le prénom et le nom de l’individu (ou son alias). Un prénom ou un nom seul renvoie la liste des homonymes.</p>
        <ul class="db-idle__tips"><li>Accents et majuscules ignorés</li><li>Chaque consultation est journalisée</li></ul>
      </div>`;
  }

  function loading(q) {
    return new Promise((resolve) => {
      const lines = ["Connexion au FCI…", "Interrogation des fichiers nationaux…", "Croisement des alias connus…"];
      result.innerHTML = `<div class="db-loading"><p class="db-loading__q">Requête : « ${q.replace(/</g, "&lt;")} »</p><ol class="db-log"></ol><div class="db-progress"><i></i></div></div>`;
      const log = result.querySelector(".db-log");
      lines.forEach((l, i) =>
        setTimeout(() => {
          log.insertAdjacentHTML("beforeend", `<li>${l}</li>`);
        }, i * 260)
      );
      setTimeout(resolve, 900);
    });
  }

  function showRecord(p) {
    seen.add(p.id);
    store.set("dbSeen", [...seen]);
    renderHistory();
    const dead = /décéd/i.test(p.status);
    const status = dead ? p.status : "Vivant(e) · non recherché(e)";
    const level = p.groups.includes("Au cœur de l’affaire") ? "Dossier sensible · niveau 3" : "Accès standard";
    result.innerHTML = `<article class="db-card${dead ? " is-dead" : ""}">
        <header class="db-card__head">
          <span>Fiche individuelle</span>
          <span class="db-card__no">${p.dossier}</span>
        </header>
        <div class="db-card__main">
          <figure class="db-mug">
            <img src="${p.photo}" alt="Photographie de ${p.name}" />
            <figcaption>${p.dossier}</figcaption>
          </figure>
          <dl class="db-id">
            <div><dt>Nom</dt><dd>${p.last ? p.last.toUpperCase() : "<em>Inconnu</em>"}</dd></div>
            <div><dt>Prénom / alias</dt><dd>${p.first}</dd></div>
            <div><dt>Qualité</dt><dd>${p.role}</dd></div>
            <div><dt>Rattachement</dt><dd>${p.groups.join(" · ")}</dd></div>
            <div><dt>Statut</dt><dd class="db-status">${status}</dd></div>
            <div><dt>Classification</dt><dd>${level}</dd></div>
          </dl>
          ${dead ? `<span class="db-stamp">${p.status}</span>` : ""}
        </div>
        <section class="db-card__notes">
          <p class="fx-h">Observations</p>
          ${p.bio.map((t) => `<p>${t}</p>`).join("")}
        </section>
        <footer class="db-card__foot">Consultation journalisée · A. Sélina · ${new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</footer>
      </article>`;
    result.scrollTop = 0;
    window.OS?.toast?.("Fiche trouvée", `${p.name} · ${p.dossier}`, "db");
    document.dispatchEvent(new CustomEvent("db:record", { detail: { name: p.name } }));
  }

  function showNone(q) {
    result.innerHTML = `<div class="db-none">
        <span class="db-none__ico">${ICONS.search || ""}</span>
        <p class="db-none__t">Aucune correspondance</p>
        <p class="db-none__s">« ${q.replace(/</g, "&lt;")} » n’apparaît dans aucun fichier accessible depuis ce poste. Vérifiez l’orthographe, ou essayez un autre nom.</p>
      </div>`;
  }

  function showMany(list) {
    result.innerHTML = `<div class="db-many">
        <p class="db-many__t">${list.length} fiche${list.length > 1 ? "s" : ""} pour « ${input.value.trim().replace(/</g, "&lt;")} »</p>
        <p class="db-many__s">Recherche partielle : précisez le prénom et le nom pour accéder directement à une fiche.</p>
        <ul>${list
          .map((p) => `<li><button type="button" data-id="${p.id}"><img src="${p.photo}" alt="" /><span><strong>${p.name}</strong><small>${p.role}</small></span></button></li>`)
          .join("")}</ul>
      </div>`;
    result.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => showRecord(DB[b.dataset.id])));
  }

  function showSuggest(p, q) {
    result.innerHTML = `<div class="db-none">
        <span class="db-none__ico">${ICONS.search || ""}</span>
        <p class="db-none__t">Aucune correspondance exacte</p>
        <p class="db-none__s">« ${q.replace(/</g, "&lt;")} » est introuvable. Vouliez-vous dire <button type="button" class="db-suggest">${p.name}</button> ?</p>
      </div>`;
    result.querySelector(".db-suggest").addEventListener("click", () => {
      input.value = p.name;
      showRecord(p);
    });
  }


  /* ---------- Onglet « Véhicules » (fichier des immatriculations) ---------- */
  const VEH = (window.ENQ_DATA && window.ENQ_DATA.vehicles) || [];
  let mode = "ind";
  const plateKey = (v) => v.toUpperCase().replace(/[\s\-_.]/g, "");
  const modeBar = document.createElement("div");
  modeBar.className = "db-mode";
  modeBar.setAttribute("role", "tablist");
  modeBar.innerHTML = `<button type="button" role="tab" data-mode="ind" aria-selected="true">${ICONS.db || ""}Individus</button><button type="button" role="tab" data-mode="veh" aria-selected="false">${ICONS.car || ""}Véhicules</button>`;
  form.before(modeBar);
  const brandT = win.querySelector(".db-brand__t");
  modeBar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mode]");
    if (!b || b.dataset.mode === mode) return;
    mode = b.dataset.mode;
    modeBar.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    input.value = "";
    input.placeholder = mode === "veh" ? "Immatriculation (ex. GZ-1?3-AB)…" : "Prénom et nom, ou alias…";
    if (brandT) brandT.textContent = mode === "veh" ? "FIV — Fichier des immatriculations" : "FCI — Fichier central des individus";
    win.classList.toggle("is-veh", mode === "veh");
    mode === "veh" ? vehIdle() : idle();
  });

  function vehIdle() {
    result.innerHTML = `<div class="db-idle">
        <span class="db-idle__ico">${ICONS.car || ""}</span>
        <p class="db-idle__t">Interrogation par immatriculation</p>
        <p class="db-idle__s">Saisissez une plaque complète ou partielle. Remplacez chaque caractère illisible par <strong>?</strong>.</p>
        <ul class="db-idle__tips"><li>GZ-4?7-AK</li><li>Au moins 4 caractères connus</li></ul>
      </div>`;
  }
  function vehCard(v) {
    result.innerHTML = `<article class="db-card db-card--veh">
        <header class="db-card__head"><span>Fiche véhicule</span><span class="db-card__no">FIV</span></header>
        <div class="db-veh">
          <p class="db-plate"><span>GZ</span>${v.plate.replace(/^GZ-/, "")}</p>
          <dl class="db-id">
            <div><dt>Modèle</dt><dd>${v.model}</dd></div>
            <div><dt>Titulaire</dt><dd>${v.owner}</dd></div>
            <div><dt>Observations</dt><dd>${v.note}</dd></div>
          </dl>
        </div>
        <footer class="db-card__foot">Consultation journalisée · A. Sélina · ${new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</footer>
      </article>`;
    document.dispatchEvent(new CustomEvent("db:vehicle", { detail: { plate: v.plate, clue: v.clue } }));
  }
  function vehSearch(q) {
    const k = plateKey(q);
    if (k.replace(/[?*]/g, "").length < 4) {
      result.innerHTML = `<div class="db-none"><span class="db-none__ico">${ICONS.car || ""}</span><p class="db-none__t">Requête trop large</p><p class="db-none__s">Indiquez au moins 4 caractères connus de la plaque.</p></div>`;
      return;
    }
    const re = new RegExp("^" + k.replace(/[^A-Z0-9?*]/g, "").replace(/\?/g, ".").replace(/\*/g, ".*") + "$");
    const list = VEH.filter((v) => re.test(plateKey(v.plate)));
    if (!list.length) {
      result.innerHTML = `<div class="db-none"><span class="db-none__ico">${ICONS.car || ""}</span><p class="db-none__t">Aucun véhicule</p><p class="db-none__s">Aucune immatriculation ne correspond à « ${q.replace(/</g, "&lt;")} ».</p></div>`;
      return;
    }
    if (list.length === 1) return vehCard(list[0]);
    result.innerHTML = `<div class="db-many"><p class="db-many__t">${list.length} véhicules correspondent</p><ul>${list
      .map((v, i) => `<li><button type="button" data-v="${i}"><span class="db-plate db-plate--sm"><span>GZ</span>${v.plate.replace(/^GZ-/, "")}</span><span><strong>${v.model}</strong><small>${v.owner}</small></span></button></li>`)
      .join("")}</ul></div>`;
    result.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", () => vehCard(list[b.dataset.v])));
  }

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || busy) return;
    busy = true;
    form.classList.add("is-busy");
    await loading(q);
    if (mode === "veh") {
      busy = false;
      form.classList.remove("is-busy");
      return vehSearch(q);
    }
    const r = search(q);
    busy = false;
    form.classList.remove("is-busy");
    if (r.type === "one") showRecord(r.p);
    else if (r.type === "many") showMany(r.list);
    else if (r.type === "suggest") showSuggest(r.p, q);
    else showNone(q);
  });

  win.addEventListener("os:open", () => setTimeout(() => !window.OS?.isMobile() && input.focus(), 80));
  idle();
  renderHistory();
})();
