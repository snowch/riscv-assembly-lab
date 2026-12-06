// Copyright © 2026 Christopher Snow
import { renderLiveStepSummary } from "./live-step-summary.js";
const unsigned = value => value == null ? "unavailable" : BigInt.asUintN(64,BigInt(value)).toString();
const signed = value => value == null ? "unavailable" : BigInt.asIntN(64,BigInt(value)).toString();
const hex = value => value == null ? "unavailable" : "0x"+BigInt.asUintN(64,BigInt(value)).toString(16).padStart(16,"0");
const savedNames=Array.from({length:12},(_,i)=>"s"+i);
const same = (a,b) => a!=null&&b!=null&&BigInt(a)===BigInt(b);
export function createProjectCallTracker(boundaries) {
  const frames=[], rows=[];let lastPause=null;
  return {
    observe(event,build) {
      if(!build?.project||!event.state||event.pauseId===lastPause)return;
      lastPause=event.pauseId;
      const r=event.state.registers,pc=event.pc;
      const top=frames.at(-1);
      if(top&&same(top.returnPC,pc)){
        frames.pop();const savedPresent=savedNames.every(n=>r[n]!=null&&top.saved[n]!=null);
        rows.push({kind:"return",name:top.name,pc,a0:r.a0,a1:r.a1,a2:r.a2,sp:r.sp,entrySp:top.sp,
          savedMatch:savedPresent?savedNames.every(n=>same(r[n],top.saved[n])):null});
      }
      const entry=build.symbols.find(s=>boundaries.includes(s.name)&&same(s.address,pc));
      // Only a real linked function entry and actual observed ra can establish
      // a return target. Never guess a C prologue, a call offset or source line.
      if(entry&&build.disassembly.some(i=>same(i.address,r.ra))){
        const frame={kind:"entry",name:entry.name,pc,returnPC:r.ra,a0:r.a0,a1:r.a1,a2:r.a2,sp:r.sp,saved:Object.fromEntries(savedNames.map(n=>[n,r[n]]))};
        frames.push(frame);rows.push(frame);
      }
    },
    addresses:()=>frames.map(f=>f.returnPC),
    rows:()=>rows.map(r=>({...r})),
  };
}
export function projectReferenceMarkup(lesson,extraObservation=""){
 const explicit=Boolean(lesson?.projectDrafts?.explore?.buildOptions);
 const typedBare=lesson?.projectDrafts?.explore?.buildOptions?.target==="bare-metal";
 const staticDetail=lesson.staticFenceReference?'<section class="static-fence-concept" aria-label="Conceptual local synchronization"><strong>Conceptual, not a measured cache model</strong><div><span>Data stores visible to this hart</span><span>FENCE.I → subsequent local instruction fetch</span></div></section><details id="static-fence-detail" hidden><summary>Actual linked instructions and current result</summary><p id="static-fence-first"></p><p id="static-fence-fence"></p><p id="static-fence-second"></p><p id="static-fence-registers"></p><p id="static-fence-trace"></p><p id="static-fence-identity"></p></details>':"";
 const hartDetail=lesson.hartPairReference?'<details id="pair-details" hidden><summary>Actual two-hart observations</summary><p id="pair-registers"></p><p id="pair-memory"></p><ol id="pair-events"></ol><p id="pair-events-note"></p></details>':"";
 const controls=explicit?'<section id="project-artifact-observation" aria-label="Actual build artifacts"><p id="project-build-summary" role="status">No current artifacts. Assemble objects only or link without running the CPU.</p><div id="project-elf-summary" hidden></div><div id="project-object-summary" hidden></div><details id="project-assembly-artifacts" hidden><summary>Details — object hashes, commands and all records</summary><pre id="project-assembly-records" tabindex="0"></pre></details><details id="project-linked-artifacts" hidden><summary>Details — ELF hash and all records</summary><pre id="project-linked-records" tabindex="0"></pre>'+(lesson.id==="rebuild-exported-source"?'<button id="project-download-evidence" type="button" disabled>Download build evidence ZIP</button><p id="project-evidence-status">Source/options, actual objects and ELF, hashes and invocations. Source-only ZIP is the importable project.</p>':'')+'</details><details id="project-build-details"><summary>Build options</summary><p>'+(typedBare?'RV64IMA/Zicsr/Zifencei · LP64 (bare-metal).':'RV64GC · LP64D.')+' The editable linker script is <code id="project-script-name"></code> in the file list.</p>'+(typedBare?'<label>Hart count <select id="project-hart-count"><option value="1">One hart</option><option value="2">Two harts</option></select></label><p id="project-hart-availability">Selected runtime acceptance required for execution.</p>':'')+'<label><input id="project-assembler-relax" type="checkbox"> Assembler relaxation</label> <label><input id="project-linker-relax" type="checkbox"> Linker relaxation</label> <button id="project-options-restore" class="text-button" type="button">Restore build options</button></details></section>':'';
 return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">'+(explicit?"Actual project observations":"Actual linked project observations")+'</h2>'+controls+'<p id="project-observation-status" role="status">'+(explicit?"Run to result to observe CPU state.":"Run to result or Start debugging to observe the current project.")+ '</p>'+hartDetail+staticDetail+extraObservation+(explicit?'<details id="project-result-detail" hidden><summary>Detailed current register observation</summary><p id="project-artifact-result" hidden></p></details>':'<p id="project-result" hidden></p>')+'<details id="project-boundaries" hidden><summary>Actual call entries and returns</summary><ol id="project-boundary-rows"></ol><p>Each row is an observed worker pause, not an inferred C source line.</p></details><details id="project-artifacts" hidden><summary>'+(explicit?"Actual linked instructions, script and data labels":"Actual build commands, objects and linked instructions")+'</summary><p>Every object comes from a visible project file. TinyCC does not provide reliable C line mappings in this build.</p>'+(explicit?'<div hidden><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre></div>':'<h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre>')+'<h3>'+(explicit?"Linked data labels":"Objects and symbols")+'</h3><pre id="project-objects" tabindex="0"></pre><h3>Actual '+(explicit?"editable":"pinned")+' linker script (tool input)</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Linked machine instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';

}
// Present actual artifact records first; full audit records remain in Details.
const elfType=t=>({ET_REL:"ET_REL (relocatable object)",1:"ET_REL (relocatable object)",2:"ET_EXEC (executable)",3:"ET_DYN (shared object)"}[t]??"ELF type "+t);
const binding=b=>({0:"local",1:"global",2:"weak"}[b]??"binding "+b);
const sectionType=t=>({1:"PROGBITS",8:"NOBITS"}[t]??"type "+t);
const namedSections=sections=>sections.filter(s=>s.name&&(BigInt(s.flags)&2n)!==0n);
const relevantRelocation=(r,cfg)=>r.typeName?.startsWith("R_RISCV_CALL")||(cfg.artifactFocus==="pcrel"&&r.typeName?.startsWith("R_RISCV_PCREL_"))||(cfg.artifactFocus==="relax"&&r.typeName==="R_RISCV_RELAX");
const namedSymbols=(object,cfg)=>{
 const referenced=new Set(object.relocations.filter(r=>relevantRelocation(r,cfg)).map(r=>r.symbol.name).filter(Boolean));
 return object.symbols.filter(s=>s.name&&s.type!==3&&s.type!==4&&(!/^(?:\$|\.L)/.test(s.name)||referenced.has(s.name))).sort((a,b)=>Number(referenced.has(b.name))-Number(referenced.has(a.name))||Number(b.binding!==0)-Number(a.binding!==0));
};
const node=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
function objectRows(assembly,cfg){
 return assembly.objects.map(o=>{
  const row=node("section","","project-artifact-row");
  row.append(node("h3",o.name+" · "+elfType(o.type)));
  const symbols=namedSymbols(o,cfg);
  if(symbols.length)row.append(node("p",symbols.map(s=>s.name+" · "+(s.sectionIndex===0?"undefined":"defined ("+(s.sectionName??"section "+s.sectionIndex)+")")+" · "+binding(s.binding)).join(" / "),"project-artifact-symbols"));
  for(const r of o.relocations.filter(r=>relevantRelocation(r,cfg)))row.append(node("p",r.typeName+" · "+r.section+" + "+r.offset+" → "+(r.symbol.name||"(no named symbol)"),"project-artifact-relocation"));
  row.append(node("p",namedSections(o.sections).map(s=>s.name+" · "+sectionType(s.type)+" · "+s.size+" B"+(s.type===8?" (no initialized bytes)":"")).join(" / "),"project-artifact-sections"));
  return row;
 });
}
function linkedRows(elf,cfg,build){
 const row=node("section","","project-artifact-row");
 const sym=name=>{const matches=elf.symbols.filter(s=>s.name===name&&s.sectionIndex!==0);return matches.length===1?matches[0]:null;};
 row.append(node("h3",elfType(elf.type)+" · entry "+hex(elf.entry)));
 if(["elf","placement","rebuild"].includes(cfg.artifactFocus)){
  row.append(node("p","ELF magic "+elf.magic.map(b=>b.toString(16).padStart(2,"0")).join(" ")+" · "+(elf.elfClass===2?"ELF64":"class "+elf.elfClass)+" · "+(elf.encoding===1?"little-endian":"encoding "+elf.encoding)+" · "+(elf.machine===243?"RISC-V":"machine "+elf.machine)));
  const start=sym("_start");if(start)row.append(node("p","Linked _start "+hex(start.value)+(same(start.value,elf.entry)?" · matches ELF entry":" · differs from ELF entry")));
 }
 for(const s of namedSections(elf.sections))row.append(node("p",s.name+" · "+sectionType(s.type)+" · "+s.size+" B · linked address "+hex(s.address)+(s.type===8?" · NOBITS: no initialized file bytes":"")));
 if(["elf","placement","rebuild"].includes(cfg.artifactFocus)){
  for(const seg of elf.segments.filter(s=>s.type===1))row.append(node("p","PT_LOAD · "+(seg.flags&4?"R":"-")+(seg.flags&2?"W":"-")+(seg.flags&1?"X":"-")+" · virtual "+hex(seg.vaddr)+" · file "+seg.filesz+" B · memory "+seg.memsz+" B"));
 }
 if(cfg.artifactFocus==="pcrel"){
  const p=sym("anchor"),a=sym("item");
  if(p&&a){const d=BigInt(a.value)-BigInt(p.value),h=(d+2048n>=0n?(d+2048n)/4096n:(d+2048n-4095n)/4096n),l=d-4096n*h;
   row.append(node("p","Actual anchor (P) "+hex(p.value)+" · item (A) "+hex(a.value)));
   if(d>=-2147485696n&&d<=2147481599n)row.append(node("p","Calculated D=A−P = "+d+"; high "+h+"; low "+l+" (not extracted instruction fields)."));
   for(const i of build.disassembly.filter(i=>same(i.address,p.value)||same(i.address,BigInt(p.value)+4n)))row.append(node("p",hex(i.address)+" · "+(i.bytes?i.bytes+" · ":"")+i.text));
  }else row.append(node("p","Current anchor/item symbol pair unavailable."));
 }
 if(cfg.artifactFocus==="relax"){
  const call=sym("call_site"),ret=sym("return_here");
  if(call&&ret&&BigInt(ret.value)>BigInt(call.value)){
   row.append(node("p","Actual call_site "+hex(call.value)+" · return_here "+hex(ret.value)+" · linked span "+(BigInt(ret.value)-BigInt(call.value))+" bytes"));
   for(const i of build.disassembly.filter(i=>BigInt(i.address)>=BigInt(call.value)&&BigInt(i.address)<BigInt(ret.value)))row.append(node("p",hex(i.address)+" · "+(i.bytes?i.bytes+" · ":"")+i.text));
  }else row.append(node("p","Current call_site/return_here symbol pair unavailable."));
 }
 if(cfg.artifactFocus==="placement")for(const name of ["value","buffer"]){const s=sym(name);row.append(node("p",name+" · "+(s?hex(s.value):"unavailable")));}
 return [row];
}
export function mountProjectReference(root,lesson){
 const $=id=>root.querySelector("#"+id);let rendered=null,renderedAssembly=null,renderedElf=null;
 const resultId=$("project-result-detail")?"project-artifact-result":"project-result";
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 if(lesson.staticFenceReference){
  const detail=$("static-fence-detail"),link=document.querySelector('#chapter-live-step a[href="#number-observation"]');
  if(link){link.href="#static-fence-detail";link.textContent="Actual linked instructions";link.addEventListener("click",()=>{if(!detail.hidden)detail.open=true;});}
 }
 if(lesson.hartPairReference){
  const detail=$("pair-details"),link=document.querySelector('#chapter-live-step a[href="#number-observation"]');
  if(link){link.href="#pair-details";link.textContent="Actual observation and trace";link.addEventListener("click",()=>{if(!detail.hidden)detail.open=true;});}
 }
 return view=>{
  if(view.context.id!==lesson.id)return;
  const cfg=lesson.projectDrafts?.[view.activity]??{};
  const valid=!view.stale&&view.build?.project&&view.badge!=="Error";
  if($("project-build-summary")){
   const assembly=!view.stale&&view.badge!=="Error"&&view.badge!=="Stopped"?view.projectAssembly:null;
   const elf=valid?view.build.project.artifact?.elf:null;
   if($("project-download-evidence"))$("project-download-evidence").disabled=!elf||!view.build?.project?.artifactObjects;
   $("project-assembly-artifacts").hidden=!assembly;
   $("project-linked-artifacts").hidden=!elf;
   $("project-object-summary").hidden=!assembly;
   $("project-elf-summary").hidden=!elf;
   if(renderedAssembly!==assembly){renderedAssembly=assembly;$("project-object-summary").replaceChildren(...(assembly?objectRows(assembly,cfg):[]));}
   if(renderedElf!==elf){renderedElf=elf;$("project-elf-summary").replaceChildren(...(elf?linkedRows(elf,cfg,view.build):[]));}

   const defined=s=>s.sectionIndex===0?"undefined":s.sectionName??"section "+s.sectionIndex;
   const symbol=s=>s.name+" · binding "+s.binding+" · "+defined(s)+" · value "+s.value+" · size "+s.size;
   const section=s=>s.name+" · type "+(s.type===8?"NOBITS (no initialized bytes)":s.type)+" · offset "+s.offset+" · size "+s.size;
   set("project-build-summary",view.stale?"Files or options changed; earlier artifacts are not current.":assembly?assembly.objects.length+" actual assembled objects"+(elf?" · linked ELF "+elf.bytes+" bytes":" · no linked executable"):"No current artifacts.");
   set("project-assembly-records",assembly?[
    ...assembly.files.map(f=>f.name+" SHA-256 "+f.sha256),
    ...assembly.commands.map(c=>c.tool+" "+c.args.join(" ")),
    ...assembly.objects.map(o=>o.name+" · ET_REL type "+o.type+" · "+o.bytes+" bytes\nSHA-256 "+o.sha256+"\nSections\n"+o.sections.map(section).join("\n")+"\nSymbols\n"+o.symbols.map(symbol).join("\n")+"\nRelocations\n"+(o.relocations.length?o.relocations.map(r=>r.section+" + "+r.offset+" · "+r.typeName+" · "+r.symbol.name+" · addend "+r.addend).join("\n"):"No relocation records"))
    ,"Full records",JSON.stringify(assembly,null,2)].join("\n\n"):"");
   set("project-linked-records",elf?["ELF type "+elf.type+", class "+elf.elfClass+", machine "+elf.machine+", entry "+hex(elf.entry),"SHA-256 "+elf.sha256,"Sections",...elf.sections.map(s=>section(s)+" · linked address "+hex(s.address)),"Symbols",...elf.symbols.map(symbol),"Load segments",...elf.segments.map(s=>"Type "+s.type+" · flags "+s.flags+" · virtual address "+hex(s.vaddr)+" · file bytes "+s.filesz+" · memory bytes "+s.memsz),"Full records",JSON.stringify(elf,null,2)].join("\n"):"");
  }
  $("project-artifacts").hidden=!valid;
  if(valid&&rendered!==view.build){
   rendered=view.build;
   const p=view.build.project;
   set("project-commands",p.commands.map(c=>c.tool+" "+c.args.join(" ")).join("\n"));
   const objects=p.objects.map(o=>o.name+" · "+o.bytes+" bytes\n"+o.symbols.map(s=>s.name+" · "+(s.section===0?"undefined":"defined, section "+s.section)).join("\n")).join("\n\n");
   const labels=cfg.dataLabels?.map(name=>{
     const symbol=p.dataSymbols?.find(s=>s.name===name);
     return name+" · "+(symbol?hex(symbol.address):"unavailable");
   });
   set("project-objects",($("project-build-summary")?"":objects)+(labels?.length?"\n\nCurrent linked data labels (addresses, not declared extent)\nProgram memory base · "+hex(view.build.data)+"\n"+labels.join("\n"):""));
   set("project-linker-script",p.linkerScript);
   set("project-disassembly",view.build.disassembly.map(i=>hex(i.address)+"  "+(i.bytes?i.bytes+"  ":"")+i.text).join("\n"));
  }else if(!valid){rendered=null;for(const id of ["project-commands","project-objects","project-linker-script","project-disassembly"])set(id,"");}
  if(lesson.staticFenceReference){
   const a=view.state?.staticFence,b=view.build?.staticFenceIdentity,linked=view.build?.project?.staticFence,r=view.state?.registers;
   const current=valid&&linked&&view.paused&&!view.busy&&a&&b&&r&&a.runId===b.runId&&a.elfSHA256===b.elfSHA256&&
    a.projectSHA256===b.projectSHA256&&a.projectOperation===b.projectOperation&&a.pauseId===view.pauseId&&same(a.pc,view.pc)&&view.build.project.hartCount===1;
   $("static-fence-detail").hidden=!current;$(resultId).hidden=true;if($("project-result-detail"))$("project-result-detail").hidden=true;$("project-boundaries").hidden=true;
   if(!current){for(const key of ["first","fence","second","registers","trace","identity"])set("static-fence-"+key,"");
    set("project-observation-status",view.stale?"Source/options changed; rebuild the static project.":view.badge==="Stopped"?"Stopped; current result cleared.":"Run to result, or debug the ordinary static project.");renderLiveStepSummary();return;}
   const result=a.atResult&&same(linked.result,view.pc);
   const row=(name,reading)=>"Linked "+name+" at "+hex(reading.address)+" · "+reading.text+" · bytes "+reading.bytes;
   for(const name of ["first","fence","second"])set("static-fence-"+name,row(name,linked.rows[name]));
   set("static-fence-registers","Actual s0 "+signed(r.s0)+" · s1 "+signed(r.s1));
   const executed=a.executedFence&&same(a.executedFence.from,linked.fence)&&same(a.executedFence.to,view.pc);
   set("static-fence-trace",executed?"Actual Step executed linked FENCE.I from "+hex(a.executedFence.from)+" to "+hex(a.executedFence.to)+".":"Linked FENCE.I is not an execution trace at this pause.");
   set("static-fence-identity","Current linked ELF SHA-256 "+a.elfSHA256+" · project SHA-256 "+a.projectSHA256);
   set("project-observation-status",result?"Actual linked inspect_result. Stop to end the held checkpoint. No cache-state measurement.":"Actual current linked instruction.");
   renderLiveStepSummary({current:result?"Actual inspect_result":"Current PC "+hex(view.pc),last:executed?"Actual Step executed FENCE.I":"Linked FENCE.I (not a trace)",destination:"Actual s0 "+signed(r.s0)+" · s1 "+signed(r.s1),interpretation:result?"Stop to end held checkpoint.":"Step or Continue."});return;
  }
  if(lesson.hartPairReference){
   const single=lesson.singleReservationReference&&view.activity==="single";
   const picker=document.getElementById("pair-hart-select"),label=document.getElementById("pair-select-label");
   const detail=$("pair-details"),detailTitle=detail.querySelector("summary");
   if(single){
    const a=view.state?.singleReservation,b=view.build?.singleReservationIdentity,r=view.state?.registers,
     binding=view.build?.project?.singleCounter;
    const actual=valid&&view.paused&&!view.busy&&a&&b&&r&&a.runId===b.runId&&a.elfSHA256===b.elfSHA256&&
      a.projectSHA256===b.projectSHA256&&a.projectOperation===b.projectOperation&&a.pauseId===view.pauseId&&a.pc===view.pc&&view.build.project.hartCount===1;
    const result=actual&&a.atResult&&view.build.symbols.some(s=>s.name==="inspect_result"&&same(s.address,view.pc));
    const word=result&&a.counter&&binding?.extent===8&&same(a.counter.address,binding.address)&&same(r.s1,binding.address)&&
      a.counter.bytes?.length===8&&a.counter.bytes.every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&
      same(a.counter.value,a.counter.bytes.reduce((n,x,i)=>n|(BigInt(x)<<BigInt(i*8)),0n))?a.counter:null;
    label.hidden=true;picker.disabled=true;detail.hidden=!actual;detailTitle.textContent="Actual one-hart observations";
    $(resultId).hidden=true;if($("project-result-detail"))$("project-result-detail").hidden=true;
    $("project-boundaries").hidden=true;$("pair-events").replaceChildren();
    for(const key of ["pair-registers","pair-memory","pair-events-note"])set(key,"");
    if(!actual){set("project-observation-status",view.badge==="Finished"?"One hart reached linked park; live readings cleared.":view.badge==="Stopped"?"Stopped; no current result.":view.stale?"Source or options changed. Run again.":"Run the actual one-hart program.");renderLiveStepSummary();return;}
    const status=result?signed(r.t4):"unavailable",value=result?signed(r.t5):"unavailable",ram=signed(word?.value);
    set("project-observation-status",result?"One hart paused at actual inspect_result. Continue to park.":"One hart paused at a current instruction.");
    set("pair-registers","One hart · PC "+view.pc+" · t4 "+signed(r.t4)+" · t5 "+signed(r.t5));
    set("pair-memory",word?"Actual counter "+ram+" · "+word.address+" · bytes "+word.bytes.map(x=>x.toString(16).padStart(2,"0")).join(" "):"Actual counter unavailable at this pause.");
    set("pair-events-note",result?"In the starter, t4 is SC status; t5 is the loaded value. Edited source may use these registers differently. The displayed RAM is a separate linked-byte observation.":"At earlier pauses, t4 and t5 are current raw register values.");
    renderLiveStepSummary({current:"One hart · PC "+hex(view.pc),last:result?"Actual t4 = "+status:"Current t4 = "+signed(r.t4),destination:result?"t5 "+value+" · RAM "+ram:"Current t5 = "+signed(r.t5),interpretation:result?"Continue to park.":"Step or Continue."});return;
   }
   detailTitle.textContent="Actual two-hart observations and trace";
   const p=view.state?.pairObservation,b=view.build?.pairIdentity;
   const diagnostic=lesson.id==="reservation-retry"&&view.activity==="diagnostic";
   const actual=valid&&view.paused&&!view.busy&&p&&b&&p.runId===b.runId&&p.elfSHA256===b.elfSHA256&&
     p.projectSHA256===b.projectSHA256&&p.projectOperation===b.projectOperation&&p.pauseId===view.pauseId&&
     p.peerPolicy==="both-paused"&&p.harts?.[p.selectedHart]?.pc===view.pc&&p.harts.length===2&&Boolean(p.diagnostic)===diagnostic;
   label.hidden=!actual;picker.disabled=!actual;$( "pair-details").hidden=!actual;
   $(resultId).hidden=true;if($("project-result-detail"))$("project-result-detail").hidden=true;
   $("project-boundaries").hidden=true;
   if(!actual){
    for(const key of ["pair-registers","pair-memory","pair-events-note"])set(key,"");
    $("pair-events").replaceChildren();
    set("project-observation-status",view.badge==="Finished"?"Both harts reached linked park; live readings cleared.":view.badge==="Stopped"?"Stopped; no current result. Start a fresh normal Run.":view.badge==="Error"?"No current result; see build/execution messages. Start a fresh normal Run.":view.badge==="Linked"?"Linked actual ELF; no CPU observation.":view.stale?"Source or options changed. Run again.":"Run to result or Start debugging to observe actual harts.");
    renderLiveStepSummary();return;
   }
   const h=p.harts[p.selectedHart],peer=p.harts[1-p.selectedHart],short=v=>v==null?"unavailable":"0x"+BigInt(v).toString(16);
   picker.value=String(h.hart);const last=p.events.at(-1),atResult=view.build.symbols.some(s=>s.name==="inspect_result"&&same(s.address,p.harts[0].pc));
   const v=n=>n==null?"unavailable":BigInt.asIntN(64,BigInt(n)).toString();
   const lockLesson=lesson.id==="lock-acquire-release",repair=lesson.id==="shared-counter-repair";
   const reservation=lesson.id==="reservation-retry"||repair&&p.events.some(e=>["lr","sc"].includes(e.kind));
   const lrsc=e=>e?.kind==="lr"?"H"+e.hart+" LR read "+v(e.returned)+(e.reservationActive?" · reserved":" · no reservation"):
      e?.kind==="sc"?"H"+e.hart+" SC status "+v(e.status)+" · RAM "+v(e.oldMemory)+"→"+v(e.newMemory):null;
   const step=last?.kind==="amoadd"?"Actual H"+last.hart+" AMO returned "+v(last.returned)+"; RAM "+v(last.newMemory):
      last?"Actual H"+last.hart+" "+last.kind+"; RAM "+v(last.newMemory):(lesson.id==="rvwmo-message-passing"?"No observed received-value access yet.":"No observed counter access yet.");
   const counter=(lesson.id==="rvwmo-message-passing"?"Received value ":"Shared counter ")+v(p.counter?.value),lockReading=lockLesson?" · Lock "+v(p.lock?.value):"";
   set("project-observation-status",atResult?"Both harts paused at actual hart 0 inspect_result; Continue to park.":diagnostic?"Both harts paused; Step advances the selected hart and holds peer instructions/registers. The shared numerical store may clear the other reservation.":reservation?"Both harts paused; Step advances the selected hart and holds peer instructions/registers. A successful shared SC may clear the peer reservation.":"Both harts paused; Step advances the selected hart and holds the peer paused, not physical concurrent timing.");
   set("pair-registers",p.harts.map(x=>"Hart "+x.hart+" · ID "+v(x.hartId)+" · PC "+x.pc+" · t2 "+x.registers.t2+
     (reservation?" · t3 "+x.registers.t3+" · t4 "+x.registers.t4+(diagnostic?" · t5 "+x.registers.t5:"")+" · reservation "+(x.reservation?.active?x.reservation.address:"none"):"")).join(" / "));
   const doneBytes=p.done?.bytes;
   const doneWords=doneBytes?.length===8?new DataView(Uint8Array.from(doneBytes).buffer):null;
   const done=doneWords?"H0 "+doneWords.getUint32(0,true)+" · H1 "+doneWords.getUint32(4,true):"H0 unavailable · H1 unavailable";
   set("pair-memory",counter+" · "+(p.counter?p.counter.address+" · bytes "+p.counter.bytes.map(x=>x.toString(16).padStart(2,"0")).join(" "):"unavailable")+(diagnostic?" · handshake (32 bits each): ready "+v(p.handshake?.ready)+" · done "+v(p.handshake?.done)+(p.handshake?" · "+p.handshake.address+" · bytes "+p.handshake.bytes.map(x=>x.toString(16).padStart(2,"0")).join(" "):""):" · done words (32 bits each): "+done)+(lockLesson?" · lock (32 bits) "+v(p.lock?.value)+(p.lock?" · "+p.lock.address+" · bytes "+p.lock.bytes.map(x=>x.toString(16).padStart(2,"0")).join(" "):""):""));
   $("pair-events").replaceChildren(...p.events.map(e=>node("li",e.kind==="lr"?"H"+e.hart+" LR at "+e.pc+" · read "+v(e.returned)+" · actual RAM "+v(e.oldMemory)+"→"+v(e.newMemory)+" · reservation "+(e.reservationActive?e.reservationAddress:"none"):
     e.kind==="sc"?"H"+e.hart+" SC at "+e.pc+" · candidate "+v(e.candidate)+" · status "+v(e.status)+" · actual RAM "+v(e.oldMemory)+"→"+v(e.newMemory)+(e.peerReservationCleared?" · peer reservation cleared":""):
     e.kind==="acquire"?"H"+e.hart+" acquire at "+e.pc+" · returned old "+v(e.returned)+" · actual lock "+v(e.oldMemory)+"→"+v(e.newMemory)+(e.returned==null?" · outcome unavailable":BigInt(e.returned)===0n?" · enters critical section":" · retries"):
     e.kind==="release"?"H"+e.hart+" release at "+e.pc+" · actual lock "+v(e.oldMemory)+"→"+v(e.newMemory):
     diagnostic&&e.kind==="store"?"H"+e.hart+" store at "+e.pc+" · actual RAM "+v(e.oldMemory)+"→"+v(e.newMemory)+(e.peerReservationCleared?" · peer reservation cleared":""):
     "H"+e.hart+" "+e.kind+" at "+e.pc+" · returned "+v(e.returned)+" · actual RAM before "+v(e.oldMemory)+" / after "+v(e.newMemory)+(lockLesson?" · actual lock "+v(e.lockAtAccess):""))));
   set("pair-events-note",p.eventsTruncated?"First 256 recorded counter events; more may have occurred.":diagnostic?"Actual selected ISA steps; nonzero SC means no store. This is the separate one-attempt diagnostic, not the retry loop. t4 is raw at other pauses.":reservation?"Actual selected ISA steps; SC status 0 means success, nonzero means retry. t4 is a raw register at other pauses. Not physical concurrent timing.":"Actual selected ISA steps; not physical concurrent timing.");
   // Show the last AMO rather than the unrelated final result load when appropriate.
   const amo=p.events.filter(e=>e.kind==="amoadd").at(-1),order=p.events.slice(0,4).map(e=>"H"+e.hart+" "+e.kind).join(" → ");
   const lastReservation=p.events.filter(e=>e.kind==="lr"||e.kind==="sc").at(-1);
   const lastLock=p.events.filter(e=>["acquire","release"].includes(e.kind)).at(-1);
   const lastPrefix=p.eventsTruncated?"Last recorded ":"Last ";
   const lastRelevant=lockLesson?(lastLock?lastPrefix+"H"+lastLock.hart+" "+lastLock.kind+": lock "+v(lastLock.newMemory):"No lock operation observed."):
     reservation?(lastReservation?lastPrefix+lrsc(lastReservation):"No LR/SC observed."):
     (lesson.id==="atomic-add"||repair)&&amo?lastPrefix+"H"+amo.hart+" AMO: old "+v(amo.returned)+" · RAM "+v(amo.newMemory):
     repair&&!p.events.some(e=>e.kind==="store")?"No atomic/SC operation observed.":(lesson.id==="two-harts-shared-word"||repair)&&order?order:step;
   const diagnosticLR=diagnostic&&atResult?p.events.find(e=>e.hart===0&&e.kind==="lr"):null,
     diagnosticStore=diagnostic&&atResult?p.events.find(e=>e.hart===1&&e.kind==="store"):null;
   renderLiveStepSummary({current:diagnosticLR?"H0 LR read "+v(diagnosticLR.returned):"Selected H"+h.hart+" PC "+short(h.pc),inputs:diagnosticStore?"H1 stored "+v(diagnosticStore.newMemory):"Peer H"+peer.hart+" "+short(peer.pc)+" · paused",
     last:lastRelevant,destination:counter+lockReading,interpretation:atResult?"Continue to park.": "Step selected; peer held."});
   return;
  }
  const current=valid&&view.paused&&!view.busy&&view.state&&view.pc!=null;
  const rows=current?view.projectTrace??[]:[];
  $("project-boundaries").hidden=!rows.length;
  $("project-boundary-rows").replaceChildren(...rows.map(r=>{
   const li=document.createElement("li");
   const entryFields=cfg.entryRegistersByFunction?.[r.name]??cfg.entryRegisters??["a0","a1"],returnFields=cfg.returnRegistersByFunction?.[r.name]??cfg.returnRegisters??["a0"];
   const readings=fields=>fields.map(n=>n+" = "+(cfg.unsignedBoundaryRegisters?.includes(n)?unsigned(r[n]):signed(r[n]))+
      (r.kind==="return"&&cfg.hexReturnRegisters?.includes(n)?" unsigned · "+hex(r[n]):"")).join(" · ");
   const saved=cfg.checkSaved&&r.kind==="return"?" · "+(r.savedMatch==null?"saved register comparison unavailable":r.savedMatch?"s0–s11 match entry":"saved registers differ from entry"):"";
   li.textContent=r.kind==="entry"?r.name+" entry at "+hex(r.pc)+(entryFields.length?" · "+readings(entryFields):"")+" · sp = "+hex(r.sp)+" · ra = "+hex(r.returnPC):
    r.name+" actual return at "+hex(r.pc)+" · "+readings(returnFields)+" · sp = "+hex(r.sp)+(same(r.sp,r.entrySp)?" (matches entry SP)":" (differs from entry SP)")+saved;
   return li;
  }));
  $(resultId).hidden=!current;
  if($("project-result-detail"))$("project-result-detail").hidden=!current;
  if(!current){
   set(resultId,"");set("project-observation-status",view.stale?"Source changed; rebuild the complete project.":view.badge==="Error"?"Build or execution failed; see diagnostics.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Assembled"?"Actual objects assembled; no executable or CPU observation.":view.badge==="Linked"?"Actual linked executable; no CPU observation yet.":view.badge==="Finished"?"Finished; live readings cleared.":"Run to result or Start debugging to observe the current project.");
   renderLiveStepSummary();return;
  }
  const r=view.state.registers,checkpoint=view.build.symbols.find(s=>s.name==="inspect_result");
  const atResult=checkpoint&&same(checkpoint.address,view.pc);
  const latest=rows.at(-1),entry=latest&&same(latest.pc,view.pc)&&latest.kind==="entry",returned=latest&&same(latest.pc,view.pc)&&latest.kind==="return";
  const boundaryReading=n=>cfg.unsignedBoundaryRegisters?.includes(n)?unsigned(r[n]):signed(r[n]);
  const reading=n=>(cfg.unsignedResults?.includes(n)?unsigned(r[n]):signed(r[n]))+(cfg.hexResults?.includes(n)?" unsigned · "+hex(r[n]):"");
  const destination=atResult?"Actual "+(cfg.results??["s1"]).map(n=>n+" = "+reading(n)).join(" · ")+(same(view.state.initial?.sp,r.sp)?" · sp matches actual entry":" · compare entry/current sp"):
   entry?"Actual "+latest.name+" entry"+(cfg.entryRegistersByFunction?.[latest.name]??cfg.entryRegisters??["a0","a1"]).map(n=>" · "+n+" = "+boundaryReading(n)).join(""):
   returned?"Actual "+latest.name+" return · "+(cfg.returnRegistersByFunction?.[latest.name]??cfg.returnRegisters??["a0"]).map(n=>n+" = "+boundaryReading(n)+(cfg.hexReturnRegisters?.includes(n)?" unsigned · "+hex(r[n]):"")).join(" · "):"Actual "+(cfg.stepRegisters??["a0","a1"]).map(n=>n+" = "+(n==="ra"||n==="t0"&&["pcrel","placement"].includes(cfg.artifactFocus)||n==="t1"&&cfg.artifactFocus==="placement"?hex(r[n]):signed(r[n]))).join(" · ");
  set(resultId,destination+" · current sp "+hex(r.sp));set("project-observation-status",atResult?"Paused at actual inspect_result.":"Paused at actual linked instruction.");
  renderLiveStepSummary({current:"Paused at "+(atResult?"inspect_result · ":"")+hex(view.pc),inputs:"",last:"",destination,interpretation:null});
 };
}
