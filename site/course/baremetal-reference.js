// Copyright © 2026 Christopher Snow
// Bounded local 12.1 reference: same approved project shell; actual worker
// output, linked entry and current pause, never a simulated teaching result.
import { renderLiveStepSummary } from "./live-step-summary.js";
const hex = value => value == null ? "unavailable" : "0x" + BigInt(value).toString(16).padStart(16,"0");
const same = (a,b) => a != null && b != null && BigInt(a) === BigInt(b);
export function baremetalReferenceMarkup(){
  return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual UART and linked project observations</h2><p id="project-observation-status" role="status">Run to result or Start debugging to observe the current project.</p><p id="baremetal-result" hidden></p><pre id="project-uart" aria-label="Actual UART text" hidden></pre><p id="project-uart-scope">Supported observation: printable ASCII and CR/LF. The runtime uses zero as its empty sentinel, so NUL is not reliably observable; other values are outside this text qualification.</p><details id="project-artifacts" hidden><summary>Actual build commands, entry and linked instructions</summary><p>The browser begins at the actual ELF entry, not a hardware reset or ROM handoff.</p><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre><h3>Actual visible linker input</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Actual loaded segments and linked instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';
}
export function mountBaremetalReference(root,lesson){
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
