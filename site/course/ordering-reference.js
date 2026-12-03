// Copyright © 2026 Christopher Snow
import { escape } from "./html.js";
import { initialMessage, messageObservations, coherentWrites, coherenceView } from "./ordering-model.js";

const actions = '<div class="ordering-actions"><button id="ordering-back" type="button" disabled>Back</button><button id="ordering-reset" type="button">Reset</button></div>';
const status = '<p id="ordering-status" role="status" aria-live="polite"></p>';
const messageMarkup=lesson=>`<section id="ordering-model" class="performance-model ordering-model" aria-labelledby="ordering-title">
<h2 id="ordering-title">Predict H1 observations</h2>
<p>Initial: <code>data=0, flag=0</code>.</p>
<div class="ordering-inputs">
<label>Data to write <select id="message-data">${[initialMessage.data,...lesson.model.fresh].map(v=>`<option>${escape(v)}</option>`).join("")}</select></label>
<label>Store order <select id="message-order"><option value="data">Data → flag</option><option value="flag">Flag → data</option></select></label>
</div>
<div class="ordering-checks">
<label><input id="producer-fence" type="checkbox"> H0 fence rw,w</label>
<label><input id="consumer-fence" type="checkbox"> H1 fence r,rw</label>
</div>
${status}
<table class="ordering-table"><caption>H1 model observations</caption><thead><tr><th scope="col">Flag</th><th scope="col">Data</th><th scope="col">Possible?</th></tr></thead><tbody id="message-outcomes"></tbody></table>
${actions}
<details class="explanation"><summary>Program order and reads-from</summary>
<dl class="ordering-relations"><dt>H0 program order</dt><dd id="message-writer"></dd><dt>H1 program order</dt><dd id="message-reader"></dd></dl>
<table class="ordering-table"><caption>Reads-from relation (source of each observation)</caption><thead><tr><th scope="col">H1 flag/data</th><th scope="col">Writes read</th></tr></thead><tbody id="message-relations"></tbody></table>
<p>Producer fence is between the two stores. Consumer fence is after reading flag=1, before data. Reversing the stores is not repaired by fencing between them. This simplified model is not a complete RVWMO enumerator or a promise about QEMU.</p></details>
</section>`;
const coherenceMarkup=()=>`<section id="ordering-model" class="performance-model ordering-model" aria-labelledby="ordering-title">
<h2 id="ordering-title">Choose observer reads</h2>
<table class="ordering-table ordering-writes"><caption>Writes in per-address order</caption><tbody><tr><th scope="row">X</th><td>Initial 0 → H0: 1 → H0: 2</td></tr><tr><th scope="row">Y</th><td>Initial 0 → H1: 1</td></tr></tbody></table>
<div class="ordering-observer-row"><label class="ordering-observer">Observer <select id="coherence-observer"><option value="0">A</option><option value="1">B</option></select></label>${actions}</div>
<div role="group" aria-label="Choose a read of X" class="ordering-reads">${coherentWrites.X.map(value=>`<button type="button" data-address="X" data-value="${value}">Read X=${value}</button>`).join("")}</div>
<div role="group" aria-label="Choose a read of Y" class="ordering-reads">${coherentWrites.Y.map(value=>`<button type="button" data-address="Y" data-value="${value}">Read Y=${value}</button>`).join("")}</div>
${status}
<table class="ordering-table"><caption>Observer reads (latest two per address)</caption><thead><tr><th scope="col">Observer</th><th scope="col">X reads</th><th scope="col">Y reads</th></tr></thead><tbody id="coherence-views"></tbody></table>
<details class="explanation"><summary>Read timeline</summary><ol id="coherence-timeline" aria-label="Model read attempts in chosen order"></ol><p>The writes are fixed. No new write means an observer cannot read X=2 and then X=1. Separate observers can see X and Y in different orders; this model makes no claim about actual hardware snooping or MESI.</p></details>
</section>`;
export function orderingMarkup(lesson){
  if(lesson.id==="rvwmo-message-passing")return messageMarkup(lesson);
  if(lesson.id==="coherence-consistency")return coherenceMarkup();
  throw new RangeError("Unknown ordering lesson");
}
const observerName=index=>index===0?"A":"B";
export function mountOrderingModel(root){
  const get=id=>root.querySelector("#"+id),set=(id,value)=>{get(id).textContent=value;};
  const back=get("ordering-back"),reset=get("ordering-reset");
  if(get("message-data")){
    const data=get("message-data"),order=get("message-order"),producer=get("producer-fence"),consumer=get("consumer-fence");
    let history=[initialMessage];
    const render=()=>{
      const current=history.at(-1),model=messageObservations(current);
      data.value=String(current.data); order.value=current.reversed?"flag":"data"; producer.checked=current.producer; consumer.checked=current.consumer;
      back.disabled=history.length===1;
      get("message-outcomes").innerHTML=model.rows.map(row=>`<tr><td>${row.flag}</td><td>${row.data??"Not read"}</td><td class="${row.allowed?"ordering-allowed":"ordering-forbidden"}">${row.allowed?"Allowed":"Forbidden"}</td></tr>`).join("");
      set("ordering-status",model.ordered?"Flag=1, data=0 is forbidden with these orderings.":"Flag=1, data=0 can be allowed.");
      set("message-writer",model.writer.join(" → "));set("message-reader",model.reader.join(" → "));
      get("message-relations").innerHTML=model.rows.filter(row=>row.allowed).map(row=>`<tr><td>${row.flag} / ${row.data??"not read"}</td><td>${escape(row.source)}</td></tr>`).join("");
    };
    for(const input of [data,order,producer,consumer])input.addEventListener("change",()=>{
      history.push({data:Number(data.value),reversed:order.value==="flag",producer:producer.checked,consumer:consumer.checked});render();
    });
    back.addEventListener("click",()=>{if(history.length>1)history.pop();render();});
    reset.addEventListener("click",()=>{history=[initialMessage];render();});render();
  }else{
    const observer=get("coherence-observer");let events=[];
    const description=row=>`Observer ${observerName(row.observer)}: read ${row.address}=${row.value} — ${row.allowed?"allowed":"forbidden after "+row.address+"="+row.previous}`;
    const readsLabel=reads=>reads.slice(-2).join(" → ")||"—";
    const render=()=>{
      const model=coherenceView(events),last=model.timeline.at(-1);
      back.disabled=events.length===0;
      set("ordering-status",last?description(last)+(last.allowed?".":". View unchanged."):"Try X=2, then X=1.");
      get("coherence-views").innerHTML=model.views.map((view,i)=>`<tr><th scope="row">${observerName(i)}</th><td>${readsLabel(view.X)}</td><td>${readsLabel(view.Y)}</td></tr>`).join("");
      const timeline=get("coherence-timeline");timeline.replaceChildren(...model.timeline.map(row=>{const li=document.createElement("li");li.textContent=description(row);return li;}));
    };
    for(const button of root.querySelectorAll("[data-address]"))button.addEventListener("click",()=>{
      events.push({observer:Number(observer.value),address:button.dataset.address,value:Number(button.dataset.value)});render();
    });
    back.addEventListener("click",()=>{const last=events.pop();if(last)observer.value=String(last.observer);render();});
    reset.addEventListener("click",()=>{events=[];observer.value="0";render();});render();
  }
}
