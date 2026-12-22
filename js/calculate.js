(function () {
  const calculatorWindow = document.getElementById("calculator-window");
  if (!calculatorWindow) return;

  const display = calculatorWindow.querySelector("#calculator-display");
  const buttons = calculatorWindow.querySelector(".calculator-buttons");

  let currentInput = "";
  let operator = null;
  let firstOperand = null;
  let resetDisplay = false;

  function updateDisplay(value) {
    if (value.length > 10) {
      display.textContent = "Error";
      currentInput = "";
    } else {
      display.textContent = value;
    }
  }

  // Arrondit les résultats (0.1 + 0.2 donnait 0.30000000000000004 → "Error")
  function formatResult(value) {
    if (!isFinite(value)) return "Error";
    return String(parseFloat(value.toPrecision(9)));
  }

  // Affiche un résultat et le garde comme saisie courante,
  // pour pouvoir enchaîner une opération dessus (ex : 2+3= puis +4=)
  function showResult(value) {
    const text = formatResult(value);
    updateDisplay(text);
    currentInput = display.textContent === "Error" ? "" : text;
    return parseFloat(currentInput) || 0;
  }

  function handleNumber(number) {
    if (resetDisplay) {
      currentInput = number;
      resetDisplay = false;
    } else {
      currentInput += number;
    }
    updateDisplay(currentInput);
  }

  function handleDecimal() {
    if (resetDisplay) {
      currentInput = "0.";
      resetDisplay = false;
    } else if (!currentInput.includes(".")) {
      currentInput = (currentInput || "0") + ".";
    }
    updateDisplay(currentInput);
  }

  function handleOperator(nextOperator) {
    if (operator && resetDisplay) {
      operator = nextOperator;
      return;
    }

    const inputValue = parseFloat(currentInput) || 0;

    if (firstOperand === null) {
      firstOperand = inputValue;
    } else if (operator) {
      firstOperand = showResult(operate(firstOperand, operator, inputValue));
    }

    operator = nextOperator;
    resetDisplay = true;
  }

  function handleEquals() {
    if (operator === null || resetDisplay) {
      return;
    }

    const inputValue = parseFloat(currentInput) || 0;
    showResult(operate(firstOperand, operator, inputValue));

    firstOperand = null;
    operator = null;
    resetDisplay = true;
  }

  function operate(a, op, b) {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "x":
        return a * b;
      case "/":
        return a / b;
      case "%":
        return a % b;
      default:
        return b;
    }
  }

  function handleClear() {
    currentInput = "";
    firstOperand = null;
    operator = null;
    updateDisplay("0");
  }

  function handleToggleSign() {
    if (currentInput) {
      currentInput = String(parseFloat(currentInput) * -1);
      updateDisplay(currentInput);
    }
  }

  buttons.addEventListener("click", (event) => {
    const target = event.target;
    if (!target.classList.contains("calc-btn")) return;

    if (target.dataset.value === ".") {
      // Le "." a la classe num-btn : on le redirige vers handleDecimal (un seul point autorisé)
      handleDecimal();
    } else if (target.classList.contains("num-btn")) {
      handleNumber(target.textContent);
    } else if (target.classList.contains("op-btn")) {
      const op = target.textContent;
      if (op === "C") {
        handleClear();
      } else if (op === "±") {
        handleToggleSign();
      } else {
        handleOperator(op);
      }
    } else if (target.classList.contains("equals-btn")) {
      handleEquals();
    }
  });
})();
