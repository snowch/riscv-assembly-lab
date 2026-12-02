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
export function projectReferenceMarkup(lesson){
 const explicit=Boolean(lesson?.projectDrafts?.explore?.buildOptions);
 const controls=explicit?'<details id="project-build-details"><summary>Build options and artifact inspection</summary><p>RV64GC · LP64D. The editable linker script is <code id="project-script-name"></code> in the file list.</p><label><input id="project-assembler-relax" type="checkbox"> Assembler relaxation</label> <label><input id="project-linker-relax" type="checkbox"> Linker relaxation</label> <button id="project-options-restore" class="text-button" type="button">Restore build options</button><p>Secondary build-only actions do not run the CPU.</p><button id="project-assemble" type="button">Assemble objects only</button> <button id="project-link" type="button">Assemble and link only</button><p id="project-build-summary" role="status">No current artifacts.</p><details id="project-assembly-artifacts" hidden><summary>Actual object sections, symbols and relocations</summary><pre id="project-assembly-records" tabindex="0"></pre></details><details id="project-linked-artifacts" hidden><summary>Actual ELF header, sections and load segments</summary><pre id="project-linked-records" tabindex="0"></pre></details></details>':'';
 return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual linked project observations</h2><p id="project-observation-status" role="status">Run to result or Start debugging to observe the current project.</p><p id="project-result" hidden></p>'+controls+'<details id="project-boundaries" hidden><summary>Actual call entries and returns</summary><ol id="project-boundary-rows"></ol><p>Each row is an observed worker pause, not an inferred C source line.</p></details><details id="project-artifacts" hidden><summary>Actual build commands, objects and linked instructions</summary><p>Every object comes from a visible project file. TinyCC does not provide reliable C line mappings in this build.</p><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre><h3>Objects and symbols</h3><pre id="project-objects" tabindex="0"></pre><h3>Actual '+(explicit?"editable":"pinned")+' linker script (tool input)</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Linked machine instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';
}
export function mountProjectReference(root,lesson){
 const $=id=>root.querySelector("#"+id);let rendered=null;
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 return view=>{
  if(view.context.id!==lesson.id)return;
  const cfg=lesson.projectDrafts?.[view.activity]??{};
  const valid=!view.stale&&view.build?.project&&view.badge!=="Error";
  if($("project-build-summary")){
   const assembly=!view.stale&&view.badge!=="Error"&&view.badge!=="Stopped"?view.projectAssembly:null;
   const elf=valid?view.build.project.artifact?.elf:null;
   $("project-assembly-artifacts").hidden=!assembly;
   $("project-linked-artifacts").hidden=!elf;
   const defined=s=>s.sectionIndex===0?"undefined":s.sectionName??"section "+s.sectionIndex;
   const symbol=s=>s.name+" · binding "+s.binding+" · "+defined(s)+" · value "+s.value+" · size "+s.size;
   const section=s=>s.name+" · type "+(s.type===8?"NOBITS (no initialized bytes)":s.type)+" · offset "+s.offset+" · size "+s.size;
   set("project-build-summary",view.stale?"Files or options changed; earlier artifacts are not current.":assembly?assembly.objects.length+" actual assembled objects"+(elf?" · linked ELF "+elf.bytes+" bytes":" · no linked executable"):"No current artifacts.");
   set("project-assembly-records",assembly?[
    ...assembly.files.map(f=>f.name+" SHA-256 "+f.sha256),
    ...assembly.commands.map(c=>c.tool+" "+c.args.join(" ")),
    ...assembly.objects.map(o=>o.name+" · ET_REL type "+o.type+" · "+o.bytes+" bytes\nSHA-256 "+o.sha256+"\nSections\n"+o.sections.map(section).join("\n")+"\nSymbols\n"+o.symbols.map(symbol).join("\n")+"\nRelocations\n"+(o.relocations.length?o.relocations.map(r=>r.section+" + "+r.offset+" · "+r.typeName+" · "+r.symbol.name+" · addend "+r.addend).join("\n"):"No relocation records"))
   ].join("\n\n"):"");
   set("project-linked-records",elf?["ELF type "+elf.type+", class "+elf.elfClass+", machine "+elf.machine+", entry "+hex(elf.entry),"SHA-256 "+elf.sha256,"Sections",...elf.sections.map(s=>section(s)+" · linked address "+hex(s.address)),"Symbols",...elf.symbols.map(symbol),"Load segments",...elf.segments.map(s=>"Type "+s.type+" · flags "+s.flags+" · virtual address "+hex(s.vaddr)+" · file bytes "+s.filesz+" · memory bytes "+s.memsz)].join("\n"):"");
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
   set("project-objects",objects+(labels?.length?"\n\nCurrent linked data labels (addresses, not declared extent)\nProgram memory base · "+hex(view.build.data)+"\n"+labels.join("\n"):""));
   set("project-linker-script",p.linkerScript);
   set("project-disassembly",view.build.disassembly.map(i=>hex(i.address)+"  "+i.text).join("\n"));
  }else if(!valid){rendered=null;for(const id of ["project-commands","project-objects","project-linker-script","project-disassembly"])set(id,"");}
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
  $("project-result").hidden=!current;
  if(!current){
   set("project-result","");set("project-observation-status",view.stale?"Source changed; rebuild the complete project.":view.badge==="Error"?"Build or execution failed; see diagnostics.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Assembled"?"Actual objects assembled; no executable or CPU observation.":view.badge==="Linked"?"Actual linked executable; no CPU observation yet.":view.badge==="Finished"?"Finished; live readings cleared.":"Run to result or Start debugging to observe the current project.");
   renderLiveStepSummary();return;
  }
  const r=view.state.registers,checkpoint=view.build.symbols.find(s=>s.name==="inspect_result");
  const atResult=checkpoint&&same(checkpoint.address,view.pc);
  const latest=rows.at(-1),entry=latest&&same(latest.pc,view.pc)&&latest.kind==="entry",returned=latest&&same(latest.pc,view.pc)&&latest.kind==="return";
  const boundaryReading=n=>cfg.unsignedBoundaryRegisters?.includes(n)?unsigned(r[n]):signed(r[n]);
  const reading=n=>(cfg.unsignedResults?.includes(n)?unsigned(r[n]):signed(r[n]))+(cfg.hexResults?.includes(n)?" unsigned · "+hex(r[n]):"");
  const destination=atResult?"Actual "+(cfg.results??["s1"]).map(n=>n+" = "+reading(n)).join(" · ")+(same(view.state.initial?.sp,r.sp)?" · sp matches actual entry":" · compare entry/current sp"):
   entry?"Actual "+latest.name+" entry"+(cfg.entryRegistersByFunction?.[latest.name]??cfg.entryRegisters??["a0","a1"]).map(n=>" · "+n+" = "+boundaryReading(n)).join(""):
   returned?"Actual "+latest.name+" return · "+(cfg.returnRegistersByFunction?.[latest.name]??cfg.returnRegisters??["a0"]).map(n=>n+" = "+boundaryReading(n)+(cfg.hexReturnRegisters?.includes(n)?" unsigned · "+hex(r[n]):"")).join(" · "):"Actual a0 = "+signed(r.a0)+" · a1 = "+signed(r.a1);
  set("project-result",destination+" · current sp "+hex(r.sp));set("project-observation-status",atResult?"Paused at actual inspect_result.":"Paused at actual linked instruction.");
  renderLiveStepSummary({current:"Paused at "+(atResult?"inspect_result · ":"")+hex(view.pc),inputs:"",last:"",destination,interpretation:null});
 };
}
