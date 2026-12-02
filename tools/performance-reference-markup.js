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
  return `<section class="performance-model" aria-labelledby="performance-heading"><h2 id="performance-heading">${escape(lesson.model.title)}</h2><p><span id="cache-next-label">Next address: </span><strong id="cache-next-address">0</strong><span id="cache-prediction-copy">. Predict its set, tag and outcome; press Next to check.</span></p>
  <div class="performance-controls"><label>Cache <select id="cache-config"><option value="direct">Direct · 4×1</option><option value="two-way">Two-way · 2×2</option></select></label><label>Address stream <select id="cache-stream"><option value="worked">Worked</option><option value="fresh">Fresh</option></select></label>${actions}</div>
  ${fields([["Address","cache-address","—"],["Block","cache-block","—"],["Set","cache-set","—"],["Tag","cache-tag","—"],["Outcome","cache-outcome","—"],["Resident tags LRU → MRU","cache-residents","[]",3],["Evicted block / tag","cache-eviction","None",true],["Hits","cache-hits","0"],["Misses","cache-misses","0"],["Access","cache-step","0"]])}
  <p class="performance-stream">Same stream in both caches: <code id="cache-address-stream">0, 64, 0, 64, 32, 0, 64</code></p>
  <details><summary>All sets and access history</summary><pre id="cache-all-sets"></pre><pre id="cache-history">No accesses.</pre></details>
  <details><summary>Mapping assumptions</summary><ul>${lesson.model.assumptions.map(a=>`<li>${escape(a)}</li>`).join("")}</ul></details>${live}</section>`;
}
