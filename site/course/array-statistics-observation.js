// Copyright © 2026 Christopher Snow
// Only current, bounded linked data objects of the ordinary Chapter XIV user assessments.
import {linkedDataWindows,boundedDataWindow} from "./named-data-window.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
import {escape} from "./html.js";

const scoped=l=>["array-statistics","debug-statistics","separate-caller"].includes(l.id)&&l.statsReference===true&&l.kind==="program"&&l.language==="asm";
const required=["values","end_values","out","inspect_result"];
const widths={out:24,before:8,after:8,out_before:8,out_after:8,observed:40};
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const eq=(a,b)=>{try{return a!=null&&b!=null&&BigInt(a)===BigInt(b);}catch{return false;}};
const isBytes=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(b=>integer(b)&&b<=255);
const signed=v=>{try{return BigInt.asIntN(64,BigInt(v)).toString();}catch{return "Unavailable";}};
const hx=v=>{try{return "0x"+BigInt.asUintN(64,BigInt(v)).toString(16).padStart(16,"0");}catch{return "Unavailable";}};
const byteHex=bytes=>bytes.map(b=>b.toString(16).padStart(2,"0")).join(" ");
const word=(bytes,i=0)=>bytes.slice(i,i+8).reduceRight((acc,b)=>(acc<<8n)|BigInt(b),0n);
export function linkedStatsOutput(lesson,elf,segments,files=[]){
 if(!scoped(lesson))return null;
 const symbols=[...elf.tables.values()].flat();
 const get=name=>{const matches=symbols.filter(s=>s.name===name);return matches.length===1?matches[0]:null;};
 const profile=lesson.id==="separate-caller"?(files.includes("caller.c")?"c-caller":"abi-caller"):"array";
 const names=profile==="c-caller"?["observed","inspect_result"]:required;
 const selectedWidths=profile==="c-caller"?{observed:40}:Object.fromEntries(Object.entries(widths).filter(([name])=>name!=="observed"));
 const missing=names.filter(name=>!get(name));
 const checkpoint=get("inspect_result"),section=checkpoint&&elf.sections[checkpoint.section];
 const pc=checkpoint&&section&&(section.flags&4)&&integer(checkpoint.value)&&checkpoint.value%4===0&&checkpoint.value>=section.address&&checkpoint.value<section.address+section.size?checkpoint.value:null;
 // The authored data contract places end_values immediately at the after
 // guard, and an empty array may also put values there. These exact zero-size
 // boundary labels are not objects. Ignore only those known delimiter aliases
 // at this one validated symbol while retaining every other bound/ambiguity.
 const after=get("after");
 const delimiters=new Set(["end_values","values"].filter(name=>{
   const marker=get(name);
   return after&&marker&&marker.size===0&&(marker.info&15)===0&&marker.section===after.section&&marker.value===after.value;
 }));
 const windowsElf={...elf,tables:new Map([...elf.tables].map(([name,table])=>[name,table.filter(symbol=>!delimiters.has(symbol.name))]))};
 const dataSymbols=linkedDataWindows(windowsElf,Object.keys(selectedWidths));
 const windows=Object.fromEntries(Object.entries(selectedWidths).flatMap(([name,n])=>{
   const range=boundedDataWindow({dataSymbols,segments},name,n);
   return range&&range.length===n&&range.extent===n&&range.address%8n===0n?[[name,{address:Number(range.address),length:n}]]:[];
 }));
 return {pc,missing,windows,profile};
}
export function sampleStatsOutput({lesson,binding,identity,pc,runRevision,pauseId,observe}){
 if(!scoped(lesson)||!binding||!identity||!eq(pc,binding.pc)||!integer(runRevision)||runRevision<1||!integer(pauseId)||pauseId<1)return null;
 const windows={};
 for(const [name,n] of Object.entries(widths)){
   const range=binding.windows?.[name];
   if(!range||!integer(range.address)||range.address%8!==0||range.length!==n)continue;
   const bytes=observe(BigInt(range.address),n);
   if(isBytes(bytes,n))windows[name]={address:range.address,bytes};
 }
 return {pc:String(pc),runRevision,pauseId,identity,windows};
}
function currentArtifact(view){
 const id=view.build?.statsIdentity;
 if(view.stale||!id?.source||!id?.elf)return false;
 if(!view.build?.project)return view.source===view.buildSource;
 const p=view.build.project,artifact=p.artifact,files=artifact?.files;
 return Boolean(id.linker&&id.projectSHA256&&Number.isSafeInteger(id.projectOperation)&&files?.find(f=>f.name===p.entry)?.sha256===id.source&&
   files?.find(f=>f.name===artifact.buildOptions.linkerScript)?.sha256===id.linker&&artifact.elf?.sha256===id.elf&&(!id.files||id.files.length===files.length&&id.files.every(f=>files.find(a=>a.name===f.name)?.sha256===f.sha256)));
}
export function currentStatsOutput(view){
 const actual=view.state?.statsOutput,binding=view.build?.statsOutputBinding;
 if(!actual||!binding||!view.state?.registers||!currentArtifact(view)||!view.paused||view.busy||
   actual.identity?.source!==view.build.statsIdentity?.source||actual.identity?.elf!==view.build.statsIdentity?.elf||actual.identity?.linker!==view.build.statsIdentity?.linker||actual.identity?.projectSHA256!==view.build.statsIdentity?.projectSHA256||actual.identity?.projectOperation!==view.build.statsIdentity?.projectOperation||actual.runRevision!==view.runRevision||actual.pauseId!==view.pauseId||!eq(actual.pc,view.pc)||!eq(view.pc,binding.pc))return null;
 const windows=Object.fromEntries(Object.entries(widths).flatMap(([name,n])=>{
   const sample=actual.windows?.[name],range=binding.windows?.[name];
   return sample&&range&&range.length===n&&eq(sample.address,range.address)&&isBytes(sample.bytes,n)?[[name,sample]]:[];
 }));
 return {windows,registers:view.state.registers};
}
const paragraphs=list=>list.map(t=>'<p>'+escape(t)+'</p>').join("");
const gatedReference=lesson=>'<section class="next-step" id="chapter-reference"><div><h2>Separate complete reference</h2><p id="project-reference-availability">Reach inspect_result with your own complete program before opening the reference.</p><button type="button" data-chapter-draft="reference" disabled>Open separate complete reference</button> <a href="#workbench">Return to the code workbench</a><div id="stats-reference-explanation" hidden>'+paragraphs(lesson.referenceExplanation?.paragraphs??Object.values(lesson.referenceReveal??{}).filter(t=>typeof t==="string"))+'</div></div></section>';
export function statsContractMarkup(lesson){
 if(lesson.id==="debug-statistics"){
  return '<section class="reference-introduction" aria-label="Assessment contract"><div class="reference-introduction-copy">'+paragraphs(lesson.before.slice(0,2))+'<details><summary>Historical conceptual diagnosis — not executable</summary>'+lesson.conceptualDiagnosis.questions.map(q=>'<h3>'+escape(q.title)+'</h3><p>'+escape(q.model)+'</p><p>'+escape(q.prompt)+'</p>').join("")+'<p>'+escape(lesson.conceptualDiagnosis.scope)+'</p></details><details><summary>Aligned frame model — conceptual, not actual memory</summary><p>Incoming caller continuation → saved aligned frame → nested call continuation → restored outer continuation.</p>'+paragraphs(lesson.before.slice(2))+'</details></div></section>';
 }
 if(lesson.id==="separate-caller"){
  return '<section class="reference-introduction" aria-label="Assessment contract"><div class="reference-introduction-copy">'+paragraphs(lesson.before.slice(0,2))+'<details><summary>Visible caller and ABI contract</summary>'+paragraphs(lesson.before.slice(2))+'<p>'+escape(lesson.blankTaskContract.learnerCopy)+'</p></details></div></section>';
 }
 const spec=lesson.blankTaskContract.dataSpecification;
 return '<section class="reference-introduction" aria-label="Assessment contract"><div class="reference-introduction-copy"><p>'+escape(lesson.before[0])+'</p><p>'+escape(lesson.before[4])+'</p><p>'+escape(lesson.before[1])+'</p><p>The assembly entry lesson.s is genuinely blank. The separate visible user.ld is the common linker script, not an answer. Both current files and build options are included in the project ZIP.</p><details><summary>'+escape(spec.title)+'</summary><p>'+escape(spec.description)+'</p><p>'+escape(lesson.before[2])+' '+escape(lesson.before[3])+'</p><pre tabindex="0" aria-label="Copyable data declarations"><code>'+escape(spec.source)+'</code></pre></details></div></section>';
}
export function statsPracticeMarkup(lesson){
 const button=(key,label)=>'<button type="button" data-chapter-draft="'+escape(key)+'">'+escape(label)+'</button>';
 const caller=lesson.id==="separate-caller";
 return '<section class="next-step" id="stats-cases"><div><h2>Fresh cases: expected results only</h2><p>'+escape(lesson.experiment.task)+'</p>'+(caller?'<details><summary>Manual evidence rubric</summary>'+paragraphs(Object.values(lesson.manualRubric).filter(t=>typeof t==="string"))+'</details><p>'+button("unresolved-diagnostic","Open separate Link-only symbol diagnostic")+'</p>':'')+'<ul>'+lesson.caseTable.map(c=>'<li><details><summary>'+escape(c.id??c.label??c.name??"Case")+': expected '+escape(c.expected.join(", "))+'</summary><p>Input: '+escape(c.values?.join(", ")??c.input?.join(", ")??"Empty")+'</p><p>'+escape(c.ownDraftTask)+'</p>'+(caller?button(c.practiceProject==="scaffold"?"explore":c.practiceProject,"Open own C practice")+" "+button(c.abiPracticeProject,"Open own assembly ABI practice"):'')+'</details></li>').join("")+'</ul></div></section>'+gatedReference(lesson);
}
export function statsMarkup(lesson){
 return '<section id="stats-current-observation" aria-labelledby="stats-current-heading"><h3 id="stats-current-heading">Actual current array statistics</h3><p id="stats-status" role="status">Run to result to observe current linked output and registers.</p><div id="stats-detail" hidden><p id="stats-registers"></p>'+(lesson?.id==="array-statistics"?'<p id="stats-artifact"></p>':'<details><summary>Current artifact identity</summary><p id="stats-artifact"></p></details>')+'<p id="stats-output"></p><p id="stats-bytes"></p><p id="stats-guards"></p></div><p>'+(lesson?.id==="separate-caller"?"Literal register readings are not a grade. C caller status and ABI register expectations are separate from actual current output and guard bytes.":"In the reference caller, s0/s1/s2 copy the three output words. Edits can change the literal registers; compare them with memory independently. Guard values alone do not prove which addresses were read.")+'</p></section>';
}
export function mountStatsOutput(){
 const $=id=>document.getElementById(id);
 return view=>{
  $("stats-reference-explanation").hidden=view.activity!=="reference";
  const sample=currentStatsOutput(view),detail=$("stats-detail");
  detail.hidden=!sample;
  if($("project-result-detail"))$("project-result-detail").hidden=true;
  const binding=currentArtifact(view)?view.build?.statsOutputBinding:null;
  if(!sample){
   for(const id of ["stats-registers","stats-artifact","stats-output","stats-bytes","stats-guards"])$(id).textContent="";
   $("stats-status").textContent=view.stale?"Source changed. Run again for current observations.":binding?.missing?.length?"Current linked symbols missing: "+binding.missing.join(", ")+". Use manual debugging; no result was inferred.":view.badge==="Finished"?"Run ended; live observations cleared.":"Run to result to observe current linked output and registers.";
   renderLiveStepSummary();return;
  }
  const {windows,registers}=sample,profile=binding?.profile??"array",struct=windows.observed,out=profile==="c-caller"?(struct?{address:struct.address+8,bytes:struct.bytes.slice(8,32)}:null):windows.out;
  const fields=profile==="c-caller"?["a0"]:profile==="abi-caller"?["a0","sp","ra",...Array.from({length:12},(_,i)=>"s"+i)]:["s0","s1","s2"];
  const regs=(profile==="abi-caller"?["a0","sp"]:fields).map(r=>r+" "+signed(registers[r]));
  const values=out?[0,8,16].map(i=>signed(word(out.bytes,i))):null;
  $("stats-status").textContent=binding?.missing?.length?"Actual current inspect_result; missing symbols: "+binding.missing.join(", ")+". No inference from unavailable fields.":"At the actual current inspect_result checkpoint.";
  $("stats-artifact").textContent="Current source SHA-256 "+view.build.statsIdentity.source+" · current ELF SHA-256 "+view.build.statsIdentity.elf+(view.build.statsIdentity.linker?" · current linker SHA-256 "+view.build.statsIdentity.linker+" · project SHA-256 "+view.build.statsIdentity.projectSHA256:"");
  $("stats-registers").textContent="Actual "+fields.map(r=>r+": "+signed(registers[r])+" ("+hx(registers[r])+")").join(" · ");
  $("stats-output").textContent=out?"Actual linked "+(profile==="c-caller"?"observed result":"out")+" @ 0x"+out.address.toString(16)+": "+[0,8,16].map(i=>"+"+i+" "+signed(word(out.bytes,i))+" ("+hx(word(out.bytes,i))+")").join(" · "):"Actual out: unavailable; the named linked output extent was not verified.";
  $("stats-bytes").textContent=out?"Actual out bytes (hex): "+byteHex(out.bytes):"";
  $("stats-guards").textContent="Actual guard words: "+(profile==="c-caller"?(struct?"left "+hx(word(struct.bytes))+" · right "+hx(word(struct.bytes,32)):"unavailable"):Object.keys(widths).filter(n=>n!=="out"&&n!=="observed").map(n=>n+" "+(windows[n]?hx(word(windows[n].bytes)):"unavailable")).join(" · "));
  renderLiveStepSummary({current:"Actual inspect_result",last:"Actual "+regs.join(" · "),destination:values?"Actual out +0/+8/+16: "+values.join(" · "):"Actual out unavailable",interpretation:"Compare with expected case separately. Continue to finish."});
 };
}
