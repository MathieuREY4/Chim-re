// ===================================================================
// 1. DÉCLARATIONS ET INITIALISATION DES ÉLÉMENTS
// ===================================================================

const chatIcon = document.querySelector('.icon[data-window="chat"]');
const desktopNotification = chatIcon
  ? chatIcon.querySelector(".notification")
  : null;

const chatWindow = document.getElementById("chat-window");
const chatOutput = document.getElementById("chat-output");
const chatReplyBtn = document.getElementById("chat-reply-btn");
const traceIpBtn = document.getElementById("trace-ip-btn");
const contactItems = document.querySelectorAll(".chat-contact-item");
const responseChoicesContainer = document.getElementById(
  "response-choices-container"
);

const chatContactsList = document.querySelector(".chat-contacts-list");
const toggleContactsBtn = document.querySelector(".toggle-contacts-btn");

let activeContactId = "anonymous";
let totalUnreadCount = 0;

const toggleBtn = document.querySelector(".toggle-contacts-btn");
const contactsList = document.querySelector(".chat-contacts-list");

toggleBtn.addEventListener("click", () => {
  contactsList.classList.toggle("show");
});

// ---------- Frappe lettre par lettre ----------
// Un clic dans la conversation termine instantanément le message en cours.
let typingSkip = false;
chatOutput.addEventListener("click", () => (typingSkip = true));

function typeHTML(el, html, speed = 20) {
  return new Promise((resolve) => {
    const tpl = document.createElement("div");
    tpl.innerHTML = html;
    el.innerHTML = "";
    const queue = [];
    (function build(src, dst) {
      src.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          const t = document.createTextNode("");
          dst.appendChild(t);
          queue.push([t, n.textContent]);
        } else {
          const c = n.cloneNode(false);
          dst.appendChild(c);
          build(n, c);
        }
      });
    })(tpl, el);
    el.classList.add("is-typing");
    typingSkip = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let qi = 0;
    let ci = 0;
    const finish = () => {
      for (; qi < queue.length; qi++, ci = 0) queue[qi][0].data += queue[qi][1].slice(ci);
      el.classList.remove("is-typing");
      chatOutput.scrollTop = chatOutput.scrollHeight;
      resolve();
    };
    const tick = () => {
      if (typingSkip || reduce) return finish();
      if (qi >= queue.length) return finish();
      const [t, txt] = queue[qi];
      const ch = txt[ci++];
      t.data += ch;
      if (ci >= txt.length) {
        qi++;
        ci = 0;
      }
      chatOutput.scrollTop = chatOutput.scrollHeight;
      // Petites pauses naturelles sur la ponctuation
      const pause = /[.!?…]/.test(ch) ? speed * 9 : /[,;:]/.test(ch) ? speed * 4 : speed;
      setTimeout(tick, pause);
    };
    tick();
  });
}

// Ajoute un bloc HTML (<p>…</p> éventuellement suivi d'un <br/>) en le tapant
function appendTyped(html, speed) {
  const wrap = document.createElement("div");
  wrap.innerHTML = html.trim();
  const nodes = [...wrap.childNodes];
  const el = nodes.find((n) => n.nodeType === 1);
  if (!el) return Promise.resolve();
  const inner = el.innerHTML;
  el.innerHTML = "";
  nodes.forEach((n) => chatOutput.appendChild(n));
  return typeHTML(el, inner, speed);
}

// ---------- Sauvegarde de la progression ----------
const CHAT_SAVE_KEY = "chat";
// Version des dialogues des contacts (hors Fallen et service technique) :
// à incrémenter quand on les réécrit, pour ne pas restaurer d'anciennes étapes.
const CHAT_CONTENT_VERSION = 2;
const CHAT_KEEP_ALWAYS = ["anonymous", "service"];
const stripTyping = (h) => (h || "").replace(/<p class="typing-indicator"[^>]*>[\s\S]*?<\/p>/g, "");
function commitChat(contactId) {
  const d = chatData[contactId];
  if (!d || !window.OSStore) return;
  d._saved = { history: stripTyping(d.history), currentStep: d.currentStep, finished: !!d.finished, traced: !!d.traced, hasScanned: !!d.hasScanned, episode: d.episode || null, epDone: d.epDone || [] };
  persistChat();
}
function persistChat() {
  if (!window.OSStore) return;
  const contacts = {};
  Object.keys(chatData).forEach((id) => chatData[id]._saved && (contacts[id] = chatData[id]._saved));
  const unread = {};
  document.querySelectorAll(".chat-contact-item").forEach((el) => {
    unread[el.dataset.contactId] = parseInt(el.querySelector(".unread-count")?.textContent) || 0;
  });
  window.OSStore.set(CHAT_SAVE_KEY, { contacts, unread, cv: CHAT_CONTENT_VERSION });
}

// ---------- Sélection / rendu d'un contact ----------
function renderChatForContact(contactId) {
  const data = chatData[contactId];
  if (!data) {
    chatOutput.innerHTML =
      '<p class="system-msg">Conversation introuvable.</p>';
    return;
  }

  chatOutput.innerHTML =
    data.history || '<p class="system-msg">Aucun message.</p>';

  chatOutput.scrollTop = 0;
}

function setActiveContactUI(contactId) {
  contactItems.forEach((el) => {
    if (el.dataset.contactId === contactId) {
      el.classList.add("active");

      if (typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ block: "nearest" });
      }
    } else {
      el.classList.remove("active");
    }
  });
}

function selectContact(contactId) {
  activeContactId = contactId;
  setActiveContactUI(contactId);
  renderChatForContact(contactId);

  if (window.innerWidth <= 768 && contactsList.classList.contains("show")) {
    contactsList.classList.remove("show");
  }

  const contactData = chatData[contactId];
  if (contactData && contactData.traced) {
    traceIpBtn.style.display = "inline-block";
  } else {
    traceIpBtn.style.display = "none";
  }
}

contactItems.forEach((item) => {
  item.addEventListener("click", () => {
    const id = item.dataset.contactId;
    if (!id) return;
    selectContact(id);
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const initialId = activeContactId || "anonymous";

  setTimeout(() => selectContact(initialId), 0);
});

// ===================================================================
// 2. DATA : Historique et Réponses
// ===================================================================

const INITIAL_CHAT_MESSAGE = `
<p>> Connexion au serveur ...</p>
<p>> Authentification réussie. Bienvenue, Agent Selina.</p>
<p>
    > ANONYME:<br>> &nbsp;&nbsp;[Dossier FALLEN - Confidentiel]<br>> Vous jouez à un jeu dont vous ignorez les règles, Aaron. J'ai pris soin de vous transférer des fichiers qui vous aideront peut-être. À vous de réussir à les décoder pour y voir plus clair.
</p>
`;

function generateInitialHistory(initialReply) {
  return (
    `<p>> Système :<br>> &nbsp;&nbsp;Début de la conversation.</p>` +
    initialReply
  );
}

const chatData = {
  anonymous: {
    currentStep: 0,
    history: INITIAL_CHAT_MESSAGE,
    finished: false,
    traced: false,
    initialMessage: INITIAL_CHAT_MESSAGE.split("> ANONYME:")[1],
    replies: [
      {
        user: "> Aaron SELINA :<br>> &nbsp;&nbsp;Qui êtes-vous?",
        anonymous:
          "> ANONYME:<br>> &nbsp;&nbsp;Ce n'est pas ce qui est important. Posez-vous les bonnes questions, ne cherchez pas les mauvaises réponses.",
      },
      {
        user: "> Aaron SELINA :<br>> &nbsp;&nbsp;Si c'est toi, Fallen, sache qu'à la fin, tu seras à l'ombre.",
        anonymous:
          "> ANONYME:<br>> &nbsp;&nbsp;Je n'ai jamais cherché la lumière, Aaron. Et Fallen non plus.",
      },
      {
        user: "> Aaron SELINA :<br>> &nbsp;&nbsp;Comment as-tu accédé à cette messagerie cryptée?",
        anonymous:
          "> ANONYME:<br>> &nbsp;&nbsp;Des questions, encore des questions et toujours si loin des réponses...",
      },
      {
        user: "> Aaron SELINA :<br>> &nbsp;&nbsp;Quel est ton but? M'aider à résoudre cette enquête? Détourner mon attention?",
        anonymous:
          "> ANONYME:<br>> &nbsp;&nbsp;La justice Aaron, rien que la justice. La vraie, l'inévitable et douloureuse justice.",
      },
      {
        user: "> Aaron SELINA :<br>> &nbsp;&nbsp;Tuer, ce n'est pas la justice. C'est juste... tuer. Mais à quel prix? Et pour quelle raison?",
        anonymous: `> ANONYME:<br>> &nbsp;&nbsp; Les Rivières, les Montagnes et les Ancres. Vous ne pouvez pas comprendre, mais ça viendra. Inutile d'essayer retracer mon IP, vous ne trouverez rien et perdrez un temps précieux. Regardez plutôt les dossiers. Adieu, Aaron.`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // CONTACTS DE LA MESSAGERIE CHIFFRÉE (hors Fallen)
  // Fil rouge : l'incendie de l'orphelinat Saint-Joseph, nuit du 11 au 12/11/2056.
  // Moteur : le message d'ouverture est « initialMessage » ; chaque choix
  // d'Aaron reçoit la réponse « reply » ; l'étape suivante propose de nouveaux
  // choix, ou termine la conversation (end: true).
  // -------------------------------------------------------------------

  // EARL : le supérieur d'Aaron, autoritaire, et qui en sait plus qu'il ne le dit
  earl: {
    name: "EARL",
    initialMessage: null,
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 900,
    conversations: {
      step1: {
        choices: [
          {
            text: "Chef, quelqu'un s'est introduit dans la messagerie chiffrée. Il parle de l'affaire comme s'il l'avait vécue.",
            next: "step2_intrus",
            reply: "Tu l'as tracé ? Je préviens la DSI. Et tu n'en parles à personne d'autre, Aaron. À personne.",
          },
          {
            text: "Chef, nous avons un problème.",
            next: "step2_nous",
            reply: "Nous ?",
          },
          {
            text: "Bonjour Chef. Le rapport des pompiers sur Saint-Joseph est sur votre bureau.",
            next: "step2_rapport",
            reply: "Je sors d'une heure avec le procureur. Il veut un accident. Dis-moi que tu m'apportes un accident.",
          },
        ],
      },

      step2_intrus: {
        choices: [
          {
            text: "Impossible de le tracer. Il a déposé des fichiers chiffrés sur mon poste.",
            next: "end",
            reply: "Alors déchiffre-les. Mais ce que tu trouves, tu me le dis à moi, et à moi seul. Pas au Commandement.",
          },
          {
            text: "Il parle de « Rivières », de « Montagnes » et d'« Ancres ». Ça vous dit quelque chose ?",
            next: "end",
            reply: "Non. … Et ne répète pas ces mots sur cette messagerie. Elle n'est pas aussi chiffrée que tu le crois.",
          },
          {
            text: "Où est Carl ? Je ne l'ai pas vu ce matin.",
            next: "end",
            reply: "À la scientifique, avec les scellés de Saint-Joseph. Il ne devrait pas tarder.",
          },
        ],
      },

      step2_nous: {
        choices: [
          {
            text: "J'ai reçu un message anonyme. Impossible de retracer l'adresse IP.",
            next: "end",
            reply: "Vingt ans de métier et un corbeau te fait peur ? Fais ton travail, Sélina.",
          },
          {
            text: "J'ai besoin de savoir ce qu'est « Chimère ».",
            next: "step3_chimere",
            reply: "Tu ne t'occupes pas de Chimère. Fin du débat. Le rapport d'abord.",
          },
          {
            text: "La gérante de Saint-Joseph était soi-disant « hors de Golza ». Je n'y crois pas.",
            next: "end",
            reply: "Alors prouve-le. Avec des pièces, pas avec ton instinct.",
          },
        ],
      },

      step3_chimere: {
        choices: [
          { text: "Bien, Chef.", next: "end", reply: "Bien." },
          {
            text: "Pourquoi ? Qu'est-ce que vous savez ?",
            next: "end",
            reply: "Dernier avertissement, Aaron. Il y a des dossiers qui brûlent ceux qui les ouvrent. Demande à cet orphelinat.",
          },
        ],
      },

      step2_rapport: {
        choices: [
          {
            text: "Je n'ai pas d'accident. J'ai un départ de feu dans une chapelle vide, en pleine nuit.",
            next: "end",
            reply: "Alors tu as intérêt à avoir des preuves solides avant ce soir. Le Commandement ne lâchera rien.",
          },
          {
            text: "Je pense que Fallen est lié à cet orphelinat.",
            next: "end",
            reply: "Fallen est une piste froide. Concentre-toi sur l'incendie, et ne prononce pas ce nom devant le procureur.",
          },
          {
            text: "J'ai besoin d'un accès de niveau 4 aux archives.",
            next: "end",
            reply: "Ton niveau 3 suffit. … Et je ne veux pas savoir comment tu comptes t'en passer.",
          },
        ],
      },

      end: { end: true, choices: [] },
    },
  },

  // KYLIA : la fille d'Aaron, nouvelle à Golza
  kylia: {
    name: "KYLIA",
    initialMessage:
      "> Kylia Sélina :<br>> &nbsp;&nbsp;Papa, au lycée tout le monde parle de l'incendie de l'orphelinat. C'est toi qui t'en occupes ?",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1000,
    conversations: {
      step1: {
        choices: [
          {
            text: "Oui, c'est mon enquête. Ne t'inquiète pas.",
            next: "step2_garcon",
            reply: "Il y a un garçon dans ma classe qui a grandi là-bas. Il n'a pas dit un mot de la journée. Il fixait la fenêtre.",
          },
          {
            text: "Je ne peux pas en parler, ma puce.",
            next: "step2_garcon",
            reply: "Je sais, je sais. C'est juste qu'un garçon de ma classe a grandi là-bas, et il n'a pas dit un mot de la journée.",
          },
          {
            text: "Qui t'en a parlé ?",
            next: "step2_abby",
            reply: "Tout le monde ! Abby dit que c'est Fallen qui a fait ça. Elle avait l'air presque contente. Ça m'a mise mal à l'aise.",
          },
        ],
      },

      step2_garcon: {
        choices: [
          {
            text: "Sois gentille avec lui. Il a sûrement perdu des amis.",
            next: "end",
            reply: "Justement, c'est ça le plus bizarre. Il a dit : « Il n'y avait plus personne à perdre là-bas, depuis longtemps. » Et il est parti.",
          },
          {
            text: "Il t'a dit quelque chose sur l'orphelinat ?",
            next: "end",
            reply: "Juste une phrase : « Ils ne fermaient jamais la chapelle à clé. Sauf certaines nuits. » Tu crois que ça veut dire quelque chose ?",
          },
          {
            text: "Ne parle à personne de mon travail, d'accord ?",
            next: "end",
            reply: "Promis. Tu rentres ce soir ? Maman a fait des lasagnes.",
          },
        ],
      },

      step2_abby: {
        choices: [
          {
            text: "Abby ne devrait pas dire ça. Fallen a tué des gens.",
            next: "end",
            reply: "Je lui ai dit. Elle m'a montré un dessin qu'elle a fait de lui… Il était vraiment très beau. C'est ça qui m'a fait peur.",
          },
          {
            text: "Ce n'est pas Fallen. Enfin… je ne crois pas.",
            next: "end",
            reply: "Tu « ne crois pas » ? Papa, tu me fais peur quand tu parles comme ça.",
          },
          {
            text: "Reste loin de ces histoires, s'il te plaît.",
            next: "end",
            reply: "Ok. Promis. Rentre tôt ce soir.",
          },
        ],
      },

      end: { end: true, choices: [] },
    },
  },

  // DR ÉMILIE DUBOIS : la légiste qu'on a décommandée
  emilie: {
    name: "DR DUBOIS",
    initialMessage:
      "> Dr Émilie Dubois :<br>> &nbsp;&nbsp;Aaron, j'ai désobéi. Je suis allée à Saint-Joseph ce matin, avant l'ouverture du périmètre. Il faut que je te montre quelque chose.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1800,
    conversations: {
      step1: {
        choices: [
          {
            text: "Qu'est-ce que tu as trouvé ?",
            next: "step2",
            reply: "Dans la cave, sous la chapelle : une boîte en fer, à peine noircie. Dedans, des bracelets d'hôpital. Des bracelets d'enfants, numérotés.",
          },
          {
            text: "Tu n'aurais pas dû y aller seule.",
            next: "step2",
            reply: "Je sais. Mais personne d'autre n'y serait allé. Dans la cave, sous la chapelle, il y avait une boîte en fer. Des bracelets d'hôpital d'enfants, numérotés.",
          },
          {
            text: "Des victimes, finalement ?",
            next: "step2",
            reply: "Non. Aucun corps. C'est presque pire. Dans la cave, sous la chapelle : une boîte en fer pleine de bracelets d'hôpital d'enfants, numérotés.",
          },
        ],
      },
      step2: {
        choices: [
          {
            text: "Combien de bracelets ?",
            next: "end",
            reply: "Trente et un. Numérotés de 704 à 735. J'ai compté trois fois, Aaron : il en manque un. Le 735.",
          },
          {
            text: "Quels numéros ?",
            next: "end",
            reply: "De 704 à 735. Trente-deux numéros, trente et un bracelets. Celui qui manque, c'est le 735.",
          },
          {
            text: "Mets-les sous scellé, discrètement.",
            next: "end",
            reply: "C'est fait, à mon nom, pas au registre du commissariat. Trente et un bracelets, de 704 à 735. Il manque le 735, Aaron.",
          },
        ],
      },
      end: { end: true, choices: [] },
    },
  },

  // CATHERINE MOREL : technicienne de la police scientifique
  catherine: {
    name: "CATHERINE MOREL",
    initialMessage:
      "> Catherine Morel :<br>> &nbsp;&nbsp;Chef Sélina ? Catherine Morel, PTS. Je trie les débris de la chapelle. Il y a un objet qui n'a rien à faire dans les scellés officiels.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 900,
    conversations: {
      step1: {
        choices: [
          {
            text: "Quel objet ?",
            next: "step2",
            reply: "Un dessin d'enfant, plié dans un missel, presque intact. Une bête avec une tête de lion, un corps de chèvre et une queue de serpent.",
          },
          {
            text: "Pourquoi « rien à faire » ?",
            next: "step2",
            reply: "Parce que le registre dit six scellés, et qu'on m'a demandé de ne rien y ajouter. Mais il y a ce dessin d'enfant, dans un missel : une bête à tête de lion, avec une queue de serpent.",
          },
          {
            text: "Vous êtes sûre que ça vient de la chapelle ?",
            next: "step2",
            reply: "Sous le banc du fond, côté vitrail ouest, là où le feu a pris. Un dessin d'enfant plié dans un missel : une bête à tête de lion, avec une queue de serpent.",
          },
        ],
      },
      step2: {
        choices: [
          {
            text: "Il y a quelque chose d'écrit ?",
            next: "end",
            reply: "Au dos, au crayon, d'une écriture d'enfant : « Ils nous emmènent à la maison d'été. Il n'y a jamais d'été. »",
          },
          {
            text: "Gardez-le hors registre et envoyez-moi une photo.",
            next: "end",
            reply: "La photo est trop sombre pour l'instant. Mais il y a une phrase au dos : « Ils nous emmènent à la maison d'été. »",
          },
          {
            text: "Remettez-le avec les scellés officiels.",
            next: "end",
            reply: "Comme vous voulez. Mais si quelqu'un veut qu'il disparaisse, il disparaîtra. Il y avait une phrase au dos : « Ils nous emmènent à la maison d'été. »",
          },
        ],
      },
      end: { end: true, choices: [] },
    },
  },

  // DAVID CHEN : un indic, qui vend ce qu'il sait
  david: {
    name: "DAVID",
    initialMessage:
      "> David Chen :<br>> &nbsp;&nbsp;Chef. On m'a dit que c'était vous, le nouveau sur Saint-Joseph. J'ai des choses à vendre sur cet orphelinat.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 2000,
    conversations: {
      step1: {
        choices: [
          {
            text: "Je t'écoute.",
            next: "step2",
            reply: "Pas gratuitement. 500 crédits, et je vous dis où allait leur fourgon, la nuit.",
          },
          {
            text: "Je ne paie pas les indics.",
            next: "step2",
            reply: "Tout le monde paie, chef. Même le Commandement. 500 crédits, et je vous dis où allait leur fourgon, la nuit.",
          },
          {
            text: "Qui t'a dit que j'étais sur l'affaire ?",
            next: "step2",
            reply: "À Golza, les nouvelles vont plus vite que vos voitures. 500 crédits, et je vous dis où allait leur fourgon, la nuit.",
          },
        ],
      },
      step2: {
        choices: [
          {
            text: "D'accord. Mais si c'est faux, tu le regretteras.",
            next: "end",
            reply: "Toujours vers l'est, vers l'eau. Jamais par la route du Nord. Pour le reste, revenez avec le double.",
          },
          {
            text: "Donne-moi un indice d'abord.",
            next: "end",
            reply: "Un seul, gratuit : ils ne prenaient jamais la route du Nord. Le reste, c'est 500 crédits.",
          },
          {
            text: "Laisse tomber.",
            next: "end",
            reply: "Comme vous voulez. Mais vous reviendrez. Ils reviennent tous, quand ils commencent à compter les enfants.",
          },
        ],
      },
      end: { end: true, choices: [] },
    },
  },

  // LUCIE : l'épouse d'Aaron, infirmière libérale
  lucy: {
    name: "LUCIE",
    initialMessage:
      "> Lucie Sélina :<br>> &nbsp;&nbsp;Aaron, une de mes patientes habite juste en face de Saint-Joseph. Elle m'a raconté quelque chose ce matin, pendant ses soins. Je ne sais pas si c'est important.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1200,
    conversations: {
      step1: {
        choices: [
          {
            text: "Raconte-moi.",
            next: "step2",
            reply: "Mme Vasseur, 84 ans. Elle dit que le fourgon de l'orphelinat sort souvent la nuit, phares éteints. Depuis des années.",
          },
          {
            text: "Je suis débordé, ça peut attendre ce soir ?",
            next: "step2",
            reply: "Bien sûr. Juste une phrase, alors : elle dit que le fourgon de l'orphelinat sort la nuit, phares éteints, depuis des années.",
          },
          {
            text: "Tu es en sécurité, toi ?",
            next: "step2",
            reply: "Oui, ne t'en fais pas. C'est elle qui m'inquiète. Elle dit que le fourgon de l'orphelinat sort la nuit, phares éteints, depuis des années. Et que personne ne l'a jamais crue.",
          },
        ],
      },
      step2: {
        choices: [
          {
            text: "Elle a vu qui conduisait ?",
            next: "end",
            reply: "Jamais le visage. Mais elle dit qu'il y avait parfois des enfants à l'arrière, en pyjama. Et qu'ils ne revenaient pas toujours.",
          },
          {
            text: "Note son adresse, j'enverrai quelqu'un l'entendre.",
            next: "end",
            reply: "Je te l'envoie. Sois doux avec elle, elle a peur. Elle m'a demandé de fermer ses volets avant de partir.",
          },
          {
            text: "N'en parle à personne d'autre.",
            next: "end",
            reply: "D'accord. Mais Aaron… fais attention. On dirait que tout le monde, à Golza, connaît ces vieilles histoires sans jamais en parler.",
          },
        ],
      },
      end: { end: true, choices: [] },
    },
  },

  lea: {
    history: `<p>> Léa Dupuis :<br>> &nbsp;&nbsp;[Réponse automatique] Absente jusqu'au 20/11. En cas d'urgence, contactez le standard du commissariat.</p>`,
    currentStep: "offline",
    finished: true,
    initialMessage: null,
  },

  // MARC DUBOIS : l'agent en faction devant les ruines
  marc: {
    name: "MARC DUBOIS",
    initialMessage:
      "> Marc Dubois :<br>> &nbsp;&nbsp;Chef, ici Dubois. Je suis en faction devant les ruines de Saint-Joseph depuis minuit. Il s'est passé un truc cette nuit.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1100,
    conversations: {
      step1: {
        choices: [
          {
            text: "Quoi ?",
            next: "step2",
            reply: "Vers 3 h, je me suis éloigné de la voiture deux minutes, pas plus. Quand je suis revenu, il y avait des bougies devant la grille. Trente et une. Allumées.",
          },
          {
            text: "Tu as vu quelqu'un ?",
            next: "step2",
            reply: "Personne. Je me suis éloigné deux minutes vers 3 h. En revenant : trente et une bougies allumées devant la grille.",
          },
          {
            text: "Fais ton rapport par écrit.",
            next: "step2",
            reply: "Je le fais, chef. Mais je préfère vous le dire avant : vers 3 h, trente et une bougies sont apparues devant la grille. Allumées. Personne en vue.",
          },
        ],
      },
      step2: {
        choices: [
          {
            text: "Pourquoi trente et une ?",
            next: "end",
            reply: "Aucune idée, chef. Mais elles brûlent encore. Et elles ne raccourcissent pas.",
          },
          {
            text: "Prends des photos et ramasse-les.",
            next: "end",
            reply: "Les photos sont floues. Toutes. Et je préfère ne pas y toucher, chef, sans vouloir vous vexer.",
          },
          {
            text: "Reste à ton poste, j'envoie quelqu'un.",
            next: "end",
            reply: "Merci. Et chef… dites-leur de faire vite. Je n'aime pas cet endroit quand le vent se lève.",
          },
        ],
      },
      end: { end: true, choices: [] },
    },
  },

  sophie: {
    history: `<p>> Sophie Blanc :<br>> &nbsp;&nbsp;En planque sur le port. Ne peut pas répondre.</p>`,
    currentStep: "offline",
    finished: true,
    initialMessage: null,
  },
  service: {
    initialMessage: null,
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 800,
    hasScanned: false,
    conversations: {
      step1: {
        choices: [
          {
            text: "Bonjour, j'ai besoin d'une vérification de mon ordinateur, je pense qu'il est peut être compromis. Pouvez vous faire une analyse?",
            next: "step2_wait",
            reply:
              "Bonjour Aaron, biensure, veuillez cliquer sur le lien suivant afin que je puisse accéder à votre terminal : <a href='#' class='simulation-link' onclick='startScanSimulation(\"service\"); return false;'>[Lien Sécurisé : Dépannage à Distance v3.1]</a>",
          },
        ],
      },
      step2_wait: {
        bossReply: null,
        choices: [],
      },
      step2_scan: {
        bossReply:
          "Il semblerait effectivement qu'une intrusion ait eu lieu sur votre terminal. je ne détecte aucun virus mais j'ai néanmoins trouvé un fichier caché qui ne contient qu'une seule phrase. << Bravo Aaron, vous m'avez trouvé, en guise de récompense, je vous suggère d'aller consulter les archives du département en retournant sur la page \" immersion \" en haut de votre écran, et d'entrer le mot de passe : @234_jB!Dam4",
        choices: [
          {
            text: "Merci, je vais regarder ça",
            next: "step_end",
            reply: "À votre service.",
          },
        ],
      },
      step_end: {
        bossReply: "Communication terminée.",
        choices: [],
        finished: true,
      },
    },
  },
};

// Restauration de la progression sauvegardée
const savedChat = window.OSStore?.get(CHAT_SAVE_KEY, null);
if (savedChat && savedChat.contacts) {
  Object.entries(savedChat.contacts).forEach(([id, st]) => {
    if (!chatData[id]) return;
    if (savedChat.cv !== CHAT_CONTENT_VERSION && !CHAT_KEEP_ALWAYS.includes(id)) return;
    Object.assign(chatData[id], st, { pending: false });
    chatData[id]._saved = st;
  });
}

// ===================================================================
// 3. FONCTIONS DE GESTION DE LA NOTIFICATION GLOBALE
// ===================================================================

function updateDesktopIcon() {
  if (!desktopNotification) return;
  if (totalUnreadCount > 0) {
    desktopNotification.textContent = totalUnreadCount;
    desktopNotification.classList.remove("hidden");
    desktopNotification.style.display = "block";
  } else {
    desktopNotification.classList.add("hidden");
    desktopNotification.style.display = "none";
    desktopNotification.textContent = "";
  }
}

function incrementUnreadCount(contactId) {
  const contactElement = document.querySelector(
    `[data-contact-id="${contactId}"]`
  );
  if (contactElement) {
    const unreadSpan = contactElement.querySelector(".unread-count");
    let count =
      unreadSpan.textContent === "" ? 0 : parseInt(unreadSpan.textContent) || 0;
    if (count === 0) {
      totalUnreadCount++;
    }
    count++;
    unreadSpan.textContent = count;
    unreadSpan.classList.remove("hidden");
    updateDesktopIcon();
    persistChat();
  }
}

function resetUnreadCount() {
  const contactElement = document.querySelector(
    `[data-contact-id="${activeContactId}"]`
  );
  if (contactElement) {
    const unreadSpan = contactElement.querySelector(".unread-count");
    const currentLocalCount = parseInt(unreadSpan.textContent) || 0;
    if (currentLocalCount > 0) {
      totalUnreadCount -= currentLocalCount;
    }
    unreadSpan.textContent = "";
    unreadSpan.classList.add("hidden");
    updateDesktopIcon();
    if (currentLocalCount > 0) persistChat();
  }
}

// ===================================================================
// 4. FONCTIONS DE GESTION DE L'AFFICHAGE ET DES CHOIX
// ===================================================================

function renderResponseChoices(contactId) {
  const data = chatData[contactId];
  if (
    !data.conversations ||
    !data.conversations[data.currentStep] ||
    data.finished
  ) {
    responseChoicesContainer.style.display = "none";
    return;
  }

  const step = data.conversations[data.currentStep];
  responseChoicesContainer.innerHTML = "";
  if (step && step.choices && step.choices.length > 0) {
    step.choices.forEach((choice) => {
      const button = document.createElement("button");
      button.className = "choice-btn";
      button.textContent = choice.text;
      button.dataset.nextStep = choice.next;

      button.addEventListener("click", () =>
        handleReplyChoice(contactId, choice.text, choice.next, choice.reply)
      );
      responseChoicesContainer.appendChild(button);
    });
    responseChoicesContainer.style.display = "flex";
  } else {
    responseChoicesContainer.style.display = "none";
  }
}

function updateChatInterface(contactId) {
  activeContactId = contactId;
  const data = chatData[contactId];

  resetUnreadCount();

  contactItems.forEach((item) => {
    item.classList.remove("active");
    if (item.dataset.contactId === contactId) {
      item.classList.add("active");
    }
  });

  if (data.initialMessage && !data.history) {
    data.history = generateInitialHistory(data.initialMessage);
    const contactElement = document.querySelector(
      `[data-contact-id="${contactId}"] small`
    );
    if (contactElement) {
      const previewText =
        data.initialMessage.split(":<br>>")[1].trim().substring(0, 30) + "...";
      contactElement.textContent = previewText
        .replace(/&nbsp;/g, " ")
        .replace(/\.$/g, "");
    }
  } else if (data.history === null) {
    data.history = `<p>> Système :<br>> &nbsp;&nbsp;Pas d'historique de message récent.</p>`;
  }

  chatOutput.innerHTML = data.history;
  chatOutput.scrollTop = chatOutput.scrollHeight;

  chatReplyBtn.style.display = "none";
  traceIpBtn.style.display = "none";
  responseChoicesContainer.style.display = "none";
  if (window.chatRiddleForm) chatRiddleForm.hidden = !(contactId === "anonymous" && episodeAwaitsRiddle(data));

  if (contactId === "anonymous") {
    if (episodeAwaitsRiddle(data)) {
      // une énigme attend une réponse écrite
    } else if (!data.finished && !data.pending) {
      chatReplyBtn.style.display = "block";
    } else if (episodeAwaitsReply(data)) {
      chatReplyBtn.style.display = "block";
    } else if (data.finished && !data.traced && !data.pending) {
      traceIpBtn.style.display = "block";
    }
  } else {
    if (!data.finished && data.currentStep !== "offline" && !data.pending) {
      renderResponseChoices(contactId);
    }
  }
}

async function handleReplyChoice(contactId, userText, nextStep, contactReply) {
  const data = chatData[contactId];
  if (data.pending) return;
  data.pending = true;
  responseChoicesContainer.style.display = "none";

  const userReplyHTML = `<p style="color:white;">> Aaron SELINA :<br>> &nbsp;&nbsp;${userText}</p><br/>`;
  data.history += userReplyHTML;
  // Le message d'Aaron s'écrit lettre par lettre
  await appendTyped(userReplyHTML, 14);

  const statusElement = document.querySelector(
    `[data-contact-id="${contactId}"] .contact-status`
  );
  if (statusElement && statusElement.classList.contains("away")) {
    statusElement.classList.remove("away");
    statusElement.classList.add("online");
  }

  const contactName = data.name || contactId.toUpperCase();
  const typingMessage = `<p class="typing-indicator">> ${contactName} est en train d'écrire...</p>`;
  if (activeContactId === contactId) chatOutput.insertAdjacentHTML("beforeend", typingMessage);
  data.history += typingMessage;
  chatOutput.scrollTop = chatOutput.scrollHeight;

  setTimeout(async () => {
    const typingElements = chatOutput.querySelectorAll(".typing-indicator");
    // L'utilisateur a pu changer de contact pendant que celui-ci "écrivait" :
    // on ne touche à l'affichage que si sa conversation est toujours ouverte
    // (sinon la réponse s'affichait dans la conversation d'un autre contact)
    const isActive = activeContactId === contactId;
    data.pending = false;

    if (isActive && typingElements.length > 0) {
      typingElements[typingElements.length - 1].remove();
    }
    data.history = data.history.replace(typingMessage, "");

    data.currentStep = nextStep;
    const nextConversation = data.conversations[nextStep];

    if (!nextConversation) {
      data.finished = true;
      commitChat(contactId);
      if (isActive) updateChatInterface(contactId);
      return;
    }

    let finalContactMessage = contactReply;
    if (!finalContactMessage && nextConversation.bossReply) {
      finalContactMessage = nextConversation.bossReply;
    }

    if (finalContactMessage) {
      const replyHTML = `<p>> ${contactName} :<br>> &nbsp;&nbsp;${finalContactMessage}</p>`;
      data.history += replyHTML;
      if (isActive) {
        data.pending = true;
        await appendTyped(replyHTML, 20);
        data.pending = false;
      }

      const contactElement = document.querySelector(
        `[data-contact-id="${contactId}"] small`
      );
      if (contactElement) {
        const previewText =
          (
            finalContactMessage.split(":<br>>")[1]?.trim() ||
            finalContactMessage.trim()
          ).substring(0, 30) + "...";
        contactElement.textContent = previewText
          .replace(/&nbsp;/g, " ")
          .replace(/\.$/g, "");
      }
    }

    if (!isActive) {
      incrementUnreadCount(contactId);
    }
    commitChat(contactId);
    const stillActive = activeContactId === contactId;

    if (nextConversation.end) {
      data.finished = true;
      if (statusElement && statusElement.classList.contains("online")) {
        statusElement.classList.remove("online");
        statusElement.classList.add("away");
      }
      commitChat(contactId);
      if (stillActive) updateChatInterface(contactId);
    } else if (stillActive) {
      // Les choix seront affichés quand l'utilisateur reviendra sur ce contact
      renderResponseChoices(contactId);
    }
  }, data.typingDelay);
}

function handleReply(e) {
  if (e.type === "touchend") {
    e.preventDefault();
  }
  if (activeContactId !== "anonymous") return;

  const data = chatData.anonymous;
  if (data.finished) return handleEpisodeReply();
  let currentStep = data.currentStep;
  // data.pending : une réponse est déjà en cours (évite d'envoyer deux fois la même
  // réponse si l'utilisateur change de contact puis revient pendant l'attente)
  if (currentStep < data.replies.length && !data.pending) {
    data.pending = true;
    chatReplyBtn.style.display = "none";

    // N'affiche que si la conversation ANONYME est toujours ouverte
    // (sinon le message apparaissait dans la conversation d'un autre contact)
    const isActive = () => activeContactId === "anonymous";
    const show = (el) => {
      if (!isActive()) return;
      chatOutput.appendChild(el);
      chatOutput.scrollTop = chatOutput.scrollHeight;
    };

    const userReply = document.createElement("p");
    userReply.style.color = "white";
    userReply.innerHTML = data.replies[currentStep].user;
    data.history += userReply.outerHTML + "<br/>";
    userReply.innerHTML = "";
    show(userReply);
    show(document.createElement("br"));
    // Le message d'Aaron s'écrit lettre par lettre, puis ANONYME répond
    const typedUser = isActive() ? typeHTML(userReply, data.replies[currentStep].user, 14) : Promise.resolve();

    typedUser.then(() => setTimeout(() => {
      const typingMessage = document.createElement("p");
      typingMessage.textContent = "> ANONYME est en train d'écrire...";
      typingMessage.classList.add("typing-indicator");
      show(typingMessage);
      data.history += typingMessage.outerHTML;

      setTimeout(async () => {
        data.history = data.history.replace(typingMessage.outerHTML, "");
        typingMessage.remove();
        // Si l'utilisateur est revenu entre-temps, l'indicateur vient de l'historique
        if (isActive()) {
          chatOutput
            .querySelectorAll(".typing-indicator")
            .forEach((el) => el.remove());
        }

        const anonymousReply = document.createElement("p");
        anonymousReply.innerHTML = data.replies[currentStep].anonymous;
        data.history += anonymousReply.outerHTML;
        if (isActive()) {
          anonymousReply.innerHTML = "";
          show(anonymousReply);
          await typeHTML(anonymousReply, data.replies[currentStep].anonymous, 22);
        } else {
          incrementUnreadCount("anonymous");
        }

        currentStep++;
        data.currentStep = currentStep;
        data.pending = false;

        if (currentStep >= data.replies.length) {
          data.finished = true;

          const lostConnection = document.createElement("p");
          lostConnection.textContent = "> Connexion perdue.";
          lostConnection.style.color = "#ff4d4d";
          show(lostConnection);
          data.history += lostConnection.outerHTML;

          if (isActive()) traceIpBtn.style.display = "block";
        } else if (isActive()) {
          chatReplyBtn.style.display = "block";
        }
        commitChat("anonymous");
        if (data.finished) document.dispatchEvent(new CustomEvent("chat:fallen-done"));
      }, 3000);
    }, 1200));
  }
}

function handleTraceIp(e) {
  if (e.type === "touchend") e.preventDefault();
  const data = chatData.anonymous;
  if (activeContactId === "anonymous" && data.finished && !data.traced) {
    data.traced = true;

    const tracingMessage = `<p style="color:#ff4d4d;">> Aaron SELINA :<br>> &nbsp;&nbsp;Tentative de traçage de l'adresse IP...</p><br/>`;
    chatOutput.insertAdjacentHTML("beforeend", tracingMessage);
    chatOutput.scrollTop = chatOutput.scrollHeight;

    const TRACE_CODE_CONTENT = `
[INIT] Starting secure IP trace sequence...
[SCAN] Pinging target IP: 192.168.1.1 (Masked Proxy)
[CHECK] Latency unstable: 450ms, 620ms, 580ms. High variance.
[WARN] Detected Layer 7 Obfuscation: TOR/VPN mix.
[MODULE] Activating Deep Packet Inspection (DPI) Module...
[DPI] Analyzing encrypted traffic headers...
[DPI] Cipher Suite: TLS_AES_256_GCM_SHA384
[DPI] Key Exchange Protocol: Diffie-Hellman Ephemeral (DHE)
[HUNT] Cross-referencing known exit nodes (Database v14.2)...
[FAIL] Exit node pool too dynamic. No match found.
[ATTEMPT] Bypassing firewall: 10/12/23 attempts failed.
[TRACE] Attempting geo-location via network time delta...
[FAIL] Clock skew too severe. Location triangulated as 'Unknown / Global'.
[STATUS] Trace integrity: 1.2%
[ERROR] Reached maximum allowed hop count (255).
`;

    const codeOutputElement = document.createElement("pre");
    codeOutputElement.style.color = "#00ff00";
    codeOutputElement.style.fontSize = "0.85em";
    codeOutputElement.style.fontFamily = "'Courier New', Courier, monospace";
    codeOutputElement.style.whiteSpace = "pre-wrap";
    chatOutput.appendChild(codeOutputElement);

    let charIndex = 0;
    const typingSpeed = 10;

    function typeCode() {
      if (charIndex < TRACE_CODE_CONTENT.length) {
        const charsToAdd = TRACE_CODE_CONTENT.substring(
          charIndex,
          charIndex + 2
        );
        codeOutputElement.textContent += charsToAdd;
        charIndex += 2;
        chatOutput.scrollTop = chatOutput.scrollHeight;
        setTimeout(typeCode, typingSpeed);
      } else {
        data.history = chatOutput.innerHTML;
        const resultMessage = `<p style="color:#ff4d4d; font-weight: bold; font-size: 1.1em;">> Système : Échec - adresse IP introuvable.</p>`;
        chatOutput.insertAdjacentHTML("beforeend", resultMessage);
        data.history += resultMessage;
        chatOutput.scrollTop = chatOutput.scrollHeight;
        commitChat("anonymous");
        updateChatInterface(activeContactId);
      }
    }

    typeCode();
  }
}

// ===================================================================
// 5. ÉVÉNEMENTS & INITIALISATION
// ===================================================================

contactItems.forEach((item) => {
  item.addEventListener("click", () =>
    updateChatInterface(item.dataset.contactId)
  );
});
chatReplyBtn.addEventListener("click", handleReply);
chatReplyBtn.addEventListener("touchend", handleReply);

if (traceIpBtn) {
  traceIpBtn.addEventListener("click", handleTraceIp);
  traceIpBtn.addEventListener("touchend", handleTraceIp);
}

document.addEventListener("DOMContentLoaded", () => {
  const initialContacts = ["anonymous", "kylia", "emilie", "lucy"];
  const savedUnread = savedChat && savedChat.unread;
  const counts = savedUnread || Object.fromEntries(initialContacts.map((id) => [id, 1]));

  totalUnreadCount = 0;
  Object.entries(counts).forEach(([contactId, n]) => {
    const unreadSpan = document.querySelector(
      `[data-contact-id="${contactId}"] .unread-count`
    );
    if (unreadSpan && n > 0) {
      unreadSpan.textContent = String(n);
      unreadSpan.classList.remove("hidden");
      totalUnreadCount += n;
    }
  });

  updateDesktopIcon();
});

if (chatIcon) {
  chatIcon.addEventListener("click", () => {
    activeContactId = "anonymous";
    updateChatInterface("anonymous");
  });
}

function disableScanLink(contactId) {
  const chatLink = document.querySelector(`#chat-output a.simulation-link`);
  if (chatLink) {
    chatLink.textContent = "[Analyse exécutée]";
    chatLink.classList.add("disabled-link");
    chatLink.removeAttribute("onclick");
    chatLink.href = "#";
  }

  const contactLink = document.querySelector(
    `[data-contact-id="${contactId}"] a.simulation-link`
  );
  if (contactLink) {
    contactLink.textContent = "[Analyse exécutée]";
    contactLink.classList.add("disabled-link");
    contactLink.removeAttribute("onclick");
    contactLink.href = "#";
  }
}

function simulateProgress(chatOutputEl, data, duration = 12000) {
  const progWrap = document.createElement("div");
  progWrap.className = "scan-progress";
  progWrap.innerHTML = `<div id="scan-progress-bar" class="scan-progress-bar"></div>`;
  chatOutputEl.appendChild(progWrap);
  data.history += progWrap.outerHTML;

  const bar = progWrap.querySelector(".scan-progress-bar");
  let start = Date.now();
  function tick() {
    const elapsed = Date.now() - start;
    const pct = Math.min(100, Math.round((elapsed / duration) * 100));
    bar.style.width = pct + "%";
    chatOutputEl.scrollTop = chatOutputEl.scrollHeight;
    if (pct < 100) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return new Promise((resolve) =>
    setTimeout(() => resolve(progWrap), duration)
  );
}

function showTypingIndicator(contactId) {
  const chatOutput = document.getElementById("chat-output");
  const typing = document.createElement("p");
  typing.className = "typing-indicator";
  typing.dataset.typingFor = contactId;
  typing.textContent = `> ${contactId.toUpperCase()} est en train d'écrire...`;
  chatOutput.appendChild(typing);
  chatOutput.scrollTop = chatOutput.scrollHeight;
  return typing;
}
function hideTypingIndicator(typingElement) {
  if (typingElement && typingElement.remove) {
    typingElement.remove();
  }
}

function revealText(element, text, delay = 40) {
  return new Promise((resolve) => {
    element.textContent = "";
    let i = 0;
    function step() {
      if (i < text.length) {
        element.textContent += text[i++];
        element.parentElement.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
        setTimeout(step, delay);
      } else {
        resolve();
      }
    }
    step();
  });
}

// Renommée (avant : playBeep) car elle écrasait la fonction playBeep de mails.js → sons de l'antivirus inaudibles
function playChatBeep(frequency = 700, length = 80) {
  if (window.OS?.muted?.()) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = "sine";
    o.frequency.value = frequency;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.01);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, length);
  } catch (e) {}
}

function makeCopyButton(passText) {
  const btn = document.createElement("button");
  btn.className = "copy-pass-btn";
  btn.textContent = "Copier le mot de passe";
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(passText);
      btn.textContent = "Copié ✓";
      setTimeout(() => (btn.textContent = "Copier"), 1500);
    } catch (e) {
      btn.textContent = "Erreur";
      setTimeout(() => (btn.textContent = "Copier"), 1500);
    }
  });
  return btn;
}

async function startScanSimulation(contactId) {
  const data = chatData[contactId];
  const chatOutput = document.getElementById("chat-output");
  const responseChoicesContainer = document.getElementById(
    "response-choices-container"
  );

  if (data.hasScanned) {
    const alreadyMsg = `<p class="system-msg">Analyse déjà effectuée. Résultats disponibles ci-dessous.</p>`;
    chatOutput.insertAdjacentHTML("beforeend", alreadyMsg);
    chatOutput.scrollTop = chatOutput.scrollHeight;
    return;
  }
  data.hasScanned = true;

  disableScanLink(contactId);

  responseChoicesContainer.innerHTML =
    '<p class="system-msg">Simulation d\'analyse en cours... Veuillez patienter.</p>';

  const smallIntro = `<p class="trace-code-line">> Système :<br>> &nbsp;&nbsp;Démarrage du module d'analyse.</p>`;
  chatOutput.insertAdjacentHTML("beforeend", smallIntro);
  data.history += smallIntro;

  const progressPromise = simulateProgress(chatOutput, data, 12000);

  const fakeLogs = [
    "Initialisation du protocole de balayage des registres...",
    "Scan des processus actifs (PID: 1-1000)... OK.",
    "Vérification de l'intégrité des fichiers système... 45%...",
    "Détection d'activité anormale sur le port TCP 443.",
    "Balayage des archives des terminaux (80%)...",
    "Finalisation de l'analyse...",
    "Préparation du rapport...",
  ];

  let accDelay = 400;
  fakeLogs.forEach((line, idx) => {
    setTimeout(() => {
      const lineHtml = `<p class="trace-code-line">> Système :<br>> &nbsp;&nbsp;${line}</p>`;
      chatOutput.insertAdjacentHTML("beforeend", lineHtml);
      data.history += lineHtml;
      chatOutput.scrollTop = chatOutput.scrollHeight;

      if (idx % 2 === 0) playChatBeep(700 - idx * 20, 45);
    }, accDelay + idx * 1200);
  });

  await progressPromise;

  const typingEl = showTypingIndicator(contactId);
  const typingDelay = 800 + Math.random() * 1000;
  await new Promise((res) => setTimeout(res, typingDelay));
  hideTypingIndicator(typingEl);

  data.currentStep = "step2_scan";
  const step = data.conversations[data.currentStep];
  const bossReplyText = step.bossReply || "";

  let introText = bossReplyText;
  let passwordText = "";
  const pwMarker = "entrer le mot de passe :";
  const lower = bossReplyText.toLowerCase();
  if (lower.includes(pwMarker)) {
    const idx = lower.indexOf(pwMarker);
    introText = bossReplyText.substring(0, idx + pwMarker.length);
    passwordText = bossReplyText.substring(idx + pwMarker.length).trim();
  } else {
    const match = bossReplyText.match(/<<\s*([^>]+)\s*>>/);
    if (match) {
      passwordText = match[1].trim();
      introText = bossReplyText.replace(match[0], "");
    }
  }

  const contactElement = document.querySelector(
    `[data-contact-id="${contactId}"] h4`
  );
  const contactName = contactElement
    ? contactElement.textContent.split(" ")[0]
    : "Service";

  const finalContainer = document.createElement("div");
  finalContainer.className = "boss-reply-text";
  finalContainer.innerHTML = `> ${contactName} :<br>> &nbsp;&nbsp;<span class="reply-intro"></span> `;
  chatOutput.appendChild(finalContainer);
  chatOutput.scrollTop = chatOutput.scrollHeight;
  await typeHTML(finalContainer.querySelector(".reply-intro"), introText, 18);
  data.history += finalContainer.outerHTML;

  if (passwordText) {
    const codeEl = document.createElement("code");
    codeEl.className = "found-pass";
    finalContainer.appendChild(codeEl);

    playChatBeep(900, 140);

    await revealText(codeEl, passwordText, 55);

    const copyBtn = makeCopyButton(passwordText);
    finalContainer.appendChild(copyBtn);
  } else {
  }

  data.history = chatOutput.innerHTML;
  commitChat(contactId);

  renderResponseChoices(contactId);
}


// ===================================================================
// 6. RELANCES DE FALLEN
// Fallen reprend contact au fil de l'enquête (appelé par js/fallen.js).
// Les textes sont dans js/enquete-data.js (fallenChat).
// ===================================================================
const FALLEN_EPISODES = (window.ENQ_DATA && window.ENQ_DATA.fallenChat) || {};
const anonLine = (t) => `> ANONYME:<br>> &nbsp;&nbsp;${t}`;
const userLine = (t) => `> Aaron SELINA :<br>> &nbsp;&nbsp;${t}`;
const chatWait = (ms) => new Promise((r) => setTimeout(r, ms));
const chatIsVisible = () => activeContactId === "anonymous" && !chatWindow.classList.contains("hidden");

function episodeAwaitsRiddle(data) {
  const ep = data.episode && FALLEN_EPISODES[data.episode.id];
  return !!(data.finished && ep && ep.riddle && !data.episode.closed && !data.pending);
}
function episodeAwaitsReply(data) {
  const ep = data.episode && FALLEN_EPISODES[data.episode.id];
  if (ep && ep.riddle) return false;
  return !!(data.finished && ep && !data.episode.closed && !data.pending && data.episode.step < ep.replies.length);
}
function closeEpisode(data) {
  if (!data.episode || data.episode.closed) return;
  const p = '<p style="color:#ff4d4d;">> Connexion perdue.</p>';
  data.history += p;
  if (chatIsVisible()) chatOutput.insertAdjacentHTML("beforeend", p);
  data.episode.closed = true;
}
function openChatOnFallen() {
  const icon = document.querySelector('.icon[data-window="chat"]');
  if (icon) icon.click();
}

async function pushFallenEpisode(id) {
  const ep = FALLEN_EPISODES[id];
  const data = chatData.anonymous;
  if (!ep || !data.finished) return false;
  data.epDone = data.epDone || [];
  if (data.epDone.includes(id)) return false;
  data.epDone.push(id);
  // Attendre la fin d'une réponse en cours
  while (data.pending) await chatWait(300);
  closeEpisode(data);
  data.episode = { id, step: 0, closed: false };
  data.pending = true;
  const visible = chatIsVisible();
  if (visible) {
    chatReplyBtn.style.display = "none";
    traceIpBtn.style.display = "none";
  }
  const sys = '<p class="sys-incoming">> Système :<br>> &nbsp;&nbsp;Connexion entrante — ANONYME</p>';
  data.history += sys;
  if (visible) chatOutput.insertAdjacentHTML("beforeend", sys);
  playChatBeep(520, 120);
  for (const m of ep.msgs) {
    const html = `<p>${anonLine(m)}</p>`;
    data.history += html;
    if (chatIsVisible()) {
      await chatWait(900);
      await appendTyped(html, 24);
    }
  }
  if (ep.riddle) data.episode.riddle = true;
  else if (!ep.replies.length) closeEpisode(data);
  data.pending = false;
  if (!visible) {
    incrementUnreadCount("anonymous");
    window.OS?.toast?.("Messagerie chiffrée", "ANONYME : " + ep.msgs[0].slice(0, 60) + (ep.msgs[0].length > 60 ? "…" : ""), "chat", openChatOnFallen);
  }
  commitChat("anonymous");
  if (chatIsVisible()) updateChatInterface("anonymous");
  return true;
}

async function handleEpisodeReply() {
  const data = chatData.anonymous;
  const ep = data.episode && FALLEN_EPISODES[data.episode.id];
  if (!ep || data.episode.closed || data.pending) return;
  const r = ep.replies[data.episode.step];
  if (!r) return;
  data.pending = true;
  chatReplyBtn.style.display = "none";
  const u = `<p style="color: white;">${userLine(r.user)}</p><br/>`;
  data.history += u;
  if (chatIsVisible()) await appendTyped(u, 14);
  await chatWait(1000);
  const typing = document.createElement("p");
  typing.className = "typing-indicator";
  typing.textContent = "> ANONYME est en train d'écrire...";
  if (chatIsVisible()) {
    chatOutput.appendChild(typing);
    chatOutput.scrollTop = chatOutput.scrollHeight;
  }
  await chatWait(2200);
  typing.remove();
  const a = `<p>${anonLine(r.anon)}</p>`;
  data.history += a;
  if (chatIsVisible()) await appendTyped(a, 22);
  else incrementUnreadCount("anonymous");
  data.episode.step++;
  if (data.episode.step >= ep.replies.length) closeEpisode(data);
  data.pending = false;
  commitChat("anonymous");
  if (chatIsVisible()) updateChatInterface("anonymous");
}

window.FallenChat = {
  done: () => !!chatData.anonymous.finished,
  push: pushFallenEpisode,
  has: (id) => (chatData.anonymous.epDone || []).includes(id),
  open: openChatOnFallen,
};


/* ---------- Énigmes de Fallen : réponse écrite ---------- */
const chatRiddleForm = document.createElement("form");
chatRiddleForm.className = "chat-riddle";
chatRiddleForm.hidden = true;
chatRiddleForm.autocomplete = "off";
chatRiddleForm.innerHTML = '<label class="visually-hidden" for="chat-riddle-in">Votre réponse</label><input id="chat-riddle-in" placeholder="Votre réponse…" spellcheck="false" autocomplete="off" /><button type="submit">Envoyer</button>';
document.getElementById("chat-actions")?.prepend(chatRiddleForm);
window.chatRiddleForm = chatRiddleForm;
chatRiddleForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = chatData.anonymous;
  const ep = data.episode && FALLEN_EPISODES[data.episode.id];
  const input = chatRiddleForm.querySelector("input");
  const raw = input.value.trim();
  if (!raw || !ep || !ep.riddle || data.pending) return;
  input.value = "";
  data.pending = true;
  chatRiddleForm.hidden = true;
  const u = `<p style="color: white;">${userLine(raw.replace(/[<>&]/g, ""))}</p><br/>`;
  data.history += u;
  if (chatIsVisible()) await appendTyped(u, 14);
  await chatWait(1200);
  const v = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const ok = ep.riddle.answers.includes(v);
  data.episode.tries = (data.episode.tries || 0) + 1;
  const lines = ok ? ep.riddle.ok : [ep.riddle.ko[Math.min(data.episode.tries - 1, ep.riddle.ko.length - 1)]];
  for (const l of lines) {
    const a = `<p>${anonLine(l)}</p>`;
    data.history += a;
    if (chatIsVisible()) {
      await appendTyped(a, 22);
      await chatWait(500);
    }
  }
  if (ok) closeEpisode(data);
  data.pending = false;
  commitChat("anonymous");
  if (chatIsVisible()) updateChatInterface("anonymous");
  if (ok) document.dispatchEvent(new CustomEvent("chat:riddle", { detail: { id: data.episode.id } }));
});
