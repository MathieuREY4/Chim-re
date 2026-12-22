// ============== CONFIG ==============
const APPLY_QUARANTINE = false;
const SCAN_TOTAL_MS = 10000;
const ENABLE_SOUNDS = true;

// ------------------ Données mails ------------------
// Chaque mail de la boîte de réception peut proposer plusieurs réponses :
//   replies: [{ label, text, follow }]
//   - label  : le choix tel qu'il apparaît sur le bouton
//   - text   : la réponse envoyée (versée dans « Mails envoyés »)
//   - follow : (facultatif) la réaction de l'expéditeur, reçue quelques
//              dizaines de secondes plus tard : { delay (s), sender, subject, body, replies? }
// L'affaire : l'incendie de l'orphelinat Saint-Joseph, nuit du 11 au 12/11/2056.
// Aaron vient d'arriver à Golza ; nous sommes le 13/11/2056.
const MAIL_DAY = "13/11/2056";
const mails = {
  inbox: {
    1: {
      sender: "Agent 313",
      date: "13/11/2056, 03:31",
      subject: "Les rapports arrondissent",
      body: "Chef Sélina,<br><br>Demain, ils vous diront que c’est un accident. Ils vous diront que la chapelle était vétuste, que l’installation électrique datait d’un autre siècle, et que les rapports ne mentent pas.<br><br>Les rapports ne mentent pas : ils <em>arrondissent</em>. Une heure estimée n’est pas une heure constatée. Ne croyez que ce que vous verrez de vos propres yeux.<br><br>Ne cherchez pas qui je suis.<br><br>— 313",
      replies: [
        {
          label: "« Qui êtes-vous ? »",
          text: "Qui êtes-vous, et comment avez-vous eu cette adresse ?",
          follow: {
            delay: 40,
            sender: "Agent 313",
            subject: "RE: Les rapports arrondissent",
            body: "Quelqu’un qui a déjà vu brûler un dossier, il y a longtemps.<br><br>Le Commandement lit vos mails, chef. Ne me répondez plus ici. Si je dois vous parler, je saurai vous trouver.",
          },
        },
        {
          label: "« Je ne travaille pas avec des anonymes. »",
          text: "Je ne travaille pas avec des anonymes. Identifiez-vous ou cessez de m’écrire.",
          follow: {
            delay: 40,
            sender: "Agent 313",
            subject: "RE: Les rapports arrondissent",
            body: "Vous travaillez déjà avec un anonyme, chef.<br><br>Il vous a écrit avant moi. Relisez votre messagerie chiffrée.",
          },
        },
        {
          label: "Transférer au Commandement",
          text: "[Transféré au Commandement] Mail anonyme reçu cette nuit. Merci de faire identifier l’expéditeur.",
          follow: {
            delay: 55,
            sender: "Le Commandement",
            subject: "RE: [Transféré] Les rapports arrondissent",
            body: "Chef d’unité Sélina,<br><br>Aucun message de ce type n’a transité par nos serveurs cette nuit. Le mail que vous nous transférez n’existe pas.<br><br>Nous vous invitons à vous reposer.<br><br>— Le Commandement",
          },
        },
      ],
      read: false,
    },
    2: {
      sender: "Earl",
      date: "13/11/2056, 08:40",
      subject: "Saint-Joseph · je veux un rapport ce soir",
      body: "Aaron,<br><br>Tu viens à peine de poser tes cartons à Golza et tu as déjà le dossier le plus pourri de la ville sur ton bureau. Un orphelinat qui brûle en pleine nuit, une gérante injoignable et la presse qui campe devant la grille.<br><br>Le Commandement veut un classement en accident avant le week-end. Moi, je veux un rapport : net, propre, sans bavure. Ce soir.<br><br>Ne me fais pas regretter de t’avoir fait venir.<br><br>Earl",
      replies: [
        {
          label: "« Vous l’aurez ce soir. »",
          text: "Vous aurez mon rapport ce soir.",
          follow: {
            delay: 45,
            sender: "Earl",
            subject: "RE: Saint-Joseph · je veux un rapport ce soir",
            body: "Bien.<br><br>Et Aaron : si tu trouves quelque chose qui ne colle pas, c’est à moi que tu le dis. À moi, et à personne d’autre. Pas même à ton équipe.",
          },
        },
        {
          label: "« Un accident ? Une chapelle vide, à 2 h du matin ? »",
          text: "Un accident ? Le feu part d’une chapelle vide, en pleine nuit, et on veut classer avant d’avoir ouvert les scellés ?",
          follow: {
            delay: 45,
            sender: "Earl",
            subject: "RE: Saint-Joseph · je veux un rapport ce soir",
            body: "Je sais lire un rapport, Aaron.<br><br>Je te demande seulement d’être sûr de toi avant de faire des vagues. À Golza, les vagues reviennent toujours sur ceux qui les font.",
          },
        },
        {
          label: "« Je ne classerai rien sans les pièces. »",
          text: "Je ne classerai rien tant que je n’aurai pas vu chaque pièce du dossier.",
          follow: {
            delay: 45,
            sender: "Earl",
            subject: "RE: Saint-Joseph · je veux un rapport ce soir",
            body: "Tu n’as pas changé. C’est pour ça que je t’ai choisi.<br><br>Mais ça, tu ne le dis qu’à moi. Compris ?",
          },
        },
      ],
      read: false,
    },
    3: {
      sender: "Carl",
      date: "13/11/2056, 09:02",
      subject: "Pause ?",
      body: "Vous avez besoin de vous détendre, chef. On se fait un petit morpion à la pause ? Si je me souviens bien, le score est de 28 à 14 pour moi !<br><br>(Et sans vouloir vous vexer, vous avez une tête à avoir dormi dans la voiture.)",
      replies: [
        {
          label: "« Je vais te mettre une tape sur la tête. »",
          text: "Tu es au courant que ton bureau est en face du mien, et que je vois ton sourire en coin ? On jouera quand cette affaire sera bouclée. Maintenant je vais me lever, et te mettre une tape sur la tête, andouille.",
          follow: {
            delay: 35,
            sender: "Carl",
            subject: "RE: Pause ?",
            body: "Aïe. Ok, ok.<br><br>Mais je note : vous avez peur de perdre. 29 à 14, par forfait.",
          },
        },
        {
          label: "« Pas le temps. Trouve-moi la gérante. »",
          text: "Pas le temps, Carl. Trouve-moi tout ce que tu peux sur la gérante de Saint-Joseph.",
          follow: {
            delay: 50,
            sender: "Carl",
            subject: "RE: Pause ?",
            body: "Chef, c’est dingue : son nom n’apparaît nulle part dans le rapport des pompiers. Juste « la gérante ».<br><br>Par contre, quelqu’un l’a forcément appelée cette nuit-là. Regardez la main courante sur l’intranet, ils notent tout, même les appels qui ne servent à rien.<br><br>Et une fois que vous avez un nom, le fichier central veut le <strong>prénom et le nom</strong>. Il est capricieux.",
          },
        },
      ],
      read: false,
    },
    4: {
      sender: "Police scientifique – Commissariat de Golza",
      date: "13/11/2056, 09:30",
      subject: "Pièces à conviction · affaire SJ",
      body: "Bonjour M. Sélina,<br><br>Les photos des pièces saisies à Saint-Joseph sont dans votre outil « Pièces ». Plusieurs fichiers ont souffert pendant le transfert : glissez-les dans l’outil d’analyse pour les reconstituer.<br><br>Six scellés ont été placés. Le jerrican retrouvé dans la chapelle part en analyse ce matin.<br><br>Dr Léa Martin<br>PTS Golza",
      replies: [
        {
          label: "« Merci pour votre réactivité. »",
          text: "Bonjour,<br>Je vous remercie pour votre réactivité.<br><br>Cdt,<br>Aaron",
        },
        {
          label: "« Le jerrican en priorité absolue. »",
          text: "Merci. Passez le jerrican en priorité absolue, et appelez-moi dès que vous avez quelque chose.",
          follow: {
            delay: 50,
            sender: "Police scientifique – Commissariat de Golza",
            subject: "RE: Pièces à conviction · affaire SJ",
            body: "C’est déjà le cas, chef. Je vous laisserai un message vocal dès que le labo a fini.<br><br>Petite précision : la messagerie vocale du commissariat ajoute encore des tonalités bizarres à la fin des messages. Le service technique dit que c’est « normal ». Écoutez jusqu’au bout.<br><br>L. M.",
          },
        },
      ],
      read: false,
    },
    5: {
      sender: "Vidéoprotection urbaine",
      date: "13/11/2056, 08:15",
      subject: "Caméras du parvis Saint-Joseph",
      body: "Chef d’unité,<br><br>Les enregistrements des caméras <strong>CAM-SJ-01</strong> (grille) et <strong>CAM-SJ-02</strong> (chapelle) pour la nuit du 11 au 12/11 sont conservés 72 heures, puis écrasés automatiquement.<br><br>Leur consultation nécessite une réquisition. Elle vous sera accordée dès qu’un élément du dossier établira qu’une personne était présente sur les lieux cette nuit-là.<br><br>— Centre de supervision urbain de Golza",
      replies: [
        {
          label: "« Bloquez l’effacement. »",
          text: "Bloquez l’effacement automatique de ces archives. Réquisition à suivre.",
          follow: {
            delay: 45,
            sender: "Vidéoprotection urbaine",
            subject: "RE: Caméras du parvis Saint-Joseph",
            body: "Effacement suspendu pour 48 h.<br><br>Pour information : une autre demande de consultation a été déposée sur ces deux caméras hier à 03:14. Elle a été refusée. Le demandeur n’a pas laissé de matricule.",
          },
        },
        {
          label: "« Bien noté. »",
          text: "Bien noté, merci.",
        },
      ],
      read: false,
    },
    6: {
      sender: "Dr Émilie Dubois – Médecine légale",
      date: "13/11/2056, 07:55",
      subject: "Saint-Joseph",
      body: "Aaron,<br><br>J’ai été appelée à 2 h 50 pour Saint-Joseph. Vingt minutes plus tard, on m’a rappelée : « Inutile de vous déplacer, docteur. Aucune victime. »<br><br>En vingt ans de métier, on ne m’a jamais décommandée avant que les pompiers aient fini leur travail. Et je ne sais pas qui a passé ce second appel : numéro masqué.<br><br>Émilie",
      replies: [
        {
          label: "« Tu as l’heure exacte du second appel ? »",
          text: "Tu peux me donner l’heure exacte de ce second appel ?",
          follow: {
            delay: 50,
            sender: "Dr Émilie Dubois – Médecine légale",
            subject: "RE: Saint-Joseph",
            body: "03:11, d’après mon journal d’appels.<br><br>Une minute avant que quelqu’un n’ouvre une session sur ton poste, cette même nuit, si j’en crois ce qui se raconte à la DSI.<br><br>Fais attention à toi, Aaron.",
          },
        },
        {
          label: "« Garde ça pour toi. »",
          text: "Merci, Émilie. Garde ça pour toi pour l’instant.",
          follow: {
            delay: 45,
            sender: "Dr Émilie Dubois – Médecine légale",
            subject: "RE: Saint-Joseph",
            body: "Évidemment.<br><br>Mais je l’ai noté dans mon registre. Ce qui est écrit reste écrit, même quand on brûle les murs autour.",
          },
        },
      ],
      read: false,
    },
    7: {
      sender: "Le Commandement",
      date: "13/11/2056, 10:00",
      subject: "Directive · affaire UECS-2056-04-SJ",
      body: "Chef d’unité Sélina,<br><br>Le Commandement prend acte de votre affectation au dossier Saint-Joseph. Les premiers éléments orientent vers un <strong>incident accidentel</strong> (installation électrique de la chapelle).<br><br>Toute communication avec la presse est proscrite. Toute demande d’accès à des archives classées PVDS devra nous être adressée au préalable.<br><br>— Le Commandement",
      replies: [
        {
          label: "« Bien reçu. »",
          text: "Bien reçu.",
        },
        {
          label: "« Le rapport ne parle d’aucune installation électrique. »",
          text: "Le rapport des pompiers ne mentionne aucune installation électrique dans la chapelle. Sur quels éléments repose cette orientation ?",
          follow: {
            delay: 60,
            sender: "Le Commandement",
            subject: "RE: Directive · affaire UECS-2056-04-SJ",
            body: "Chef d’unité Sélina,<br><br>Votre remarque a été versée à votre dossier personnel.<br><br>— Le Commandement",
          },
        },
      ],
      read: false,
    },
    8: {
      sender: "Kylia Sélina",
      date: "13/11/2056, 07:20",
      subject: "papa",
      body: "Coucou,<br><br>Ce matin il y avait un truc bizarre sous l’essuie-glace de la voiture. Une feuille pliée en quatre, avec juste écrit <strong>735</strong> dessus. Rien d’autre.<br><br>Abby dit que c’est sûrement une pub ou un délire de lycéens. Je l’ai mise dans la boîte à gants.<br><br>Tu rentres ce soir ? Maman a fait des lasagnes.<br><br>Kylia",
      replies: [
        {
          label: "« Ne touche plus à rien. »",
          text: "Ne touche plus à cette feuille, ma puce. Je m’en occupe ce soir. Et ne monte dans la voiture qu’avec maman.",
          follow: {
            delay: 45,
            sender: "Kylia Sélina",
            subject: "RE: papa",
            body: "Ok… tu me fais un peu peur là.<br><br>Je la laisse où elle est. Promis.",
          },
        },
        {
          label: "« Sûrement une blague. »",
          text: "Sûrement une blague. Garde-moi des lasagnes, je rentre dès que je peux. Bisous.",
          follow: {
            delay: 45,
            sender: "Kylia Sélina",
            subject: "RE: papa",
            body: "Ok !<br><br>Abby dit que 735, c’est le numéro de Fallen. Elle est un peu obsédée par lui, tu sais. Elle le dessine partout, même sur ses cahiers.<br><br>Bref. À ce soir.",
          },
        },
      ],
      read: false,
    },
    9: {
      sender: "Lucie Sélina",
      date: "12/11/2056, 22:47",
      subject: "Tu rentres ?",
      body: "Mon cœur,<br><br>Kylia t’a attendu pour dîner. Elle ne le dira pas, mais elle a du mal, ici : nouvelle ville, nouveau lycée, pas encore d’amis à part Abby… Elle a juste besoin de te voir un peu.<br><br>Je sais que cette affaire est importante. Mange quelque chose, au moins.<br><br>Je t’aime.<br>Lucie",
      replies: [
        {
          label: "« Je rentre dès que je peux. »",
          text: "Je rentre dès que je peux. Embrasse-la pour moi. Je t’aime.",
          follow: {
            delay: 40,
            sender: "Lucie Sélina",
            subject: "RE: Tu rentres ?",
            body: "Elle dort. Je lui ai dit que tu l’embrassais, elle a souri.<br><br>Fais attention à toi, d’accord ?",
          },
        },
        {
          label: "« Ne m’attendez pas. »",
          text: "Ne m’attendez pas, la nuit va être longue. Fermez bien la porte.",
          follow: {
            delay: 40,
            sender: "Lucie Sélina",
            subject: "RE: Tu rentres ?",
            body: "D’accord.<br><br>C’est drôle, tu me dis de fermer la porte. Il y a une voiture garée en face de la maison depuis une heure, phares éteints. Elle vient de partir.<br><br>Ce n’est sûrement rien. Rentre vite.",
          },
        },
      ],
      read: false,
    },
    10: {
      sender: "DSI – Support GPD-OS",
      date: "12/11/2056, 18:05",
      subject: "Votre nouveau poste GPD-OS",
      body: "Chef Sélina,<br><br>Bienvenue au commissariat central de Golza. Voici les outils installés sur votre poste GPD-4471 :<br><br>- <strong>Rapports</strong> : les rapports d’enquête de l’unité.<br>- <strong>Messagerie</strong> : vos mails. Certains appellent une réponse ; à vous de choisir laquelle.<br>- <strong>Chat chiffré</strong> : la messagerie sécurisée de l’unité.<br>- <strong>Carnet d’enquête</strong> et <strong>Mur d’enquête</strong> : vos pistes, vos indices, vos déductions.<br>- <strong>Intranet</strong>, <strong>Fichier central</strong>, <strong>Téléphonie</strong>, <strong>Écoutes</strong> et <strong>Caméras</strong> : les bases de la police de Golza. Certaines exigent une authentification.<br>- <strong>Pièces</strong> et <strong>Analyse</strong> : glissez une pièce dans l’outil d’analyse pour la retoucher.<br>- <strong>Carte</strong> : pour situer l’enquête.<br>- <strong>Terminal</strong> : votre meilleur ami pour fouiller les fichiers du poste.<br>- <strong>Orphelinat</strong> : un dossier sécurisé, verrouillé par mot de passe.<br>- <strong>Corbeille</strong> : elle contient peut-être des choses intéressantes. Ou pas.<br>- <strong>Notes</strong> : un bloc-notes ordinaire.<br>- <strong>Calculatrice</strong> : pour… réviser vos multiplications ?<br>- <strong>Morpion</strong> et <strong>Snake</strong> : pour vos pauses.<br>- <strong>Sentinelle</strong> : la sécurité du poste. Ne la désactivez jamais.<br><br>Votre progression est sauvegardée sur ce poste.<br><br>— Support GPD-OS, poste 2200",
      replies: [
        {
          label: "« Merci, je prends en main. »",
          text: "Merci pour les informations. Je me familiarise avec l’interface et je débute l’enquête.",
        },
        {
          label: "« Qui d’autre a accès à mon poste ? »",
          text: "Qui d’autre que moi peut accéder à ce poste, y compris à distance ?",
          follow: {
            delay: 50,
            sender: "DSI – Support GPD-OS",
            subject: "RE: Votre nouveau poste GPD-OS",
            body: "Personne en dehors de la DSI, chef.<br><br>… Vous me faites vérifier, du coup. Votre journal de connexions montre une session ouverte dans la nuit du 11 au 12, à 03:12 depuis l’adresse <strong>10.66.6.13</strong>.<br><br>Ce n’est pas nous. Cette adresse n’existe pas dans notre plan réseau.",
          },
        },
      ],
      read: false,
    },
  },
  sent: {
    1: {
      sender: "Selina",
      date: "11/11/2056, 18:30",
      subject: "Arrivée à Golza",
      body: "Earl,<br><br>Nous sommes installés. Kylia boude, Lucie déballe les cartons, et moi je découvre un bureau qui sent encore la peinture fraîche.<br><br>L’unité sera opérationnelle dès demain matin.<br><br>Aaron",
      read: true,
    },
  },
  spam: {
    1: {
      sender: "Pub@spamsite.com",
      date: "12/11/2056, 13:00",
      subject: "Gagnez 1.000.000$",
      body: "Pour recevoir un million de dollars, veuillez cliquer sur ce lien : <a href='#'>Lien malveillant</a>",
      read: false,
    },
    2: {
      sender: "Golza Immo",
      date: "12/11/2056, 16:20",
      subject: "Nouveaux arrivants : vivez au calme près des quais",
      body: "Bienvenue à Golza ! Découvrez nos lofts avec vue sur le port, à deux pas du quai 7. Quartier calme, voisinage discret, personne ne pose de questions.<br><br><a href='#'>Voir les annonces</a>",
      read: false,
    },
  },
};

// ------------------ Sauvegarde (localStorage) ------------------
// On ne sauvegarde que l'état (lu, répondu, supprimé, réponses envoyées) :
// le contenu des mails reste celui de ce fichier.
const MAIL_KEY = "mails";
const initialMailIds = Object.fromEntries(Object.entries(mails).map(([f, o]) => [f, Object.keys(o)]));
function saveMails() {
  if (!window.OSStore) return;
  const st = { flags: {}, removed: [], sent: [] };
  Object.entries(initialMailIds).forEach(([folder, ids]) =>
    ids.forEach((id) => {
      const m = mails[folder] && mails[folder][id];
      if (!m) st.removed.push(folder + "/" + id);
      else st.flags[folder + "/" + id] = { read: !!m.read, replied: !!m.replied, ignored: !!m.ignored, choice: m.choice };
    })
  );
  Object.values(mails.sent || {}).forEach((m) => m._added && st.sent.push(m));
  window.OSStore.set(MAIL_KEY, st);
}
(function restoreMails() {
  const st = window.OSStore && window.OSStore.get(MAIL_KEY, null);
  if (!st) return;
  Object.entries(st.flags || {}).forEach(([key, fl]) => {
    const [folder, id] = key.split("/");
    const m = mails[folder] && mails[folder][id];
    if (!m) return;
    m.read = fl.read;
    m.replied = fl.replied;
    if (fl.choice != null) m.choice = fl.choice;
    if (fl.ignored && !m.ignored) {
      m.ignored = true;
      m.body = (m.body || "") + "<br><em>— Ignoré par l'utilisateur</em>";
    }
  });
  (st.removed || []).forEach((key) => {
    const [folder, id] = key.split("/");
    if (mails[folder]) delete mails[folder][id];
  });
  (st.sent || []).forEach((m) => {
    mails.sent = mails.sent || {};
    mails.sent[Object.keys(mails.sent).length + 1] = m;
  });
})();

// ------------------ DOM refs ------------------
const mailListDiv = document.getElementById("mail-list");
const mailContentDiv = document.getElementById("mail-view");
const mailIcon = document.querySelector('.icon[data-window="mails"]');
const mailSidebar = document.querySelector(".mail-sidebar");
const securityPopup = document.getElementById("security-popup");
const antivirusPopup = document.getElementById("antivirus-popup");
const launchAntivirusBtn = document.getElementById("launch-antivirus-btn");
const antivirusStatus = document.getElementById("antivirus-status");
const antivirusProgress = document.getElementById("antivirus-progress");

// ------------------ Mail logic ------------------
let unreadMails = Object.values(mails.inbox).filter((m) => !m.read).length;
let currentFolder = "inbox";

const updateMailNotification = () => {
  if (!mailIcon) return;
  let notification = mailIcon.querySelector(".notification");
  if (unreadMails > 0) {
    if (!notification) {
      notification = document.createElement("span");
      notification.classList.add("notification");
      mailIcon.appendChild(notification);
    }
    notification.textContent = unreadMails;
    notification.style.display = "block";
  } else if (notification) {
    notification.style.display = "none";
  }
};

// ------------------ HTML escape ------------------
const escapeHTML = (str) => {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/\n/g, "<br>");
};

// ------------------ Display mail content ------------------
// Réponses possibles d'un mail (ancien format : une seule réponse « reply »)
const repliesOf = (mail) => mail.replies || (mail.reply ? [{ label: "Répondre", text: mail.reply }] : []);

const displayMailContent = (mail, id, folder) => {
  if (!mail) return;
  const replies = folder === "inbox" ? repliesOf(mail) : [];
  const chosen = mail.replied ? replies[mail.choice || 0] : null;
  let content = `<div class="mail-header">
      <h3>De: ${escapeHTML(mail.sender)}<br>Sujet: ${escapeHTML(mail.subject)}<br>Date: ${escapeHTML(mail.date)}</h3>
    </div>
    <div class="mail-body"><p>${mail.body || ""}</p>`;
  if (chosen) content += `<div class="mail-body-reply"><span class="mail-reply__k">Votre réponse</span>${chosen.text}</div>`;
  content += `</div>`;
  if (replies.length && !mail.replied) {
    content += `<div class="mail-reply">
      <button type="button" class="reply-button">Répondre</button>
      <div class="mail-choices" hidden>
        <p class="mail-choices__k">Que répondez-vous ?</p>
        ${replies.map((r, i) => `<button type="button" class="mail-choice" data-choice="${i}"><strong>${r.label}</strong><span>${r.text}</span></button>`).join("")}
      </div>
    </div>`;
  }

  mailContentDiv.innerHTML = `<button type="button" class="mail-back" aria-label="Retour à la liste">&larr; Boîte de réception</button>` + content;
  mailContentDiv.closest(".mails-content")?.classList.add("is-reading");
  mailContentDiv.scrollTop = 0;

  const replyButton = mailContentDiv.querySelector(".reply-button");
  const choices = mailContentDiv.querySelector(".mail-choices");
  if (replyButton && choices) {
    replyButton.addEventListener("click", () => {
      // Une seule réponse possible : on l'envoie directement
      if (replies.length === 1) return sendReply(mail, id, 0);
      choices.hidden = !choices.hidden;
      replyButton.textContent = choices.hidden ? "Répondre" : "Annuler";
      if (!choices.hidden) choices.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    choices.addEventListener("click", (e) => {
      const btn = e.target.closest(".mail-choice");
      if (btn) sendReply(mail, id, +btn.dataset.choice);
    });
  }

  // Popup sécurité pour spam
  if (folder === "spam") {
    const maliciousLink = mailContentDiv.querySelector("a");
    if (maliciousLink) {
      maliciousLink.addEventListener("click", (event) => {
        event.preventDefault();
        securityPopup.classList.remove("hidden");
      });
    }
  }
};

// Envoi d'une réponse : versée dans « Mails envoyés », réaction éventuelle de l'expéditeur
function sendReply(mail, id, i) {
  const r = repliesOf(mail)[i];
  if (!r || mail.replied) return;
  mail.replied = true;
  mail.choice = i;
  const newSentMailId = Object.keys(mails.sent).length + 1;
  mails.sent[newSentMailId] = {
    sender: "Selina",
    date: mailStamp(),
    subject: `RE: ${mail.subject}`,
    body: r.text,
    read: true,
    _added: true,
  };
  saveMails();
  if (r.follow) window.OSMail?.later(id + "-r" + i, r.follow);
  displayMailContent(mail, id, "inbox");
  try {
    playBeep(520, 0.07);
  } catch (_) {}
  window.OS?.toast?.("Mail envoyé", "À : " + mail.sender, "mail");
}
const mailStamp = () =>
  MAIL_DAY + ", " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

// ------------------ Display mail list ------------------
const displayMails = (folder) => {
  mailListDiv.innerHTML = "";
  // Remet le message d'accueil du HTML (avant : panneau de lecture vide)
  mailContentDiv.innerHTML = "<h3>Sélectionnez un mail pour l’ouvrir</h3>";
  mailContentDiv.closest(".mails-content")?.classList.remove("is-reading");
  const currentMails = mails[folder] || {};
  unreadMails = Object.values(currentMails).filter((mail) => !mail.read).length;
  for (let id of mailOrder(currentMails)) {
    const mail = currentMails[id];
    const mailDiv = document.createElement("div");
    mailDiv.classList.add("mail-item");
    mailDiv.dataset.mail = id;
    mailDiv.dataset.folder = folder;
    if (!mail.read) mailDiv.classList.add("unread");
    mailDiv.innerHTML = `<span class="mail-sender">${mail.sender}</span> - <span class="mail-date">${mail.date}</span><br><strong>Sujet:</strong> ${mail.subject}`;
    mailListDiv.appendChild(mailDiv);
  }
  updateMailNotification();
};

// ------------------ Sidebar click ------------------
mailSidebar.addEventListener("click", (e) => {
  const folder = e.target.closest(".mail-folder");
  if (folder) {
    const prev = document.querySelector(".mail-folder.active");
    if (prev) prev.classList.remove("active");
    folder.classList.add("active");
    currentFolder = folder.dataset.folder;
    displayMails(currentFolder);
  }
});

// Retour à la liste (mobile)
mailContentDiv.addEventListener("click", (e) => {
  if (e.target.closest(".mail-back")) mailContentDiv.closest(".mails-content")?.classList.remove("is-reading");
});

// ------------------ Mail click ------------------
mailListDiv.addEventListener("click", (e) => {
  const item = e.target.closest(".mail-item");
  if (!item) return;
  const folder = item.dataset.folder;
  const mailId = item.dataset.mail;
  const mail = mails[folder][mailId];
  if (mail) {
    displayMailContent(mail, mailId, folder);
    if (!mail.read) {
      mails[folder][mailId].read = true;
      item.classList.remove("unread");
      unreadMails--;
      updateMailNotification();
      saveMails();
    }
  }
});

// ------------------ Audio ------------------
let audioCtx = null;
function ensureAudio() {
  if (!ENABLE_SOUNDS) return null;
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      audioCtx = null;
    }
  }
  return audioCtx;
}
function playBeep(freq = 880, dur = 0.08, type = "sine", gain = 0.06) {
  if (window.OS?.muted?.()) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.stop(ctx.currentTime + dur + 0.02);
}
function playStartSound() {
  playBeep(680, 0.12, "sine", 0.08);
}
function playTick() {
  playBeep(1200, 0.04, "square", 0.03);
}
function playSuccess() {
  playBeep(1000, 0.12, "triangle", 0.09);
}
function playAlert() {
  playBeep(220, 0.18, "sawtooth", 0.12);
}

// ------------------ Antivirus UI helpers ------------------
function makeCircleMarkup(percent = 0) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return `<svg viewBox="0 0 36 36" class="circular-chart" aria-hidden="true">
  <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#043214" stroke-width="2.8"></path>
  <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#00ff6a" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${p},100"></path>
</svg>`;
}

async function typeLog(consoleEl, text, speed = 6) {
  return new Promise((resolve) => {
    const line = document.createElement("div");
    line.className = "log-line";
    consoleEl.appendChild(line);
    let i = 0;
    function step() {
      if (i <= text.length) {
        line.textContent = text.slice(0, i);
        consoleEl.scrollTop = consoleEl.scrollHeight;
        i++;
        setTimeout(step, Math.max(3, speed + (Math.random() * 6 - 3)));
      } else resolve();
    }
    step();
  });
}

function animateCircle(contentEl, fromP, toP, dur = 600) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const val = Math.round(fromP + (toP - fromP) * t);
      const circle = contentEl.querySelector(".circle");
      if (circle) circle.setAttribute("stroke-dasharray", `${val},100`);
      const pct = contentEl.querySelector(".percent-text");
      if (pct) pct.textContent = `${val}%`;
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

// ------------------ Build Antivirus UI ------------------
function buildAdvancedAntivirusUI() {
  const content = antivirusPopup.querySelector(".antivirus-content");
  if (!content) return;
  content.innerHTML = `
  <div class="av-top">
    <div class="av-logo" aria-hidden="true">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M12 2L3 5v6c0 5 3.8 9.8 9 11 5.2-1.2 9-6 9-11V5l-9-3z" fill="#01320f"/><path d="M9 12l2 2 4-4" stroke="#eaffea" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </div>
    <div style="line-height:1;">
      <div style="font-weight:800;color:#eaffea;">GPD Sentinel — Analyse approfondie</div>
      <div style="font-size:0.85rem;color:#bfffc1;">Inspection en cours — simulation réaliste</div>
    </div>
  </div>
  <div class="av-main">
    <div class="av-circle-wrap">
      ${makeCircleMarkup(0)}
      <div class="percent-text">0%</div>
    </div>
    <div class="av-console" role="log" aria-live="polite"></div>
  </div>
  <div class="av-cpu" aria-hidden="false">
    <div class="stat"> CPU  <span class="value cpu-val">0%</span> </div>
    <div class="stat"> Processus <span class="value proc-val">0</span> </div>
    <div class="stat"> Menaces <span class="value threat-val">0</span> </div>
  </div>
  <div class="av-threats" style="display:none;"></div>
  <div class="av-actions" style="display:none;">
    <button class="btn btn-primary" data-action="quarantine">Mettre en quarantaine</button>
    <button class="btn btn-danger" data-action="delete">Supprimer définitivement</button>
    <button class="btn btn-ghost" data-action="ignore">Ignorer</button>
  </div>
  `;
}

// ------------------ Run Full Scan ------------------
async function runFullScan(href, folder, mailId) {
  buildAdvancedAntivirusUI();
  antivirusPopup.classList.remove("hidden");
  antivirusPopup.setAttribute("aria-hidden", "false");
  const content = antivirusPopup.querySelector(".antivirus-content");
  const consoleEl = content.querySelector(".av-console");
  const cpuVal = content.querySelector(".cpu-val");
  const procVal = content.querySelector(".proc-val");
  const threatVal = content.querySelector(".threat-val");
  const threatsEl = content.querySelector(".av-threats");
  const actionsEl = content.querySelector(".av-actions");

  if (ENABLE_SOUNDS) {
    playAlert();
    setTimeout(() => playStartSound(), 140);
  }

  const phases = [
    { name: "Initialisation du moteur de sécurité...", weight: 0.12 },
    { name: "Chargement des signatures locales...", weight: 0.12 },
    { name: "Analyse heuristique approfondie...", weight: 0.18 },
    { name: `Extraction en-têtes HTTP pour ${href}...`, weight: 0.12 },
    { name: "Exécution en sandbox des scripts (isolation)...", weight: 0.16 },
    { name: "Analyse comportementale et réputation cloud...", weight: 0.18 },
    { name: "Finalisation et compilation du rapport...", weight: 0.12 },
  ];
  const totalWeight = phases.reduce((s, p) => s + p.weight, 0);
  let elapsedPercent = 0;
  let scannedProcesses = 0;
  let detectedList = [];
  const totalMs = SCAN_TOTAL_MS;

  for (let i = 0; i < phases.length; i++) {
    const phase = phases[i];
    const msPhase = Math.max(
      300,
      Math.round(totalMs * (phase.weight / totalWeight))
    );
    await typeLog(consoleEl, `> ${phase.name}`, 6);
    const ticks = Math.max(4, Math.floor(msPhase / 350));
    for (let t = 0; t < ticks; t++) {
      const inc = Math.round(((phase.weight / totalWeight) * 100) / ticks);
      elapsedPercent = Math.min(98, elapsedPercent + inc);
      await animateCircle(content, elapsedPercent - inc, elapsedPercent, 220);
      if (ENABLE_SOUNDS) playTick();
      scannedProcesses += Math.round(Math.random() * 6 + 12);
      if (procVal) procVal.textContent = scannedProcesses;
      if (cpuVal)
        cpuVal.textContent = `${Math.min(
          99,
          30 + Math.round(scannedProcesses / 2)
        )}%`;
      await new Promise((r) =>
        setTimeout(r, Math.max(80, Math.random() * 120))
      );
      if (Math.random() < 0.06 && detectedList.length < 2) {
        const candidate = [
          {
            name: "Script.ObfJS",
            level: "HAUT",
            desc: "Code JavaScript fortement obfusqué",
          },
          {
            name: "Tracker.CookieX",
            level: "FAIBLE",
            desc: "Tracking non autorisé",
          },
          {
            name: "Dropper.FallenLoader",
            level: "CRITIQUE",
            desc: "Téléchargeur distant détecté",
          },
        ][Math.floor(Math.random() * 3)];
        detectedList.push(candidate);
        if (threatVal) threatVal.textContent = detectedList.length;
        await typeLog(
          consoleEl,
          `> Détection : ${candidate.name} — ${candidate.desc}`,
          6
        );
      }
    }
  }

  await animateCircle(content, elapsedPercent, 100, 700);
  if (ENABLE_SOUNDS) playSuccess();
  await typeLog(
    consoleEl,
    "> Analyse terminée — vérification des recommandations...",
    6
  );
  await new Promise((r) => setTimeout(r, 300));

  let finalDetected = [];
  if (href && href.indexOf && href.indexOf("payment-secure") !== -1) {
    finalDetected = [
      {
        name: "Dropper.FallenLoader",
        level: "CRITIQUE",
        desc: "Téléchargeur distant — exfiltration possible",
      },
      {
        name: "Script.ObfJS",
        level: "HAUT",
        desc: "Code JavaScript fortement obfusqué",
      },
    ];
  } else {
    if (detectedList.length > 0) finalDetected = detectedList;
    else if (Math.random() < 0.5)
      finalDetected = [
        {
          name: "Tracker.CookieX",
          level: "FAIBLE",
          desc: "Tracking non autorisé",
        },
      ];
  }

  if (finalDetected.length === 0) {
    await typeLog(consoleEl, "> Aucun risque significatif détecté.", 6);
    const ok = document.createElement("div");
    ok.className = "av-success";
    ok.textContent = "Système : AUCUN RISQUE — sécurisé";
    consoleEl.appendChild(ok);
    setTimeout(() => {
      antivirusPopup.classList.add("hidden");
      antivirusPopup.setAttribute("aria-hidden", "true");
    }, 1400);
    return;
  }

  threatsEl.style.display = "flex";
  threatsEl.innerHTML = "";
  for (const t of finalDetected) {
    const el = document.createElement("div");
    el.className = "av-threat-item";
    el.innerHTML = `<div style="font-weight:800">${t.name}</div><div style="opacity:0.95">${t.level}</div>`;
    threatsEl.appendChild(el);
    await typeLog(consoleEl, `> Détail: ${t.desc}`, 6);
  }

  actionsEl.style.display = "flex";
  const quarantineBtn = actionsEl.querySelector("[data-action='quarantine']");
  const deleteBtn = actionsEl.querySelector("[data-action='delete']");
  const ignoreBtn = actionsEl.querySelector("[data-action='ignore']");

  function finalize(action) {
    typeLog(
      consoleEl,
      `> Action choisie : ${action.toUpperCase()} — exécution...`,
      6
    );
    animateCircle(content, 98, 100, 420);
    setTimeout(() => {
      if (
        action === "quarantine" &&
        APPLY_QUARANTINE &&
        folder &&
        mailId &&
        mails[folder] &&
        mails[folder][mailId]
      ) {
        if (!mails.quarantine) mails.quarantine = {};
        const newId = Object.keys(mails.quarantine).length + 1;
        mails.quarantine[newId] = {
          ...(mails[folder][mailId] || {}),
          date: new Date().toLocaleString("fr-FR"),
          body:
            ((mails[folder][mailId] && mails[folder][mailId].body) || "") +
            "<br><em>— Quarantiné automatiquement</em>",
          read: true,
        };
        delete mails[folder][mailId];
      } else if (
        action === "delete" &&
        folder &&
        mailId &&
        mails[folder] &&
        mails[folder][mailId]
      )
        delete mails[folder][mailId];
      else if (
        action === "ignore" &&
        folder &&
        mailId &&
        mails[folder] &&
        mails[folder][mailId]
      ) {
        mails[folder][mailId].body =
          (mails[folder][mailId].body || "") +
          "<br><em>— Ignoré par l'utilisateur</em>";
        mails[folder][mailId].read = true;
        mails[folder][mailId].ignored = true;
      }
      saveMails();
      antivirusPopup.classList.add("hidden");
      antivirusPopup.setAttribute("aria-hidden", "true");
      try {
        displayMails(currentFolder || "inbox");
        mailContentDiv.innerHTML =
          "<h3>Sélectionnez un mail pour l’ouvrir</h3>";
      } catch (e) {}
    }, 900);
  }

  quarantineBtn.onclick = () => finalize("quarantine");
  deleteBtn.onclick = () => finalize("delete");
  ignoreBtn.onclick = () => finalize("ignore");
}

// ------------------ Launch antivirus button ------------------
if (launchAntivirusBtn) {
  const cloned = launchAntivirusBtn.cloneNode(true);
  launchAntivirusBtn.parentNode.replaceChild(cloned, launchAntivirusBtn);
  cloned.addEventListener("click", (ev) => {
    ev.preventDefault();
    if (securityPopup) securityPopup.classList.add("hidden");
    let href = "#";
    try {
      const link = document.querySelector("#mail-view a");
      if (link) href = link.getAttribute("href") || "#";
    } catch (e) {
      href = "#";
    }
    runFullScan(href, currentFolder, null);
  });
}

// -- show inbox by default --
displayMails("inbox");


// ------------------ Mails reçus en cours de partie (enquête) ------------------
// Les plus récents d'abord, avant les mails d'origine
function mailOrder(box) {
  const ids = Object.keys(box);
  const extra = ids.filter((id) => box[id]._extra).sort((a, b) => box[b]._t - box[a]._t);
  const t = (m) => {
    const x = /(\d+)\/(\d+)\/(\d+),?\s*(\d+):(\d+)/.exec(m.date || "");
    return x ? Date.UTC(+x[3], x[2] - 1, +x[1], +x[4], +x[5]) : 0;
  };
  const base = ids.filter((id) => !box[id]._extra).sort((a, b) => t(box[b]) - t(box[a]));
  return [...extra, ...base];
}
(function () {
  const EXTRA = "mailsExtra";
  const persist = () =>
    window.OSStore?.set(
      EXTRA,
      Object.entries(mails.inbox)
        .filter(([, m]) => m._extra)
        .map(([id, m]) => ({ id, ...m }))
    );
  (window.OSStore?.get(EXTRA, []) || []).forEach((m) => (mails.inbox[m.id] = m));
  const base = saveMails;
  saveMails = function () {
    base();
    persist();
  };
  unreadMails = Object.values(mails.inbox).filter((m) => !m.read).length;
  updateMailNotification();
  window.OSMail = {
    push(id, m) {
      if (mails.inbox[id]) return false;
      mails.inbox[id] = {
        sender: m.sender,
        subject: m.subject,
        body: m.body,
        replies: m.replies,
        date: mailStamp(),
        read: false,
        _extra: true,
        _t: Date.now(),
      };
      persist();
      const win = document.getElementById("mails-window");
      const reading = mailContentDiv.closest(".mails-content")?.classList.contains("is-reading");
      if (currentFolder === "inbox" && (!win || win.classList.contains("hidden") || !reading)) displayMails("inbox");
      else {
        unreadMails = Object.values(mails.inbox).filter((x) => !x.read).length;
        updateMailNotification();
      }
      try {
        playBeep(660, 0.09);
        setTimeout(() => playBeep(880, 0.09), 120);
      } catch (_) {}
      window.OS?.toast?.("Nouveau mail · " + m.sender, m.subject, "mail", () => window.OS.open("mails"));
      return true;
    },
    // Réaction différée (survit à un rechargement de la page)
    later(id, m) {
      const list = window.OSStore?.get(PENDING, []) || [];
      if (!list.some((p) => p.id === id)) list.push({ id, m, at: Date.now() + (m.delay || 40) * 1000 });
      window.OSStore?.set(PENDING, list);
      schedule();
    },
  };
  const PENDING = "mailsPending";
  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    const list = window.OSStore?.get(PENDING, []) || [];
    if (!list.length) return;
    const next = Math.min(...list.map((p) => p.at));
    timer = setTimeout(() => {
      const now = Date.now();
      const all = window.OSStore?.get(PENDING, []) || [];
      all.filter((p) => p.at <= now).forEach((p) => window.OSMail.push(p.id, p.m));
      window.OSStore?.set(PENDING, all.filter((p) => p.at > now));
      schedule();
    }, Math.max(500, next - Date.now()));
  }
  schedule();
})();
