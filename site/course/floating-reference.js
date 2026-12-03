// Copyright © 2026 Christopher Snow
// Chapter VIII conceptual components. No machine/controller/worker dependency.
import { escape } from "./html.js";
import { decodeFloat, decodedReading, setFloatField, dyadicText, roundingCases, roundingModes, roundMidpoint } from "./floating-model.js";
const freshClasses = ["normal", "zero", "subnormal", "infinity", "quiet NaN", "signaling NaN"];
const freshClassOptions = freshClasses.map(v => `<option value="${v}">${v}</option>`).join("");
const fmt = (value, bits) => value.toString(16).padStart(Math.ceil(bits / 4), "0");
const bitString = (value, bits) => value.toString(2).padStart(bits, "0");
const group = (s, width = 4) => s.match(new RegExp(`.{1,${width}}`, "g")).join(" ");
const option = (value, label) => `<option value="${escape(value)}">${escape(label)}</option>`;

function decoderMarkup(lesson, bits) {
  const id = lesson.id, reset = bits === 32 ? lesson.model.reset : "3ff0000000000000";
  const worked = bits === 32 ? lesson.model.cases : [];
  const fresh = bits === 32 ? lesson.model.fresh : [];
  return `<section class="floating-model" data-float-decoder data-float-bits="${bits}" data-float-reset="${escape(reset)}" aria-labelledby="${id}-decode-heading">
    <h2 id="${id}-decode-heading">${bits === 32 ? escape(lesson.model.title) : "Conceptual binary64 fields — no CPU execution"}</h2>
    ${bits === 32 ? "" : "<p>Bias 1023; normal precision 53 bits.</p>"}
    <div class="floating-controls">
      <label>Raw hexadecimal (${bits / 4} digits)<input data-float-hex value="${escape(reset)}" size="${bits / 4}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="${id}-validation"></label>
      <button type="button" data-float-reset-button>Reset</button>
    </div>
    <p id="${id}-validation" class="floating-validation" role="status" aria-live="polite" data-float-validation></p>
    <div class="floating-fields">
      <div><span>Sign (1 bit)</span><button type="button" data-float-sign aria-label="Toggle sign bit" aria-pressed="false">0 (+)</button></div>
      <label>Exponent (${bits === 32 ? 8 : 11} bits, hex)<input data-float-field="exponent" aria-label="Exponent hexadecimal field" aria-describedby="${id}-field-help" spellcheck="false"></label>
      <label>Fraction (${bits === 32 ? 23 : 52} bits, hex)<input data-float-field="fraction" aria-label="Fraction hexadecimal field" aria-describedby="${id}-field-help" spellcheck="false"></label>
    </div>
    <p id="${id}-field-help" class="floating-note">Edit a field or use ↑/↓ to change its value. Toggle sign with Enter or Space.</p>
    <dl class="floating-readings" aria-live="polite" aria-atomic="true">
      <div><dt>Class</dt><dd data-float-class></dd></div>
      <div><dt>Exponent field (decimal)</dt><dd data-float-exponent></dd></div>
      <div><dt>Exact power-of-two value</dt><dd data-float-exact></dd></div>
      <div><dt>Decimal approximation</dt><dd data-float-decimal></dd></div>
    </dl>
    <details><summary>Grouped bit detail</summary><dl class="floating-bit-detail"><dt>Sign</dt><dd><code data-float-sign-bits></code></dd><dt>Exponent</dt><dd><code data-float-exponent-bits></code></dd><dt>Fraction</dt><dd><code data-float-fraction-bits></code></dd></dl></details>
    ${worked.length ? `<label class="floating-select">Compare worked patterns<select data-float-worked><option value="">Choose a worked pattern</option>${worked.map(([p,v])=>option(p,p+" — "+v)).join("")}</select></label>` : ""}
    ${fresh.length ? `<section class="floating-fresh" aria-labelledby="${id}-fresh-heading"><h3 id="${id}-fresh-heading">Try a fresh pattern</h3>
    <div class="floating-controls"><label>Pattern<select data-float-fresh>${fresh.map(([p])=>option(p,p)).join("")}</select></label>
    <label>Predict class<select data-float-class-prediction><option value="">Choose a class</option>${freshClassOptions}</select></label>
    <button type="button" data-float-reveal disabled>Reveal exact value</button></div>
    <p hidden data-float-fresh-result role="status" aria-live="polite"></p>
    <button type="button" data-float-load-fresh hidden>Inspect this pattern</button></section>` : ""}
  </section>`;
}

function roundingMarkup(lesson) {
  return `<section class="floating-model" data-float-rounding aria-labelledby="${lesson.id}-round-heading">
    <h2 id="${lesson.id}-round-heading">${escape(lesson.model.title)}</h2>
    <p>At 1.0, binary32 next = <code>3f800001</code>, spacing 2^-23; binary64 next = <code>3ff0000000000001</code>, spacing 2^-52.</p>
    <p class="floating-note">RNE = nearest, ties to even low bit; RTZ = toward zero; RDN = toward −∞; RUP = toward +∞; RMM = nearest, ties away from zero.</p>
    <div class="floating-controls"><label>Exact midpoint<select data-round-case>${roundingCases.map(c=>option(c.id,c.label)).join("")}</select></label>
      <label>Rounding mode<select data-round-mode>${roundingModes.map(m=>option(m,m)).join("")}</select></label>
      </div>
    <p>Exact midpoint: <code data-round-midpoint></code> · Spacing: <code data-round-spacing></code></p>
    <div class="floating-neighbors" role="group" aria-label="Adjacent representable values, ordered from lower to upper">
      <div data-round-neighbor="lower"><strong>Lower value</strong><code data-round-lower></code><span data-round-lower-decimal></span></div>
      <div data-round-neighbor="upper"><strong>Upper value</strong><code data-round-upper></code><span data-round-upper-decimal></span></div>
    </div>
    <div class="floating-controls"><label>Predict result<select data-round-predict><option value="">Choose a neighbor</option><option value="lower">Lower value</option><option value="upper">Upper value</option></select></label>
    <button type="button" data-round-compare disabled>Compare exact rounding</button></div>
    <p hidden data-round-result role="status" aria-live="polite"></p>
    <button type="button" data-round-reset>Reset</button>
  </section>`;
}

// The integration owner can embed this from the approved authored lesson JSON
// and invoke mountFloatingReference on the containing element. No route side effects.
export function floatingReferenceMarkup(lesson) {
  if (lesson.id === "read-binary32") return decoderMarkup(lesson, 32);
  if (lesson.id === "precision-binary64-rounding") return roundingMarkup(lesson) + decoderMarkup(lesson, 64);
  throw new RangeError("Unknown conceptual floating-point lesson");
}

function mountDecoder(root) {
  const bits = Number(root.dataset.floatBits), reset = root.dataset.floatReset;
  const find = name => root.querySelector("[data-float-" + name + "]");
  const raw = find("hex"), exponent = root.querySelector('[data-float-field="exponent"]'),
    fraction = root.querySelector('[data-float-field="fraction"]'), sign = find("sign"), validation = find("validation");
  let state = decodeFloat(reset, bits);
  function render(preserve = null) {
    const read = decodedReading(state);
    if (preserve !== raw) raw.value = state.pattern;
    if (preserve !== exponent) exponent.value = fmt(state.exponent, state.exponentBits);
    if (preserve !== fraction) fraction.value = fmt(state.fraction, state.fractionBits);
    sign.textContent = state.sign ? "1 (−)" : "0 (+)";
    sign.setAttribute("aria-pressed", String(Boolean(state.sign)));
    find("class").textContent = state.kind;
    find("exponent").textContent = state.exponent;
    find("exact").textContent = read.exact;
    find("decimal").textContent = read.decimal;
    find("sign-bits").textContent = state.sign;
    find("exponent-bits").textContent = group(bitString(state.exponent, state.exponentBits));
    find("fraction-bits").textContent = group(bitString(state.fraction, state.fractionBits));
    for (const input of [raw, exponent, fraction]) input.removeAttribute("aria-invalid");
    validation.textContent = "";
  }
  function fail(input, error) {
    input.setAttribute("aria-invalid", "true");
    validation.textContent = error.message + ". Showing last valid pattern " + state.pattern + ".";
  }
  function update(pattern, preserve = null, onError = raw) {
    try { state = decodeFloat(pattern, bits); render(preserve); }
    catch (error) { fail(onError, error); }
  }
  raw.addEventListener("input", () => update(raw.value, raw));
  raw.addEventListener("change", () => { if (!raw.hasAttribute("aria-invalid")) raw.value = state.pattern; });
  sign.addEventListener("click", () => update(setFloatField(state.pattern, bits, "sign", BigInt(1-state.sign))));
  for (const input of [exponent, fraction]) {
    const field = input.dataset.floatField;
    function fieldChange(value, preserve) {
      try {
        if (!/^[0-9a-fA-F]+$/.test(value)) throw new RangeError("Enter a hexadecimal field");
        update(setFloatField(state.pattern, bits, field, BigInt("0x"+value)), preserve, input);
      } catch (error) { fail(input, error); }
    }
    input.addEventListener("input", () => fieldChange(input.value, input));
    input.addEventListener("change", () => { if (!input.hasAttribute("aria-invalid")) input.value = fmt(state[field], state[field+"Bits"]); });
    input.addEventListener("keydown", event => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const width = state[field+"Bits"], limit = 1n << BigInt(width);
      const value = (BigInt(state[field]) + (event.key === "ArrowUp" ? 1n : -1n) + limit) % limit;
      fieldChange(value.toString(16), null);
    });
  }
  const worked = find("worked"), fresh = find("fresh"), prediction = find("class-prediction"), reveal = find("reveal"),
    answer = find("fresh-result"), load = find("load-fresh");
  worked?.addEventListener("change", () => { if (worked.value) update(worked.value); });
  function clearFresh() {
    if (!fresh) return;
    answer.hidden = load.hidden = true;
    answer.textContent = ""; reveal.disabled = !prediction.value;
  }
  fresh?.addEventListener("change", () => { prediction.value = ""; clearFresh(); });
  prediction?.addEventListener("change", clearFresh);
  reveal?.addEventListener("click", () => {
    if (!prediction.value) return;
    const actual = decodeFloat(fresh.value, bits), read = decodedReading(actual);
    answer.hidden = load.hidden = false;
    answer.textContent = `${prediction.value === actual.kind ? "Correct class." : "Compare your prediction."} ${fresh.value}: ${actual.kind}; exact ${read.exact}; decimal ${read.decimal}.`;
  });
  load?.addEventListener("click", () => update(fresh.value));
  find("reset-button").addEventListener("click", () => {
    if (worked) worked.value = "";
    if (fresh) { fresh.selectedIndex = 0; prediction.value = ""; clearFresh(); }
    update(reset);
  });
  render();
}

function mountRounding(root) {
  const find = name => root.querySelector("[data-round-" + name + "]");
  const chooseCase = find("case"), mode = find("mode"), prediction = find("predict"), compare = find("compare"), result = find("result");
  let current;
  function render() {
    current = roundMidpoint(roundingCases.find(c => c.id === chooseCase.value), mode.value);
    for (const side of ["lower", "upper"]) {
      const neighbor = current[side], read = decodedReading(neighbor);
      find(side).textContent = neighbor.pattern;
      find(side+"-decimal").textContent = read.exact;
      root.querySelector('[data-round-neighbor="'+side+'"]').removeAttribute("data-selected");
    }
    find("midpoint").textContent = dyadicText(current.midpoint.coefficient, current.midpoint.power);
    find("spacing").textContent = dyadicText(current.spacing.coefficient, current.spacing.power);
    prediction.value = ""; compare.disabled = true; result.hidden = true; result.textContent = "";
  }
  chooseCase.addEventListener("change", render);
  mode.addEventListener("change", render);
  prediction.addEventListener("change", () => {
    compare.disabled = !prediction.value; result.hidden = true; result.textContent = "";
    root.querySelectorAll("[data-round-neighbor]").forEach(n=>n.removeAttribute("data-selected"));
  });
  compare.addEventListener("click", () => {
    if (!prediction.value) return;
    result.hidden = false;
    root.querySelector('[data-round-neighbor="'+current.side+'"]').setAttribute("data-selected", "true");
    result.textContent = `${prediction.value === current.side ? "Correct prediction." : "Compare your prediction."} ${mode.value} selects the ${current.side} value: ${current.chosen.pattern} (${decodedReading(current.chosen).exact}).`;
  });
  find("reset").addEventListener("click", () => { chooseCase.selectedIndex=0; mode.selectedIndex=0; render(); });
  render();
}
export function mountFloatingReference(root) {
  for (const decoder of root.querySelectorAll("[data-float-decoder]")) mountDecoder(decoder);
  for (const rounding of root.querySelectorAll("[data-float-rounding]")) mountRounding(rounding);
}
