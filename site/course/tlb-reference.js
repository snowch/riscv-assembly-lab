// Copyright © 2026 Christopher Snow
// Fixed, authored positive examples for the accepted pure teaching timeline.
import {escape} from "./html.js";
const hex=n=>"0x"+BigInt(n).toString(16);
const key=(vpn,asid)=>[BigInt(vpn),asid];
const matches=(entry,[vpn,asid])=>entry.vpn===vpn&&entry.asid===asid;
export function tlbScenarios(config){
 const [a,b,c]=config.mappings;
 const read=m=>({type:"read",va:hex(BigInt(m.vpn)<<12n),asid:m.asid});
 const A=read(a),B=read(b),C=read(c);
 return [
  {title:"Worked example",actions:config.actions},
  {title:"ASID-only selection",actions:[A,B,{type:"flush",asid:a.asid},B,A]},
  {title:"VPN-only: same page",actions:[A,B,{type:"flush",vpn:a.vpn},B,A]},
  {title:"VPN-only: other page",actions:[A,C,{type:"flush",vpn:a.vpn},C,A]},
  {title:"VPN and ASID selection",actions:[A,B,{type:"flush",vpn:a.vpn,asid:a.asid},B,A]},
  {title:"Global model selection",actions:[A,C,{type:"flush"},C,A]},
  {title:"LRU replacement",actions:[A,B,A,C,B]},
 ];
}
export function tlbActionLabel(action){
 if(!action)return "Example complete.";
 if(action.type==="read")return "Access VA "+hex(action.va)+" (ASID "+action.asid+")";
 if(action.type==="edit")return "Change model PPN to "+hex(action.ppn)+" (ASID "+action.asid+")";
 if(action.type==="flush"){
  const selectors=[...(action.vpn===undefined?[]:["VPN "+hex(action.vpn)]),...(action.asid===undefined?[]:["ASID "+action.asid])];
  return "Invalidate model: "+(selectors.join(", ")||"all entries");
 }
 throw new RangeError("Unknown example action");
}
export function tlbMarkup(lesson){
 return `<section id="tlb-model" class="tlb-model" aria-labelledby="tlb-model-heading">
 <h2 id="tlb-model-heading">Conceptual model — 2 entries</h2>
 <label class="tlb-example">Example <select id="tlb-example">${tlbScenarios(lesson.model).map((s,i)=>`<option value="${i}">${escape(s.title)}</option>`).join("")}</select></label>
 <p id="tlb-next-action" class="tlb-next" aria-live="polite"></p>
 <div class="tlb-actions"><button type="button" id="tlb-next" class="primary">Next action</button><button type="button" id="tlb-back" disabled>Back</button><button type="button" id="tlb-reset">Reset</button></div>
 <div id="tlb-result" role="status" aria-live="polite">
 <p id="tlb-current">Empty model cache.</p>
 <p class="tlb-mapping" id="tlb-current-mapping" hidden></p>
 <p class="tlb-counts"><span id="tlb-hits">Hits: 0</span> · <span id="tlb-misses">Misses: 0</span></p>
 </div>
 <table class="tlb-table"><caption>Model cache · oldest → newest</caption><thead><tr><th scope="col">Slot</th><th scope="col">ASID</th><th scope="col">VPN</th><th scope="col">PPN</th></tr></thead><tbody id="tlb-cache"></tbody></table>
 <details class="explanation"><summary>Current model mappings</summary>
 <table class="tlb-table"><caption>Illustrative page table (4 KiB pages)</caption><thead><tr><th scope="col">ASID</th><th scope="col">VPN</th><th scope="col">PPN</th></tr></thead><tbody id="tlb-mappings"></tbody></table>
 </details>
 </section>`;
}
export function mountTlbReference(root,createTlbTimeline,config){
 const get=id=>root.querySelector("#"+id),set=(id,value)=>{get(id).textContent=value;};
 const choice=get("tlb-example"),next=get("tlb-next"),back=get("tlb-back"),reset=get("tlb-reset");
 const scenarios=tlbScenarios(config);
 let current=scenarios[0],timeline=createTlbTimeline(config.mappings,current.actions);
 const render=state=>{
  const last=current.actions[state.cursor-1],upcoming=current.actions[state.cursor],access=state.lastAccess;
  next.disabled=!upcoming;back.disabled=state.cursor===0;
  set("tlb-next-action",upcoming?("Next ("+(state.cursor+1)+"/"+current.actions.length+"): "+tlbActionLabel(upcoming)):"Example complete. Back or Reset to compare.");
  set("tlb-current",access
   ?`${access.outcome==="hit"?"Hit":"Miss"} · ASID ${access.asid}: VA ${hex(access.va)} → PA ${hex(access.pa)}`
   :last?tlbActionLabel(last)+". No access.":"Empty model cache.");
  const selected=access?key(access.vpn,access.asid):last?.type==="edit"?key(last.vpn,last.asid):null;
  const mapping=selected?state.mappings.find(m=>matches(m,selected)):null;
  get("tlb-current-mapping").hidden=!mapping;
  set("tlb-current-mapping",mapping?"Model table PPN: "+hex(mapping.ppn):"");
  set("tlb-hits","Hits: "+state.hits);set("tlb-misses","Misses: "+state.misses);
  get("tlb-cache").innerHTML=Array.from({length:2},(_,i)=>{
   const e=state.cache[i];
   return `<tr><th scope="row">${i+1}</th><td>${e?.asid??"—"}</td><td>${e?hex(e.vpn):"—"}</td><td>${e?hex(e.ppn):"—"}</td></tr>`;
  }).join("");
  get("tlb-mappings").innerHTML=state.mappings.map(e=>`<tr><td>${e.asid}</td><td>${hex(e.vpn)}</td><td>${hex(e.ppn)}</td></tr>`).join("");
 };
 choice.addEventListener("change",()=>{
  current=scenarios[Number(choice.value)];timeline=createTlbTimeline(config.mappings,current.actions);render(timeline.snapshot());
 });
 next.addEventListener("click",()=>render(timeline.step()));back.addEventListener("click",()=>render(timeline.back()));reset.addEventListener("click",()=>render(timeline.reset()));
 render(timeline.snapshot());
}
