// Copyright © 2026 Christopher Snow
import { pipelineSnapshot, cacheSnapshot, cacheStreams, stages, predictorSnapshot, lineLocalitySnapshot, writePolicySnapshot } from "./performance-model.js";
const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const nav = (atStart, atEnd) => {
  element("model-prev").disabled = atStart;
  element("model-next").disabled = atEnd;
};
function controls(render, max, resetInputs, ready=()=>true) {
  let position = 0;
  const update = () => { const valid=ready(); render(valid?position:0,valid); nav(!valid || position===0,!valid || position===max()); };
  element("model-prev").addEventListener("click", () => { if (position > 0) position--; update(); });
  element("model-next").addEventListener("click", () => { if (position < max()) position++; update(); });
  const restart = () => { position = 0; update(); };
  element("model-reset").addEventListener("click", restart);
  for (const input of resetInputs) input.addEventListener(input.tagName==="INPUT"?"input":"change", restart);
  update();
}
export function mountPerformanceReference() {
  if (element("pipeline-count")) {
    const count = element("pipeline-count");
    const state = cycle => pipelineSnapshot(Number(count.value), cycle);
    controls(cycle => {
      const snapshot = state(cycle);
      text("pipeline-cycle", cycle);
      text("pipeline-completed", snapshot.completed);
      for (const stage of stages) {
        const cell = document.querySelector(`[data-stage="${stage}"]`);
        cell.textContent = snapshot.stages[stage] == null ? "—" : "I" + snapshot.stages[stage];
        cell.closest(".performance-stage").dataset.active = String(snapshot.stages[stage] != null);
      }
      text("pipeline-total", snapshot.total);
      text("pipeline-serial", 5 * snapshot.count);
      text("model-announcement", `Cycle ${cycle}; ${snapshot.completed} of ${snapshot.count} completed. ` +
        stages.map(stage => `${stage}: ${snapshot.stages[stage] == null ? "empty" : "I" + snapshot.stages[stage]}`).join(", "));
    }, () => state(0).total, [count]);
  } else if (element("cache-config")) {
    const config = element("cache-config"), stream = element("cache-stream");
    const addresses = () => cacheStreams[stream.value];
    controls(step => {
      const snapshot = cacheSnapshot(addresses(), config.value, step), event = snapshot.current;
      text("cache-step", step);
      for (const key of ["address", "block", "set", "tag"]) text("cache-" + key, event?.[key] ?? "—");
      text("cache-outcome", event ? (event.hit ? "Hit" : "Miss") : "—");
      text("cache-residents", event ? `[${event.tags.join(", ")}]` : "[]");
      text("cache-eviction", event?.eviction ? `Block ${event.eviction.block} · tag ${event.eviction.tag}` : "None");
      text("cache-hits", snapshot.hits);
      text("cache-misses", snapshot.misses);
      const finished = step === addresses().length;
      text("cache-next-label", finished ? "" : "Next address: ");
      text("cache-next-address", finished ? "Stream finished" : addresses()[step]);
      text("cache-prediction-copy", finished ? ". Compare counts or reset." : ". Predict set/tag and hit/miss.");
      text("cache-address-stream", addresses().join(", "));
      text("cache-all-sets", snapshot.sets.map((set, i) => `Set ${i}: [${set.map(entry => entry.tag).join(", ")}]`).join("\n"));
      text("cache-history", snapshot.events.map((row, i) => `${i+1}: address ${row.address}, set ${row.set}, tag ${row.tag} — ${row.hit ? "Hit" : "Miss"}`).join("\n") || "No accesses.");
      text("model-announcement", event ? `Access ${step}: address ${event.address}, set ${event.set}, tag ${event.tag}, ${event.hit ? "hit" : "miss"}.` : "Cache empty; no accesses.");
    }, () => addresses().length, [config, stream]);

  } else if (element("prediction-bits")) {
    const bits=element("prediction-bits"),input=element("prediction-outcomes");
    const valid=()=>/^[TN]{0,24}$/.test(input.value);
    controls((step,ready)=>{
      input.setAttribute("aria-invalid",String(!ready));
      text("prediction-error",ready?"":"Use only T or N, maximum 24 outcomes.");
      const snapshot=ready?predictorSnapshot(input.value,Number(bits.value),step):null,row=snapshot?.current;
      for(const [name,value] of Object.entries({
        step:snapshot?.step??0,before:row?.before??"—",guessed:row?.prediction??"—",actual:row?.actual??"—",
        hit:row?(row.hit?"Hit":"Miss"):"—",state:snapshot?.state??"—",misses:snapshot?.misses??0,
        accuracy:snapshot?.accuracy==null?"—":(snapshot.accuracy*100).toFixed(1)+"%"}))text("prediction-"+name,value);
      text("prediction-task",!ready?"Correct the outcome string to restart.":step===input.value.length?
        "Stream finished. Compare misses or enter another pattern.":"Predict before revealing step "+(step+1)+".");
      text("prediction-history",snapshot?.events.map((event,index)=>`${index+1}: state ${event.before}, predict ${event.prediction}, actual ${event.actual} — ${event.hit?"Hit":"Miss"}, next state ${event.state}`).join("\n")||"No outcomes.");
      text("model-announcement",row?`Step ${step}: predicted ${row.prediction}, actual ${row.actual}, ${row.hit?"hit":"miss"}, state ${row.state}.`:"Cold predictor.");
    },()=>input.value.length,[bits,input],valid);
  } else if (element("locality-line")) {
    const line=element("locality-line"),stream=element("locality-stream");
    const addresses=()=>stream.value.split(",").map(Number);
    controls(step=>{
      const list=addresses(),size=Number(line.value),snapshot=lineLocalitySnapshot(list,size,step),row=snapshot.current;
      for(const [name,value] of Object.entries({step,hits:snapshot.hits,misses:snapshot.misses,
        address:row?.address??"—",start:row?.start??"—",hit:row?(row.hit?"Hit":"Miss"):"—",
        next:step===list.length?"Finished":list[step]}))text("locality-"+name,value);
      const strip=element("locality-strip");strip.replaceChildren();
      if(row) for(let offset=0;offset<size;offset+=8){
        const first=row.start+offset,last=first+7,cell=document.createElement("div");
        cell.className="performance-stage";cell.dataset.active=String(row.address>=first&&row.address<=last);
        cell.textContent=`${first}–${last}`;strip.append(cell);
      } else strip.textContent="No access yet.";
      text("locality-history",snapshot.events.map((event,index)=>`${index+1}: ${event.address}, block starts ${event.start} — ${event.hit?"Hit":"Miss"}`).join("\n")||"No accesses.");
      text("model-announcement",row?`Address ${row.address}, block starts ${row.start}, ${row.hit?"hit":"miss"}.`:"Cold cache.");
    },()=>addresses().length,[line,stream]);
  } else if (element("write-policy")) {
    const policy=element("write-policy"),stream=element("write-stream");
    const addresses=()=>stream.value.split(",").map(token=>[token[0],Number(token.slice(1))]);
    controls(step=>{
      const list=addresses(),snapshot=writePolicySnapshot(list,policy.value,step),row=snapshot.current;
      const label=resident=>resident?`Block ${resident.block} · tag ${resident.tag}`+
        (policy.value==="wb-wa"?(resident.dirty?" · dirty":" · clean"):""):"Empty";
      for(const [name,value] of Object.entries({step,fills:snapshot.fills,writes:snapshot.writes,
        access:row?row.kind+row.address:"—",set:row?.set??"—",hit:row?(row.bypassed?"Miss · bypass":row.hit?"Hit":"Miss"):"—",
        resident:row?label(row.resident):"—",eviction:row?.eviction?label(row.eviction):"None",
        next:step===list.length?"Finished":list[step].join("")}))text("write-"+name,value);
      text("write-history",snapshot.events.map((event,index)=>`${index+1}: ${event.kind}${event.address}, ${event.bypassed?"miss · bypass":event.hit?"hit":"miss"}, fills ${event.fills}, writes ${event.writes}`).join("\n")||"No accesses.");
      text("model-announcement",row?`${row.kind}${row.address}: ${row.hit?"hit":"miss"}, ${row.fills} fills, ${row.writes} writes.`:"Cold cache.");
    },()=>addresses().length,[policy,stream]);
  }
}
