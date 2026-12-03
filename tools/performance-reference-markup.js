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
  <p id="pipeline-model-source">Independent model sequence I1…In; model choices do not edit or execute the program above.</p>
  <details><summary>Model totals and assumptions</summary><p>Last writeback cycle: <strong id="pipeline-total">7</strong> · Serial assumed cycles: <strong id="pipeline-serial">15</strong>.</p><ul>${lesson.model.assumptions.map(a=>`<li>${escape(a)}</li>`).join("")}</ul></details>${live}</section>`;
}
export function cacheMarkup(lesson) {
  return `<section class="performance-model" aria-labelledby="performance-heading"><h2 id="performance-heading">${escape(lesson.model.title)}</h2><p id="cache-prerequisites" class="performance-prerequisites">16-byte blocks, four total cache lines; direct: four sets, one line each; two-way: two sets, two lines each. Block = floor(address/16), set = block mod sets, tag = floor(block/sets).</p><p class="performance-next"><span id="cache-next-label">Next address: </span><strong id="cache-next-address">0</strong><span id="cache-prediction-copy">. Predict set/tag and hit/miss.</span></p>
  <div class="performance-controls"><label>Cache <select id="cache-config"><option value="direct">Direct · 4×1</option><option value="two-way">Two-way · 2×2</option></select></label><label>Address stream <select id="cache-stream"><option value="worked">Worked</option><option value="fresh">Fresh</option><option value="four">Four lines twice</option><option value="alternating">Alternating 0/64</option></select></label>${actions}</div>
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
  return frame(lesson,`<p id="write-prerequisites" class="performance-prerequisites">${escape(lesson.model.prerequisites)} 16-byte lines · four direct sets · aligned 8-byte accesses; count transactions, not bytes; no final flush.</p>
  <p class="performance-next">Next access: <strong id="write-next">W0</strong>. Predict a fill or write.</p>
  <div class="performance-controls">${choices("write-policy","Policy",writePolicies)}${choices("write-stream","Stream",writeStreams)}${actions}</div>
  ${fields([["Last access","write-access","—"],["Outcome","write-hit","—"],["Fills","write-fills","0"],["Writes","write-writes","0"],["Resident","write-resident","—",true],["Eviction","write-eviction","None",true],["Set","write-set","—"],["Step","write-step","0"]])}
  <details><summary>Policy definitions and access history</summary><p>WB = write-back; WT = write-through; WA = write-allocate; NWA = no-write-allocate.</p><pre id="write-history">No accesses.</pre></details>`);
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

export function traceCaptureMarkup(lesson) {
 const pipeline=lesson.model.type==="pipeline";
 return `<section class="performance-model performance-trace" id="performance-trace" aria-labelledby="performance-trace-heading">
 <h2 id="performance-trace-heading">Actual execution trace</h2>
 <p>${pipeline?"Run to result observes the checkpoint, not every retired instruction. For a four-instruction trace, start stepping at entry and step through to inspect_result.":"Start debugging at "+escape(lesson.performanceTrace.start)+", then Step instruction until inspect_result. Only consecutive real pauses count. Skip setup explicitly; Continue does not capture skipped instructions."}</p>
 <p id="performance-trace-status" role="status">No current trace.</p>
 <p>Captured body steps: <strong id="performance-trace-count">0</strong></p>
 <p id="performance-trace-identity">No current capture.</p>
 <details><summary>Current source and linked instruction identity</summary><p id="performance-trace-source-hash">—</p><p id="performance-trace-build-hash">—</p></details>
 <button type="button" id="performance-use-trace" disabled>Use captured trace</button>
 <details><summary>Captured actual PC and instruction rows</summary><ol id="performance-trace-rows"></ol></details></section>`;
}

export function tracePerformanceMarkup(lesson){
 const controls=body=>`<div class="performance-controls">${body}${actions}</div>`;
 const status='<p id="performance-model-source" role="status">Use a complete current actual trace, or choose a separately labelled conceptual example where available.</p>';
 const F=entries=>fields(entries);
 const numberInput=(id,label,value,step="1")=>`<label>${label}<input id="${id}" type="number" step="${step}" value="${value}" inputmode="decimal"></label>`;
 let contents;
 switch(lesson.model.type){
 case "clock":
  contents=`<p id="clock-prerequisites" class="performance-prerequisites">${escape(lesson.model.prerequisites)} Vary one assumed input, not the CPU.</p>${status}
   ${controls(numberInput("clock-count","Count",4)+numberInput("clock-cpi","Assumed CPI",2,"0.5")+numberInput("clock-ghz","Assumed GHz",1,"0.5"))}
   ${F([["Cycles","clock-cycles","—"],["ns","clock-ns","—"],["IPC","clock-ipc","—"],["Ginst/s","clock-gips","—"]])}
   <p id="clock-task" class="performance-next">Predict modeled time, then Next.</p>`;
  break;
 case "raw-pipeline":
  contents=`<p>Predict which dependency waits. Model ID reads on the same cycle as WB; forwarding can supply ALU results after EX and load data after MEM.</p>${status}
   ${controls(choices("hazard-sequence","Sequence",[["captured","Captured load chain"],["independent","Independent pair"],["alu","ALU→ALU"],["ld","LD→ADD"],["three","Three dependent ALUs"]])+choices("hazard-forwarding","Forwarding",[[1,"On"],[0,"Off"]]))}
   <p class="performance-state">Cycle <strong id="hazard-cycle">0</strong> · Completed <strong id="hazard-completed">0</strong></p>
   <div class="performance-stage-grid" aria-label="Current conceptual pipeline stages">${["IF","ID","EX","MEM","WB"].map(stage=>`<div class="performance-stage"><strong>${stage}</strong><span id="hazard-${stage.toLowerCase()}">—</span></div>`).join("")}</div>
   <p id="hazard-dependency" class="performance-next">—</p>${F([["Total cycles","hazard-total","—"],["Stalls","hazard-stalls","—"]])}
   <details><summary>Model hold and stage schedule</summary><pre id="hazard-history"></pre></details>`;
  break;
 case "control-penalty":
  contents=`<p>Static prediction resolves in EX. Two younger wrong-path slots are flushed per miss in this model; no actual wrong-path architectural state.</p>${status}
   ${controls(choices("control-prediction","Predict", [["N","Not taken"],["T","Taken"]]))}
   ${F([["Branch","control-step","0"],["Prediction","control-guessed","—"],["Actual","control-actual","—"],["Outcome","control-outcome","—"],["Misses","control-misses","0"],["Penalty","control-penalty","0"],["Body instructions","control-count","—",true]])}
   <div class="performance-stage-grid control-stage-grid" aria-label="Conceptual branch slots (not actual CPU state)"><div class="performance-stage"><strong>IF slot</strong><span id="control-if">—</span></div><div class="performance-stage"><strong>ID slot</strong><span id="control-id">—</span></div><div class="performance-stage"><strong>EX branch</strong><span id="control-ex">—</span></div></div>
   <p id="control-flush" class="performance-next">—</p>`;
  break;
 case "trace-cache":
  contents=`<p>Normalize observed byte addresses by subtracting the linked array base. Cold direct cache: four sets. These offsets are not actual physical tags.</p>${status}
   ${controls(choices("stride-line","Line bytes",[[16,"16"],[32,"32"]]))}
   ${F([["Access","stride-step","0"],["Offset","stride-offset","—"],["Block","stride-block","—"],["Set","stride-set","—"],["Outcome","stride-hit","—"],["Hits","stride-hits","0"],["Misses","stride-misses","0"]])}
   <p id="stride-offsets" class="performance-next">No captured offsets supplied.</p>`;
  break;
 case "issue-renaming":
  contents=`<p>Separate teaching sequence: MUL, independent ADD, ADD depending on MUL, ADD depending on ADD. Operands are ready after completion. Single issue, no retirement estimate.</p>${status}
   ${controls(choices("issue-mode","Sequence",[["in","In-order"],["ooo","Oldest-ready OoO"],["independent","Four independent ADDs"]])+choices("issue-latency","MUL latency",[[3,"3"],[4,"4"],[2,"2"]])+choices("issue-width","Independent width",[[1,"1"],[2,"2"]]))}
   ${F([["Cycle","issue-cycle","0"],["Issue","issue-current","—"],["Complete","issue-completed","—"],["Last complete cycle","issue-total","—"]])}
   <details><summary>Model issue / completion by instruction</summary><pre id="issue-history"></pre></details>
   <details><summary>Register rename mini-model (abstract labels)</summary><p>Read old t0 for I0. I1 writes a new t0. Choose a new physical name for that write; RAW remains an operand dependency, WAR/WAW name conflicts can be removed.</p><button id="rename-next" type="button">Apply conceptual rename</button><p id="rename-reading" role="status">No observed physical register state.</p></details>`;
  break;
 case "integrated-estimate":
  contents=`<p>Predict before applying. These costs are intentionally additive: ideal base, RAW stalls, static not-taken penalty and fully serialized cache misses (five per miss), not measured hardware time.</p>${status}
   ${controls(choices("estimate-forwarding","Forwarding",[[1,"On"],[0,"Off"]])+choices("estimate-line","Line bytes",[[16,"16"],[8,"8"]]))}
   ${F([["Base","estimate-base","—"],["RAW","estimate-raw","—"],["Branch","estimate-branch","—"],["Cache","estimate-cache","—"],["Misses","estimate-misses","—"],["Total cycles","estimate-total","—",true]])}
   <p id="estimate-stage" class="performance-next">No trace supplied.</p>`;
  break;
 default:throw new RangeError("Not an executable trace model");
 }
 return frame(lesson,contents);
}
