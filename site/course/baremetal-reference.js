// Copyright © 2026 Christopher Snow
// Bounded local 12.1 reference: same approved project shell; actual worker
// output, linked entry and current pause, never a simulated teaching result.
import { projectReferenceMarkup } from "./project-reference.js";
import { renderLiveStepSummary } from "./live-step-summary.js";
const hex = value => value == null ? "unavailable" : "0x" + BigInt(value).toString(16).padStart(16,"0");
const same = (a,b) => a != null && b != null && BigInt(a) === BigInt(b);
export function baremetalReferenceMarkup(lesson){
 if(lesson?.typedBootReference)return projectReferenceMarkup(lesson,'<section id="typed-boot-observation" aria-label="Actual UART observation"><p id="boot-entry"></p><p id="baremetal-result" hidden></p><pre id="project-uart" aria-label="Actual UART text" hidden></pre><p id="boot-registers" hidden></p><p id="boot-park" hidden></p><p id="boot-identity" hidden></p><p id="project-uart-scope">Supported text: printable ASCII and CR/LF. NUL is the runtime empty sentinel and is not reliably observable.</p><details id="boot-target-detail"><summary>Browser entry and separate QEMU boot record</summary><p>The browser begins at the actual direct ELF entry, not a hardware reset or ROM handoff. The independently recorded external QEMU virt boot is a different target; see the <a href="https://github.com/snowch/riscv-assembly-lab/issues/113#issuecomment-7300776576">historical actual boot and UART evidence</a>. Linked segment declarations are available in the actual artifact details. No browser ROM trace or physical timing claim.</p></details></section>');

  return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual UART and linked project observations</h2><p id="project-observation-status" role="status">Run to result or Start debugging to observe the current project.</p><p id="baremetal-result" hidden></p><pre id="project-uart" aria-label="Actual UART text" hidden></pre><p id="project-uart-scope">Supported observation: printable ASCII and CR/LF. The runtime uses zero as its empty sentinel, so NUL is not reliably observable; other values are outside this text qualification.</p><details id="project-artifacts" hidden><summary>Actual build commands, entry and linked instructions</summary><p>The browser begins at the actual ELF entry, not a hardware reset or ROM handoff.</p><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre><h3>Actual visible linker input</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Actual loaded segments and linked instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';
}
function mountTypedBoot(root,lesson){
 const $=id=>root.querySelector("#"+id),set=(id,value="")=>$(id).textContent=value;
 return view=>{
  if(view.context.id!==lesson.id)return;
  const b=view.build?.typedBootIdentity,a=view.state?.bootObservation,park=view.parkObservation,p=park?.bootObservation;
  const valid=!view.stale&&view.build?.project?.hartCount===1&&b&&!["Error","Stopped"].includes(view.badge);
  const identity=x=>valid&&x&&x.runId===b.runId&&x.elfSHA256===b.elfSHA256&&x.projectSHA256===b.projectSHA256&&x.projectOperation===b.projectOperation&&same(x.entryPC,view.build.elfMetadata.entry);
  const current=identity(a)&&view.paused&&!view.busy&&a.pauseId===view.pauseId&&same(a.pc,view.pc);
  const finished=identity(p)&&view.badge==="Finished"&&park.projectOperation===b.projectOperation;
  const actual=current?a:finished?p:null;
  $("project-result-detail").hidden=true;$("project-artifact-result").hidden=true;
  for(const id of ["baremetal-result","project-uart","boot-registers","boot-park","boot-identity"])$(id).hidden=true;
  if(!actual){
   for(const id of ["boot-entry","baremetal-result","project-uart","boot-registers","boot-park","boot-identity"])set(id);
   set("project-observation-status",view.stale?"Files changed; rebuild the complete project.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Linked"?"Actual ELF linked; no UART run observed.":"Run to result or Start debugging to observe current UART output.");
   renderLiveStepSummary();return;
  }
  const entry="Actual direct ELF entry "+hex(actual.entryPC);
  set("boot-entry",entry);
  const output=view.output??"",supported=actual.supported===true&&actual.observedBytes===output.length;
  const count=supported?actual.observedBytes+" "+(actual.observedBytes===1?"byte":"bytes"):"unsupported text; count unavailable";
  const summary=(current?"Actual UART so far: ":"Actual final UART: ")+count+" · "+JSON.stringify(output.length>24?output.slice(0,24)+"…":output);
  set("baremetal-result",summary+(output.length>24?" (preview; complete text below)":""));$("baremetal-result").hidden=false;
  set("project-uart",output);$("project-uart").hidden=false;
  set("boot-identity","Current ELF SHA-256 "+actual.elfSHA256+" · project SHA-256 "+actual.projectSHA256);$("boot-identity").hidden=false;
  if(current){
   const r=view.state.registers,checkpoint=view.build.symbols.find(s=>s.name==="inspect_result"),atResult=checkpoint&&same(checkpoint.address,view.pc);
   $("boot-registers").hidden=false;set("boot-registers","Actual PC "+hex(view.pc)+" · s0 "+hex(r.s0)+" · s1 "+hex(r.s1)+" · sp "+hex(r.sp)+" · sp mod 16 "+(BigInt(r.sp)%16n));
   set("project-observation-status",atResult?"Paused at actual inspect_result. Continue for actual final UART drain.":"Paused at actual linked instruction.");
   renderLiveStepSummary({current:entry,last:atResult?"Paused at inspect_result":"Current PC "+hex(view.pc),destination:summary,interpretation:atResult?"Continue for final UART drain.":"Step or Continue."});
  }else{
   $("boot-park").hidden=false;set("boot-park","Actual park "+park.arrivalPC+" · after drain "+park.afterPC+" · bounded "+park.drainCycles+" cycles, not physical timing or OS exit.");
   set("project-observation-status","Completed bounded actual UART observation after reaching park.");
   renderLiveStepSummary({current:"Actual park "+park.arrivalPC,destination:summary,interpretation:"After bounded drain; not physical timing."});
  }
 };
}
export function mountBaremetalReference(root,lesson){
 if(lesson.typedBootReference)return mountTypedBoot(root,lesson);
 const $=id=>root.querySelector("#"+id);
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 let rendered=null;
 return view=>{
  if(view.context.id!==lesson.id)return;
  const valid=!view.stale&&view.build?.project&&view.badge!=="Error"&&view.badge!=="Stopped";
  $("project-artifacts").hidden=!valid;
  if(valid&&rendered!==view.build){
   rendered=view.build;const p=view.build.project;
   set("project-commands","GNU as "+p.buildOptions.assemblerArgs.join(" ")+"\nGNU ld "+p.buildOptions.linkerArgs.join(" "));
   set("project-linker-script",p.files["lab.ld"]);
   set("project-disassembly","ELF entry "+hex(view.build.entry)+"\n"+view.build.segments.map(s=>hex(s.address)+" · "+s.fileSize+" file bytes · "+s.memorySize+" memory bytes").join("\n")+"\n\n"+view.build.disassembly.map(i=>hex(i.address)+"  "+i.text).join("\n"));
  }else if(!valid){rendered=null;for(const id of ["project-commands","project-linker-script","project-disassembly"])set(id,"");}
  const current=valid&&view.paused&&!view.busy&&view.state&&view.pc!=null;
  const finished=valid&&view.badge==="Finished"&&view.parkObservation;
  $("baremetal-result").hidden=!(current||finished);
  $("project-uart").hidden=!(current||finished);
  if(!current&&!finished){
   set("baremetal-result","");set("project-uart","");
   set("project-observation-status",view.stale?"Source changed; rebuild the complete project.":view.badge==="Error"?"Build or execution failed; see diagnostics.":view.badge==="Stopped"?"Stopped; live readings cleared.":"Run to result or Start debugging to observe the current project.");
   renderLiveStepSummary();return;
  }
  set("project-uart",view.output);
  const uart=view.uartObservation;
  const observation=(prefix)=>uart?.supported
    ? prefix+" "+uart.observedBytes+" observed bytes · "+JSON.stringify(view.output)
    : "UART text outside supported range; no byte-count claim · "+JSON.stringify(view.output);
  if(finished){
   const summary=observation("Actual UART:");
   set("baremetal-result",summary+" · reached park; this is not OS exit.");
   set("project-observation-status","Completed bounded actual UART observation after reaching park.");
   renderLiveStepSummary({current:"Actual park "+view.parkObservation.arrivalPC,destination:summary,interpretation:"Observed after bounded park cycles; not physical timing."});
   return;
  }
  const r=view.state.registers,checkpoint=view.build.symbols.find(s=>s.name==="inspect_result");
  const atResult=checkpoint&&same(checkpoint.address,view.pc);
  const summary=observation("Actual UART so far:");
  // At inspect_result the last device byte may still be pending; Continue
  // reaches real park and forwards actual subsequent output.
  const regs=" · s0 "+hex(r.s0)+" · s1 "+hex(r.s1)+" · sp "+hex(r.sp);
  set("baremetal-result",summary+regs);
  set("project-observation-status",atResult?"Paused at actual inspect_result. Continue to observe output after park.":"Paused at actual linked instruction.");
  renderLiveStepSummary({current:"Paused at "+(atResult?"inspect_result · ":"")+hex(view.pc),destination:summary,interpretation:atResult?"Continue to observe actual UART after park.":null});
 };
}
