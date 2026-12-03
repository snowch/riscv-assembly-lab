// Copyright © 2026 Christopher Snow
import {escape} from "./html.js";
import {counterModel,modelOrders,signedWord} from "./shared-counter-model.js";

const actionLabel=event=>"H"+event[1]+" "+(event[0]==="R"?"read":"write");
const reading=value=>value===null?"—":signedWord(value);
export function sharedCounterMarkup(lesson){
 const initialValues=lesson.cases.map(row=>row[0]);
 return `<details class="explanation shared-counter-model" id="shared-counter-model">
 <summary>${escape(lesson.model.title)}</summary>
 <section class="shared-counter-body" aria-labelledby="shared-counter-heading">
 <h2 id="shared-counter-heading">Conceptual: choose the event order</h2>
 <p>Each hart reads once, adds 1 to its own old value, then writes once. Both share the model counter. This model does not execute CPU instructions or edit source.</p>
 <div class="shared-counter-controls">
 <label>Initial <select id="shared-counter-initial">${initialValues.map(n=>`<option>${escape(n)}</option>`).join("")}</select></label>
 <button type="button" id="shared-counter-back" disabled>Back</button><button type="button" id="shared-counter-reset">Reset</button>
 </div>
 <div class="shared-counter-actions" role="group" aria-label="Choose model events">
 ${["R0","R1","W0","W1"].map(event=>`<button type="button" data-counter-event="${event}"${event[0]==="W"?" disabled":""}>${actionLabel(event)}</button>`).join("")}
 </div>
 <p id="shared-counter-status" role="status"><strong>Model counter: </strong><span id="shared-counter-value">0</span> <span id="shared-counter-event-status">Choose a read.</span></p>
 <table class="ordering-table shared-counter-table">
 <caption>Model hart values</caption><thead><tr><th scope="col">Hart</th><th scope="col">Read old</th><th scope="col">Will write / wrote</th></tr></thead>
 <tbody id="shared-counter-harts"></tbody></table>
 <p class="shared-counter-trace">Chosen order: <span id="shared-counter-order">—</span></p>
 <details class="explanation"><summary>Compare completed model orders</summary>
 <table class="ordering-table shared-counter-comparison"><caption>Expected model counter for selected initial</caption><thead><tr><th scope="col">Order</th><th scope="col">Final</th></tr></thead><tbody id="shared-counter-comparison"></tbody></table>
 <p>Two serial orders preserve both increments. If both read before either writes, only one increment survives. Fences can order accesses, not make a read/add/write indivisible. The signed decimal reading wraps modulo 2<sup>64</sup>.</p>
 </details>
 </section></details>`;
}
export function mountSharedCounter(root){
 const get=id=>root.querySelector("#"+id),initial=get("shared-counter-initial"),back=get("shared-counter-back"),reset=get("shared-counter-reset"),buttons=[...root.querySelectorAll("[data-counter-event]")];
 let events=[];
 const render=()=>{
  const model=counterModel(initial.value,events);
  for(const b of buttons)b.disabled=!model.available.includes(b.dataset.counterEvent);
  back.disabled=!events.length;
  get("shared-counter-value").textContent=signedWord(model.counter);
  const last=events.at(-1),h=last?model.harts[Number(last[1])]:null;
  get("shared-counter-event-status").textContent=last
   ?actionLabel(last)+" "+reading(last[0]==="R"?h.read:h.written)+". "+(model.complete?"Both finished.":"")
   :"Choose a read.";
  get("shared-counter-harts").innerHTML=model.harts.map((h,i)=>`<tr><th scope="row">H${i}</th><td>${reading(h.read)}</td><td>${h.written!==null?reading(h.written)+" (wrote)":h.read!==null?signedWord(h.read+1n)+" (pending)":"—"}</td></tr>`).join("");
  get("shared-counter-order").textContent=events.map(actionLabel).join(" → ")||"—";
  get("shared-counter-comparison").innerHTML=modelOrders.map(order=>`<tr><td>${order.map(actionLabel).join(" → ")}</td><td>${signedWord(counterModel(initial.value,order).counter)}</td></tr>`).join("");
 };
 for(const b of buttons)b.addEventListener("click",()=>{if(!b.disabled){events.push(b.dataset.counterEvent);render();}});
 back.addEventListener("click",()=>{events.pop();render();});
 const restart=()=>{events=[];render();};
 reset.addEventListener("click",restart);initial.addEventListener("change",restart);
 render();
}
