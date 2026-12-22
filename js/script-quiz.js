/* =====================================================================
   CHIMÈRE — Page « Immersion »
   La traque (quiz) + dossier confidentiel à mot de passe.
   ===================================================================== */

// -------------------- QUIZ --------------------
const questions = [
  {
    question: "Quel est le nom de la ville où se déroule l'histoire ?",
    answers: ["Golza", "Morath", "Durnhame"],
    correct: 0,
  },
  {
    question: "Qui est le personnage principal ?",
    answers: ["Fox", "Fallen", "Alix"],
    correct: 1,
  },
  {
    question: "Comment s'appelle la fille d'Aaron ?",
    answers: ["Kylia", "Shayna", "Nina"],
    correct: 0,
  },
  {
    question: "Comment s'appelle la psychologue d'Alix?",
    answers: ["Lucie", "Lexie", "Victoria"],
    correct: 2,
  },
  {
    question: "Quel est le nom de l'auteur ?",
    answers: ["Naxx", "Nexx", "Noxx"],
    correct: 1,
  },
  {
    question: "De quelle couleur est la capuche de Fallen ?",
    answers: ["Rouge", "Blanche", "Noire"],
    correct: 0,
  },
  {
    question: "Quel est le nom de famille de Aaron ?",
    answers: ["Gomez", "Parm", "Sélina"],
    correct: 2,
  },
  {
    question: "Quelle est la passion de Abby ?",
    answers: ["Le chant", "L'art", "La danse"],
    correct: 1,
  },
  {
    question: "Qui dirige l'orphelinat de Golza ?",
    answers: ["Carl", "Laurenn", "Roberta"],
    correct: 2,
  },
  {
    question: "Comment se fait appeler l'énigmatique personnage ?",
    answers: ["-A-", "_A_", "-v-"],
    correct: 0,
  },
  {
    question: "Combien de tomes de Chimère sont prévus ?",
    answers: ["4", "6", "8"],
    correct: 2,
  },
  {
    question: "Comment s'appelle le tome 2 ?",
    answers: [
      "Paradis détruit",
      "Des roses et du sang",
      "La gallerie des larmes",
    ],
    correct: 1,
  },
  {
    question: "De quelle couleur sont les cheveux de Nina ?",
    answers: ["Blonds", "Noirs", "Rouges"],
    correct: 0,
  },
  {
    question: "Que porte Alix autour du cou ?",
    answers: ["Une chaine en argent", "Un chapelet", "Rien"],
    correct: 1,
  },
  {
    question: "Quel est le nom du supérieur d'Aaron ?",
    answers: ["Carl", "Danny", "Earl"],
    correct: 2,
  },
  {
    question: "Quelle est la particularité de Tyler ?",
    answers: ["Il a une jumelle", "Il lui manque une jambe", "Il est albinos"],
    correct: 0,
  },
  {
    question: "Quel métier faisait Marvin ?",
    answers: ["Pompier", "Ecrivain", "Militaire"],
    correct: 2,
  },
  {
    question: "Qui est le narrateur de l'histoire ?",
    answers: ["Axel", "Angèle", "Alan"],
    correct: 0,
  },
  {
    question: "Lequel de ces personnages n'existe pas dans le roman ?",
    answers: ["John", "Rudy", "Nathan"],
    correct: 1,
  },
  {
    question:
      "Selon toi, quel personnage dit cette citation : Du plaisir vient ce que l'on veut entendre, de la peur vient l'improvisation, de la haine vient l'exagération, de la douleur vient la vérité. Dois-je vous laisser le choix de la réponse, où dois-je choisir la manière de poser la question?",
    answers: ["Nina", "Fallen", "-A-"],
    correct: 2,
  },
];

const WIN_SCORE = 15;
let currentQuestionIndex = 0;
let score = 0;
let attempts = 0;
// Bloque les clics pendant la transition vers la question suivante
let isTransitioning = false;
// Avance sur Fallen (0 = rattrapé, 100 = hors d'atteinte)
let lead = 45;

const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const feedbackEl = document.getElementById("feedback");
const finalResultEl = document.getElementById("final-result");
const quizEl = document.getElementById("quiz");
const stepEl = document.getElementById("quiz-step");
const scoreEl = document.getElementById("quiz-score");
const barEl = document.getElementById("quiz-bar");
const fallenEl = document.getElementById("chase-fallen");
const gapEl = document.getElementById("chase-gap");
const chaseLabel = document.getElementById("chase-label");
const pad = (n) => String(n).padStart(2, "0");

function updateChase() {
  lead = Math.max(4, Math.min(92, lead));
  // Fallen avance de la gauche vers le joueur (à droite)
  const fallenPos = 92 - lead;
  fallenEl.style.left = fallenPos + "%";
  gapEl.style.left = fallenPos + "%";
  gapEl.style.width = lead + "%";
  quizEl.style.setProperty("--danger", ((100 - lead) / 100).toFixed(2));
  quizEl.classList.toggle("is-close", lead < 22);
  chaseLabel.textContent =
    lead >= 60 ? "Tu l’as semé… pour l’instant" : lead >= 35 ? "Il te suit à distance" : lead >= 20 ? "Il se rapproche" : "Il est juste derrière toi";
}

function updateMeta() {
  stepEl.textContent = `Question ${pad(Math.min(currentQuestionIndex + 1, questions.length))} / ${pad(questions.length)}`;
  scoreEl.textContent = score;
  barEl.style.transform = `scaleX(${currentQuestionIndex / questions.length})`;
}

function showQuestion() {
  const current = questions[currentQuestionIndex];
  questionEl.textContent = current.question;
  answersEl.innerHTML = "";
  feedbackEl.classList.add("hidden");
  attempts = 0;
  isTransitioning = false;
  updateMeta();

  current.answers.forEach((answer, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.classList.add("answer-btn");
    btn.innerHTML = `<span class="answer-btn__key">${String.fromCharCode(65 + index)}</span><span class="answer-btn__text"></span>`;
    btn.querySelector(".answer-btn__text").textContent = answer;
    btn.addEventListener("click", () => checkAnswer(index, btn));
    answersEl.appendChild(btn);
  });
  questionEl.parentElement.classList.remove("is-in");
  void questionEl.offsetWidth;
  questionEl.parentElement.classList.add("is-in");
}

function next(delay) {
  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) showQuestion();
    else showFinalResult();
  }, delay);
}

function checkAnswer(index, button) {
  if (isTransitioning || button.disabled) return;
  const correctIndex = questions[currentQuestionIndex].correct;
  if (index === correctIndex) {
    isTransitioning = true;
    button.classList.add("correct");
    const gain = attempts === 0 ? 3 : attempts === 1 ? 1 : 0;
    score += gain;
    lead += gain === 3 ? 7 : 2;
    feedbackEl.textContent = gain === 3 ? "Bonne réponse. Tu gagnes du terrain." : "Bonne réponse, mais il a gagné du temps.";
    feedbackEl.className = "is-good";
    updateChase();
    scoreEl.textContent = score;
    next(900);
  } else {
    button.classList.add("wrong");
    button.disabled = true;
    attempts++;
    lead -= 9;
    updateChase();
    quizEl.classList.remove("is-hit");
    void quizEl.offsetWidth;
    quizEl.classList.add("is-hit");
    feedbackEl.className = "is-bad";
    if (attempts >= 2) {
      isTransitioning = true;
      feedbackEl.textContent = "Trop tard. Fallen est à tes trousses…";
      // Montre la bonne réponse avant de passer à la suite
      answersEl.children[correctIndex].classList.add("reveal");
      next(1400);
    } else {
      feedbackEl.textContent = "Mauvaise réponse, Fallen se rapproche…";
    }
  }
}

function showFinalResult() {
  questionEl.parentElement.classList.add("hidden");
  barEl.style.transform = "scaleX(1)";
  stepEl.textContent = "Fin de la traque";
  const win = score >= WIN_SCORE;
  quizEl.classList.add(win ? "is-won" : "is-lost");
  finalResultEl.innerHTML = win
    ? `<p class="final__kicker">Tu as survécu</p>
       <p class="final__title">Tu as semé Fallen.</p>
       <p class="final__text">Tu as obtenu <strong>${score} points</strong>. File vite te cacher pendant que c’est encore sûr.</p>`
    : `<p class="final__kicker">Fin de partie</p>
       <p class="final__title">Fallen t’a rattrapé…</p>
       <p class="final__text">Tu as obtenu <strong>${score} points</strong>. Tu es mort.</p>`;
  finalResultEl.insertAdjacentHTML(
    "beforeend",
    `<div class="final__actions">
       <button type="button" class="btn btn--ghost" id="quiz-restart">Recommencer la traque</button>
       <a class="btn btn--blood" href="archive.html"><span>Session d’Aaron</span></a>
     </div>`
  );
  finalResultEl.classList.remove("hidden");
  document.getElementById("quiz-restart").addEventListener("click", restart);
  finalResultEl.focus?.();
}

function restart() {
  currentQuestionIndex = 0;
  score = 0;
  lead = 45;
  quizEl.classList.remove("is-won", "is-lost", "is-close");
  finalResultEl.classList.add("hidden");
  finalResultEl.innerHTML = "";
  questionEl.parentElement.classList.remove("hidden");
  updateChase();
  showQuestion();
}

// Raccourcis clavier A/B/C ou 1/2/3 quand le quiz est à l'écran
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea")) return;
  const map = { a: 0, b: 1, c: 2, 1: 0, 2: 1, 3: 2 };
  const i = map[e.key.toLowerCase?.()];
  if (i === undefined) return;
  const r = quizEl.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return;
  answersEl.children[i]?.click();
});

updateChase();
showQuestion();

// -------------------- DOSSIER CONFIDENTIEL --------------------
const passwordInput = document.getElementById("password-input");
const submitBtn = document.getElementById("submit-btn");
const passwordFeedback = document.getElementById("password-feedback");
const codeCard = document.querySelector(".code-card");
const validationOverlay = document.querySelector(".validation-overlay");
const validationText = document.getElementById("validation-text");
const journalTitle = document.getElementById("journal-title");
const journalContent = document.getElementById("journal-content");

const journalTexts = {
  alix: "Journal Intime de l'Ombre - 24 Mai\nLes jours se ressemblent et les nuits sont courtes. Je pensais trouver un peu de paix ici...",
  "-a-":
    "Journal d'Alpha - 1er Juin\nLa mission a été difficile, mais nous avons survécu...",
  fallen:
    "Journal de Beta - 2 Juin\nRien n'est ce qu'il semble dans cette ville...",
  ambre:
    "Journal de Gamma - 3 Juin\nJe dois prendre une décision importante aujourd'hui...",
  kylia:
    "Journal de Delta - 4 Juin\nLes ombres deviennent plus longues chaque soir...",
  abby: "Journal d'Epsilon - 5 Juin\nJ'ai rencontré quelqu'un qui connaît la vérité...",
  aaron:
    "Journal de Zeta - 6 Juin\nIl y a des secrets que personne ne doit découvrir...",
  fox: "Journal d'Eta - 7 Juin\nJe commence à perdre confiance en mes alliés...",
  shayna: "Journal de Theta - 8 Juin\nUne énigme étrange m'a été laissée...",
  glenn: "Journal d'Iota - 9 Juin\nLes souvenirs du passé me hantent encore...",
  nina: "Journal de Kappa - 10 Juin\nJe sens que quelqu'un m'observe...",
  tyler:
    "Journal de Lambda - 11 Juin\nIl faut agir avant qu'il ne soit trop tard...",
  grace: "Journal de Mu - 12 Juin\nLa vérité est plus sombre que prévu...",
  john: "Journal de Nu - 13 Juin\nJe dois me méfier de chaque visage...",
  victoria:
    "Journal de Xi - 14 Juin\nLe temps presse et les décisions sont critiques...",
  carl: "Journal d'Omicron - 15 Juin\nUne découverte surprenante change tout...",
  earl: "Journal de Pi - 16 Juin\nJe ne peux plus faire confiance à personne...",
  nathan:
    "Journal de Rho - 17 Juin\nChaque nuit apporte de nouveaux dangers...",
  laurenn:
    "Journal de Sigma - 18 Juin\nLe passé refait surface et menace mes plans...",
  lucie: "Journal de Tau - 19 Juin\nDemain, tout pourrait changer à jamais...",
};

const specialPassword = "@234_jB!Dam4";
const specialJournalText =
  "Journal du Département A - 21 Octobre\nCes archives contiennent tous les dossiers secrets : 'FALLEN', 'CHIMÈRE', 'OMEGA'. L'accès est crypté mais les notes sont intactes. Le niveau de sécurité est élevé. Seul le code 'ANONYME' permet d'accéder au Journal Intime du créateur.";

submitBtn.addEventListener("click", () => {
  const userInput = passwordInput.value.trim();
  const generalInput = userInput.toLowerCase();

  let journalEntry = null;
  if (userInput === specialPassword) journalEntry = specialJournalText;
  else if (journalTexts[generalInput]) journalEntry = journalTexts[generalInput];

  if (journalEntry) {
    passwordFeedback.textContent = "";
    passwordFeedback.classList.remove("error");
    validationText.textContent = "Accès autorisé";
    validationOverlay.classList.add("visible");

    // Première ligne = titre du journal, le reste = contenu
    const [title, ...rest] = journalEntry.split("\n");
    journalTitle.textContent = title;
    journalContent.textContent = rest.join("\n");

    setTimeout(() => {
      codeCard.classList.add("flipped");
      setTimeout(() => document.getElementById("return-btn").focus({ preventScroll: true }), 700);
    }, 700);
  } else {
    passwordFeedback.textContent = "Accès refusé";
    passwordFeedback.classList.add("error");
    codeCard.classList.remove("shake");
    void codeCard.offsetWidth;
    codeCard.classList.add("shake");
    submitBtn.classList.add("shake");
    setTimeout(() => submitBtn.classList.remove("shake"), 500);
    setTimeout(() => {
      passwordFeedback.textContent = "";
      passwordFeedback.classList.remove("error");
    }, 2200);
  }
});

passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitBtn.click();
});

document.getElementById("return-btn").addEventListener("click", () => {
  codeCard.classList.remove("flipped");
  setTimeout(() => {
    validationOverlay.classList.remove("visible");
    passwordInput.value = "";
  }, 500);
});
