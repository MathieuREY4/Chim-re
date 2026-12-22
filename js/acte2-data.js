/* =====================================================================
   GPD-OS — Acte II : « Les Rivières, les Montagnes et les Ancres »
   Contenu narratif de la seconde partie de l'enquête (fictif, inventé
   pour le jeu : à relire par l'auteur). Moteur : js/acte2.js
   ===================================================================== */
(function () {
  const D = window.ENQ_DATA;
  if (!D) return;

  /* ---------- Pièces de l'acte II (épinglées sur le mur) ---------- */
  Object.assign(D.clues, {
    "veh-morel": { kind: "vehicule", title: "Fourgon GZ-447-AK", sub: "Blanchisserie Morel", src: "database", ico: "car" },
    "v-depart": { kind: "video", title: "CAM-SJ-01 · 02:04", sub: "Le fourgon repart, feux éteints", src: "cctv", ico: "cctv" },
    "c-chrono": { kind: "document", title: "Chronologie de la nuit", sub: "12/11/2056 · 23:10 → 02:40", src: "chronologie", ico: "calendar" },
    "d-convoi": { kind: "document", title: "Consignes « RIVIÈRES »", sub: "Document déchiqueté · signé R.C.", src: "corbeille", ico: "file-doc" },
    "c-roberta": { kind: "audition", title: "Audition R. Calvini", sub: "Contradiction : le fourgon", src: "auditions", ico: "file-doc" },
    "c-ody": { kind: "audition", title: "Audition M. Ody", sub: "Contradiction : l’appel au 17", src: "auditions", ico: "file-doc" },
    "c-barre": { kind: "audition", title: "Audition Lt I. Barre", sub: "Contradiction : l’accélérant", src: "auditions", ico: "file-doc" },
    "a-voix": { kind: "audio", title: "Message sans voix", sub: "Numéro inconnu · 03:12", src: "ecoutes", ico: "wave" },
    "d-manifeste": { kind: "document", title: "Manifeste du quai 7", sub: "Navire « Ancre noire » · 03/03/2022", src: "terminal", ico: "terminal" },
    "p-quai": { kind: "photo", title: "Photo du quai 7", sub: "Conteneur frigorifique", src: "analyse", ico: "photo" },
  });

  /* ---------- Fausse piste du fichier des véhicules ---------- */
  D.vehicles.splice(1, 0, {
    plate: "GZ-447-AK",
    model: "Fourgon utilitaire, blanc",
    owner: "Blanchisserie Morel",
    note: "Immobilisé au garage Lefèvre depuis le 02/11/2056 (embrayage). Restitué le 19/11.",
    clue: "veh-morel",
  });
  D.falseLinks = [
    { a: "v-vehicule", b: "veh-morel", text: "Fausse piste : le fourgon de la blanchisserie Morel est immobilisé au garage depuis le 02/11. Il n’a pas pu rouler cette nuit-là." },
    { a: "veh-morel", b: "l-orphelinat", text: "Fausse piste : la blanchisserie livre bien l’orphelinat… mais son fourgon était au garage." },
  ];

  /* ---------- Déductions facultatives de l'acte II ---------- */
  D.links.push(
    {
      a: "v-vehicule",
      b: "v-depart",
      title: "Dix-huit minutes",
      text: "Le fourgon entre à 01:46 et ressort à 02:04, feux éteints. Il est resté dix-huit minutes dans l’enceinte, pendant que la chapelle commençait à brûler.",
    },
    {
      a: "d-convoi",
      b: "p-roberta",
      title: "R.C.",
      text: "Les consignes du convoi « Rivières » sont signées R.C. Roberta Calvini organisait les départs de nuit.",
    },
    {
      a: "d-manifeste",
      b: "p-quai",
      title: "Le quai 7",
      text: "Le manifeste et la photo racontent la même nuit : un conteneur frigorifique chargé sans contrôle douanier, à destination du site « Montagnes ».",
    }
  );

  /* ---------- Pistes du carnet (acte II) ---------- */
  D.goals.push(
    { id: "a2-chrono", act: 2, t: "Reconstituer la chronologie de la nuit du 12/11", hints: ["Application Chronologie : chaque heure se trouve dans une pièce (fadette, vidéos, main courante, rapport).", "L’heure du départ du fourgon ? Les archives de CAM-SJ-01 continuent bien après 01:46."] },
    { id: "a2-dechi", act: 2, req: ["a2-chrono"], t: "Reconstituer le document jeté", hints: ["Quelque chose a été déposé dans la Corbeille.", "Touchez deux bandes pour les échanger, jusqu’à ce que les lignes se raccordent."] },
    { id: "a2-riv", act: 2, req: ["a2-dechi"], t: "Ouvrir le sous-dossier RIVIÈRES", hints: ["Le point de dépôt du convoi est écrit dans le document reconstitué.", "Lieu + numéro, sans espace."] },
    { id: "a2-pv", act: 2, t: "Relever les contradictions des auditions", hints: ["Application Auditions : touchez la déclaration qu’une pièce de l’enquête contredit.", "Un fourgon filmé, un appel au 17 passé depuis la ligne prépayée, un jerrican placé sous scellé."] },
    { id: "a2-voix", act: 2, req: ["a2-pv"], t: "Analyser le message sans voix", hints: ["Un nouveau message est arrivé dans Écoutes.", "Ne l’écoutez pas : regardez-le. Laissez l’analyse spectrale se dessiner jusqu’au bout."] },
    { id: "a2-mont", act: 2, req: ["a2-voix"], t: "Ouvrir le sous-dossier MONTAGNES", hints: ["Le code du site est caché dans le spectre du message.", "Quatre chiffres."] },
    { id: "a2-enigme", act: 2, t: "Répondre à l’énigme de Fallen", hints: ["Fallen attend une réponse dans le chat chiffré.", "Une tête de lion, un corps de chèvre, une queue de serpent : le nom du projet."] },
    { id: "a2-decode", act: 2, req: ["a2-enigme"], t: "Déchiffrer le manifeste du port", hints: ["Terminal › ENQUETES › SAINT_JOSEPH : un fichier chiffré est apparu. Tapez « help ».", "decode [fichier] [clé] : la clé est la réponse à l’énigme."] },
    { id: "a2-quai", act: 2, req: ["a2-decode"], t: "Reconstituer la photo du quai 7", hints: ["La photo a été versée dans Pièces : ouvrez-la dans l’outil d’analyse.", "Image nocturne : beaucoup de luminosité, des ombres débouchées, du contraste et de la netteté."] },
    { id: "a2-anc", act: 2, req: ["a2-quai"], t: "Ouvrir le sous-dossier ANCRES", hints: ["Le numéro du conteneur est peint sur la photo du quai.", "4 lettres + 4 chiffres, sans espace."] },
    { id: "a2-hack", act: 2, hidden: true, t: "Repousser la seconde intrusion", hints: ["Sentinelle demande cette fois le code d’urgence de la DSI : relisez vos mails.", "Ne vous fiez pas à l’éditeur affiché : regardez vers où chaque processus se connecte."] },
    { id: "a2-fin", act: 2, req: ["a2-riv", "a2-mont", "a2-anc"], t: "Lire le fragment CHIMÈRE", hints: ["Les trois sous-dossiers sont ouverts : retournez dans le dossier Orphelinat."] }
  );

  /* ---------- Les trois sous-dossiers ---------- */
  D.act2 = {
    intro: "Le dossier contient trois sous-dossiers, chiffrés séparément. Leurs noms reprennent mot pour mot le premier message de Fallen.",
    folders: [
      {
        id: "riv",
        name: "RIVIÈRES",
        sub: "Les convois",
        ico: "wave",
        ask: "Point de dépôt du convoi (lieu + numéro)",
        keys: ["ECLUSE3", "ECLUSEN3", "ECLUSENO3"],
        doc: `<p class="a2-doc__k">Sous-dossier RIVIÈRES · 4 fiches</p>
          <p>Entre mars 2021 et juin 2022, onze départs de nuit depuis Saint-Joseph, toujours par la grille nord, toujours feux éteints.</p>
          <p>Point de transfert : écluse n° 3 du Lac-Est. Un « passeur » non identifié prend le relais. Les enfants ne figurent plus sur aucun registre le lendemain.</p>
          <p class="a2-doc__red">Liste nominative : <span>████████████████</span> <em>(détruite)</em></p>`,
      },
      {
        id: "mont",
        name: "MONTAGNES",
        sub: "Le site",
        ico: "map",
        ask: "Code du site « Montagnes »",
        keys: ["1907", "SITE1907"],
        doc: `<p class="a2-doc__k">Sous-dossier MONTAGNES · 2 fiches</p>
          <p>« Site 1907 » : ancien sanatorium des hauteurs nord de Golza, fermé officiellement en 2019. Alimentation électrique rétablie en janvier 2021, à la demande d’un organisme « de recherche » sans raison sociale.</p>
          <p>Les fiches mentionnent des « sujets », des « protocoles » et des « phases ». Jamais des enfants. Jamais des prénoms.</p>
          <p class="a2-doc__red">Phase 2 · résultats : <span>██████████████████████</span></p>`,
      },
      {
        id: "anc",
        name: "ANCRES",
        sub: "Le port",
        ico: "car",
        ask: "Numéro du conteneur",
        keys: ["GZLU7731"],
        doc: `<p class="a2-doc__k">Sous-dossier ANCRES · 3 fiches</p>
          <p>Nuit du 02 au 03/03/2022, quai 7. Le navire « Ancre noire », sous pavillon de complaisance, charge un conteneur frigorifique GZLU 773 1. Aucun contrôle douanier.</p>
          <p>Le conteneur réapparaît vide, deux semaines plus tard, au pied du site 1907. Il n’a donc jamais quitté Golza : le bateau n’était qu’un leurre.</p>
          <p class="a2-doc__red">Contenu déclaré : « matériel médical ». Contenu réel : <span>████████</span></p>`,
      },
    ],
    final: `<p class="a2-doc__k">RAPPORT CHIMÈRE · fragment récupéré</p>
      <p>Le reste du registre a brûlé dans la chapelle de Saint-Joseph, le 12/11/2056, à 01:49.</p>
      <p><strong>31 enfants</strong> de l’orphelinat Saint-Joseph, 2021-2022. Trois voies d’extraction : <strong>Rivières</strong> (écluse n° 3), <strong>Ancres</strong> (quai 7, un leurre), et une seule destination : <strong>Montagnes</strong>, le site 1907.</p>
      <p>Dernière ligne lisible de l’inventaire : « Un sujet manque à l’appel depuis le 09/09/2022. Le registre ne le désigne que par une lettre : <strong>F</strong>. »</p>`,
  };

  /* ---------- Chronologie (ordre exact = ordre de ce tableau) ---------- */
  D.chrono = [
    { id: "sms", t: "23:10", e: "La ligne prépayée reçoit un SMS d’un numéro masqué", s: "Fadette R-2056-1187" },
    { id: "bornage", t: "01:44", e: "La ligne prépayée borne au relais Saint-Joseph", s: "Fadette R-2056-1187" },
    { id: "arrivee", t: "01:46", e: "Le fourgon de l’orphelinat s’arrête devant la grille", s: "CAM-SJ-01" },
    { id: "feu", t: "01:49", e: "Premier signe du feu derrière le vitrail de la chapelle", s: "CAM-SJ-02" },
    { id: "rapport", t: "01:52", e: "Heure du départ de feu retenue par le rapport officiel", s: "Rapport UECS-2056-04-SJ" },
    { id: "depart", t: "02:04", e: "Le fourgon ressort de l’enceinte, feux éteints", s: "CAM-SJ-01" },
    { id: "alerte", t: "02:17", e: "Appel au 17 signalant l’incendie", s: "Main courante" },
    { id: "aaron", t: "02:31", e: "La ligne prépayée appelle la ligne d’Aaron Sélina", s: "Fadette · messagerie vocale" },
    { id: "coupure", t: "02:33", e: "La ligne prépayée est désactivée", s: "Fadette R-2056-1187" },
    { id: "gerante", t: "02:40", e: "Roberta Calvini, jointe par téléphone, se dit « hors de Golza »", s: "Main courante" },
  ];

  /* ---------- Document déchiqueté (Corbeille) ---------- */
  D.shred = {
    file: "scan_0315.pdf (déchiqueté)",
    strips: 6,
    html: `<p class="dq-k">SAINT-JOSEPH · DIRECTION · NE PAS ARCHIVER</p>
      <h3>Consignes du convoi « RIVIÈRES »</h3>
      <p class="dq-d">Nuit du 14 au 15/03/2021</p>
      <ol>
        <li>Départ par la grille nord, feux éteints, après la ronde de 01 h 30.</li>
        <li>Ne jamais emprunter la route du Nord.</li>
        <li>Dépôt au point R-3 : <strong>ÉCLUSE N° 3</strong>, Lac-Est. Le passeur attend jusqu’à 02 h 30.</li>
        <li>Quatre enfants. Aucun dossier ne les suit.</li>
        <li>Le registre de la chapelle est mis à jour le soir même.</li>
      </ol>
      <p class="dq-sign">R.C.</p>`,
  };

  /* ---------- Auditions (une contradiction par procès-verbal) ---------- */
  D.auditions = [
    {
      id: "calvini",
      who: "Roberta CALVINI",
      role: "Gérante de l’orphelinat Saint-Joseph",
      when: "14/11/2056 · 10:05",
      opj: "Lt P. Andrieu",
      clue: "c-roberta",
      proof: "CAM-SJ-01 · 01:46 : le fourgon de service de Saint-Joseph est filmé devant la grille.",
      qa: [
        ["Où vous trouviez-vous dans la nuit du 11 au 12 novembre ?", "J’étais chez ma sœur, à Varenne. Je suis partie de Golza le 11 en fin d’après-midi."],
        ["Qui avait accès au fourgon de service ?", "Moi seule. J’en garde l’unique jeu de clés.", false],
        ["Le fourgon a-t-il été utilisé cette nuit-là ?", "Non. Il n’a pas quitté le garage de l’orphelinat de la nuit.", true],
        ["Que conservait-on dans la chapelle ?", "Des cierges, des chaises. Rien de valeur."],
        ["Le registre des pensionnaires ?", "Il est tenu au bureau. Je ne vois pas de quoi vous parlez."],
      ],
    },
    {
      id: "ody",
      who: "Marcel ODY",
      role: "Veilleur de nuit à Saint-Joseph",
      when: "13/11/2056 · 16:40",
      opj: "Lt P. Andrieu",
      clue: "c-ody",
      proof: "Main courante 02:17 et fadette : l’alerte vient d’un numéro masqué, la ligne prépayée R-2056-1187.",
      qa: [
        ["Décrivez votre nuit.", "Ronde à 01 h 30 comme d’habitude. Les petits dormaient. Rien à signaler."],
        ["Avez-vous entendu un véhicule ?", "J’ai la radio dans la loge… J’entends mal ce qui se passe côté grille."],
        ["Comment avez-vous découvert l’incendie ?", "J’ai senti la fumée vers deux heures. Je suis sorti et j’ai vu la lueur de la chapelle."],
        ["Qui a prévenu les secours ?", "Moi. J’ai appelé les pompiers depuis le téléphone de la loge, tout de suite.", true],
        ["Avez-vous vu Mme Calvini cette nuit-là ?", "Non. Madame n’était pas là, elle me l’avait dit."],
      ],
    },
    {
      id: "barre",
      who: "Lieutenant Inès BARRE",
      role: "Sapeurs-pompiers de Golza, chef d’agrès",
      when: "12/11/2056 · 09:20",
      opj: "Lt P. Andrieu (retranscription)",
      clue: "c-barre",
      proof: "Registre des scellés et labo : un petit jerrican a été retrouvé dans la chapelle (scellé SJ-2056-0473).",
      qa: [
        ["Heure d’arrivée sur les lieux ?", "Engagement à 02 h 19, arrivée à 02 h 29. La chapelle était embrasée."],
        ["Le foyer d’origine ?", "Côté vitrail ouest. Le feu couvait depuis un bon moment, plus que ce qu’on nous a dit."],
        ["Avez-vous retrouvé un contenant d’accélérant ?", "Non. Aucun bidon ni jerrican n’a été retrouvé dans la chapelle.", true],
        ["Autre constatation ?", "Sur le mur de la sacristie, épargné par les flammes, quelqu’un avait écrit à la craie : « ILS NOUS ONT EMMENÉS AUX MONTAGNES »."],
        ["Des victimes ?", "Aucune. Les dortoirs sont dans l’autre aile. Tous les enfants présents ont été comptés."],
      ],
    },
  ];

  /* ---------- Message sans voix (Écoutes) ---------- */
  D.voiceless = {
    id: "montagnes",
    from: "Numéro inconnu",
    num: "— — —",
    d: "Aujourd’hui · 03:12",
    dur: 32,
    clue: "a-voix",
    spectro: "SITE 1907",
    lines: [
      [0, "[silence]"],
      [3, "[une comptine fredonnée, très loin]"],
      [11, "[voix d’enfant, inaudible]"],
      [18, "[respiration tout près du micro]"],
      [26, "[la comptine s’arrête net]"],
    ],
  };

  /* ---------- Manifeste chiffré (Vigenère, clé : CHIMERE) ---------- */
  D.manifest = {
    file: "manifeste_ancres.enc",
    key: "CHIMERE",
    plain: [
      "MANIFESTE DE CHARGEMENT - PORT DE GOLZA - QUAI 7",
      "NAVIRE : ANCRE NOIRE (PAVILLON DE COMPLAISANCE)",
      "NUIT DU 02 AU 03/03/2022",
      "CHARGEMENT : UN CONTENEUR FRIGORIFIQUE",
      "DESTINATAIRE : SITE MONTAGNES (TRANSIT)",
      "NUMERO DU CONTENEUR : ILLISIBLE - VOIR LA PHOTO DU QUAI",
      "CONTROLE DOUANIER : AUCUN",
      "VISA : R.C.",
    ],
  };
  D.quaiPhoto = { src: "assets/web/quai7.svg", file: "quai7.svg", label: "FICHIER_Q7.dat", desc: "Quai 7 · nuit du 03/03/2022" };

  /* ---------- Mails reçus en cours de partie ---------- */
  D.mails2 = {
    dsi: {
      sender: "DSI – Sécurité informatique",
      subject: "Incident de sécurité sur votre poste GPD-4471",
      body: "Chef Sélina,<br><br>Sentinelle a bloqué une connexion non autorisée sur votre poste (hôte 10.66.6.13). L’origine n’est pas identifiée.<br><br>En cas de nouvelle intrusion, Sentinelle vous demandera le <strong>code d’urgence</strong> de votre unité : <strong>SEN-0912</strong>.<br><br>Ne redémarrez pas le poste. Un technicien passera.<br><br>— DSI, poste 2200",
      replies: [
        {
          "label": "« Qui est 10.66.6.13 ? »",
          "text": "Reçu. Qui se cache derrière l’adresse 10.66.6.13 ?",
          "follow": {
            "delay": 45,
            "sender": "DSI – Sécurité informatique",
            "subject": "RE: Incident de sécurité sur votre poste GPD-4471",
            "body": "Personne, chef. Cette adresse n’est attribuée à aucun équipement du commissariat.<br><br>Et pourtant, elle répond quand on l’interroge. Notre technicien a préféré ne pas insister."
          }
        },
        {
          "label": "« Merci, c’est noté. »",
          "text": "Merci, c’est noté. Je ne redémarre pas le poste."
        }
      ],
    },
    earl: {
      sender: "Earl",
      subject: "Dossier PVDS",
      body: "Aaron,<br><br>La préfecture m’appelle à 3 h du matin pour me demander pourquoi tu viens d’ouvrir un dossier PVDS de niveau 4.<br><br>Je te couvre jusqu’à demain midi. Après, je ne pourrai plus rien pour toi. Qui que soit la personne qui te guide, méfie-toi d’elle.",
      replies: [
        {
          "label": "« Je sais ce que je fais. »",
          "text": "Je sais ce que je fais, Earl.",
          "follow": {
            "delay": 45,
            "sender": "Earl",
            "subject": "RE: Dossier PVDS",
            "body": "Non. Mais tu le fais bien, c’est tout le problème.<br><br>Midi, Aaron. Pas une minute de plus."
          }
        },
        {
          "label": "« Qui t’a appelé à la préfecture ? »",
          "text": "Qui t’a appelé exactement, à la préfecture ?",
          "follow": {
            "delay": 45,
            "sender": "Earl",
            "subject": "RE: Dossier PVDS",
            "body": "Une ligne directe que je ne connaissais pas. Une voix calme, très polie.<br><br>Elle connaissait le prénom de ta fille, Aaron. Je ne le lui avais pas donné."
          }
        }
      ],
    },
    labo: {
      sender: "Police scientifique – Commissariat de Golza",
      subject: "Scellé SJ-2056-0473 · analyse complémentaire",
      body: "Chef,<br><br>Le jerrican de la chapelle contenait du gasoil, pas de l’essence : le feu devait couver, pas exploser. Quelqu’un voulait du temps.<br><br>Une empreinte partielle sur la poignée. Pas assez de points pour le fichier, mais assez pour une comparaison si vous nous ramenez quelqu’un.",
      replies: [
        {
          "label": "« Comparez avec le personnel de l’orphelinat. »",
          "text": "Comparez l’empreinte avec tout le personnel de Saint-Joseph.",
          "follow": {
            "delay": 45,
            "sender": "Police scientifique – Commissariat de Golza",
            "subject": "RE: Scellé SJ-2056-0473 · analyse complémentaire",
            "body": "Impossible, chef : Saint-Joseph n’a déclaré aucun employé depuis 2021. Pas un contrat, pas une fiche de paie.<br><br>Officiellement, personne ne s’occupait de ces enfants.<br><br>L. M."
          }
        },
        {
          "label": "« Merci, Léa. »",
          "text": "Merci, Léa. Gardez l’empreinte au chaud."
        }
      ],
    },
    self: {
      sender: "Aaron Sélina",
      subject: "(aucun objet)",
      body: "Vous fermez les yeux quand vous dormez, Aaron ?<br><br>Moi, non.",
      replies: [
        {
          "label": "« Qui es-tu ? »",
          "text": "Qui es-tu ?",
          "follow": {
            "delay": 30,
            "sender": "Aaron Sélina",
            "subject": "RE: (aucun objet)",
            "body": "Vous."
          }
        },
        {
          "label": "« Arrête ça. »",
          "text": "Arrête ça.",
          "follow": {
            "delay": 30,
            "sender": "Aaron Sélina",
            "subject": "RE: (aucun objet)",
            "body": "Non.<br><br>Regardez derrière vous."
          }
        }
      ],
    },
    earl2: {
      sender: "Earl",
      subject: "Où es-tu ?",
      body: "Aaron, ton badge a été désactivé il y a dix minutes. Ce n’est pas moi.<br><br>Ne réponds pas à ce mail depuis ton poste.",
      replies: [
        {
          "label": "Répondre quand même",
          "text": "Earl, je suis toujours au bureau. Qu’est-ce qui se passe ?",
          "follow": {
            "delay": 25,
            "sender": "Mailer-Daemon",
            "subject": "RE: Où es-tu ?",
            "body": "Échec de la remise du message.<br><br>Destinataire inconnu : <strong>earl@police-golza.gpd</strong><br>Ce compte a été désactivé il y a onze minutes, par une autorité que ce serveur ne reconnaît pas."
          }
        }
      ],
    },
  };

  /* ---------- Fallen dans le chat (acte II) ---------- */
  Object.assign(D.fallenChat, {
    a2start: {
      msgs: ["Vous croyiez que c’était fini ?", "Trois portes encore. Rivières. Montagnes. Ancres. Je vous l’avais dit dès le premier soir."],
      replies: [{ user: "Que veux-tu, à la fin ?", anon: "Que quelqu’un regarde. Enfin." }],
    },
    chrono: { msgs: ["Dix-huit minutes, Aaron. Qu’est-ce qu’on charge dans un fourgon, en dix-huit minutes, pendant qu’une chapelle brûle ?", "Ils ont oublié une page. Je l’ai mise de côté pour vous. Regardez dans vos déchets."], replies: [] },
    riv: { msgs: ["Écluse n° 3. J’y suis passé, moi aussi. L’eau était froide."], replies: [{ user: "Tu étais l’un de ces enfants.", anon: "J’étais le quatrième." }] },
    voix: { msgs: ["Un nouveau message vous attend.", "N’écoutez pas. Regardez."], replies: [] },
    mont: { msgs: ["Le site 1907. Ils l’appelaient « la maison d’été ». Il n’y a jamais eu d’été là-haut."], replies: [] },
    enigme: {
      msgs: ["Une énigme, Aaron. Vous aimez les jeux, non ?", "J’ai la tête d’un lion, le corps d’une chèvre et la queue d’un serpent. Des hommes ont donné mon nom à ce qu’ils faisaient aux enfants. Qui suis-je ?"],
      replies: [],
      riddle: {
        answers: ["CHIMERE", "LACHIMERE", "UNECHIMERE"],
        ok: ["Bien. Gardez ce mot : il ouvre aussi ce qu’ils ont voulu cacher au port.", "Terminal. ENQUETES. SAINT_JOSEPH. Et tapez « help », pour une fois."],
        ko: ["Non.", "Toujours pas. Relisez le nom du dossier que vous traquez depuis le début.", "Vous me décevez, Aaron. Le projet. Son nom."],
      },
    },
    manifeste: { msgs: ["Un bateau qui part, tout le monde regarde le bateau. Personne ne regarde ce qui reste à quai."], replies: [] },
    anc: { msgs: ["Le conteneur est revenu vide. Pas eux."], replies: [{ user: "Combien sont revenus ?", anon: "Un seul. Et il vous écrit." }] },
    camera: { msgs: ["Vous devriez mettre un cache sur votre webcam, Aaron.", "Vous avez l’air fatigué."], replies: [] },
    hack2: { msgs: ["Ce n’est pas moi, Aaron.", "Quelqu’un d’autre vient d’entrer sur votre poste. Défendez-vous."], replies: [] },
    hack2Won: { msgs: ["Vous apprenez trop vite. Ça ne me plaît pas."], replies: [{ user: "Ce n’était pas toi, cette fois.", anon: "Non. Et c’est bien ça qui devrait vous inquiéter." }] },
    hack2Lost: { msgs: ["Ils ont tout copié, Aaron. Ils savent ce que vous savez, maintenant."], replies: [] },
    final: {
      msgs: ["Vous avez tout lu.", "Maintenant, ils savent que vous savez. Éteignez votre poste. Ne rentrez pas par le chemin habituel.", "À bientôt, Aaron."],
      replies: [],
    },
  });

  /* ---------- Textes de prises de contrôle (acte II) ---------- */
  Object.assign(D.takeovers, {
    act2: "CE N’ÉTAIT QUE LA PREMIÈRE PORTE.",
    chrono: "18 MINUTES.",
    riv: "L’EAU ÉTAIT FROIDE.",
    mont: "IL N’Y A JAMAIS EU D’ÉTÉ.",
    anc: "UN SEUL EST REVENU.",
    final: "MAINTENANT, ILS SAVENT.",
    ambient2: ["NE VOUS RETOURNEZ PAS.", "VOUS ÊTES SEUL DANS LE BUREAU ?", "J’AI VOS CLÉS.", "ILS ARRIVENT.", "ÉTEIGNEZ LA LUMIÈRE."],
  });
  D.possess2 = ["> Aaron.", "> Je sais que tu lis ça.", "> Ne ferme pas la fenêtre.", "> ...", "> Trop tard."];
  D.notepad = {
    chrono: "18 minutes.\n18 minutes.\n18 minutes.\nPendant qu’ils chargeaient le fourgon, la chapelle brûlait.",
    ambient: ["Je lis tes notes, Aaron.", "Tu as oublié de fermer la porte du bureau.", "Il y a quelqu’un derrière toi. Non. Je plaisante."],
  };
  D.fallenFiles = {
    riv: { name: "ecluse_3.txt", text: "Ils nous attachaient les mains avec de la ficelle de cuisine.\nPour qu’on ne se perde pas, disaient-ils.\n\n— F." },
    mont: { name: "la_maison_d_ete.txt", text: "Chambre 12. Lit du fond.\nOn n’avait pas le droit de pleurer après 21 h.\nJ’ai compté les nuits : 418.\n\n— F." },
    final: { name: "pour_toi_aaron.txt", text: "Tu as tout lu. Alors maintenant, tu fais partie de l’histoire.\n\nIls viendront te demander ce que tu sais.\nMens mieux qu’eux.\n\n— F." },
  };

  /* ---------- Second piratage ---------- */
  D.hack2 = {
    duration: 110,
    adminCode: "SEN0912",
    adminLabel: "Saisissez le <strong>code d’urgence Sentinelle</strong> transmis par la DSI.",
    remoteIp: "10.66.6.66",
    processes: [
      { n: "gpd-os.exe", pub: "Police de Golza · DSI", cpu: 4, net: "—" },
      { n: "lsass.exe", pub: "GPD-OS", cpu: 1, net: "—" },
      { n: "lsas.exe", pub: "Inconnu", cpu: 33, net: "10.66.6.66", bad: true },
      { n: "fci-client.exe", pub: "Police de Golza · DSI", cpu: 2, net: "10.12.0.20" },
      { n: "fci-sync.exe", pub: "Police de Golza · DSI", cpu: 27, net: "10.66.6.66", bad: true },
      { n: "explorer.exe", pub: "GPD-OS", cpu: 1, net: "—" },
      { n: "audiodg32.exe", pub: "GPD-OS", cpu: 18, net: "10.66.6.66", bad: true },
      { n: "chat-secure.exe", pub: "GPD-OS", cpu: 1, net: "10.12.0.8" },
      { n: "sentinelle.exe", pub: "Sentinelle", cpu: 3, net: "185.31.4.2" },
    ],
    hosts: [
      { ip: "10.12.0.1", n: "Passerelle du commissariat" },
      { ip: "10.12.0.20", n: "Serveur du fichier central" },
      { ip: "10.66.6.13", n: "Hôte non référencé", blocked: true },
      { ip: "10.66.6.66", n: "Hôte non référencé" },
      { ip: "185.31.4.2", n: "Serveur de mises à jour Sentinelle" },
    ],
    stream: [
      "root@gpd-4471:~# cat /dev/video0 > /tmp/.aaron.raw",
      "capture : 640x480 · 25 ips",
      "root@gpd-4471:~# ls /mnt/PVDS/ORPHELINAT/",
      "RIVIERES  MONTAGNES  ANCRES",
      "root@gpd-4471:~# scp -r /mnt/PVDS 10.66.6.66:/archive/",
      "root@gpd-4471:~# echo \"ce n'est pas F.\"",
      "root@gpd-4471:~# shred -u /var/log/sentinelle/*",
    ],
  };
})();
