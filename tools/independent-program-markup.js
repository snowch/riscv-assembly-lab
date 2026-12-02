// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";

export function independentProgramHelp(lesson) {
  return `<section id="independent-hints" class="independent-support" aria-label="Program hints">
    ${lesson.hints.map((hint, index) => `<details><summary>Hint ${index + 1}</summary><p>${escape(hint)}${index === 0 ? ' <a href="../program-structure/">Read the complete program lesson</a>.' : ""}</p></details>`).join("")}
    <details><summary>Show a worked solution</summary>
      <p>This read-only example stays separate from your draft.</p>
      <pre tabindex="0" aria-label="Worked assembly solution"><code>${escape(lesson.referenceSource)}</code></pre>
    </details>
  </section>`;
}

export function independentProgramPractice(lesson, part) {
  const cases = `<details id="independent-cases" class="lesson-explanation">
    <summary>Check fresh inputs</summary>
    <p>${escape(lesson.fresh)}</p>
    <ul>
      ${lesson.cases.map(([left, middle, right, sum]) => `<li><code>t0=${left}, t1=${middle}, t3=${right}</code> → <code>t2=${sum}</code></li>`).join("")}
    </ul>
    <p>Check those three input registers and t2 at the breakpoint, then choose Continue and confirm that the program finishes. Record completion after you have checked your own program. These cases help catch mistakes in your code.</p>
    <p><a href="#workbench">Return to the code workbench</a></p>
  </details>`;
  const debug = `<section id="independent-debug" class="lesson-explanation">
    <h2>Debug a broken sum</h2>
    <p>Try your own program first. Then open a separate draft to find and fix an incorrect sum.</p>
    <button type="button" id="open-broken-sum" aria-controls="source-editor" disabled>Open the broken sum draft</button>
    <p id="broken-sum-availability">Build or step your own program once to open this draft.</p>
  </section>`;
  return part==="cases"?cases:debug;
}

export const independentSourceControls = `<div id="independent-source-controls">
<section id="independent-draft-tools" class="independent-support" hidden>
  <h3>Debug a broken sum</h3>
  <p id="broken-sum-task"></p>
  <p>Try inputs (1, 2, 4) and (15, 0, 6) as well. One case can give the expected answer even with the faulty instruction.</p>
  <button type="button" id="return-independent-draft" aria-controls="source-editor">Return to your program</button>
</section>
<section class="independent-support" aria-label="Result breakpoint">
  <label><input id="independent-breakpoint" type="checkbox"> Pause at <code>inspect_result</code></label>
  <p id="independent-breakpoint-status" role="status">Build to resolve this label.</p>
</section></div>`;
