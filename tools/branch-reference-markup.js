// Copyright © 2026 Christopher Snow
import { escape } from '../site/course/html.js';
export function branchReferenceMarkup(lesson){
  const operand=side=>`<div class="branch-operand"><h3><code id="branch-${side}-name">—</code></h3><dl><dt>Hex</dt><dd><code id="branch-${side}-hex">—</code></dd><dt>Signed</dt><dd><code id="branch-${side}-signed">—</code></dd><dt>Unsigned</dt><dd><code id="branch-${side}-unsigned">—</code></dd></dl></div>`;
  const loop = Boolean(lesson.loopLabel);
  const history = loop ? `<section id="loop-history" hidden aria-labelledby="loop-history-heading">
    <h3 id="loop-history-heading">Loop visits</h3>
    <p id="loop-visit" role="status">—</p>
    <dl class="loop-readings">
      <div><dt>Counter <code>t1</code></dt><dd><code id="loop-counter">—</code></dd></div>
      <div><dt>Accumulator <code>t2</code></dt><dd><code id="loop-accumulator">—</code></dd></div>
    </dl>
    <p id="loop-source-line"></p>
    <div class="loop-history-actions" role="group" aria-label="Browse captured loop visits">
      <button type="button" id="loop-history-previous" aria-disabled="true">Previous visit</button>
      <button type="button" id="loop-history-next" aria-disabled="true">Next visit</button>
    </div>
    <p>History shows saved machine pauses from this run. Browsing leaves the machine at its current PC.</p>
  </section>` : "";
  return `<section id="number-observation" class="number-observation arithmetic-observation branch-observation" aria-labelledby="branch-heading">
    <h2 id="branch-heading">${loop ? "Loop visits and actual PC" : "Branch and actual PC"}</h2>
    <section id="branch-result" hidden aria-labelledby="branch-result-heading"><h3 id="branch-result-heading">Actual result at done</h3><p><code>t2</code> <code id="branch-result-value">—</code> · signed <code id="branch-result-signed">—</code></p><p id="branch-result-path"></p><p>Choose Continue to finish; stdout is normally empty.</p></section>
    <p id="branch-status" role="status">Start debugging before the branch to observe its operands.</p>
    <p>Current PC: <code id="branch-current-pc">—</code></p>
    <p id="branch-unavailable">The paths will appear at an actual linked branch pause.</p>
    <details id="branch-path-detail" open hidden><summary>${loop ? "Captured loop visits and decoded paths" : "Captured branch and decoded paths"}</summary>${history}<section id="branch-diagram" hidden aria-labelledby="branch-diagram-heading">
      <h3 id="branch-diagram-heading">Two possible next instructions</h3>
      <p>Addresses decoded from the actual linked instruction; operands captured at the branch pause. The next PC after a single step reveals the observed path.</p>
      <div class="branch-operands">${operand('left')}${operand('right')}</div>
      <div class="branch-node"><strong id="branch-condition">—</strong><p>Branch PC <code id="branch-pc">—</code></p><p><code id="branch-instruction">—</code></p><p>Linked bytes <code id="branch-bytes">—</code></p></div>
      <svg class="branch-arrows" viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g class="branch-arrow-taken"><path d="M160 1 V12 H80 V42"/><path d="M74 35 L80 43 L86 35"/></g>
        <g class="branch-arrow-fall"><path d="M160 1 V12 H240 V42"/><path d="M234 35 L240 43 L246 35"/></g>
      </svg>
      <div class="branch-paths">
        <article id="branch-taken" class="branch-path"><h4>Taken</h4><p>Decoded target</p><code id="branch-target">—</code><p id="branch-target-label">—</p><strong id="branch-taken-state">Candidate · not observed</strong></article>
        <article id="branch-fall-through" class="branch-path"><h4>Fall-through</h4><p>Decoded PC + 4</p><code id="branch-fall">—</code><strong id="branch-fall-through-state">Candidate · not observed</strong></article>
      </div>
      <div class="branch-next"><p>Actual next PC after branch: <code id="branch-next-pc">—</code></p><p id="branch-outcome" role="status">Predict the path before stepping.</p><p id="branch-next-action"></p></div>
    </section></details>
    <p>${escape(lesson.firstObservation)}</p>
    <details open class="branch-current-registers"><summary>Actual registers at current pause</summary><dl><dt>t0</dt><dd><code id="branch-register-t0">—</code></dd><dt>t1</dt><dd><code id="branch-register-t1">—</code></dd>${loop ? '<dt>t2</dt><dd><code id="branch-register-t2">—</code></dd>' : ""}<dt>x0</dt><dd><code id="branch-register-x0">—</code></dd></dl></details>
  </section>`;
}
