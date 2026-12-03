// Copyright © 2026 Christopher Snow
import {escape} from "./html.js";
import {positiveWalk} from "./sv39-positive-model.js";
const nextLabels=["Decode the address fields","Read level 2 model entry","Read level 1 model entry","Read the level 0 model leaf","Example complete — Back or Reset."];
export function positiveWalkMarkup(config){
 return `<section id="sv39-model" class="tlb-model sv39-model" aria-labelledby="sv39-heading">
 <h2 id="sv39-heading">Conceptual 4 KiB walk</h2>
 <label class="tlb-example">Address <select id="sv39-example">${["Worked","Page start","Page end"].map((label,i)=>`<option value="${i}">${label}: ${escape(positiveWalk(config,i).va)}</option>`).join("")}</select></label>
 <p class="tlb-next" id="sv39-next-label"></p>
 <div class="tlb-actions"><button id="sv39-next" type="button" class="primary">Next</button><button id="sv39-back" type="button" disabled>Back</button><button id="sv39-reset" type="button">Reset</button></div>
 <div id="sv39-result" role="status">
 <dl class="sv39-fields">${["VPN2","VPN1","VPN0","Offset"].map((label,i)=>`<div><dt>${label}</dt><dd id="sv39-field-${i}">—</dd></div>`).join("")}</dl>
 <p id="sv39-status"></p>
 </div>
 <table class="tlb-table sv39-table"><caption>Model entries · root PPN ${escape(config.rootPpn)}</caption><thead><tr><th scope="col">Level</th><th scope="col">Entry address</th><th scope="col">PPN</th><th scope="col">Type</th></tr></thead><tbody id="sv39-levels"></tbody></table>
 <details class="explanation"><summary>Check your own arithmetic</summary><p>Choose one of the three fixed addresses. Before revealing its fields, predict the three indices, offset, and model physical address. Your guesses never change the model.</p>
 <form id="sv39-prediction"><div class="sv39-prediction-fields">${["VPN2 (decimal)","VPN1 (decimal)","VPN0 (decimal)","Offset (hex)","PA (hex)"].map((label,i)=>`<label>${label}<input id="sv39-guess-${i}" autocomplete="off" maxlength="18"></label>`).join("")}</div><button type="submit">Check prediction</button><p id="sv39-prediction-result" role="status"></p></form></details>
 </section>`;
}
export function mountPositiveWalk(root,config){
 const get=id=>root.querySelector("#"+id),set=(id,value)=>{get(id).textContent=value;};
 const choice=get("sv39-example"),next=get("sv39-next"),back=get("sv39-back"),reset=get("sv39-reset"),prediction=get("sv39-prediction");
 let step=0;
 const example=()=>positiveWalk(config,Number(choice.value),step);
 const render=()=>{
  const m=example();
  next.disabled=step===4;back.disabled=step===0;
  set("sv39-next-label",nextLabels[step]);
  [...m.vpn,m.offset].forEach((field,i)=>set("sv39-field-"+i,step?field:"—"));
  const active=m.levels[step-2];
  set("sv39-status",step===0?"Start at root PPN "+m.root+".":step===1?"Offset "+m.offset+" = "+m.offsetDecimal+" bytes.":step===4?"Model PA "+m.pa+" · 4 KiB leaf.":"Level "+active.level+": next table PPN "+active.ppn+".");
  get("sv39-levels").innerHTML=m.levels.map((row,i)=>{
   const shown=step>=i+2;
   return `<tr${step===i+2?' data-current="true"':""}><th scope="row">${row.level}</th><td>${shown?row.entry:"—"}</td><td>${shown?row.ppn:"—"}</td><td>${shown?(row.leaf?"Leaf":"Table (V)"):"—"}</td></tr>`;
  }).join("");
 };
 const restart=()=>{step=0;prediction.reset();set("sv39-prediction-result","");render();};
 next.addEventListener("click",()=>{if(step<4)step++;render();});back.addEventListener("click",()=>{if(step>0)step--;render();});
 reset.addEventListener("click",restart);choice.addEventListener("change",restart);
 prediction.addEventListener("submit",event=>{
  event.preventDefault();const m=example(),expected=[...m.vpn.map(BigInt),BigInt(m.offset),BigInt(m.pa)];
  const guesses=expected.map((_,i)=>{
   const value=get("sv39-guess-"+i).value.trim();
   if(i<3)return /^\d{1,3}$/.test(value)?BigInt(value):null;
   return /^(?:0x)?[0-9a-f]{1,16}$/i.test(value)?BigInt("0x"+value.replace(/^0x/i,"")):null;
  });
  const correct=guesses.filter((value,i)=>value===expected[i]).length;
  set("sv39-prediction-result",correct===5?"All five fields match the fixed model.":correct+" of 5 fields match; compare with the model.");
 });
 render();
}
