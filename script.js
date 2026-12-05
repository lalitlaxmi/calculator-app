"use strict";

/* ---------- State ---------- */
const MAX_DIGITS = 15;
const SYMBOLS = { "+": "+", "-": "−", "*": "×", "/": "÷" };

let current = "0";        // number being typed (string keeps decimals like "0.")
let previous = null;      // stored left-hand operand (number)
let operator = null;      // "+", "-", "*", "/"
let overwrite = false;    // next digit starts a new number
let hasError = false;

/* ---------- DOM references ---------- */
const displayEl = document.getElementById("display");
const expressionEl = document.getElementById("expression");
const keypad = document.getElementById("keypad");

/* ---------- Helpers ---------- */
function formatNumber(value) {
  // Round to remove floating-point noise (0.1 + 0.2 -> 0.3)
  const rounded = parseFloat(Number(value).toPrecision(12));
  const text = String(rounded);
  if (text.includes("e")) return rounded.toExponential(6);
  return text;
}

function showError(message) {
  hasError = true;
  current = message;
  previous = null;
  operator = null;
  expressionEl.textContent = "";
  updateDisplay();
}

function updateDisplay() {
  displayEl.value = current;

  // Shrink text for long numbers
  displayEl.classList.toggle("error", hasError);
  displayEl.classList.toggle("small", !hasError && current.length > 10);
  displayEl.classList.toggle("tiny", !hasError && current.length > 14);

  // Show pending operation above the main display
  if (!hasError && operator !== null && previous !== null) {
    expressionEl.textContent = `${formatNumber(previous)} ${SYMBOLS[operator]}`;
  } else if (!hasError && !overwrite) {
    expressionEl.textContent = expressionEl.textContent; // keep last expression
  }

  // Highlight the active operator key
  document.querySelectorAll(".key.op").forEach((btn) => {
    btn.classList.toggle("active-op", btn.dataset.op === operator && overwrite);
  });
}

/* ---------- Core calculation ---------- */
function compute(a, b, op) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/":
      if (b === 0) return null; // division by zero
      return a / b;
    default:  return b;
  }
}

/* ---------- Actions ---------- */
function inputDigit(digit) {
  if (hasError) return;
  if (overwrite) {
    current = digit;
    overwrite = false;
  } else if (current === "0") {
    current = digit;
  } else {
    if (current.replace(/[-.]/g, "").length >= MAX_DIGITS) return; // validation
    current += digit;
  }
  updateDisplay();
}

function inputDecimal() {
  if (hasError) return;
  if (overwrite) {
    current = "0.";
    overwrite = false;
  } else if (!current.includes(".")) {   // only one decimal point allowed
    current += ".";
  }
  updateDisplay();
}

function chooseOperator(op) {
  if (hasError) return;

  // Chain calculations: 2 + 3 + ... evaluates 2 + 3 first
  if (operator !== null && !overwrite) {
    const result = compute(previous, parseFloat(current), operator);
    if (result === null) return showError("Cannot divide by zero");
    previous = result;
    current = formatNumber(result);
  } else {
    previous = parseFloat(current);
  }

  operator = op;
  overwrite = true;
  updateDisplay();
}

function equals() {
  if (hasError || operator === null || previous === null) return;

  const right = parseFloat(current);
  const result = compute(previous, right, operator);
  if (result === null) return showError("Cannot divide by zero");

  expressionEl.textContent =
    `${formatNumber(previous)} ${SYMBOLS[operator]} ${formatNumber(right)} =`;

  current = formatNumber(result);
  previous = null;
  operator = null;
  overwrite = true;
  updateDisplay();
}

function percent() {
  if (hasError) return;
  const value = parseFloat(current);

  if (operator !== null && previous !== null && (operator === "+" || operator === "-")) {
    // 200 + 10%  ->  200 + 20
    current = formatNumber((previous * value) / 100);
  } else {
    // 50%  ->  0.5   (also used for × and ÷)
    current = formatNumber(value / 100);
  }
  overwrite = false;
  updateDisplay();
}

function clearEntry() {          // C: clears only the current number
  hasError = false;
  current = "0";
  overwrite = false;
  updateDisplay();
}

function allClear() {            // AC: resets everything
  hasError = false;
  current = "0";
  previous = null;
  operator = null;
  overwrite = false;
  expressionEl.textContent = "";
  updateDisplay();
}

function backspace() {
  if (hasError) return allClear();
  if (overwrite) return;
  current = current.length > 1 ? current.slice(0, -1) : "0";
  if (current === "-") current = "0";
  updateDisplay();
}

/* ---------- Event handling: buttons (event delegation) ---------- */
keypad.addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn) return;

  if (btn.dataset.digit !== undefined) return inputDigit(btn.dataset.digit);
  if (btn.dataset.op !== undefined)    return chooseOperator(btn.dataset.op);

  switch (btn.dataset.action) {
    case "decimal":   return inputDecimal();
    case "equals":    return equals();
    case "percent":   return percent();
    case "clear":     return clearEntry();
    case "all-clear": return allClear();
  }
});

/* ---------- Event handling: keyboard (with input validation) ---------- */
document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/^[0-9]$/.test(key))            { inputDigit(key); }
  else if (key === ".")               { inputDecimal(); }
  else if ("+-*/".includes(key))      { chooseOperator(key); }
  else if (key === "Enter" || key === "=") { event.preventDefault(); equals(); }
  else if (key === "%")               { percent(); }
  else if (key === "Backspace")       { backspace(); }
  else if (key === "Escape")          { allClear(); }
  else if (key.toLowerCase() === "c") { clearEntry(); }
  // every other key is ignored
});

updateDisplay();
