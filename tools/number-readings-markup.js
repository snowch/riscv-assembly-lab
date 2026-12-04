// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";
import { divisionPairs } from "../site/course/division-observation.js";
const rows=(label, values)=>`<div class="scratch-row-label">${label}</div><div class="scratch-bits">${values.map(value=>`<span>${value}</span>`).join("")}</div>`;
export function scratchMarkup(lesson) {
  const signed=lesson.numberReadings==="signed";
  const compact=Boolean(lesson.referenceShell);
  return `<section class="number-scratch${lesson.referenceShell?" compact-reference-scratch":""}" id="number-scratch" aria-labelledby="scratch-heading">
    <div class="scratch-heading-row"><h2 id="scratch-heading">${lesson.referenceComposition?"Eight-bit model":signed?"Eight-bit signed and unsigned model":"Eight-bit notation model"}</h2>${lesson.referenceComposition?`<button type="button" id="scratch-reset">Reset to ${signed?"+5":"0x2A"}</button>`:""}</div>
    ${signed&&lesson.referenceComposition?"":`<p>${lesson.referenceComposition?"Toggle bit 7. Only this model changes.":compact?"Scratch only; source and CPU do not change.":"Mathematical scratch model only. These controls do not change the actual processor or source."}</p>`}
    ${signed&&!lesson.referenceComposition?'<p id="scratch-stage" role="status">Starting pattern</p>':lesson.referenceComposition?"":compact?"<p>Toggle bit 7 and compare the readings.</p>":"<p>Click bit 7. What happened to the unsigned value? Click it again to restore 0x2A.</p>"}
    ${compact?"<p>Bit index / weight</p>":'<div class="scratch-groups" aria-label="Four-bit groups"><span>Left four bits</span><span>Right four bits</span></div>'}
    ${rows(compact?"":"Bit position",[7,6,5,4,3,2,1,0])}
    ${rows(compact?"":"Unsigned weight",[128,64,32,16,8,4,2,1])}
    ${signed?rows("Signed weight",[-128,64,32,16,8,4,2,1]):""}
    ${compact?"":'<div class="scratch-row-label">Bit pattern</div>'}<div class="scratch-bits" role="group" aria-label="Scratch bits, highest on the left">${Array.from({length:8},(_,index)=>`<button type="button" data-scratch-bit="${7-index}" aria-pressed="false">0</button>`).join("")}</div>
    <div class="scratch-readings" aria-live="polite" aria-atomic="true">
      <div><strong>Binary</strong><code id="scratch-binary"></code></div><div><strong>Hexadecimal</strong><code id="scratch-hex"></code></div>
      <div><strong>Unsigned decimal</strong><code id="scratch-unsigned"></code><p id="scratch-unsigned-sum"></p></div>
      ${signed?'<div><strong>Signed decimal</strong><code id="scratch-signed"></code><p id="scratch-signed-sum"></p></div>':""}
    </div>
    <div class="scratch-actions">${signed&&lesson.referenceComposition?'<p id="scratch-stage" role="status">Model only · starting pattern</p>':""}${signed?'<button type="button" id="scratch-prev">Previous</button><button type="button" id="scratch-next">Next</button>':""}${lesson.referenceComposition?"":`<button type="button" id="scratch-reset">Reset to ${signed?"+5":"0x2A"}</button>`}</div>
    ${signed?`<div id="scratch-addition" hidden><h3>Add one to the complemented pattern</h3><p id="scratch-carry"></p></div><p id="scratch-boundary" role="status"></p>

    ${lesson.referenceComposition?"":`<p>At the starting stage, construct −1 (0xFF), −128 (0x80), +127 (0x7F) and zero (0x00). Next shows the complement; Next again adds one. Use Previous to return and edit the starting pattern.</p>
    <p>Eight bits have 256 patterns: signed −128 to 127; unsigned 0 to 255. The final pattern for −5 weighs −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5; unsigned it is 251. Try negating the 0xFB pattern to return to 0x05.</p>`}` : lesson.referenceComposition ? "" : notationPractice()}
  </section>`;
}
function notationPractice() {
  return `<details><summary>Try reading more patterns</summary><p>The weight doubles at each position to the left. Hexadecimal digits A–F stand for 10–15. <code>0b</code> means binary; <code>0x</code> means hexadecimal. Hexadecimal letters may be uppercase or lowercase.</p><p>Construct 0x93 using the bit buttons, then check your groups.</p><button type="button" id="scratch-check-construction">Check 0x93</button><p id="scratch-construction-feedback" role="status"></p>
      <p>Read 0110 0101 in hexadecimal and decimal.</p><div class="scratch-answer"><label>Hexadecimal <input id="scratch-answer-hex" autocomplete="off" maxlength="4"></label><label>Decimal <input id="scratch-answer-decimal" inputmode="numeric" autocomplete="off" maxlength="3"></label><button type="button" id="scratch-check-reading">Check reading</button></div><p id="scratch-reading-feedback" role="status"></p>
      <table><caption>Reference patterns</caption><thead><tr><th scope="col">Binary</th><th scope="col">Hex</th><th scope="col">Decimal</th></tr></thead><tbody>${[["0000 0000","00",0],["0000 1111","0F",15],["0001 0000","10",16],["1000 0000","80",128],["1111 1111","FF",255]].map(r=>`<tr>${r.map(v=>`<td><code>${v}</code></td>`).join("")}</tr>`).join("")}</tbody></table>
    </details>`;
}
export function scratchPracticeMarkup(lesson) {
  if (!lesson.referenceComposition || !lesson.numberReadings || lesson.arithmeticMode) return "";
  return `<section id="number-scratch-practice" class="reference-scratch-practice" aria-label="More model practice">${lesson.numberReadings==="signed"?`<details><summary>Try more signed patterns</summary><p>At the starting stage, construct −1 (0xFF), −128 (0x80), +127 (0x7F) and zero (0x00). Next shows the complement; Next again adds one. Use Previous to return and edit the starting pattern.</p>
    <p>Eight bits have 256 patterns: signed −128 to 127; unsigned 0 to 255. The final pattern for −5 weighs −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5; unsigned it is 251. Try negating the 0xFB pattern to return to 0x05.</p></details>`:notationPractice()}</section>`;
}
export function chapterSourceControls(lesson) {
  const startInExample = lesson.chapterStartBreakpoint?.startInExample !== false;
  const namedBreakpoints = lesson.callStackReference
    ? '<fieldset class="chapter-breakpoints"><legend>Pause at</legend><label><input id="chapter-start-breakpoint" name="chapter-breakpoint-mode" type="radio" checked> Before the specified call or missing save</label><input id="chapter-breakpoint" type="radio" name="chapter-breakpoint-mode" hidden></fieldset>'
      : lesson.memoryReference
    ? '<fieldset class="chapter-breakpoints"><legend>Pause at</legend><label><input id="chapter-start-breakpoint" name="chapter-breakpoint-mode" type="radio" checked> Before the unique load</label><input id="chapter-breakpoint" type="radio" name="chapter-breakpoint-mode" hidden></fieldset>'
    : lesson.chapterStartBreakpoint
    ? `<fieldset class="chapter-breakpoints"><legend>Pause at</legend><label><input id="chapter-start-breakpoint" name="chapter-breakpoint-mode" type="radio"${startInExample?" checked":""}> ${escape(lesson.chapterStartBreakpoint.label)}</label><label><input id="chapter-breakpoint" name="chapter-breakpoint-mode" type="radio"${startInExample?"":" checked"}> At <code>${escape(lesson.chapterResultLabel??"inspect_result")}</code></label></fieldset>`
    : '<label><input id="chapter-breakpoint" type="checkbox" checked> Pause at <code>inspect_result</code></label>';
  const feedback = '<p id="chapter-breakpoint-status" role="status">Build to resolve this label.</p>';
  const manual = lesson.referenceComposition && (lesson.arithmeticMode||lesson.fpReference)
    ? `<div id="chapter-manual-breakpoint"><p>${lesson.callStackReference?"Start debugging uses the specified current linked call or missing-save site. After repair use the outer call. For other edits, select an actual instruction in Debugger.":lesson.memoryReference?"Start debugging pauses at the unique linked load if one is present. For ambiguous or different code, use the actual Debugger to select an instruction.":lesson.encodingMode?"These choices control Start debugging.":"These choices control Start debugging. Run to result uses the linked result checkpoint."}</p>${namedBreakpoints}${feedback}</div>`
    : lesson.referenceShell==="result"
      ? '<div id="chapter-manual-breakpoint"><p><strong>Manual debugging only.</strong> Run to result always pauses at inspect_result.</p><label><input id="chapter-breakpoint" type="checkbox" checked> Manual debug: pause at '+(lesson.processReference?'<code>parent_before</code>, <code>child_after</code>, <code>parent_after</code>, <code>inspect_result</code>':lesson.ecallWriteReference?'<code>call_write</code>, <code>after_write</code>, <code>inspect_result</code>':'<code>inspect_result</code>')+'</label>'+feedback+'</div>'
      : namedBreakpoints+feedback;
  return `<section id="chapter-draft-controls" aria-label="Complete program activities">
    ${manual}
    <div class="chapter-draft-buttons"><button type="button" data-chapter-draft="explore" disabled>${escape(lesson.chapterReturnLabel??"Return to example")}</button>${(lesson.referenceComposition?[]:Object.entries(lesson.chapterDrafts)).map(([key,draft])=>`<button type="button" data-chapter-draft="${key}">${escape(draft.buttonLabel ?? "Open "+draft.title.toLowerCase())}</button>`).join("")}</div>
    <p id="chapter-active-task" hidden></p>${lesson.referenceShell==="result"?'<p id="chapter-active-cases" hidden></p>':""}
  </section>`;
}

export function numberObservationMarkup(lesson) {
  if(lesson.arithmeticMode)return arithmeticObservationMarkup(lesson);
  if(lesson.referenceShell)return `<section id="number-observation" class="number-observation compact-register-observation" aria-labelledby="number-observation-heading">
    <h2 id="number-observation-heading">Actual RV64 readings</h2>
    <p id="number-observation-status" role="status">Choose ${lesson.referenceShell==="result"?"Run to result":"Start stepping"} to observe real registers.</p>
    ${lesson.numberReadings==="signed"?'<p id="number-step-summary" class="reference-immediate" role="status" hidden></p><details id="number-register-details"><summary>All register readings and low bytes</summary>':""}
    <div class="number-registers">${lesson.observe.map(reg=>`<div data-number-register="${reg}" class="number-register"><div class="compact-reading"><strong><code>${reg}</code></strong><code data-read="hex" aria-label="Full 64-bit hexadecimal">—</code><span>Unsigned <code data-read="unsigned">—</code></span>${lesson.numberReadings==="signed"?'<span>Signed <code data-read="signed">—</code></span>':""}</div><div class="compact-low">Low byte <code data-read="low">—</code></div></div>`).join("")}</div>${lesson.numberReadings==="signed"?"</details>":""}
    ${lesson.referenceComposition && lesson.referenceShell==="result"?'<p class="reference-observation-caption">The model uses 8 bits; these registers hold 64. Continue finishes the program; no console output is expected.</p>':""}
    ${lesson.numberReadings==="signed"?'<details><summary>Linked XORI instructions</summary><pre id="number-disassembly">Build to inspect linked instructions.</pre></details>':""}
  </section>`;

  return `<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading">
    <h2 id="number-observation-heading">Actual RV64 register readings</h2>
    ${lesson.referenceShell?"":'<p>All hexadecimal digits show the full 64-bit pattern (XLEN = 64). The low-byte inset shows only the lowest eight of those bits.</p>'}
    <p id="number-observation-status" role="status">${lesson.referenceShell?"Run to result to observe actual values.":"Start stepping or debug at inspect_result."}</p>
    <div class="number-registers">${lesson.observe.map(reg=>`<section data-number-register="${reg}" class="number-register"><h3><code>${reg}</code></h3><dl>
      <dt>Full 64-bit hexadecimal</dt><dd><code data-read="hex">—</code></dd>
      <dt>Unsigned decimal</dt><dd><code data-read="unsigned">—</code></dd>
      ${lesson.numberReadings==="signed"?'<dt>Signed decimal</dt><dd><code data-read="signed">—</code></dd>':""}
      <dt>Low 8 of 64 bits</dt><dd class="number-low"><code data-read="low">—</code></dd></dl></section>`).join("")}</div>
    ${lesson.numberReadings==="signed"?'<h3>Linked XORI instructions (GNU objdump, aliases disabled)</h3><pre id="number-disassembly">Build to inspect the linked instructions.</pre>':""}
  </section>`;
}
function arithmeticObservationMarkup(lesson) {
  const isJump = lesson.arithmeticMode === "jump";
  const registerRows=(registers,attribute)=>registers.map(reg=>`<tr ${attribute}="${reg}"><th scope="row"><code>${reg==="zero"?"x0":reg}</code><span data-register-role hidden></span></th><td><code data-read="hex">—</code><div>Unsigned <code data-read="unsigned">—</code></div><div>Signed <code data-read="signed">—</code></div>${lesson.arithmeticMode==="word"?'<div>High word <code data-read="high">—</code></div><div>Low word <code data-read="low">—</code> · bit 31 <code data-read="sign">—</code></div>':""}</td></tr>`).join("");
  const resultRegisters=lesson.arithmeticResults??(lesson.arithmeticMode==="overflow"?["t2","t3","t4"]:["t2","t3","t4","zero"]);
  return `<section id="number-observation" class="number-observation arithmetic-observation${isJump?" jump-observation":""}" aria-labelledby="number-observation-heading">
    <h2 id="number-observation-heading">${isJump?"Current jump state":"Actual RV64 arithmetic observations"}</h2>${lesson.arithmeticMode === "multiply" ? multiplyEvidenceMarkup() : lesson.arithmeticMode === "division" ? divisionEvidenceMarkup() : ""}
    <section id="arithmetic-result" hidden aria-labelledby="arithmetic-result-heading"><h3 id="arithmetic-result-heading">Actual readings at inspect_result</h3>
      <table class="arith-register-table"><thead><tr><th scope="col">Register</th><th scope="col">Full 64-bit pattern and readings</th></tr></thead><tbody>${registerRows(resultRegisters,"data-result-register")}</tbody></table>
      <p class="arithmetic-next-action">Choose Continue to finish; stdout is normally empty.</p>
    </section>
    <p id="number-observation-status" role="status">Start debugging at the selected breakpoint.</p>
    <p id="arithmetic-active-source"></p>${isJump ? `
    <section id="jump-active-link" hidden aria-labelledby="jump-active-label">
      <h3 id="jump-active-label">Current jump</h3>
      <p id="jump-active-next"></p>
      <p id="jump-active-values"></p>
      <p id="jump-first-link-note" hidden>${escape(lesson.firstLinkNote)}</p>
    </section>` : ""}
    <details id="arithmetic-details"${lesson.arithmeticMode==="digit-counter"||lesson.referenceComposition?"":" open"}><summary>${isJump ? "All current register readings" : "Machine steps and all observed registers"}</summary>
      ${isJump ? "" : `<h3>Single machine step</h3><p>Inputs and the old destination are read at the actual pause before the instruction. The last step shows the destination observed afterwards. Continue does not invent intermediate steps.</p>
      <p id="arithmetic-no-step">Step a mapped arithmetic instruction to compare genuine values.</p>
      <table class="arith-step-table" role="table"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Instruction</th><th scope="col" role="columnheader">Actual inputs</th><th scope="col" role="columnheader">Destination before → after</th></tr></thead><tbody id="arithmetic-step-rows" role="rowgroup"></tbody></table>
      ${["word","mask","shift","compare"].includes(lesson.arithmeticMode)?'<section id="arithmetic-bit-evidence" hidden aria-labelledby="bit-evidence-heading"><h3 id="bit-evidence-heading">Reading the actual bits</h3><p>Groups and explanations are derived from observed operands and results, not a processor timing model.</p><div class="bit-evidence-content"></div></section>':""}
      <section id="arithmetic-stage-teaching" aria-label="Instruction explanation"><p>${escape(lesson.stepTeaching??"")}</p><p>${escape(lesson.firstObservation)}</p></section>`}
      <h3>Actual register readings at this pause</h3>
      <table class="arith-register-table"><thead><tr><th scope="col">Register</th><th scope="col">Full 64-bit pattern and readings</th></tr></thead><tbody>${registerRows(lesson.observe,"data-number-register")}</tbody></table>
    </details>
    ${lesson.arithmeticMode==="overflow"?'<section id="arithmetic-reference" hidden><h3>Mathematical reference (not observed CPU state)</h3><p>Calculated from the current two observed input patterns; compare with the actual sum and ordinary register indicators.</p><p id="arithmetic-reference-values"></p></section>':""}
  </section>${isJump ? jumpHistoryMarkup(lesson) : ""}`;
}

function multiplyEvidenceMarkup() {
  const pairs = [
    ["Signed × signed", "mulh", "MULH t3"],
    ["Unsigned × unsigned", "mulhu", "MULHU t4"],
    ["Signed × unsigned", "mulhsu", "MULHSU t5"],
  ];
  return `
    <section id="multiply-evidence" hidden tabindex="-1" aria-labelledby="multiply-evidence-heading">
      <h3 id="multiply-evidence-heading">Mathematical 128-bit product</h3>
      <p>Read each pair high:low. The pairs group captured register values. A half appears after you step its instruction.</p>
      <p>If this program has yet to write a destination, its old value is the register’s incoming state. A dash in the product view means you have yet to capture that half.</p>
      <ul class="multiply-pairs">
        ${pairs.map(([label, op, instruction]) => `<li>
          <strong>${label}</strong>
          <dl>
            <div><dt>High · <code>${instruction}</code></dt><dd><code data-product-half="${op}">—</code></dd></div>
            <div><dt>Low · <code>MUL t2</code></dt><dd><code data-product-half="mul">—</code></dd></div>
          </dl>
        </li>`).join("")}
      </ul>
      <p>Sign-extended word · <code>MULW t6</code> <code data-product-half="mulw">—</code></p>
    </section>`;
}

function jumpHistoryMarkup(lesson) {
  return `<section id="jump-history" class="number-observation arithmetic-observation" aria-labelledby="jump-history-heading">
    <h2 id="jump-history-heading">Jump history</h2>
    <p>Step a jump to capture its actual next PC and link. Up to three recent rows appear here.</p>
    <table class="arith-step-table" id="jump-step-table" role="table" hidden>
      <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">PC before and instruction</th><th scope="col" role="columnheader">Decoded next-PC rule and link</th><th scope="col" role="columnheader">Actual next PC</th><th scope="col" role="columnheader">Observed link before → after</th></tr></thead>
      <tbody id="arithmetic-step-rows" role="rowgroup"></tbody>
    </table>
    <section id="arithmetic-stage-teaching" aria-label="Instruction explanation"><p>${escape(lesson.stepTeaching)}</p><p>${escape(lesson.firstObservation)}</p></section>
  </section>`;
}

function divisionEvidenceMarkup() {
  return `
    <section id="division-evidence" hidden tabindex="-1" aria-labelledby="division-evidence-heading">
      <h3 id="division-evidence-heading">Quotient and remainder pairs</h3>
      <p id="division-evidence-status"></p>
      ${Object.entries(divisionPairs).map(([draft,pairs])=>`<ul class="division-pairs" data-division-draft="${draft}"${draft === "exercise" ? " hidden" : ""}>
        ${pairs.map(pair=>`<li>
          <strong>${pair.label}</strong>
          <dl>
            ${[["quotient",pair.quotient],["remainder",pair.remainder]].map(([kind,[op,reg]])=>`<div><dt>${kind === "quotient" ? "Quotient" : "Remainder"} · ${draft === "exercise" ? "Intended " : ""}<code>${op.toUpperCase()} ${reg}</code></dt><dd><code data-${kind}-hex>—</code><div data-${kind}-decimal>Awaiting observation</div></dd></div>`).join("")}
          </dl>
          <p><strong>Mathematical check</strong> <span data-division-relation></span></p>
        </li>`).join("")}
      </ul>`).join("")}
    </section>`;
}

export function caseTable(columns,rows,caption="Try these fresh inputs", mode = "") {
  if (mode==="chapter4-wide") return `<div class="chapter4-wide-cases" role="region" aria-label="${escape(caption)}" tabindex="0">${caseTable(columns,rows,caption)}</div>`;
  if (["multiply","division","encoding"].includes(mode)) {
    return `<table class="chapter-cases ${mode}-cases" role="table"><caption>${escape(caption)}</caption><thead role="rowgroup"><tr role="row">${columns.map(c=>`<th scope="col" role="columnheader">${escape(c)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${rows.map(row=>`<tr role="row">${row.map((cell, i)=>`<td role="cell"><span class="${mode}-case-label" aria-hidden="true">${escape(columns[i])}</span><code>${escape(cell)}</code></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  return `<table class="chapter-cases"><caption>${escape(caption)}</caption><thead><tr>${columns.map(c=>`<th scope="col">${escape(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td><code>${escape(cell)}</code></td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
export function numberPracticeMarkup(lesson, keyFilter) {
  const entries=Object.entries(lesson.chapterDrafts).filter(([key])=>keyFilter===undefined || key===keyFilter);
  const gated=key=>[lesson.projectAttemptGatedReference].flat().includes(key);
  const availability=Array.isArray(lesson.projectAttemptGatedReference)?'data-project-reference-availability':'id="project-reference-availability"';
  const render=([key,draft])=>`<section class="next-step" id="chapter-${key}"><div><h2>${escape(draft.title)}</h2><p>${escape(draft.task)}</p>
    ${draft.cases?`<p>${escape(draft.caseInstructions??"Open the exercise draft. Edit the explicit first immediate for each case, then leave Pause at inspect_result selected and choose Start debugging. At the pause, compare t0 to the input and t2 to the full expected result. Choose Continue to finish before the next case.")}</p>
    ${lesson.projectReference&&draft.caseColumns?.length>5?`<div class="project-case-region" role="region" tabindex="0" aria-label="Try these fresh inputs">${caseTable(draft.caseColumns,draft.cases)}</div>`:caseTable(draft.caseColumns??["Input t0 (unchanged)","Expected t2"],draft.cases,"Try these fresh inputs",lesson.chapterFourMemory&&draft.caseColumns?.length>5?"chapter4-wide":lesson.arithmeticMode)}${draft.hints ? draft.hints.map((hint,i)=>`<details><summary>Hint ${i+1}</summary><p>${escape(hint)}</p></details>`).join("") : `<details><summary>A hint</summary><p>${escape(draft.hint)}</p></details>`}`:""}
    ${gated(key)?(lesson.performanceTrace?'<p id="project-reference-availability">Reach inspect_result with your own complete program before opening the reference.</p>':'<p '+availability+'>Run your own complete project to the actual result checkpoint before opening the reference.</p>'):""}${lesson.chapterFourMemory && lesson.id==="array-string-library" && key==="reference"?'<p id="chapter-reference-availability">Run your own program first to unlock the deliberate reference reveal.</p>\n    ':""}<p><button type="button" data-chapter-draft="${key}"${gated(key)?" disabled":""}>${escape(draft.buttonLabel ?? "Open "+draft.title.toLowerCase())}</button> <a href="#workbench">Return to the code workbench</a></p></div>
  </section>`;
  const primary=entries.filter(([,d])=>!d.projectSecondary).map(render).join("");
  const secondary=entries.filter(([,d])=>d.projectSecondary).map(render).join("");
  return primary+(secondary?`<details id="project-secondary-activities"><summary>Optional — more C integer operations</summary>${secondary}</details>`:"");
}
