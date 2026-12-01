// Copyright © 2026 Christopher Snow
import {datapathMarkup} from "./datapath-markup.js";
import {datapathStages} from "../site/course/datapath-observation.js";

export function fetchModelMarkup(datapath=false,multicycle=false){
 const stages=multicycle
   ? `<ol class="fetch-stages datapath-stages" aria-label="Conceptual model periods">${Array.from({length:5},(_,i)=>`<li><button type="button" data-fetch-stage>${i+1}</button></li>`).join("")}</ol>`
   : datapath
   ? `<ol class="fetch-stages datapath-stages" aria-label="Three conceptual datapath stages">${datapathStages.map((stage,index)=>`<li><button type="button" data-fetch-stage>${index+1}. ${stage}</button></li>`).join("")}</ol>`
   : `<ol class="fetch-stages" aria-label="Four conceptual stages"><li data-fetch-stage>Fetch</li><li data-fetch-stage>Decode</li><li data-fetch-stage>Execute</li><li data-fetch-stage>Commit / next PC</li></ol>`;
 const cycleDetail=multicycle?`<p id="cycle-note"></p><dl class="cycle-latches">${[["ir","IR"],["a","Operand A"],["b","Operand B"],["immediate","Signed immediate"],["aluResult","ALU-result latch"],["memoryData","Memory-data latch"]].map(([key,label])=>`<dt>${label}</dt><dd data-cycle-latch="${key}"></dd>`).join("")}</dl><p id="cycle-commit"></p>`:"";
 const timing=multicycle?`<details class="model-timing"><summary>Compare illustrative model periods</summary><p>Only one ADD, LD and branch: 3 single-cycle periods versus 12 multi-cycle periods. Startup, assignment and exit are excluded.</p><label>Single-cycle period (ns) <input id="single-period" type="number" min="0.1" step="any" value="10"></label><label>Multi-cycle period (ns) <input id="multi-period" type="number" min="0.1" step="any" value="3"></label><p id="model-time" role="status"></p></details>`:"";
 return `<section id="number-observation" class="number-observation fetch-observation${datapath?" datapath-observation":""}${multicycle?" multicycle-observation":""}" aria-labelledby="fetch-heading" tabindex="-1">
 <h2 id="fetch-heading">${multicycle?"Model clock period — not actual emulator timing":datapath?"Conceptual single-cycle datapath":"Conceptual instruction stages"}</h2><p id="fetch-status" role="status">Start debugging to observe the current linked instruction.</p>
 <div id="fetch-live" hidden><p id="fetch-current"></p><p id="fetch-operands"></p>
 <div id="fetch-model" hidden><p>Model navigation does not execute the program or measure hardware cycles.</p>
 ${stages}
 <div class="fetch-stage-detail" aria-live="polite" aria-atomic="true"><p id="fetch-stage-count"></p><h4 id="fetch-stage-title"></h4><p id="fetch-stage-content"></p>${cycleDetail}</div>
 <div class="fetch-model-actions" role="group" aria-label="Conceptual stage navigation"><button type="button" id="fetch-prev">Previous ${multicycle?"period":"stage"}</button><button type="button" id="fetch-next">Next ${multicycle?"period":"stage"}</button><button type="button" id="fetch-reset">Reset model</button></div><a href="#step" id="fetch-return-step" hidden>Return to Step instruction</a>${datapath?datapathMarkup():""}${timing}</div>
 <p id="fetch-unavailable"></p><details><summary>Actual register readings at this pause</summary><p class="fetch-last" id="fetch-last"></p><p id="fetch-registers"></p></details>
 </div></section>`;
}
