/* =====================================================================
   GPD-OS — Écran de verrouillage
   ===================================================================== */
const loginScreen = document.getElementById("login-screen");
const desktop = document.getElementById("desktop");
const loginBtn = document.getElementById("login-btn");
const passwordInput = document.getElementById("password-input");
const loginError = document.getElementById("login-error");
const loginCard = document.querySelector(".lock__card");

const MAIN_PASSWORD = "azerty";
let attemptsLeft = 5;
let checking = false;

function login() {
  if (checking) return;
  if (passwordInput.value === MAIN_PASSWORD) {
    checking = true;
    loginError.textContent = "";
    loginCard.classList.add("is-checking");
    loginBtn.setAttribute("aria-busy", "true");
    // Petite vérification « réseau » avant l'ouverture de la session
    setTimeout(() => {
      loginScreen.classList.add("is-leaving");
      desktop.classList.remove("hidden");
      setTimeout(() => {
        loginScreen.classList.add("hidden");
        loginScreen.classList.remove("is-leaving");
        loginCard.classList.remove("is-checking");
        loginBtn.removeAttribute("aria-busy");
        checking = false;
        attemptsLeft = 5;
        window.OS?.onLogin?.();
      }, 650);
    }, 900);
  } else {
    attemptsLeft = Math.max(0, attemptsLeft - 1);
    loginError.textContent = attemptsLeft
      ? `Mot de passe incorrect. ${attemptsLeft} tentative${attemptsLeft > 1 ? "s" : ""} avant signalement.`
      : "Mot de passe incorrect. Tentative signalée au service informatique.";
    loginCard.classList.remove("is-error");
    void loginCard.offsetWidth;
    loginCard.classList.add("is-error");
    passwordInput.select();
  }
}

loginBtn.addEventListener("click", login);
passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    login();
  }
});
passwordInput.focus({ preventScroll: true });
