/* =====================================================================
   CHIMÈRE — Page « Profilage »
   Questionnaire Rivière / Montagne / Ancre avec progression,
   retour arrière et résultat détaillé.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const quizData = [
    {
      question: "Comment abordes-tu la solitude ?",
      answers: [
        {
          text: "Elle me met mal à l'aise, j'ai besoin d'être entouré(e)",
          type: "Rivière",
        },
        {
          text: "J'aime être avec mes proches, mais j'ai aussi besoin de mes moments de solitude",
          type: "Montagne",
        },
        {
          text: "Ce sont les moments que je préfère, car c'est en groupe que je me sens le/la plus seul(e)",
          type: "Ancre",
        },
      ],
    },
    {
      question:
        "Le meurtrier d'un de tes proches se retrouve face à toi et le juge te propose trois options. Laquelle choisis-tu ?",
      answers: [
        {
          text: "Que la justice le mette en prison le plus longtemps possible",
          type: "Rivière",
        },
        { text: "La peine de mort", type: "Ancre" },
        {
          text: "Qu'on te laisse seul avec lui dans une pièce",
          type: "Montagne",
        },
      ],
    },
    {
      question: "Dans un groupe, vous êtes celui ou celle qui...",
      answers: [
        { text: "Suit le mouvement", type: "Rivière" },
        { text: "Prend le lead", type: "Montagne" },
        { text: "S'efface et observe", type: "Ancre" },
      ],
    },
    {
      question:
        "Tu apprends une vérité qui pourrait fortement blesser la personne que tu aimes le plus si elle était dévoilée...",
      answers: [
        {
          text: "Tu conduis l'auteur du mensonge dans une position où avouer devient sa seule porte de sortie",
          type: "Ancre",
        },
        {
          text: "Tu lui racontes tout, pour ne pas garder ça sur la conscience",
          type: "Montagne",
        },
        {
          text: "Tu ne dis rien pour la préserver et parce que le messager se fait toujours tuer",
          type: "Rivière",
        },
      ],
    },
    {
      question: "Peut-on avoir une confiance aveugle ?",
      answers: [
        {
          text: "Pas aveuglément, une confiance saine, qui s'entretient mais sans devenir naïf.",
          type: "Montagne",
        },
        {
          text: "Oui, c'est le secret d'une vraie relation. Il faut avoir pleinement confiance, quitte à se tromper parfois.",
          type: "Rivière",
        },
        { text: "Non. Ni aveugle, ni modérément.", type: "Ancre" },
      ],
    },
    {
      question:
        "Ton enfant t'informe qu'il est victime de harcèlement scolaire. Selon toi, quel est le meilleur conseil pour faire cesser cette pratique ?",
      answers: [
        {
          text: "En parler au proviseur, aux parents et faire de la prévention sans recours à la violence",
          type: "Rivière",
        },
        {
          text: "Se défendre pour se faire respecter et en parler aux adultes",
          type: "Montagne",
        },
        {
          text: "Les harceleurs ne s'en prennent qu'à ceux qu'ils jugent plus faibles. Fais-lui connaître la peur et il te respectera",
          type: "Ancre",
        },
      ],
    },
  ];
  const PROFILS = {
    Rivière: { article: "une", img: "assets/web/riviere.webp", ancre: "#profil-riviere", resume: "Tu ressens tout, pour toi et pour les autres. Ta compassion est rare… et ta plus grande faille." },
    Montagne: { article: "une", img: "assets/web/montagne.webp", ancre: "#profil-montagne", resume: "Tu bâtis, tu tiens, tu t’élèves. Ta rigueur rassure… jusqu’à devenir un mur." },
    Ancre: { article: "une", img: "assets/web/ancre.webp", ancre: "#profil-ancre", resume: "Tu décodes, tu domptes, tu survis. Rien ne t’ébranle… pas même ce qui devrait." },
  };

  const container = document.getElementById("quiz-container");
  const restartBtn = document.getElementById("restart-button");
  const backBtn = document.getElementById("back-button");
  const stepEl = document.getElementById("interro-step");
  const bar = document.getElementById("interro-bar");
  if (!container) return;

  const pad = (n) => String(n).padStart(2, "0");
  let current = 0;
  let choices = []; // type choisi à chaque question

  function render() {
    container.innerHTML = "";
    if (current >= quizData.length) return showResult();

    const q = quizData[current];
    stepEl.textContent = `Question ${pad(current + 1)} / ${pad(quizData.length)}`;
    bar.style.transform = `scaleX(${current / quizData.length})`;
    backBtn.hidden = current === 0;
    restartBtn.hidden = true;

    const wrap = document.createElement("div");
    wrap.className = "interro__q";
    const p = document.createElement("p");
    p.className = "interro__question";
    p.textContent = q.question;
    wrap.appendChild(p);

    const list = document.createElement("div");
    list.className = "interro__answers";
    q.answers.forEach((ans, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "answer-button";
      if (choices[current] === i) btn.classList.add("is-chosen");
      btn.innerHTML = `<span class="answer-button__n">${pad(i + 1)}</span><span class="answer-button__t"></span>`;
      btn.querySelector(".answer-button__t").textContent = ans.text;
      btn.addEventListener("click", () => {
        choices[current] = i;
        btn.classList.add("is-chosen");
        list.querySelectorAll("button").forEach((b) => (b.disabled = true));
        setTimeout(() => {
          current++;
          render();
        }, 380);
      });
      list.appendChild(btn);
    });
    wrap.appendChild(list);
    container.appendChild(wrap);
  }

  function showResult() {
    stepEl.textContent = "Analyse terminée";
    bar.style.transform = "scaleX(1)";
    backBtn.hidden = true;
    restartBtn.hidden = false;

    const scores = { Rivière: 0, Montagne: 0, Ancre: 0 };
    choices.forEach((c, i) => scores[quizData[i].answers[c].type]++);
    // En cas d'égalité, la dernière réponse départage
    const max = Math.max(...Object.values(scores));
    const tied = Object.keys(scores).filter((k) => scores[k] === max);
    let top = tied[0];
    if (tied.length > 1) {
      for (let i = choices.length - 1; i >= 0; i--) {
        const t = quizData[i].answers[choices[i]].type;
        if (tied.includes(t)) {
          top = t;
          break;
        }
      }
    }
    const prof = PROFILS[top];
    const total = quizData.length;

    container.innerHTML = `
      <div class="verdict">
        <div class="verdict__img"><img src="${prof.img}" alt="" /></div>
        <div class="verdict__body">
          <p class="verdict__kicker">Fallen a déterminé ton affectation</p>
          <p class="verdict__title">Tu es ${prof.article} <em>${top}</em>.</p>
          <p class="verdict__text">${prof.resume}</p>
          <ul class="verdict__bars">
            ${Object.keys(scores)
              .map(
                (k) => `<li${k === top ? ' class="is-top"' : ""}>
                  <span class="verdict__label">${k}</span>
                  <span class="verdict__track"><span style="--w:${(scores[k] / total) * 100}%"></span></span>
                  <span class="verdict__pct">${Math.round((scores[k] / total) * 100)} %</span>
                </li>`
              )
              .join("")}
          </ul>
          <a class="link-arrow" href="${prof.ancre}">Lire le profil complet</a>
        </div>
      </div>`;
    const target = container.querySelector(".verdict a.link-arrow");
    target?.addEventListener("click", () => {
      const el = document.querySelector(prof.ancre);
      const d = el?.querySelector("details");
      if (d) d.open = true;
    });
    requestAnimationFrame(() => container.querySelector(".verdict")?.classList.add("is-in"));
  }

  backBtn.addEventListener("click", () => {
    if (current > 0) {
      current--;
      render();
    }
  });

  restartBtn.addEventListener("click", () => {
    current = 0;
    choices = [];
    render();
    document.getElementById("test").scrollIntoView({ behavior: "smooth" });
  });

  render();
});
