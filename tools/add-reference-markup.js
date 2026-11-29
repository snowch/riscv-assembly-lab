// Copyright © 2026 Christopher Snow
const downArrow = `<svg class="add-arrow" viewBox="0 0 20 28" aria-hidden="true" focusable="false"><path d="M10 1v24m-6-6 6 6 6-6"/></svg>`;
export function addReferenceMarkup() {
  return `<section id="add-state" aria-labelledby="add-state-heading">
  <h2 id="add-state-heading">ADD: observed processor state</h2>
  <fieldset class="add-breakpoint"><legend>Pause before ADD</legend>
    <label><input id="add-break-before" type="checkbox"> Before ADD <code id="add-address">—</code></label>
  </fieldset>
  <p>Start debugging to build the visible program and pause at the selected source breakpoint. Step instruction executes one real instruction.</p>
  <p id="add-observation" role="status">Choose Start debugging to observe ADD.</p>
  <p>Current paused PC: <code id="add-current-pc">—</code></p>
  <table class="add-observed-table"><caption>Register file · actual debugger pauses</caption>
    <thead><tr><th scope="col">Register</th><th scope="col">Before ADD</th><th scope="col">After ADD</th></tr></thead>
    <tbody>${[["pc","PC"],["t0","t0 (x5)"],["t1","t1 (x6)"],["t2","t2 (x7)"]].map(([id,label]) =>
      `<tr><th scope="row">${label}</th><td><code id="add-before-${id}">—</code>${id === "t2" ? '<small class="add-prior-label">Prior value</small>' : ""}</td><td><code id="add-after-${id}">—</code></td></tr>`).join("")}</tbody>
  </table>
  <p>The starting program does not initialise t2 before ADD. Its prior value is a real observation, not necessarily zero. ADD overwrites it regardless of that value. After ADD stays blank until a real step has been observed. The last observed register values are not printed output.</p>
  <div class="add-encoding">
    <h3>Linked instruction</h3><dl><dt>Encoded word</dt><dd><code id="add-machine-word">—</code></dd><dt>Bytes in address order</dt><dd><code id="add-machine-bytes">—</code></dd></dl>
    <p>Register operand fields (from the linked word):</p>
    <div class="add-fields">${[["rs2","rs2 · source 2"],["rs1","rs1 · source 1"],["rd","rd · destination"]].map(([id,label]) => `<div><strong>${label}</strong><code id="add-field-${id}">—</code></div>`).join("")}</div>
  </div>
  <figure class="add-model-frame" aria-labelledby="add-model-caption">
    <figcaption id="add-model-caption"><strong>Illustration of this instruction, not hardware timing.</strong> Model controls do not execute or reverse the program.</figcaption>
    <p id="add-model-unavailable">Pause at a supported ADD to obtain the model's actual inputs.</p>
    <div id="add-model" hidden>
      <div class="add-stage-header">
        <p id="add-stage-label" role="status"></p>
        <div class="add-model-controls" role="group" aria-label="Conceptual model controls"><button type="button" id="add-model-prev">Previous</button><button type="button" id="add-model-next">Next</button><button type="button" id="add-model-reset">Reset</button></div>
      </div>
      <p id="add-model-description" aria-live="polite"></p>
      <div class="add-datapath" aria-label="Conceptual ADD datapath">
        <div class="add-decode add-model-node"><strong>Decoded ADD</strong><span id="add-model-registers"></span></div>
        ${downArrow}
        <div class="add-register-file">
          <strong>Register file · model reads</strong>
          <div class="add-operands">
            <div class="add-model-node add-source-register"><strong>t0 / x5</strong><span id="add-model-rs1">Selected</span></div>
            <div class="add-model-node add-source-register"><strong>t1 / x6</strong><span id="add-model-rs2">Selected</span></div>
          </div>
        </div>
        <svg class="add-fan-in" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M50 0v12l50 20 50-20V0M94 25l6 7 6-7" vector-effect="non-scaling-stroke"/></svg>
        <div class="add-alu add-model-node"><strong>ALU · ADD</strong><span id="add-model-alu">Waiting for operands</span></div>
        ${downArrow}
        <div class="add-model-node add-destination"><strong>Register file · t2 / x7</strong><span id="add-model-rd">Not written in model</span></div>
      </div>
    </div>
  </figure>
  <p id="add-output" hidden></p>
</section>`;
}
