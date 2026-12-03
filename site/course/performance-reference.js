// Copyright © 2026 Christopher Snow
import { pipelineSnapshot, cacheSnapshot, cacheStreams, stages, predictorSnapshot, lineLocalitySnapshot, writePolicySnapshot, clockEstimate, hazardCycle, hazardSchedule, staticBranchEstimate, observedStrideModel, issueSchedule, renameRegisters, integratedEstimate } from "./performance-model.js";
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
  return restart;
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

// Separate trace-to-model input. No worker references are retained here.
// The caller can supply only the current actual capture after the explicit
// button action; invalidating a build clears supplied data and model progress.
export function mountTraceModel(lesson){
 const type=lesson.model.type;
 if(type==="pipeline"){
  let applied=false;
  const count=element("pipeline-count"),caption=element("pipeline-model-source");
  const independent="Independent model sequence I1…In; model choices do not edit or execute the program above.";
  count.addEventListener("change",()=>{applied=false;caption.textContent=independent;});
  return value=>{
   if(value){count.value=String(value.count);count.dispatchEvent(new Event("change"));applied=true;caption.textContent="Count supplied from current actual trace; independent ideal timing remains conceptual.";}
   else if(applied){applied=false;count.value="3";count.dispatchEvent(new Event("change"));}
  };
 }
 let capture=null,restart=()=>{};
 const source=element("performance-model-source");
 const describe=()=>{
  if(type==="clock"){
   source.textContent=capture?"Count supplied from current actual trace; CPI/GHz are assumptions.":"Independent assumed count; not an observed trace.";
  }else if(type==="raw-pipeline"){
   source.textContent=element("hazard-sequence").value==="captured"?(capture?"Current actual mapped LD/ADD/ADD trace supplied.":"Capture the supported current body to enable this sequence."):"Independent conceptual example; not an actual edited trace.";
  }else if(type==="issue-renaming"){
   source.textContent=element("issue-mode").value==="independent"?"Independent four-ADD conceptual sequence.":capture?"Supported actual body supplied; scheduling remains conceptual.":"Independent conceptual schedule; no observed issue order.";
  }else source.textContent=capture?"Current actual trace supplied explicitly. Values below are conceptual.":"No current actual trace supplied. Use captured trace after stepping the body.";
 };
 const setFields=(prefix,values)=>{for(const [key,value] of Object.entries(values))text(prefix+key,value??"—");};
 const fmt=v=>v==null?"—":Number(v.toPrecision(7)).toString();
 const announce=value=>text("model-announcement",value);
 if(type==="clock"){
  const count=element("clock-count"),cpi=element("clock-cpi"),ghz=element("clock-ghz");
  const value=()=>clockEstimate(Number(count.value),Number(cpi.value),Number(ghz.value));
  const valid=()=>{try{return count.value!==""&&cpi.value!==""&&ghz.value!==""&&!!value();}catch{return false;}};
  count.addEventListener("input",()=>{capture=null;});
  restart=controls((position,ready)=>{
   describe();const model=ready&&position?value():null;
   setFields("clock-",{cycles:fmt(model?.cycles),ns:fmt(model?.ns),ipc:fmt(model?.ipc),gips:fmt(model?.gips)});
   text("clock-task",ready?(position?"Change one assumption and predict again.":"Predict modeled time, then Next."):"Use a nonnegative integer count and positive finite CPI/GHz.");
   announce(model?"Conceptual time "+fmt(model.ns)+" nanoseconds.":element("clock-task").textContent);
  },()=>1,[count,cpi,ghz],valid);
 }else if(type==="raw-pipeline"){
  const sequence=element("hazard-sequence"),forward=element("hazard-forwarding");
  const op=(type,src,dest)=>({type,src,dest});
  const independent={
   independent:[op("alu",["t0","t1"],"t2"),op("alu",["a0","a1"],"a2")],
   alu:[op("alu",["t0","t1"],"t2"),op("alu",["t2","t1"],"t3")],
   ld:[op("ld",["t0"],"t2"),op("alu",["t2","t1"],"t3")],
   three:[op("alu",["t0","t1"],"t2"),op("alu",["t2","t1"],"t3"),op("alu",["t3","t1"],"t4")]
  };
  const ops=()=>sequence.value==="captured"?capture?.operations:independent[sequence.value];
  const forwarding=()=>forward.value==="1";
  restart=controls((cycle,ready)=>{
   describe();const model=ready?hazardCycle(ops(),forwarding(),cycle):null;
   setFields("hazard-",{cycle,completed:model?.completed??0,total:model?.total,stalls:model?.stalls});
   for(const stage of stages){
    const item=model?.stages[stage],cell=element("hazard-"+stage.toLowerCase());
    cell.textContent=item?"I"+item.instruction+(item.held?" held":""):"—";
    cell.closest(".performance-stage").dataset.active=String(!!item);
   }
   const deps=model?.stages.ID?.dependencies??[];
   text("hazard-dependency",deps.length?"ID held for "+deps.map(d=>d.register+" from I"+(d.from+1)).join(", "):model?"No waiting dependency in ID this cycle.":"No model input.");
   const schedule=ready?hazardSchedule(ops(),forwarding()):null;
   text("hazard-history",schedule?.rows.map(r=>"I"+(r.index+1)+": IF "+r.if.join("–")+", ID "+r.id.join("–")+", EX "+r.ex+", MEM "+r.mem+", WB "+r.wb).join("\n")||"No schedule.");
   announce("Cycle "+cycle+"; "+element("hazard-dependency").textContent);
  },()=>ops()?hazardSchedule(ops(),forwarding()).total:0,[sequence,forward],()=>!!ops());
 }else if(type==="control-penalty"){
  const prediction=element("control-prediction");
  restart=controls((step,ready)=>{
   describe();const actual=ready&&step?capture.branches[step-1]:null,model=ready?staticBranchEstimate(capture.branches.slice(0,step),prediction.value):null;
   const miss=actual!=null&&actual!==prediction.value;
   setFields("control-",{step,guessed:actual?prediction.value:null,actual,outcome:actual?(miss?"Miss":"Hit"):null,misses:model?.misses??0,penalty:model?.penalty??0,count:capture?.count});
   for(const id of ["control-if","control-id"]){
    const cell=element(id);cell.textContent=actual?(miss?"Flushed":"Kept"):"—";cell.closest(".performance-stage").dataset.active=String(!!miss);
   }
   text("control-ex",actual??"—");
   text("control-flush",actual?(miss?"Flush two conceptual younger slots (IF and ID); redirect to actual path.":"Model prediction hit; no flush."):"Predict before revealing the next observed branch.");
   announce(element("control-flush").textContent);
  },()=>capture?.branches.length??0,[prediction],()=>!!capture);
 }else if(type==="trace-cache"){
  const line=element("stride-line");
  restart=controls((step,ready)=>{
   describe();const model=ready?observedStrideModel(capture.offsets,Number(line.value)):null;
   const prefix=model?.events.slice(0,step)??[],row=prefix.at(-1),misses=prefix.filter(e=>!e.hit).length;
   setFields("stride-",{step,offset:row?.address,block:row?.block,set:row?.set,hit:row?(row.hit?"Hit":"Miss"):null,hits:prefix.length-misses,misses});
   text("stride-offsets",ready?"Actual addresses "+capture.addresses.join(", ")+" minus linked "+capture.baseAddress+" → offsets "+capture.offsets.join(", "):"No captured offsets supplied.");
   announce(row?"Offset "+row.address+" "+(row.hit?"hit":"miss"):"Cold conceptual cache.");
  },()=>capture?.offsets.length??0,[line],()=>!!capture);
 }else if(type==="issue-renaming"){
  const mode=element("issue-mode"),latency=element("issue-latency"),width=element("issue-width");
  const model=()=>mode.value==="independent"?issueSchedule(Array.from({length:4},()=>({latency:1,deps:[]})),false,Number(width.value)):
    issueSchedule([{latency:Number(latency.value),deps:[]},{latency:1,deps:[]},{latency:1,deps:[0]},{latency:1,deps:[1]}],mode.value==="ooo");
  restart=controls(cycle=>{
   describe();const schedule=model(),issued=schedule.rows.filter(r=>r.issue===cycle),completed=schedule.rows.filter(r=>r.complete===cycle);
   const list=rows=>rows.map(r=>"I"+r.index).join(", ")||"—";
   setFields("issue-",{cycle,current:list(issued),completed:list(completed),total:schedule.complete});
   text("issue-history",schedule.rows.map(r=>"I"+r.index+": issue "+r.issue+", complete "+r.complete).join("\n"));
   latency.disabled=mode.value==="independent";width.disabled=mode.value!=="independent";
   if(cycle===0)text("rename-reading","No observed physical register state.");
   announce("Conceptual cycle "+cycle+"; issued "+list(issued)+", completed "+list(completed)+".");
  },()=>model().complete,[mode,latency,width]);
  element("rename-next").addEventListener("click",()=>{
   const rows=renameRegisters([{src:["t0"],dest:null},{src:[],dest:"t0"},{src:["t0"],dest:"t1"}]);
   text("rename-reading","I0 reads "+rows[0].sources[0]+", I1 writes "+rows[1].destination+"; I2's RAW reads "+rows[2].sources[0]+". Abstract labels, not actual registers.");
  });
 }else if(type==="integrated-estimate"){
  const forward=element("estimate-forwarding"),line=element("estimate-line");
  restart=controls((step,ready)=>{
   describe();const model=ready?integratedEstimate(capture,forward.value==="1",Number(line.value)):null;
   const keys=["base","raw","branch","cache","total"];
   setFields("estimate-",Object.fromEntries([...keys.map((key,i)=>[key,step>i?model?.[key]:null]),["misses",step>=4?model?.misses:null]]));
   text("estimate-stage",!ready?"No trace supplied.":step===0?"Predict each cost before revealing it.":step===5?"Sum of assumptions, not overlapping measured timing.":"Next reveals the next assumed additive cost.");
   announce(element("estimate-stage").textContent);
  },()=>5,[forward,line],()=>!!capture);
 }
 return value=>{
  if(value){
   capture=value;
   if(type==="clock")element("clock-count").value=String(value.count);
   if(type==="raw-pipeline")element("hazard-sequence").value="captured";
   restart();
  }else if(capture){
   capture=null;
   if(type==="clock")element("clock-count").value="";
   restart();
  }
 };
}
