// Copyright © 2026 Christopher Snow
import {datapathMarkup} from "./datapath-markup.js";
import {datapathStages} from "../site/course/datapath-observation.js";

export function fetchModelMarkup(datapath=false){
 const stages=datapath
   ? `<ol class="fetch-stages datapath-stages" aria-label="Three conceptual datapath stages">${datapathStages.map((stage,index)=>`<li><button type="button" data-fetch-stage>${index+1}. ${stage}</button></li>`).join("")}</ol>`
   : `<ol class="fetch-stages" aria-label="Four conceptual stages"><li data-fetch-stage>Fetch</li><li data-fetch-stage>Decode</li><li data-fetch-stage>Execute</li><li data-fetch-stage>Commit / next PC</li></ol>`;
 return `<section id="number-observation" class="number-observation fetch-observation${datapath?" datapath-observation":""}" aria-labelledby="fetch-heading" tabindex="-1">
 <h2 id="fetch-heading">${datapath?"Conceptual single-cycle datapath":"Conceptual instruction stages"}</h2><p id="fetch-status" role="status">Start debugging to observe the current linked instruction.</p>
 <div id="fetch-live" hidden><p id="fetch-current"></p><p id="fetch-operands"></p>
 <div id="fetch-model" hidden><p>Model navigation does not execute the program or measure hardware cycles.</p>
 ${stages}
 <div class="fetch-stage-detail" aria-live="polite" aria-atomic="true"><p id="fetch-stage-count"></p><h4 id="fetch-stage-title"></h4><p id="fetch-stage-content"></p></div>
 <div class="fetch-model-actions" role="group" aria-label="Conceptual stage navigation"><button type="button" id="fetch-prev">Previous stage</button><button type="button" id="fetch-next">Next stage</button><button type="button" id="fetch-reset">Reset model</button></div><a href="#step" id="fetch-return-step" hidden>Return to Step instruction</a>${datapath?datapathMarkup():""}</div>
 <p id="fetch-unavailable"></p><details><summary>Actual register readings at this pause</summary><p class="fetch-last" id="fetch-last"></p><p id="fetch-registers"></p></details>
 </div></section>`;
}
