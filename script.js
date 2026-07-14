(() => {
  "use strict";

  // ---------- DOM references ----------
  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const keys = document.querySelectorAll(".key");

  // ---------- Calculator state ----------
  let firstOperand = null;     // number, already committed
  let operator = null;         // '+', '-', '×', '÷'
  let displayValue = "0";      // string shown on the main result line
  let waitingForSecondOperand = false; // true right after an operator is pressed
  let justEvaluated = false;   // true right after "=" was pressed

  // ---------- Helpers ----------

  /** Formats a number for display, trimming floating point noise. */
  function formatNumber(num) {
    if (!isFinite(num)) return "Error";

    const rounded = parseFloat(num.toPrecision(12));

    if (Math.abs(rounded) >= 1e15 || (Math.abs(rounded) < 1e-9 && rounded !== 0)) {
      return rounded.toExponential(6);
    }

    return rounded.toString();
  }

  /** Updates the two display lines from current state. */
  function updateDisplay() {
    resultEl.classList.remove("is-error");
    resultEl.textContent = displayValue;

    if (operator && firstOperand !== null) {
      const opSymbol = operator;
      expressionEl.textContent = `${formatNumber(firstOperand)} ${opSymbol}`;
    } else {
      expressionEl.textContent = "";
    }
  }

  /** Shows a graceful error state (e.g. divide by zero, malformed input). */
  function showError(message) {
    resultEl.classList.add("is-error");
    resultEl.textContent = message;
    expressionEl.textContent = "";
    firstOperand = null;
    operator = null;
    displayValue = "0";
    waitingForSecondOperand = false;
    justEvaluated = false;
  }

  /** Performs the arithmetic operation. Returns a number or throws. */
  function compute(a, op, b) {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        if (b === 0) {
          throw new Error("Can't divide by 0");
        }
        return a / b;
      default:
        return b;
    }
  }

  // ---------- Input handlers ----------

  function inputDigit(digit) {
    if (justEvaluated) {
      displayValue = digit;
      firstOperand = null;
      operator = null;
      justEvaluated = false;
    } else if (waitingForSecondOperand) {
      displayValue = digit;
      waitingForSecondOperand = false;
    } else {
      displayValue = displayValue === "0" ? digit : displayValue + digit;
    }
    updateDisplay();
  }

  function inputDecimal() {
    if (justEvaluated) {
      displayValue = "0.";
      firstOperand = null;
      operator = null;
      justEvaluated = false;
      updateDisplay();
      return;
    }

    if (waitingForSecondOperand) {
      displayValue = "0.";
      waitingForSecondOperand = false;
      updateDisplay();
      return;
    }

    if (!displayValue.includes(".")) {
      displayValue += ".";
      updateDisplay();
    }
  }

  function selectOperator(nextOperator) {
    const inputValue = parseFloat(displayValue);

    if (operator && !waitingForSecondOperand && !justEvaluated) {
      try {
        const result = compute(firstOperand, operator, inputValue);
        displayValue = formatNumber(result);
        firstOperand = result;
      } catch (err) {
        showError(err.message);
        return;
      }
    } else {
      firstOperand = inputValue;
    }

    operator = nextOperator;
    waitingForSecondOperand = true;
    justEvaluated = false;
    updateDisplay();
    highlightActiveOperator(nextOperator);
  }

  function evaluate() {
    if (operator === null || waitingForSecondOperand) {
      return;
    }

    const secondOperand = parseFloat(displayValue);

    try {
      const result = compute(firstOperand, operator, secondOperand);
      const formatted = formatNumber(result);

      expressionEl.textContent =
        `${formatNumber(firstOperand)} ${operator} ${formatNumber(secondOperand)} =`;
      displayValue = formatted;
      resultEl.textContent = displayValue;

      firstOperand = result;
      operator = null;
      waitingForSecondOperand = false;
      justEvaluated = true;
    } catch (err) {
      showError(err.message);
    }

    clearActiveOperator();
  }

  function clearAll() {
    firstOperand = null;
    operator = null;
    displayValue = "0";
    waitingForSecondOperand = false;
    justEvaluated = false;
    clearActiveOperator();
    updateDisplay();
  }

  function deleteLastChar() {
    if (justEvaluated) {
      clearAll();
      return;
    }

    if (waitingForSecondOperand) return;

    displayValue = displayValue.length > 1 ? displayValue.slice(0, -1) : "0";
    updateDisplay();
  }

  function applyPercent() {
    const value = parseFloat(displayValue);
    displayValue = formatNumber(value / 100);
    updateDisplay();
  }

  // ---------- Visual feedback for the active operator ----------

  function highlightActiveOperator(op) {
    clearActiveOperator();
    const activeKey = document.querySelector(
      `.key--operator[data-value="${op}"]`
    );
    if (activeKey) activeKey.classList.add("is-active");
  }

  function clearActiveOperator() {
    document
      .querySelectorAll(".key--operator.is-active")
      .forEach((el) => el.classList.remove("is-active"));
  }

  /** Brief press animation, used for both mouse/touch and keyboard input. */
  function pulseKey(el) {
    if (!el) return;
    el.classList.add("is-pressed");
    setTimeout(() => el.classList.remove("is-pressed"), 120);
  }

  // ---------- Click / tap handling ----------

  keys.forEach((key) => {
    key.addEventListener("click", () => {
      const { action, value } = key.dataset;

      if (action === "clear") {
        clearAll();
      } else if (action === "delete") {
        deleteLastChar();
      } else if (action === "percent") {
        applyPercent();
      } else if (action === "operator") {
        selectOperator(value);
      } else if (action === "equals") {
        evaluate();
      } else if (value === ".") {
        inputDecimal();
      } else {
        inputDigit(value);
      }
    });
  });

  // ---------- Keyboard support ----------

  const operatorKeyMap = {
    "+": "+",
    "-": "-",
    "*": "×",
    "/": "÷",
  };

  window.addEventListener("keydown", (e) => {
    const { key } = e;

    if (/^[0-9]$/.test(key)) {
      inputDigit(key);
      pulseKey(document.querySelector(`.key--number[data-value="${key}"]`));
      return;
    }

    if (key === ".") {
      inputDecimal();
      pulseKey(document.querySelector('.key--number[data-value="."]'));
      return;
    }

    if (operatorKeyMap[key]) {
      const mapped = operatorKeyMap[key];
      selectOperator(mapped);
      pulseKey(document.querySelector(`.key--operator[data-value="${mapped}"]`));
      return;
    }

    if (key === "Enter" || key === "=") {
      e.preventDefault();
      evaluate();
      pulseKey(document.querySelector('.key--equals'));
      return;
    }

    if (key === "Backspace") {
      deleteLastChar();
      pulseKey(document.querySelector('.key--function[data-action="delete"]'));
      return;
    }

    if (key === "Escape") {
      clearAll();
      pulseKey(document.querySelector('.key--function[data-action="clear"]'));
      return;
    }

    if (key === "%") {
      applyPercent();
      pulseKey(document.querySelector('.key--function[data-action="percent"]'));
      return;
    }
  });

  // ---------- Initial render ----------
  updateDisplay();
})();