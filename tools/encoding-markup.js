// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";
import { rFields } from "../site/course/encoding-observation.js";
export function encodingMarkup(lesson){
  return `<section id="number-observation" class="number-observation encoding-observation" tabindex="-1" aria-labelledby="encoding-heading">
    <h2 id="encoding-heading">Read the actual instruction</h2>
    <p id="encoding-status" role="status">Start debugging to observe actual linked bytes.</p>
    <div id="encoding-live" hidden>
      <p id="encoding-current"></p><p id="encoding-applicable"></p><p id="encoding-inputs"></p>
      <section id="encoding-detail" hidden aria-labelledby="encoding-detail-title">
        <h3 id="encoding-detail-title"></h3><p id="encoding-detail-pc"></p>
        <h4>Bytes in ascending memory address order</h4>
        <dl class="encoding-bytes">${Array.from({length:4},()=>'<div data-encoding-byte><dt>—</dt><dd>—</dd></div>').join("")}</dl>
        <p>Little-endian reconstruction: <code id="encoding-word">—</code></p>
        <h4>32-bit word · bit 31 to bit 0</h4>
        <div class="encoding-fields" role="group" aria-label="Select an instruction field, highest bits first">
          ${rFields.map(([field,high,low])=>`<button type="button" data-encoding-field="${field}" aria-pressed="${field==="rd"}"><strong>${field}</strong><span class="encoding-range">[${high}:${low}] · ${high-low+1} bits</span><code data-bits>—</code><span data-value>—</span><span data-selected${field==="rd"?"":" hidden"}>Selected</span></button>`).join("")}
        </div>
        <p id="encoding-selected" role="status" aria-live="polite"></p>
        <p>Selection explains linked bits; it does not execute or change the program.</p>
      </section>
      <section id="encoding-step" hidden aria-labelledby="encoding-step-heading">
        <h3 id="encoding-step-heading">Last actual ADD step</h3>
        <dl><dt>PC before → actual next PC</dt><dd id="encoding-last-pc"></dd><dt>Actual input register values before step</dt><dd id="encoding-last-inputs"></dd><dt>Actual destination before → after</dt><dd id="encoding-last-destination"></dd></dl>
      </section>
      <h3>Actual RV64 register readings at this pause</h3>
      <table class="encoding-registers"><thead><tr><th scope="col">Register</th><th scope="col">64-bit hexadecimal and signed reading</th></tr></thead><tbody>${lesson.observe.map(reg=>`<tr data-encoding-register="${reg}"><th scope="row"><code>${reg==="zero"?"x0":reg}</code></th><td><code data-hex>—</code><br>Signed <code data-signed>—</code></td></tr>`).join("")}</tbody></table>
    </div>
    <p>${escape(lesson.firstObservation)}</p>
  </section>`;
}
