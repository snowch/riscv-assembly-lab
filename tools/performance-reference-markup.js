// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";
const actions = '<div class="performance-actions" role="group" aria-label="Model controls"><button id="model-prev" type="button">Previous</button><button id="model-next" type="button" class="primary">Next</button><button id="model-reset" type="button">Reset</button></div>';
const live = '<p id="model-announcement" class="sr-only" role="status" aria-live="polite"></p>';
const fields = entries => '<dl class="performance-fields">' + entries.map(([label,id,value,wide]) => `<div${wide===3?' class="wide-three"':wide?' class="wide"':''}><dt>${escape(label)}</dt><dd id="${id}">${escape(value)}</dd></div>`).join("") + '</dl>';
export function pipelineMarkup(lesson) {
  return `<section class="performance-model" aria-labelledby="performance-heading"><h2 id="performance-heading">${escape(lesson.model.title)}</h2><p>Start with three instructions. Predict when I3 writes back, then step the model. Select four (without editing source) and predict the last writeback.</p>
  <div class="performance-controls"><label>Model instructions <select id="pipeline-count">${[0,1,2,3,4,5,8].map(n=>`<option value="${n}"${n===3?" selected":""}>${n}</option>`).join("")}</select></label>${actions}</div>
  <p class="performance-state"><span>Cycle <strong id="pipeline-cycle">0</strong> · Completed <strong id="pipeline-completed">0</strong></span></p>
  <div class="performance-stage-grid" aria-label="Current conceptual pipeline stages">${["IF","ID","EX","MEM","WB"].map(stage=>`<div class="performance-stage"><strong>${stage}</strong><span data-stage="${stage}">—</span></div>`).join("")}</div>
  <p class="performance-legend">IF fetch · ID decode/read · EX execute · MEM memory · WB write back</p>
  <p>Independent model sequence I1…In; model choices do not edit or execute the program above.</p>
  <details><summary>Model totals and assumptions</summary><p>Last writeback cycle: <strong id="pipeline-total">7</strong> · Serial assumed cycles: <strong id="pipeline-serial">15</strong>.</p><ul>${lesson.model.assumptions.map(a=>`<li>${escape(a)}</li>`).join("")}</ul></details>${live}</section>`;
}
export function cacheMarkup(lesson) {
  return `<section class="performance-model" aria-labelledby="performance-heading"><h2 id="performance-heading">${escape(lesson.model.title)}</h2><p id="cache-prerequisites" class="performance-prerequisites">16-byte blocks, four total cache lines; direct: four sets, one line each; two-way: two sets, two lines each. Block = floor(address/16), set = block mod sets, tag = floor(block/sets).</p><p class="performance-next"><span id="cache-next-label">Next address: </span><strong id="cache-next-address">0</strong><span id="cache-prediction-copy">. Predict set/tag and hit/miss.</span></p>
  <div class="performance-controls"><label>Cache <select id="cache-config"><option value="direct">Direct · 4×1</option><option value="two-way">Two-way · 2×2</option></select></label><label>Address stream <select id="cache-stream"><option value="worked">Worked</option><option value="fresh">Fresh</option></select></label>${actions}</div>
  ${fields([["Last access","cache-address","—"],["Block","cache-block","—"],["Set","cache-set","—"],["Tag","cache-tag","—"],["Outcome","cache-outcome","—"],["Tags LRU → MRU","cache-residents","[]",3],["Evicted block / tag","cache-eviction","None",true],["Hits","cache-hits","0"],["Misses","cache-misses","0"],["Access","cache-step","0"]])}
  <p class="performance-legend">LRU: least recently used · MRU: most recently used.</p>
  <p class="performance-stream">Same stream in both caches: <code id="cache-address-stream">0, 64, 0, 64, 32, 0, 64</code></p>
  <details><summary>All sets and access history</summary><pre id="cache-all-sets"></pre><pre id="cache-history">No accesses.</pre></details>
  <details><summary>Mapping assumptions</summary><ul>${lesson.model.assumptions.map(a=>`<li>${escape(a)}</li>`).join("")}</ul></details>${live}</section>`;
}

// Model-only 7.5/7.6/7.8 reuse the accepted local controls and compact
// current reading grid. The chapter integration owner chooses their routes;
// these sections deliberately do not mount an editor or CPU Run.
const assumptions = lesson => '<details><summary>Model assumptions</summary><ul>' +
  lesson.model.assumptions.map(a=>'<li>'+escape(a)+'</li>').join('')+'</ul></details>';
const choices = (id,label,values) => '<label>'+escape(label)+' <select id="'+id+'">'+
  values.map(([value,caption])=>'<option value="'+escape(String(value))+'">'+escape(caption)+'</option>').join('')+'</select></label>';
const frame = (lesson,content) => '<section class="performance-model" aria-labelledby="performance-heading">'+
  '<h2 id="performance-heading">'+escape(lesson.model.title)+'</h2>'+content+assumptions(lesson)+live+'</section>';
export function predictorMarkup(lesson) {
  return frame(lesson,`<p class="performance-prerequisites">Cold one-bit state: N. Cold two-bit state: 0; 0/1 predict N, 2/3 predict T. The outcome updates the state after prediction.</p>
  <label class="performance-input">Outcome string (T/N, max 24)<input id="prediction-outcomes" maxlength="24" value="${escape(lesson.model.worked.outcomes)}" spellcheck="false" autocomplete="off" aria-describedby="prediction-error"></label>
  <p id="prediction-error" role="status"></p><p id="prediction-task" class="performance-next">Predict the model's next outcome, then step.</p>
  <div class="performance-controls">${choices("prediction-bits","Predictor",[[1,"One bit"],[2,"Two bit"]])}${actions}</div>
  ${fields([["Step","prediction-step","0"],["Before","prediction-before","—"],["Prediction","prediction-guessed","—"],["Actual","prediction-actual","—"],["Outcome","prediction-hit","—"],["Next state","prediction-state","0"],["Misses","prediction-misses","0"],["Accuracy","prediction-accuracy","—"]])}
  <details><summary>Prediction history</summary><pre id="prediction-history">No outcomes.</pre></details>`);
}
const localityStreams = [["0,8,16,24,0","0,8,16,24,0"],["0,16,32,48","0,16,32,48"],["8,0,8,0","8,0,8,0"],["15,16,17,15","15,16,17,15"]];
export function localityMarkup(lesson) {
  return frame(lesson,`<p class="performance-prerequisites">Initially empty, unlimited lines; block start = floor(address/line) × line. Each offset represents one byte, not a physical address.</p>
  <p class="performance-next">Next address: <strong id="locality-next">0</strong>. Predict its block and hit/miss.</p>
  <div class="performance-controls">${choices("locality-line","Line bytes",[[16,"16"],[8,"8"],[32,"32"]])}${choices("locality-stream","Stream",localityStreams)}${actions}</div>
  ${fields([["Last access","locality-address","—"],["Block start","locality-start","—"],["Outcome","locality-hit","—"],["Step","locality-step","0"],["Hits","locality-hits","0"],["Misses","locality-misses","0"]])}
  <div id="locality-strip" class="performance-stage-grid locality-strip" aria-label="Current line byte ranges"><p>No access yet.</p></div>
  <details><summary>Line history</summary><pre id="locality-history">No accesses.</pre></details>`);
}
const writeStreams = ["W0,W8,R64,R0","W0,W8","R0,W0,R64","R0,R64"].map(s=>[s,s]);
const writePolicies = [["wb-wa","WB/WA"],["wt-wa","WT/WA"],["wt-nwa","WT/NWA"]];
export function writePolicyMarkup(lesson) {
  return frame(lesson,`<p class="performance-prerequisites">16-byte lines, four direct sets, aligned 8-byte accesses. WB = write-back; WT = write-through; WA = write-allocate; NWA = no-write-allocate. Count memory write transactions, not bytes. No final flush.</p>
  <p class="performance-next">Next access: <strong id="write-next">W0</strong>. Predict a fill or write.</p>
  <div class="performance-controls">${choices("write-policy","Policy",writePolicies)}${choices("write-stream","Stream",writeStreams)}${actions}</div>
  ${fields([["Last access","write-access","—"],["Outcome","write-hit","—"],["Set","write-set","—"],["Step","write-step","0"],["Resident","write-resident","—",true],["Eviction","write-eviction","None",true],["Fills","write-fills","0"],["Writes","write-writes","0"]])}
  <details><summary>Access history</summary><pre id="write-history">No accesses.</pre></details>`);
}
export function purePerformanceMarkup(lesson) {
  switch(lesson.model.type){
    case "branch-prediction":return predictorMarkup(lesson);
    case "line-locality":return localityMarkup(lesson);
    case "cache-mapping":return cacheMarkup(lesson);
    case "write-policies":return writePolicyMarkup(lesson);
    default:throw new RangeError("Not a pure Chapter VII model");
  }
}
