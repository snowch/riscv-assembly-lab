// Copyright © 2026 Christopher Snow
// Ordinary actual user-code checkpoints; no kernel PID/CSR/timer/scheduler API.
import {renderLiveStepSummary} from "./live-step-summary.js";
const names=["parent_before","child_after","parent_after","inspect_result"];
const scoped=l=>l.id==="timer-context-switch"&&l.processReference===true&&l.kind==="program"&&l.language==="asm";
const same=(a,b)=>{try{return a!=null&&b!=null&&BigInt(a)===BigInt(b);}catch{return false;}};
const signed=x=>BigInt.asIntN(64,BigInt(x)).toString();
const hex=x=>"0x"+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,"0");
const fields=["s0","s1","s2","s3"];
export function linkedProcess(lesson,elf){
 if(!scoped(lesson))return null;
 const pairs=names.map(name=>[name,[...elf.tables.values()].flat().filter(s=>s.name===name)]);
 if(pairs.some(([,a])=>a.length!==1||!Number.isSafeInteger(a[0].value)||a[0].value%4!==0||
   !(elf.sections[a[0].section]?.flags&4)||a[0].value<elf.sections[a[0].section].address||a[0].value+4>elf.sections[a[0].section].address+elf.sections[a[0].section].size))return null;
 const binding=Object.fromEntries(pairs.map(([name,a])=>[name,a[0].value]));
 return new Set(Object.values(binding)).size===names.length?binding:null;
}
export function createProcessSampler(){
 const rows=[];let lastPause=null;
 return ({lesson,binding,pc,registers,identity,runRevision,pauseId})=>{
  if(!scoped(lesson)||!binding||!identity||!Number.isSafeInteger(runRevision)||runRevision<1||!Number.isSafeInteger(pauseId)||pauseId<1)return null;
  const stage=names.find(n=>same(pc,binding[n]))??"other",regs=Object.fromEntries(fields.map(k=>[k,registers[k]]));
  const row={stage,pc:pc.toString(),pauseId,regs};
  if(stage!=="other"&&pauseId!==lastPause){if(rows.length<32)rows.push(row);lastPause=pauseId;}
  return {...row,runRevision,identity,history:rows.map(r=>({...r,regs:{...r.regs}}))};
 };
}
export function currentProcess(view){
 const a=view.state?.processObservation,b=view.build?.processBinding,r=view.state?.registers;
 if(!a||!b||!r||view.stale||!view.paused||view.busy||view.source!==view.buildSource||
   a.runRevision!==view.runRevision||a.pauseId!==view.pauseId||!same(a.pc,view.pc)||
   a.identity?.source!==view.build?.processIdentity?.source||a.identity?.elf!==view.build?.processIdentity?.elf||
   !/^[0-9a-f]{64}$/.test(a.identity?.source??"")||!/^[0-9a-f]{64}$/.test(a.identity?.elf??""))return null;
 const stage=names.find(n=>same(view.pc,b[n]))??"other";
 if(a.stage!==stage||fields.some(k=>!same(a.regs?.[k],r[k]))||!Array.isArray(a.history)||a.history.length>32||
   a.history.some((row,i)=>!names.includes(row.stage)||!same(row.pc,b[row.stage])||!Number.isSafeInteger(row.pauseId)||row.pauseId>a.pauseId||i&&row.pauseId<=a.history[i-1].pauseId||
     fields.some(k=>row.regs?.[k]==null)))return null;
 return a;
}
export function processMarkup(){
 return '<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual user process checkpoints</h2><p id="process-status" role="status">Run to result or start debugging to capture the user checkpoints.</p><div id="process-detail" hidden><p>Current user code PC <code id="process-pc"></code></p><p id="process-registers"></p><p id="process-wait"></p><details id="process-history-disclosure"><summary>Actual user checkpoint history — current run</summary><ol id="process-history"></ol><p id="process-history-note"></p></details><details><summary>Current source and linked ELF identity</summary><p>Source SHA-256 <code id="process-source-hash"></code></p><p>ELF SHA-256 <code id="process-elf-hash"></code></p></details></div><p>The checkpoint names are linked user labels. In the starter, parent_before is before wait, child_after follows sleep, and s2 and s3 save fork and wait returns. Source edits may change those meanings: equal positive register values alone do not establish a matching wait. The current process ID, kernel switch context, scheduler, timer/preemption and privilege trace are unavailable here. Sleep/wait completion alone does not establish timer preemption.</p></section>';
}
const title={parent_before:"parent_before",child_after:"child_after",parent_after:"parent_after",inspect_result:"inspect_result",other:"Current user code"};
const values=r=>"s0 "+signed(r.s0)+" · s1 "+signed(r.s1);
const pairValues=r=>"s2 "+signed(r.s2)+" · s3 "+signed(r.s3);
const pairCheckpoint=stage=>["parent_after","inspect_result"].includes(stage);
export function mountProcess(){
 const $=id=>document.getElementById("process-"+id),set=(id,v="")=>$(id).textContent=v;
 const link=document.querySelector('#chapter-live-step a[href="#number-observation"]');
 if(link){link.href="#process-history-disclosure";link.textContent="Actual user checkpoint history";link.addEventListener("click",()=>{if(!$("detail").hidden)$("history-disclosure").open=true;});}
 return view=>{
  const a=currentProcess(view);$("detail").hidden=!a;
  if(!a){
   for(const id of ["pc","registers","wait","history-note","source-hash","elf-hash"])set(id);
   $("history").replaceChildren();set("status",view.stale?"Source changed; run again for current observations.":view.badge==="Finished"?"Finished; live readings cleared.":"Run to result or start debugging to capture user checkpoints.");
   renderLiveStepSummary();return;
  }
  const stage=a.stage,r=a.regs,equalPositive=pairCheckpoint(stage)&&same(r.s2,r.s3)&&BigInt.asIntN(64,BigInt(r.s2))>0n;
  set("status",title[stage]+" — actual user checkpoint");set("pc",hex(a.pc));set("registers",values(r));set("source-hash",a.identity.source);set("elf-hash",a.identity.elf);
  const wait=pairCheckpoint(stage)?pairValues(r)+(equalPositive?" · equal positive values":" · not equal positive values"):stage==="parent_before"?"Actual s2 "+signed(r.s2):stage==="child_after"?"Current process ID unavailable.":"No comparison at this pause.";
  set("wait",wait);
  $("history").replaceChildren(...a.history.map(row=>{const li=document.createElement("li");li.textContent=title[row.stage]+" · PC "+hex(row.pc)+" · "+values(row.regs)+(pairCheckpoint(row.stage)?" · "+pairValues(row.regs):row.stage==="parent_before"?" · s2 "+signed(row.regs.s2):"");return li;}));
  set("history-note",a.history.length===32?"First 32 recorded actual user pauses only, not a kernel scheduling timeline.":a.history.some(row=>row.stage==="child_after")?"Recorded actual user pauses only, not a kernel scheduling timeline.":"No child checkpoint captured in this run. Start debugging to observe named user checkpoints.");
  renderLiveStepSummary({current:title[stage]+" · PC "+hex(a.pc),last:values(r),destination:pairCheckpoint(stage)?pairValues(r):stage==="parent_before"?"Actual s2 "+signed(r.s2):stage==="child_after"?"Process ID unavailable":"",interpretation:pairCheckpoint(stage)?(equalPositive?"Equal positive values. Continue." : "Not equal positive values. Continue."):"Continue to next checkpoint."});
 };
}
