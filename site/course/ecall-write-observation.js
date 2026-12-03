// Copyright © 2026 Christopher Snow
// Bounded positive user write observation. No kernel/CSR inspection or
// arbitrary memory read, and a user step is not an intermediate kernel trace.
import {renderLiveStepSummary} from "./live-step-summary.js";
const scoped=lesson=>["ecall-write","exceptions-interrupts"].includes(lesson.id)&&lesson.ecallWriteReference===true&&lesson.kind==="program"&&lesson.language==="asm";
const same=(a,b)=>{try{return a!=null&&b!=null&&BigInt(a)===BigInt(b);}catch{return false;}};
const unsigned=v=>BigInt.asUintN(64,BigInt(v));
const signed=v=>BigInt.asIntN(64,BigInt(v)).toString();
const hex=v=>"0x"+unsigned(v).toString(16).padStart(16,"0");
export function linkedEcallWrite(lesson,elf){
 if(!scoped(lesson))return null;
 const unique=name=>[...elf.tables.values()].flat().filter(s=>s.name===name);
 const groups=["call_write","after_write","inspect_result"].map(unique);
 if(groups.some(g=>g.length!==1))return null;
 const [call,after,result]=groups.map(g=>g[0]);
 const executable=s=>{const c=elf.sections[s.section];return Number.isSafeInteger(s.value)&&s.value%4===0&&c&&(c.flags&4)&&s.value>=c.address&&s.value+4<=c.address+c.size;};
 if(![call,after,result].every(executable)||after.value!==call.value+4)return null;
 // Verify the actual linked four-byte ECALL instruction, not source text.
 const section=elf.sections[call.section],o=section.offset+(call.value-section.address);
 if(!Number.isSafeInteger(o)||o<0||o+4>elf.view.byteLength||elf.view.getUint32(o,true)!==0x00000073)return null;
 return {call:call.value,after:after.value,result:result.value};
}
export function sampleEcallWrite({lesson,binding,pc,registers,runRevision,pauseId,identity,trace}){
 if(!scoped(lesson)||!binding||!identity||!Number.isSafeInteger(runRevision)||runRevision<1||!Number.isSafeInteger(pauseId)||pauseId<1)return null;
 const stage=same(pc,binding.call)?"call":same(pc,binding.after)?"after":same(pc,binding.result)?"result":"other";
 return {runRevision,pauseId,pc:pc.toString(),identity,stage,
   ...(stage==="call"?{args:{a0:registers.a0,a1:registers.a1,a2:registers.a2,a7:registers.a7}}:{}),
   ...(["after","result"].includes(stage)?{returned:registers.a0}:{}),
   ...(stage==="result"?{saved:registers.s0}:{}),
   ...(stage==="after"&&same(trace?.from,binding.call)&&same(trace?.to,binding.after)&&same(trace?.syscall,16)?{steppedWrite:true}:{})};
}
export function currentEcallWrite(view){
 const a=view.state?.ecallWrite,b=view.build?.ecallWriteBinding,r=view.state?.registers;
 if(!a||!b||!r||view.stale||!view.paused||view.busy||view.source!==view.buildSource||a.runRevision!==view.runRevision||a.pauseId!==view.pauseId||!same(a.pc,view.pc)||
   a.identity?.source!==view.build?.ecallWriteIdentity?.source||a.identity?.elf!==view.build?.ecallWriteIdentity?.elf||
   !/^[0-9a-f]{64}$/.test(a.identity?.source??"")||!/^[0-9a-f]{64}$/.test(a.identity?.elf??""))return null;
 const stage=same(view.pc,b.call)?"call":same(view.pc,b.after)?"after":same(view.pc,b.result)?"result":"other";
 if(a.stage!==stage||stage==="call"&&["a0","a1","a2","a7"].some(k=>!same(a.args?.[k],r[k]))||["after","result"].includes(stage)&&!same(a.returned,r.a0)||stage==="result"&&!same(a.saved,r.s0))return null;
 return a;
}
export function ecallWriteMarkup(){
 return '<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual user registers and stdout</h2><p id="ecall-write-status" role="status">Run to result or start debugging before the call.</p><div id="ecall-write-detail" hidden><p>Actual user program PC <code id="ecall-write-pc"></code></p><p id="ecall-write-args" hidden></p><p id="ecall-write-return" hidden></p><p id="ecall-write-saved" hidden></p><p id="ecall-write-transition"></p><p id="ecall-write-output-label">Actual decoded stdout (not a raw byte stream)</p><pre id="ecall-write-output" aria-labelledby="ecall-write-output-label"></pre><details><summary>Current source and linked ELF identity</summary><p>Source SHA-256 <code id="ecall-write-source-hash"></code></p><p>ELF SHA-256 <code id="ecall-write-elf-hash"></code></p></details></div><p>In the starter, service 16 is write, a0 contains its returned count, and the next instruction copies a0 to s0. Source edits can change those meanings; the displayed current registers and decoded stdout do not themselves prove a write result. Conceptual flow: user ECALL → kernel handles service → user continues. Actual intermediate kernel PC, privilege and CSR trace are unavailable in this browser reference. A user instruction step can traverse the kernel without pausing inside it.</p></section>';
}
export function mountEcallWrite(){
 const $=id=>document.getElementById("ecall-write-"+id),set=(id,value="")=>$(id).textContent=value;
 return view=>{
  const a=currentEcallWrite(view);$("detail").hidden=!a;
  for(const id of ["args","return","saved"])$(id).hidden=true;
  if(!a){
   for(const id of ["pc","args","return","saved","transition","output","source-hash","elf-hash"])set(id);
   set("status",view.stale?"Source changed; run again for current observations.":view.badge==="Finished"?"Finished; current paused observations cleared.":"Run to result or start debugging before the call.");renderLiveStepSummary();return;
  }
  const stage=a.stage,where=stage==="call"?"Before actual linked call_write":stage==="after"?"At actual linked after_write":stage==="result"?"At actual linked inspect_result":"At current user program instruction";
  set("status",where);set("pc",hex(a.pc));set("source-hash",a.identity.source);set("elf-hash",a.identity.elf);
  const output=view.output??"",outText=output?JSON.stringify(output):"(empty)";
  set("output",output||"(empty)");
  let last="",destination="",interpretation="Step or Continue.";
  if(stage==="call"){const r=a.args;$("args").hidden=false;set("args","Actual registers: a0 "+signed(r.a0)+" · a1 "+hex(r.a1)+" · a2 "+signed(r.a2)+" · a7 "+signed(r.a7));last="a0 "+signed(r.a0)+" · a2 "+signed(r.a2)+" · a7 "+signed(r.a7);destination="a1 "+hex(r.a1);interpretation="Step the linked ECALL; compare a0.";}
  if(["after","result"].includes(stage)){$("return").hidden=false;set("return","Actual a0 "+signed(a.returned));last="Decoded stdout "+outText;destination="Actual a0 "+signed(a.returned);}
  if(stage==="result"){$("saved").hidden=false;set("saved","Actual s0 "+signed(a.saved));destination+=" · s0 "+signed(a.saved);interpretation="Continue to finish.";}
  set("transition",a.steppedWrite?"Actual user step observed from linked ECALL (service 16) to linked after_write; no intermediate kernel pause.":"No actual intermediate kernel trace in this view.");
  renderLiveStepSummary({current:where,last,destination,interpretation});
 };
}
