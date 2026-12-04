// Copyright © 2026 Christopher Snow
// Rendering of the selected ordinary typed project observations only.
// No runtime reads, device probes or synthesized results.
import {portMarkup,mountPort} from "./port-statistics-observation.js";
import {projectReferenceMarkup} from "./project-reference.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
import {escape} from "./html.js";
const hex=v=>v==null?"unavailable":"0x"+BigInt.asUintN(64,BigInt(v)).toString(16).padStart(16,"0");
const same=(a,b)=>a!=null&&b!=null&&BigInt(a)===BigInt(b);
const bytes=a=>Array.isArray(a)&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=255)?a.map(x=>x.toString(16).padStart(2,"0")).join(" "):"unavailable";
const count=n=>n+" "+(n===1?"byte":"bytes");
const decimal=v=>v==null?"unavailable":BigInt(v).toString();
const short=v=>v==null?"unavailable":"0x"+BigInt.asUintN(64,BigInt(v)).toString(16);
const cmp=a=>a?.error===0&&a.value!=null?hex(a.value):"unavailable";
const named=(view,id)=>view.build?.symbols?.find(s=>s.name===id)?.address;
export const typedBaremetalObservation=l=>Boolean(l.typedStorageReference||l.typedTimerReference||l.typedTimerInterruptReference||l.typedPortReference);
const mode=l=>l.typedStorageReference?["storageIdentity","storageObservation"]:l.typedTimerReference?["typedTimerIdentity","timerObservation"]:["timerInterruptIdentity","timerInterruptObservation"];
export function currentTypedBaremetal(view,lesson){
 if(view.context.id!==lesson.id||!typedBaremetalObservation(lesson)||view.stale||view.build?.project?.hartCount!==1||["Error","Stopped"].includes(view.badge))return null;
 const [id,key]=mode(lesson),b=view.build?.[id],a=view.state?.[key],park=view.parkObservation,p=park?.[key];
 const valid=x=>b&&x&&x.runId===b.runId&&x.elfSHA256===b.elfSHA256&&x.projectSHA256===b.projectSHA256&&x.projectOperation===b.projectOperation;
 const paused=valid(a)&&a.phase==="pause"&&view.paused&&!view.busy&&a.pauseId===view.pauseId&&same(a.pc,view.pc)&&a.atResult===true&&same(a.pc,named(view,"inspect_result"));
 if(paused)return {a,phase:"pause"};
 const finished=valid(p)&&valid(a)&&a.atResult===true&&p.phase==="park"&&view.badge==="Finished"&&park.projectOperation===b.projectOperation&&p.checkpointPauseId===a.pauseId&&same(p.checkpointPC,a.pc)&&same(p.pc,park.arrivalPC);
 return finished?{a:p,phase:"park",park,...(lesson.id==="uart-timer-counter"?{checkpoint:a}:{})}:null;
}
export function typedBaremetalMarkup(lesson){
 if(lesson.typedPortReference)return portMarkup(lesson);
 const frame=lesson.typedTimerInterruptReference&&lesson.conceptualFrame;
 const counter=lesson.id==="uart-timer-counter"&&lesson.counterConcept;
 const conceptual=frame?'<section id="typed-trap-concept" aria-labelledby="typed-trap-concept-heading"><h3 id="typed-trap-concept-heading">'+escape(frame.title)+'</h3><dl class="typed-trap-frame">'+frame.slots.map(([offset,reg])=>'<div><dt><code>'+escape(offset)+'</code></dt><dd><code>'+escape(reg)+'</code></dd></div>').join("")+'</dl><p>'+escape(frame.return)+'</p><p>'+escape(frame.explanation)+'</p></section>':counter?'<section id="typed-counter-concept" aria-labelledby="typed-counter-concept-heading"><h3 id="typed-counter-concept-heading">'+escape(counter.title)+'</h3><p>'+escape(counter.handler)+'</p><p>'+escape(counter.main)+'</p><p>'+escape(counter.omission)+'</p></section>':"";
 return projectReferenceMarkup(lesson,'<section id="typed-current-observation" aria-label="Actual current ordinary observation"><p id="typed-current-result" hidden></p><pre id="typed-current-uart" aria-label="Actual UART text" hidden></pre><details id="typed-current-details" hidden><summary>Detailed actual current observations</summary><ul id="typed-current-rows"></ul><p id="typed-current-identity"></p></details><p>Only the visible supported ordinary parameters qualify for Run. Other source/linker edits may be assembled, linked and exported, but are not executed under this reference. Browser entry is direct ELF entry; no physical time or reset-ROM claim. See the <a href="https://github.com/snowch/riscv-assembly-lab/pull/113">separate historical external QEMU record</a>.</p></section>'+conceptual);
}
export function mountTypedBaremetal(root,lesson){
 if(lesson.typedPortReference)return mountPort(root,lesson);
 const $=id=>root.querySelector("#"+id),set=(id,v="")=>$(id).textContent=v;
 const link=document.querySelector('#chapter-live-step a[href="#number-observation"]');
 if(link){link.href="#typed-current-details";link.textContent="Detailed current observations";link.addEventListener("click",()=>{if(!$("typed-current-details").hidden)$("typed-current-details").open=true;});}
 return view=>{
  if(view.context.id!==lesson.id)return;
  const v=currentTypedBaremetal(view,lesson),rows=$("typed-current-rows"),detail=$("typed-current-details");
  $("project-result-detail").hidden=true;$("project-artifact-result").hidden=true;
  for(const id of ["typed-current-result","typed-current-uart","typed-current-details"])$(id).hidden=true;
  rows.replaceChildren();set("typed-current-result");set("typed-current-uart");set("typed-current-identity");
  if(!v){set("project-observation-status",view.stale?"Files changed; rebuild the complete project.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Linked"?"Current ELF linked; no execution observed.":"Run to result to observe the current supported project.");renderLiveStepSummary();return;}
  const {a,phase,park,checkpoint}=v,lines=[],output=view.output??"";
  let last="",destination="",interpretation="Continue to actual park.";
  const resultPC=hex(a.pc);
  const uart=lesson.id==="mmio-poll",counter=lesson.id==="uart-timer-counter";
  const uartText=()=>a.supported===true&&a.observedBytes===output.length?count(a.observedBytes)+" · "+JSON.stringify(output):"text/count unavailable";
  if(counter){
   const result=phase==="pause"?a:checkpoint;
   const actualUart=a.supported===true&&a.observedBytes===output.length;
   const readings="s0 "+decimal(result?.s0)+" · s1 "+decimal(result?.s1)+" · s2 "+decimal(result?.s2);
   last="Actual IRQ entries "+decimal(a.handlerEntries)+" · "+(phase==="park"?"at result ":"")+readings;
   destination=(phase==="pause"?"Actual UART so far: ":"Final actual UART: ")+uartText();
   if(actualUart){set("typed-current-uart",output);$("typed-current-uart").hidden=false;}
   lines.push("Selected COUNT "+decimal(result?.count)+" · DELTA "+decimal(result?.delta));
   lines.push("Actual checkpoint "+readings+" · SP "+short(result?.sp));
   lines.push("Actual handler entries "+decimal(a.handlerEntries));
   for(const e of result?.entries??[])lines.push("Actual handler entry PC "+short(e.pc)+" · s0 before increment "+decimal(e.s0));
   if(result?.count===0)lines.push("COUNT0: compare readback/disarm not observed; no compare claim.");
   else lines.push("Actual "+(phase==="park"?"park":"result")+" compare readback "+cmp(a.compareReadback));
   lines.push((phase==="park"?"Final actual UART: ":"Actual UART at checkpoint: ")+uartText());
   if(phase==="park"){
    lines.push("Actual park "+park.arrivalPC+" · after "+park.afterPC);
    if(a.boundedParkHandlerObserved===false&&a.observationCycles!=null)lines.push("No additional handler entry observed during bounded "+a.observationCycles+"-cycle park interval; not physical timing.");
    else lines.push("Additional park handler observation unavailable.");
    interpretation="Bounded park, not OS exit or physical timing.";
   }else interpretation="Continue for actual final UART drain.";
  }else if(phase==="park"){
   if(uart){destination="Actual final UART: "+uartText();set("typed-current-uart",output);$("typed-current-uart").hidden=false;}
   else if(lesson.typedTimerReference||lesson.typedTimerInterruptReference)destination="Actual compare readback "+cmp(a.compareReadback);
   else destination="Reached actual park.";
   lines.push("Actual park "+park.arrivalPC+" · after "+park.afterPC+(park.drainCycles!=null?" · bounded "+park.drainCycles+" cycles":""));
   interpretation="Not physical timing or OS exit.";
  }else if(lesson.typedStorageReference&&a.kind!=="uart"){
   const entry=a.entry?.words??[],result=a.words??[];
   for(const w of result){const prior=entry.find(e=>e.name===w.name);lines.push(w.name+" "+w.section+" · "+hex(w.address)+" · actual entry "+(prior?.value??"unavailable")+" ["+bytes(prior?.bytes)+"] → result "+(w.value??"unavailable")+" ["+bytes(w.bytes)+"]");}
   lines.push("Actual entry PC "+hex(a.entry?.pc)+" · current sp "+hex(a.sp));
   const value=name=>result.find(w=>w.name===name)?.value;
   if(a.kind==="startup"){last="Actual run_data "+hex(value("run_data"));destination="Actual zero_data "+hex(value("zero_data"));lines.push("Actual s0 "+hex(a.s0)+" · s1 "+hex(a.s1)+" · s2 "+decimal(a.s2));}
   else{last="Actual marker "+hex(value("marker"));destination="Actual scratch "+hex(value("scratch"));lines.push("Actual t0 "+hex(a.t0)+" · t1 "+hex(a.t1)+" · t2 "+hex(a.t2)+" · t3 "+hex(a.t3));interpretation="Result held; Stop ends the run."; }
  }else if(uart){
   const e=a.events??[];for(const x of e)lines.push(x.kind+" "+x.from+" → "+x.to+(x.kind==="lsr"?" · actual loaded sample "+x.sample+" · address "+x.address:x.kind==="mask"?" · sample "+x.sample+" · mask "+short(x.mask)+" · masked "+x.result:x.kind==="branch"?" · actual taken "+x.taken:" · executed store byte "+x.byte+" · address "+x.address));
   if(a.truncated)lines.push("Additional events not retained.");
   const stores=e.filter(x=>x.kind==="write"&&x.executed===true);last="Actual store bytes "+stores.map(x=>x.byte).join(", ");destination="Actual UART so far: "+uartText();set("typed-current-uart",output);$("typed-current-uart").hidden=false;interpretation="Continue for final UART drain.";
  }else if(lesson.typedTimerReference){
   last="s0 "+decimal(a.s0)+" · s1 "+decimal(a.s1);destination="s2 "+decimal(a.s2)+" · compare "+cmp(a.compareReadback);
   lines.push(a.s0!=null&&a.s1!=null&&a.s2!=null?"Actual s1−s0 "+(BigInt(a.s1)-BigInt(a.s0))+"; selected DELTA "+a.delta+"; actual s2≥s1: "+(BigInt(a.s2)>=BigInt(a.s1)):"Timer register comparison unavailable.");
   lines.push("Compare pending is not proof of interrupt delivery.");interpretation="Continue to observe disarm.";
  }else if(lesson.typedTimerInterruptReference&&a.kind==="trap"){
   const t=a.trap,incoming=t?.incoming,returned=t?.resumed?.registers,pre=t?.beforeReturn?.registers;
   const cause=t?.beforeReturn?.cause,interrupted=t?.beforeReturn?.mepc,resumed=t?.resumed?.pc;
   const match=(x,y)=>x==null||y==null?"unavailable":same(x,y)?"equal":"different";
   const word=x=>x?.error===0&&x.value!=null?short(x.value):"unavailable";
   last="Actual entries "+a.handlerEntries+" · s1 "+hex(a.s1);destination="t0 "+short(incoming?.t0)+" → "+short(returned?.t0)+" · t1 "+short(incoming?.t1)+" → "+short(returned?.t1);
   lines.push("Actual handler PC "+short(t?.handlerPC)+" · saved frame PC "+short(t?.saved?.pc));
   for(const [i,reg] of ["t0","t1","t2","t3"].entries()){
    const saved=t?.saved?.words?.[i];
    lines.push("Actual "+reg+" (sp+"+i*8+"): incoming "+short(incoming?.[reg])+" · saved "+word(saved)+" → resumed "+short(returned?.[reg])+" · pre-return "+short(pre?.[reg]));
   }
   lines.push("Actual SP: incoming "+short(incoming?.sp)+" · frame "+short(t?.saved?.sp)+" · pre-return "+short(pre?.sp)+" → resumed "+short(returned?.sp)+" ("+(match(incoming?.sp,returned?.sp)==="equal"?"restored":match(incoming?.sp,returned?.sp))+")");
   lines.push("Actual pre-return PC "+short(t?.beforeReturn?.pc)+" · captured cause "+hex(cause)+(same(cause,0x8000000000000007n)?" (machine timer interrupt)":"") );
   lines.push("Actual interrupted PC (mepc) "+short(interrupted)+" → resumed PC "+short(resumed)+" ("+match(interrupted,resumed)+")");
   lines.push("Actual result s0 "+hex(a.s0)+" · literal s1 "+hex(a.s1)+" · s2 "+hex(a.s2)+" · sp "+short(a.sp)+" · compare readback "+cmp(a.compareReadback));
   interpretation="Inspect saved t2, SP and return PC in details.";
  }
  for(const line of lines){const li=document.createElement("li");li.textContent=line;rows.append(li);}
  detail.hidden=false;set("typed-current-identity","Current ELF SHA-256 "+a.elfSHA256+" · project SHA-256 "+a.projectSHA256);
  set("typed-current-result",[last,destination].filter(Boolean).join(" · "));$("typed-current-result").hidden=false;
  set("project-observation-status",phase==="pause"?"Paused at actual inspect_result.":"Completed bounded actual park observation.");
  renderLiveStepSummary({current:(phase==="pause"?"Actual inspect_result · ":"Actual park · ")+resultPC,last,destination,interpretation});
 };
}
