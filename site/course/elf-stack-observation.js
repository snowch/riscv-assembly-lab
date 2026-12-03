// Copyright © 2026 Christopher Snow
// Bounded local 11.2: real program entry, current stack register and named
// linked marker. No mapping/permission inference, arbitrary memory access or
// argument decoding in this browser runtime.
import {renderLiveStepSummary} from "./live-step-summary.js";
const scoped=lesson=>lesson.id==="elf-load-stack"&&lesson.elfStackReference===true&&lesson.kind==="program"&&lesson.language==="asm";
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const same=(a,b)=>{try{return a!=null&&b!=null&&BigInt(a)===BigInt(b);}catch{return false;}};
const u64=v=>BigInt.asUintN(64,BigInt(v));
const hex=v=>"0x"+u64(v).toString(16).padStart(16,"0");
const bytesHex=bytes=>bytes.map(v=>v.toString(16).padStart(2,"0")).join(" ");
export function linkedElfStack(lesson,elf,segments){
 if(!scoped(lesson))return null;
 const named=label=>[...elf.tables.values()].flat().filter(s=>s.name===label);
 const [entry,result,marker]=["_start","inspect_result","marker"].map(name=>named(name));
 if([entry,result,marker].some(a=>a.length!==1))return null;
 const [e,r,m]=[entry[0],result[0],marker[0]],section=elf.sections[m.section],end=m.value+8;
 const executable=s=>{const code=elf.sections[s.section];return integer(s.value)&&s.value%4===0&&code&&(code.flags&4)&&s.value>=code.address&&s.value<code.address+code.size;};
 if(e.value!==elf.entry||!executable(e)||!executable(r)||!integer(m.value)||m.value%8!==0||!integer(end)||
    !section||section.type!==1||(section.flags&3)!==3||m.value<section.address||end>section.address+section.size||
    !(m.size===8||m.size===0&&end===section.address+section.size)||
    !segments.some(s=>(s.flags&2)&&m.value>=s.address&&end<=s.address+s.memorySize))return null;
 return {entry:e.value,result:r.value,marker:m.value,extent:8};
}
export function sampleElfStack({lesson,binding,registers,entry,pc,runRevision,pauseId,identity,observe}){
 if(!scoped(lesson)||!binding||binding.extent!==8||!identity||!same(entry?.pc,binding.entry)||
   !Number.isSafeInteger(runRevision)||runRevision<1||!Number.isSafeInteger(pauseId)||pauseId<1)return null;
 let result=null;
 if(same(pc,binding.result)&&same(registers.t0,binding.marker)){
  // The named, exactly eight-byte linked region is verified before reading.
  // An unavailable sample remains unavailable; never derive it from t2.
  const bytes=observe(BigInt(binding.marker),binding.extent);
  if(Array.isArray(bytes)&&bytes.length===8&&bytes.every(b=>integer(b)&&b<=255))
   result={address:binding.marker,bytes,t2:registers.t2,s0:registers.s0,s3:registers.s3};
 }
 return {runRevision,pauseId,pc:pc.toString(),initialPc:entry.pc,initialSp:entry.sp,currentSp:registers.sp,identity,result};
}
export function currentElfStack(view){
 const a=view.state?.elfStack,b=view.build?.elfStackBinding,r=view.state?.registers;
 if(!a||!b||!r||view.stale||!view.paused||view.busy||view.source!==view.buildSource||
   a.runRevision!==view.runRevision||a.pauseId!==view.pauseId||!same(a.pc,view.pc)||
   !same(a.initialPc,b.entry)||!same(a.currentSp,r.sp)||
   a.identity?.source!==view.build?.elfStackIdentity?.source||a.identity?.elf!==view.build?.elfStackIdentity?.elf||
   !/^[0-9a-f]{64}$/.test(a.identity?.source??"")||!/^[0-9a-f]{64}$/.test(a.identity?.elf??""))return null;
 if(a.result&&(!same(a.pc,b.result)||!same(a.result.address,b.marker)||!same(r.t0,b.marker)||
    !same(a.result.t2,r.t2)||!same(a.result.s0,r.s0)||!same(a.result.s3,r.s3)||
    a.result.bytes?.length!==8||!a.result.bytes.every(v=>integer(v)&&v<=255)))return null;
 return a;
}
export function elfStackMarkup(){
 return '<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual entry and stack observations</h2><p id="elf-stack-status" role="status">Start debugging at entry, or Run to result.</p><div id="elf-stack-detail" hidden><p>Observed entry PC <code id="elf-stack-entry"></code></p><p>Linked ELF e_entry <code id="elf-stack-declared-entry"></code></p><div class="elf-stack-strip"><p>Higher address</p><p>Observed entry sp <code id="elf-stack-initial"></code></p><p>Current sp <code id="elf-stack-current"></code> · difference <strong id="elf-stack-delta"></strong> bytes</p><p>Lower address</p></div><p>Current sp mod 16: <strong id="elf-stack-align"></strong></p><div id="elf-stack-result" hidden><p>Actual s0 <code id="elf-stack-saved"></code> · actual s3 <strong id="elf-stack-s3"></strong></p><p>Actual t2 <code id="elf-stack-t2"></code></p><p>Linked marker <code id="elf-stack-marker"></code> · observed bytes <code id="elf-stack-bytes"></code></p></div><p>In the starter, s0 copies the entry sp and s3 records its alignment remainder. Edits may change these roles; compare the literal registers with the independently observed entry sp and actual current sp mod 16. Actual mapped stack boundaries and segment permissions are unavailable in this browser runtime; the addresses above are observed registers, not a complete mapped stack.</p><details><summary>Declared ELF segments and current build identity</summary><ul id="elf-stack-segments"></ul><p>These are ELF declarations only, not observed mapped permissions.</p><p>Current source SHA-256 <code id="elf-stack-source-hash"></code></p><p>Linked ELF SHA-256 <code id="elf-stack-elf-hash"></code></p></details><p>Argument registers are not interpreted as argc/argv here; this browser reference does not observe the argument bytes.</p></div></section>';
}
export function mountElfStack(){
 const $=id=>document.getElementById("elf-stack-"+id);
 const set=(id,value="")=>$(id).textContent=value;
 return view=>{
  const a=currentElfStack(view),detail=$("detail");detail.hidden=!a;$("result").hidden=!a?.result;
  if(!a){
   for(const id of ["entry","declared-entry","initial","current","delta","align","saved","s3","t2","marker","bytes","source-hash","elf-hash"])set(id);
   $("segments").replaceChildren();
   set("status",view.stale?"Source changed. Run again for current observations.":"Start debugging at entry, or Run to result.");renderLiveStepSummary();return;
  }
  const delta=(BigInt(a.currentSp)-BigInt(a.initialSp)).toString(),alignment=(u64(a.currentSp)%16n).toString();
  set("status",a.result?"Actual current result checkpoint.":same(a.currentSp,a.initialSp)&&same(a.pc,a.initialPc)?"Paused before the actual first instruction.":"Actual current pause; marker result not available here.");
  set("entry",hex(a.initialPc));set("declared-entry",hex(view.build.elfMetadata.entry));set("initial",hex(a.initialSp));set("current",hex(a.currentSp));set("delta",delta);set("align",alignment);
  set("source-hash",a.identity.source);set("elf-hash",a.identity.elf);
  $("segments").replaceChildren(...view.build.segments.map(s=>{const li=document.createElement("li");li.textContent=hex(s.address)+"–"+hex(s.address+s.memorySize)+" (exclusive); declared "+((s.flags&4)?"R":"—")+((s.flags&2)?"W":"—")+((s.flags&1)?"X":"—");return li;}));
  for(const id of ["saved","s3","t2","marker","bytes"])set(id);
  if(a.result){set("saved",hex(a.result.s0));set("s3",u64(a.result.s3).toString());set("t2",hex(a.result.t2));set("marker",hex(a.result.address));set("bytes",bytesHex(a.result.bytes));}
  renderLiveStepSummary({current:same(a.pc,a.initialPc)?"Actual entry PC "+hex(a.pc):"Current PC "+hex(a.pc),last:"Entry sp "+hex(a.initialSp),destination:a.result?"t2 "+hex(a.result.t2)+" · sp mod 16 = "+alignment:"Current sp "+hex(a.currentSp)+" · mod 16 = "+alignment,interpretation:a.result?"Current sp − entry sp = "+delta+" bytes. Continue to finish.":"Step or Continue to inspect the program."});
 };
}
