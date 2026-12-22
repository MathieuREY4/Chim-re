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
  window.OSStore.set(CHAT_SAVE_KEY, { contacts, unread });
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
  // EARL : CHEMINS UNIQUES IMPLÉMENTÉS
  // -------------------------------------------------------------------
  earl: {
    initialMessage: null,
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 800,
    conversations: {
      step1: {
        choices: [
          {
            text: "Chef, une personne a infiltré notre réseau et nos terminaux cryptés, la sécurité est compromise, je suspecte que ce soit signé Fallen.",
            next: "step2_r1",
            reply:
              "As-tu réussis à le tracer? Je préviens la DSI de mettre nos serveur en quarantaine!",
          },
          {
            text: "Chef, nous avons un problème.",
            next: "step2_r2",
            reply: "Nous ?",
          },
          {
            text: "Bonjour Chef, avez-vous lu le rapport que j'ai déposé sur votre bureau ce matin ?",
            next: "step2_r3",
            reply:
              "Bonjour Aaron, sors tout juste d'un entretien avec le procureur, je regarde ça rapidement.",
          },
        ],
      },

      step2_r1: {
        choices: [
          {
            text: "Il semblerait que le hacker ait placé des fichiers cryptés dans notre base de données, je vais tenter de tirer ça au clair.",
            next: "step3_r1_c1",
            reply: "Bien, tenez-moi au courant de l'avancée.",
          },
          {
            text: "Savez-vous où est Carl? Je ne l'ai pas vu ce matin...",
            next: "step3_r1_c2",
            reply: "Carl est à la scientifique , il ne devrait pas tarder.",
          },
          {
            text: "Quelque chose m'intrigue au sujet de l'affaire Fallen...",
            next: "step3_r1_c3",
            reply:
              "Alors faisons en sorte d'élucider ce mystère rapidement, nous avons suffisament de cadavres sur les bras.",
          },
        ],
      },

      step2_r2: {
        choices: [
          {
            text: "J'ai reçu un message étrange, impossible de retracer l'ip. Je pense que notre sécurité est corrompue. ",
            next: "step3_r2_c1",
            reply: "Vous êtes en retard, Selina. Agissez vite.",
          },
          {
            text: "Je le délègue à un subordonné, je n'ai pas le temps.",
            next: "step3_r2_c2",
            reply:
              "Vous n'avez pas cette autorité ! Si vous ne le faites pas, je le ferai remonter à la direction.",
          },
          {
            text: "J'ai besoin de savoir ce qu'est 'Chimera'.",
            next: "step3_r2_c3",
            reply:
              "Ne vous occupez pas de 'Chimera' ! Fin du débat. Le rapport d'abord.",
          },
        ],
      },

      step2_r3: {
        choices: [
          {
            text: "Un témoin clé a disparu.",
            next: "step3_r3_c1",
            reply:
              "L'enquête est en pause jusqu'à ce que ce rapport soit sur mon bureau. C'est l'ordre.",
          },
          {
            text: "Je pense que Fallen est en ville.",
            next: "step3_r3_c2",
            reply:
              "Fallen est une piste froide ! Concentrez-vous sur votre tâche. Ne me dérangez plus.",
          },
          {
            text: "J'ai besoin d'un accès de niveau 4.",
            next: "step3_r3_c3",
            reply:
              "Votre niveau 3 est suffisant. Arrêtez de me faire perdre mon temps et envoyez ce rapport.",
          },
        ],
      },

      step3_r1_c1: {
        bossReply: "Parfait. Maintenant, ne me dérangez plus.",
        end: true,
        choices: [],
      },
      step3_r1_c2: {
        bossReply: "Inacceptable. Je vous attends avant 17h. Est-ce clair ?",
        choices: [{ text: "Oui Chef.", next: "step_end_earl", reply: "Bien." }],
      },
      step3_r1_c3: {
        bossReply: "Bien. Fin de la conversation.",
        end: true,
        choices: [],
      },

      step3_r2_c1: {
        bossReply: "J'espère bien. Fin de la conversation.",
        end: true,
        choices: [],
      },
      step3_r2_c2: {
        bossReply:
          "Si vous le faites, vous êtes virée. C'est ça ou la direction. Votre choix est fait.",
        end: true,
        choices: [],
      },
      step3_r2_c3: {
        bossReply:
          "Dernier avertissement : ne vous occupez pas de Chimera. C'est un ordre.",
        end: true,
        choices: [],
      },

      step3_r3_c1: {
        bossReply:
          "Je me fiche des témoins ! Envoyez le rapport et attendez mes ordres pour la suite de l'enquête.",
        end: true,
        choices: [],
      },
      step3_r3_c2: {
        bossReply:
          "N'inventez pas des histoires de Fallen. Retournez au bureau, Selina.",
        end: true,
        choices: [],
      },
      step3_r3_c3: {
        bossReply:
          "Absolument pas. Je coupe la communication. Fin de l'abus de messagerie.",
        end: true,
        choices: [],
      },

      step_end_earl: {
        bossReply:
          "Fin de la conversation. Je suis en réunion. Ne me dérangez plus sauf urgence vitale.",
        end: true,
        choices: [],
      },
    },
  },

  // -------------------------------------------------------------------
  // KYLIA : CHEMINS UNIQUES IMPLÉMENTÉS
  // -------------------------------------------------------------------
  kylia: {
    initialMessage:
      "> Kylia Selina :<br>> &nbsp;&nbsp;Papa, tu vas bien ? J'ai entendu le répondeur de Maman, elle avait l'air bizarre. Rappelle-moi.",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1000,
    conversations: {
      step1: {
        bossReply:
          "Je suis au travail, je vais bien. Qu'est-ce qui t'inquiète ? Tu es avec ta mère ?",
        choices: [
          {
            text: "Oui, je suis avec elle.",
            next: "step2_r1",
            reply: "Bien. Dis-lui que je l'appelle ce soir.",
          },
          {
            text: "Non, je finis un dossier important.",
            next: "step2_r2",
            reply: "Très bien, je t'appelle plus tard. Concentre-toi.",
          },
          {
            text: "Pourquoi l'as-tu appelée si tu vas bien ?",
            next: "step2_r3",
            reply:
              "Je voulais juste prendre de ses nouvelles, c'est tout. Qu'est-ce qui t'inquiète ?",
          },
        ],
      },

      step2_r1: {
        bossReply:
          "Elle ne m'a pas dit que tu étais rentrée. Qu'est-ce que tu entends par 'bizarre' ? Elle était juste fatiguée.",
        choices: [
          {
            text: "Rien, je me suis fait des idées.",
            next: "step3_r1_c1",
            reply: "C'est le stress. Tout va bien, ma puce.",
          },
          {
            text: "Elle m'a paru stressée par l'enquête.",
            next: "step3_r1_c2",
            reply:
              "Elle a beaucoup de travail. Rien de plus. Je gère l'enquête.",
          },
          {
            text: "Elle a l'air de cacher quelque chose, Papa.",
            next: "step3_r1_c3",
            reply: "Elle ne te cache rien. Nous allons bien, je t'assure.",
          },
        ],
      },
      step2_r2: {
        bossReply:
          "Je suis d'accord, c'est mieux que tu te concentres. Qu'est-ce qui te fait dire qu'elle était bizarre ?",
        choices: [
          {
            text: "Rien, je me suis fait des idées.",
            next: "step3_r2_c1",
            reply: "C'est le stress. Tout va bien, ma puce.",
          },
          {
            text: "Elle m'a paru stressée par l'enquête.",
            next: "step3_r2_c2",
            reply:
              "Elle a beaucoup de travail. Rien de plus. Je gère l'enquête.",
          },
          {
            text: "Elle a l'air de cacher quelque chose, Papa.",
            next: "step3_r2_c3",
            reply: "Elle ne te cache rien. Nous allons bien, je t'assure.",
          },
        ],
      },
      step2_r3: {
        bossReply:
          "Juste un appel normal. Qu'est-ce qui t'inquiète ? Elle ne t'a pas dit quelque chose de spécifique ?",
        choices: [
          {
            text: "Rien, je me suis fait des idées.",
            next: "step3_r3_c1",
            reply: "C'est le stress. Tout va bien, ma puce.",
          },
          {
            text: "Elle m'a paru stressée par l'enquête.",
            next: "step3_r3_c2",
            reply:
              "Elle a beaucoup de travail. Rien de plus. Je gère l'enquête.",
          },
          {
            text: "Elle a l'air de cacher quelque chose, Papa.",
            next: "step3_r3_c3",
            reply: "Elle ne te cache rien. Nous allons bien, je t'assure.",
          },
        ],
      },

      step3_r1_c1: {
        bossReply:
          "Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r1_c2: {
        bossReply:
          "Je t'assure que tout va bien, mon amour. C'est le stress du travail. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r1_c3: {
        bossReply:
          "Elle ne te cache rien. Nous allons bien, je t'assure. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },

      step3_r2_c1: {
        bossReply:
          "Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r2_c2: {
        bossReply:
          "Je t'assure que tout va bien, mon amour. C'est le stress du travail. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r2_c3: {
        bossReply:
          "Elle ne te cache rien. Nous allons bien, je t'assure. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },

      step3_r3_c1: {
        bossReply:
          "Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r3_c2: {
        bossReply:
          "Je t'assure que tout va bien, mon amour. C'est le stress du travail. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
      step3_r3_c3: {
        bossReply:
          "Elle ne te cache rien. Nous allons bien, je t'assure. Je t'appelle plus tard pour en parler quand je serai hors du bureau.",
        end: true,
        choices: [],
      },
    },
  },

  // -------------------------------------------------------------------
  // EMILIE : CHEMINS UNIQUES IMPLÉMENTÉS
  // -------------------------------------------------------------------
  emilie: {
    initialMessage:
      "> Dr. Emilie Dubois :<br>> &nbsp;&nbsp;Aaron, j'ai les premiers résultats de l'autopsie. Pouvez-vous passer dans la journée ?",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1800,
    conversations: {
      step1: {
        choices: [
          {
            text: "Je peux me libérer vers 15h, cela vous convient ?",
            next: "step2_r1",
            reply: "C'est noté de mon coté, ",
          },
          {
            text: "Je comprends. Transférez-moi le rapport complet.",
            next: "step_end_final_emilie",
            reply:
              "Rapport transféré. Fin de la communication. Restez prudent.",
          },
          {
            text: "Avez-vous trouvé des traces de l'antidote ?",
            next: "step2_r3",
            reply:
              "Aucune. C'est ce qui nous inquiète. Le produit est inconnu. Je mets l'équipe sur l'analyse de la composition exacte.",
          },
        ],
      },
      step2_r1: {
        bossReply:
          "Je ne peux pas confirmer le lien avec Chimère pour l'instant. Que faites-vous ?",
        choices: [
          {
            text: "Je m'occupe des bases de données militaires.",
            next: "step_end_final_emilie",
            reply: "Faites. Nous faisons tout ce que nous pouvons ici.",
          },
          {
            text: "Il faut une contre-analyse rapide!",
            next: "step_end_final_emilie",
            reply:
              "Oui, nous sommes dessus. Ne perdez pas de temps de votre côté.",
          },
          {
            text: "C'est Fallen. Il utilise le même poison.",
            next: "step_end_final_emilie",
            reply:
              "Je ne peux pas confirmer ça. Nous vous transférons le rapport. Restez prudent.",
          },
        ],
      },
      step2_r3: {
        bossReply:
          "L'absence d'antidote connu est la clé. Que faites-vous maintenant pour identifier le poison ?",
        choices: [
          {
            text: "Je m'occupe des bases de données militaires.",
            next: "step_end_final_emilie",
            reply: "Faites. Nous faisons tout ce que nous pouvons ici.",
          },
          {
            text: "Il faut une contre-analyse rapide!",
            next: "step_end_final_emilie",
            reply:
              "Oui, nous sommes dessus. Ne perdez pas de temps de votre côté.",
          },
          {
            text: "C'est Fallen. Il utilise le même poison.",
            next: "step_end_final_emilie",
            reply:
              "Je ne peux pas confirmer ça. Nous vous transférons le rapport. Restez prudent.",
          },
        ],
      },
      step_end_final_emilie: {
        bossReply:
          "Rapport transféré. Fin de la communication. Restez prudent.",
        end: true,
        choices: [],
      },
    },
  },

  // -------------------------------------------------------------------
  // CATHERINE : CHEMINS UNIQUES IMPLÉMENTÉS
  // -------------------------------------------------------------------
  catherine: {
    initialMessage: null,
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 800,
    conversations: {
      step1: {
        bossReply:
          "J'ai fini l'analyse des traces de poudre sur la scène de crime 2. Vous voulez que je vous l'envoie ?",
        choices: [
          {
            text: "Envoyez-moi les données, merci.",
            next: "step_end_1_r1",
            reply: "Fait. Données transférées. À votre disposition.",
          },
          {
            text: "Avez-vous trouvé une correspondance dans la base de données ?",
            next: "step_end_1_r2",
            reply:
              "Négatif, aucune correspondance connue. Je vous envoie le rapport.",
          },
          {
            text: "Où a-t-elle été trouvée exactement ?",
            next: "step_end_1_r3",
            reply:
              "Sur le corps de la victime, mais pas autour. L'analyse est dans le rapport que je vous envoie.",
          },
        ],
      },
      step_end_1_r1: {
        bossReply: "Fin de la communication.",
        end: true,
        choices: [],
      },
      step_end_1_r2: {
        bossReply: "Fin de la communication.",
        end: true,
        choices: [],
      },
      step_end_1_r3: {
        bossReply: "Fin de la communication.",
        end: true,
        choices: [],
      },
    },
  },

  // -------------------------------------------------------------------
  // DAVID : CHEMINS UNIQUES IMPLÉMENTÉS
  // -------------------------------------------------------------------
  david: {
    initialMessage: null,
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 2000,
    conversations: {
      step1: {
        bossReply:
          "J'ai des infos sur la fuite de données interne. 500 crédits si l'info est bonne.",
        choices: [
          {
            text: "Quelles sont les infos ?",
            next: "step_end_1_r1",
            reply:
              "Je vous envoie l'historique de connexion suspecte. Envoyez le paiement.",
          },
          {
            text: "Pas de paiement avant la vérification.",
            next: "step_end_1_r2",
            reply: "C'est la règle. Payez ou pas d'info. Vous décidez.",
          },
          {
            text: "Qui a fait la fuite ?",
            next: "step_end_1_r3",
            reply:
              "Je sais qui, mais l'info vaut 500 crédits. Envoyez le paiement.",
          },
        ],
      },
      step_end_1_r1: {
        bossReply: "J'attends le paiement. Fin de la communication.",
        end: true,
        choices: [],
      },
      step_end_1_r2: {
        bossReply: "Pas de paiement, pas de données. Fin de la communication.",
        end: true,
        choices: [],
      },
      step_end_1_r3: {
        bossReply: "J'attends le paiement. Fin de la communication.",
        end: true,
        choices: [],
      },
    },
  },

  // -------------------------------------------------------------------
  // LUCY : NOUVELLE CONVERSATION À CHOIX MULTIPLES
  // -------------------------------------------------------------------
  lucy: {
    initialMessage:
      "> Lucy Selina :<br>> &nbsp;&nbsp;Aaron, j'ai trouvé une chose étrange dans ton bureau, ça concerne l'enquête. Peux-tu passer me voir ou en parler par ici ?",
    currentStep: "step1",
    history: null,
    finished: false,
    typingDelay: 1200,
    conversations: {
      step1: {
        bossReply:
          "C'est une photo sous ton bureau. Elle n'est pas récente. J'ai peur pour toi.",
        choices: [
          {
            text: "De quelle photo parles-tu ?",
            next: "step2_r1",
            reply:
              "Elle est avec les dossiers 'Rivières'. J'ai peur que quelqu'un soit entré.",
          },
          {
            text: "Ce n'est pas important. Ne touche à rien.",
            next: "step2_r2",
            reply: "Trop tard, je l'ai. Dis-moi ce que je dois faire.",
          },
          {
            text: "Fais-moi un scan tout de suite.",
            next: "step2_r3",
            reply: "Le scanner est hors service. Peux-tu venir la chercher ?",
          },
        ],
      },

      step2_r1: {
        bossReply:
          "Je suis inquiète, Aaron. Qui est cette personne sur la photo ?",
        choices: [
          {
            text: "C'est ma mère. Rien d'important.",
            next: "step_end_lucy",
            reply: "OK. Range-la. Je ne veux pas qu'Earl la voie.",
          },
          {
            text: "C'est un témoin. Ne pose pas de questions.",
            next: "step_end_lucy",
            reply: "Compris. Je la mets dans un dossier sécurisé.",
          },
          {
            text: "C'est 'Fallen'. Il est lié aux 'Rivières'.",
            next: "step_end_lucy",
            reply:
              "Quoi ? Tu dois la détruire immédiatement ! Ne la montre à personne.",
          },
        ],
      },

      step2_r2: {
        bossReply:
          "Je l'ai prise. Que dois-je en faire ? Je ne comprends rien à l'enquête.",
        choices: [
          {
            text: "C'est ma mère. Rien d'important.",
            next: "step_end_lucy",
            reply: "OK. Range-la. Je ne veux pas qu'Earl la voie.",
          },
          {
            text: "C'est un témoin. Ne pose pas de questions.",
            next: "step_end_lucy",
            reply: "Compris. Je la mets dans un dossier sécurisé.",
          },
          {
            text: "C'est 'Fallen'. Il est lié aux 'Rivières'.",
            next: "step_end_lucy",
            reply:
              "Quoi ? Tu dois la détruire immédiatement ! Ne la montre à personne.",
          },
        ],
      },

      step2_r3: {
        bossReply:
          "Je suis au bureau A12. Viens vite avant qu'Earl ne revienne.",
        choices: [
          {
            text: "J'arrive tout de suite.",
            next: "step_end_lucy",
            reply: "Dépêche-toi.",
          },
          {
            text: "Donne-la à Marc. Je ne peux pas venir.",
            next: "step_end_lucy",
            reply: "Marc est en patrouille. Je la garde pour toi.",
          },
          {
            text: "Détruis-la. Je ne veux pas prendre de risque.",
            next: "step_end_lucy",
            reply: "C'est fait. Je ne poserai plus de questions.",
          },
        ],
      },

      step_end_lucy: {
        bossReply: "Fin de la conversation.",
        end: true,
        choices: [],
      },
    },
  },

  lea: {
    history: `<p>> Léa Dupuis :<br>> &nbsp;&nbsp;Hors ligne.</p>`,
    currentStep: "offline",
    finished: true,
    initialMessage: null,
  },
  marc: {
    history: `<p>> Marc Dubois :<br>> &nbsp;&nbsp;En patrouille. Ne peut pas répondre.</p>`,
    currentStep: "offline",
    finished: true,
    initialMessage: null,
  },
  sophie: {
    history: `<p>> Sophie Blanc :<br>> &nbsp;&nbsp;En surveillance. Ne peut pas répondre.</p>`,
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

  const typingMessage = `<p class="typing-indicator">> ${contactId.toUpperCase()} est en train d'écrire...</p>`;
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
      const replyHTML = `<p>> ${contactId.toUpperCase()}:<br>> &nbsp;&nbsp;${finalContactMessage}</p>`;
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
