// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";
import { rFields, iFields, sFields, bFields, jFields, uFields, fieldLabel } from "../site/course/encoding-observation.js";
export function encodingMarkup(lesson){
  const groups=lesson.encodingMode==="u"?[["U",uFields]]:lesson.encodingMode==="b-j"?[["B",bFields],["J",jFields]]:lesson.encodingMode==="i-s"?[["I",iFields],["S",sFields]]:[["R",rFields]];
  return `<section id="number-observation" class="number-observation encoding-observation" tabindex="-1" aria-labelledby="encoding-heading">
    <h2 id="encoding-heading">Read the actual instruction</h2>
    <p id="encoding-status" role="status">Start debugging to observe actual linked bytes.</p>
    <div id="encoding-live" hidden>
      <p id="encoding-current"></p><p id="encoding-applicable"></p><p id="encoding-inputs"></p><p id="encoding-calculation"></p><p id="encoding-no-rd"></p>
      <section id="encoding-detail" hidden aria-labelledby="encoding-detail-title">
        <h3 id="encoding-detail-title"></h3><p id="encoding-detail-pc"></p>
        <h4>Bytes in ascending memory address order</h4>
        <dl class="encoding-bytes">${Array.from({length:4},()=>'<div data-encoding-byte><dt>—</dt><dd>—</dd></div>').join("")}</dl>
        <p>Little-endian reconstruction: <code id="encoding-word">—</code></p>
        <h4>32-bit word · bit 31 to bit 0</h4>
        ${groups.map(([format,fields])=>`<div class="encoding-fields encoding-format-${format.toLowerCase()}" data-encoding-format="${format}" role="group" aria-label="Select a ${format}-format instruction field, highest bits first" hidden>
          ${fields.map(([field,high,low])=>`<button type="button" data-encoding-field="${field}" aria-pressed="false"><strong>${fieldLabel(field)}</strong><span class="encoding-range">[${high}:${low}] · ${high-low+1} bits</span><code data-bits>—</code><span data-value>—</span><span data-selected hidden>Selected</span></button>`).join("")}
        </div>`).join("")}
        <p id="encoding-selected" role="status" aria-live="polite"></p>
        ${lesson.encodingMode==="u"?'<section id="encoding-immediate" hidden><h4>Reconstruct the signed upper immediate</h4><p>20 encoded bits (bit 31 → 12): <span class="encoding-u-bits"><code id="encoding-u-encoded-sign" class="encoding-sign-bit">—</code><code id="encoding-u-encoded-rest">—</code></span> <span>(boxed sign bit)</span></p><p>32-bit pattern (bit 31 → 0): <span class="encoding-u-bits"><code id="encoding-u-shifted-sign" class="encoding-sign-bit">—</code><code id="encoding-u-shifted-rest">—</code><code class="encoding-appended-zero">000000000000</code></span> <span>(boxed sign bit; marked 12 appended zeros, not separately encoded)</span></p><p>Pattern: <code id="encoding-u-shifted-hex">—</code> · Signed 32-bit reading: <code id="encoding-immediate-signed">—</code> · Sign-extended RV64: <code id="encoding-immediate-extended">—</code></p></section>':lesson.encodingMode==="b-j"?'<section id="encoding-immediate" hidden><h4>Reconstructed signed byte displacement</h4><p><span id="encoding-offset-width"></span> bits, high to low: <code id="encoding-offset-bits">—</code><code class="encoding-implicit-zero">0</code> <span>(implicit bit 0)</span></p><p>Signed decimal: <code id="encoding-immediate-signed">—</code> · Sign-extended RV64: <code id="encoding-immediate-extended">—</code></p></section>':lesson.encodingMode==="i-s"?'<section id="encoding-immediate" hidden><h4>Reconstructed signed immediate</h4><p>12 bits: <code id="encoding-immediate-bits">—</code> · Signed decimal: <code id="encoding-immediate-signed">—</code> · Sign-extended RV64: <code id="encoding-immediate-extended">—</code></p></section>':""}
        <p>Selection explains linked bits; it does not execute or change the program.</p>
      </section>
      <section id="encoding-step" hidden aria-labelledby="encoding-step-heading">
        <h3 id="encoding-step-heading"><span id="encoding-last-heading-text"></span></h3>
        <dl><dt>PC before → actual next PC</dt><dd id="encoding-last-pc"></dd><dt>Actual input register values before step</dt><dd id="encoding-last-inputs"></dd><dt>${lesson.encodingMode==="b-j"?"Actual link or branch outcome":lesson.encodingMode==="i-s"?"Actual destination or store source before → after":"Actual destination before → after"}</dt><dd id="encoding-last-destination"></dd></dl><p id="encoding-last-calculation"></p>
      </section>
      <h3>Actual RV64 register readings at this pause</h3>
      <table class="encoding-registers"><thead><tr><th scope="col">Register</th><th scope="col">64-bit hexadecimal and signed reading</th></tr></thead><tbody>${lesson.observe.map(reg=>`<tr data-encoding-register="${reg}"><th scope="row"><code>${reg==="zero"?"x0":reg}</code></th><td><code data-hex>—</code><br>Signed <code data-signed>—</code></td></tr>`).join("")}</tbody></table>
    </div>
    <p>${escape(lesson.firstObservation)}</p>
  </section>`;
}
