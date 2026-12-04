// Copyright © 2026 Christopher Snow
import {escape} from "../site/course/html.js";
import {liveStepSummaryMarkup} from "../site/course/live-step-summary.js";
export function loopTraceLiveMarkup(){
 return liveStepSummaryMarkup("encoding").replace("</section>",'<a href="#loop-actual-trace">Actual trace</a></section>');
}
export function loopDecodeMarkup(lesson,insideProject=false){
 return `<section id="${insideProject?"assessment-loop-observation":"number-observation"}" class="number-observation loop-decode-observation" tabindex="-1" aria-labelledby="loop-decode-heading">
  <h2 id="loop-decode-heading">Independently decode and trace</h2>
  <p id="loop-decode-status" role="status">Start debugging at loop to capture real linked instructions.</p>
  <section id="loop-prediction" hidden aria-labelledby="loop-prediction-heading">
   <h3 id="loop-prediction-heading">Your prediction</h3>
   <p id="loop-linked-current"></p>
   <p id="loop-registers"></p>
   <p>Predict from the linked bytes before revealing the decoder.</p>
   <div class="loop-prediction-fields">
    <label>Operation <input data-loop-prediction="operation" autocomplete="off"></label>
    <label>Format <select data-loop-prediction="format"><option value="">Choose</option><option>R</option><option>I</option><option>B</option><option>J</option></select></label>
    <label>Register fields (rd, rs1, rs2) <input data-loop-prediction="registers" autocomplete="off"></label>
    <label>Signed immediate (if any) <input data-loop-prediction="immediate" autocomplete="off"></label>
    <label>Next PC <input data-loop-prediction="pc" autocomplete="off"></label>
   </div>
   <div class="fetch-model-actions"><button type="button" id="loop-reveal-decode" disabled>Reveal decoder</button><button type="button" id="loop-clear-prediction">Clear prediction</button></div>
   <div id="loop-decoded" hidden aria-live="polite"><p id="loop-decoded-operation"></p><p id="loop-decoded-fields"></p><p id="loop-decoded-next"></p></div>
   <a href="#step" id="loop-return-step">Return to Step instruction</a>
   <a href="#loop-actual-trace">View actual trace</a>
  </section>
  <section id="loop-actual-trace" tabindex="-1" aria-labelledby="loop-trace-heading">
   <h3 id="loop-trace-heading">Chronological actual trace</h3>
   <p id="loop-trace-count" role="status">No loop-region steps captured.</p>
   <p id="loop-trace-note">Only actual single steps are counted. Events between Continue pauses are unobserved.</p>
   <ol id="loop-trace-rows" class="loop-trace-rows"></ol>
   <details id="loop-after-attempt" hidden><summary>Compare the worked example after your attempt</summary>${lesson.afterAttemptEvidence.map(text=>`<p>${escape(text)}</p>`).join("")}</details>
  </section>
 </section>`;
}
