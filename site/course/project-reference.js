// Copyright © 2026 Christopher Snow
import { renderLiveStepSummary } from "./live-step-summary.js";
const signed = value => value == null ? "unavailable" : BigInt.asIntN(64,BigInt(value)).toString();
const hex = value => value == null ? "unavailable" : "0x"+BigInt(value).toString(16).padStart(16,"0");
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
        frames.pop();rows.push({kind:"return",name:top.name,pc,a0:r.a0,sp:r.sp,entrySp:top.sp});
      }
      const entry=build.symbols.find(s=>boundaries.includes(s.name)&&same(s.address,pc));
      // Only a real linked function entry and actual observed ra can establish
      // a return target. Never guess a C prologue, a call offset or source line.
      if(entry&&build.disassembly.some(i=>same(i.address,r.ra))){
        const frame={kind:"entry",name:entry.name,pc,returnPC:r.ra,a0:r.a0,a1:r.a1,sp:r.sp};
        frames.push(frame);rows.push(frame);
      }
    },
    addresses:()=>frames.map(f=>f.returnPC),
    rows:()=>rows.map(r=>({...r})),
  };
}
export function projectReferenceMarkup(){
 return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual linked project observations</h2><p id="project-observation-status" role="status">Run to result or Start debugging to observe the current project.</p><p id="project-result" hidden></p><details id="project-boundaries" hidden><summary>Actual call entries and returns</summary><ol id="project-boundary-rows"></ol><p>Each row is an observed worker pause, not an inferred C source line.</p></details><details id="project-artifacts" hidden><summary>Actual build commands, objects and linked instructions</summary><p>Every object comes from a visible project file. TinyCC does not provide reliable C line mappings in this build.</p><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre><h3>Objects and symbols</h3><pre id="project-objects" tabindex="0"></pre><h3>Actual pinned linker script (tool input)</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Linked machine instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';
}
export function mountProjectReference(root,lesson){
 const $=id=>root.querySelector("#"+id);let rendered=null;
 const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 return view=>{
  if(view.context.id!==lesson.id)return;
  const valid=!view.stale&&view.build?.project&&view.badge!=="Error";
  $("project-artifacts").hidden=!valid;
  if(valid&&rendered!==view.build){
   rendered=view.build;
   const p=view.build.project;
   set("project-commands",p.commands.map(c=>c.tool+" "+c.args.join(" ")).join("\n"));
   set("project-objects",p.objects.map(o=>o.name+" · "+o.bytes+" bytes\n"+o.symbols.map(s=>s.name+" · "+(s.section===0?"undefined":"defined, section "+s.section)).join("\n")).join("\n\n"));
   set("project-linker-script",p.linkerScript);
   set("project-disassembly",view.build.disassembly.map(i=>hex(i.address)+"  "+i.text).join("\n"));
  }else if(!valid){rendered=null;for(const id of ["project-commands","project-objects","project-linker-script","project-disassembly"])set(id,"");}
  const current=valid&&view.paused&&!view.busy&&view.state&&view.pc!=null;
  const rows=current?view.projectTrace??[]:[];
  $("project-boundaries").hidden=!rows.length;
  $("project-boundary-rows").replaceChildren(...rows.map(r=>{
   const li=document.createElement("li");
   li.textContent=r.kind==="entry"?r.name+" entry at "+hex(r.pc)+" · a0 = "+signed(r.a0)+" · a1 = "+signed(r.a1)+" · sp = "+hex(r.sp)+" · ra = "+hex(r.returnPC):
    r.name+" actual return at "+hex(r.pc)+" · a0 = "+signed(r.a0)+" · sp = "+hex(r.sp)+(same(r.sp,r.entrySp)?" (matches entry SP)":" (differs from entry SP)");
   return li;
  }));
  $("project-result").hidden=!current;
  if(!current){
   set("project-result","");set("project-observation-status",view.stale?"Source changed; rebuild the complete project.":view.badge==="Error"?"Build or execution failed; see diagnostics.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Finished"?"Finished; live readings cleared.":"Run to result or Start debugging to observe the current project.");
   renderLiveStepSummary();return;
  }
  const r=view.state.registers,checkpoint=view.build.symbols.find(s=>s.name==="inspect_result");
  const atResult=checkpoint&&same(checkpoint.address,view.pc);
  const latest=rows.at(-1),entry=latest&&same(latest.pc,view.pc)&&latest.kind==="entry",returned=latest&&same(latest.pc,view.pc)&&latest.kind==="return";
  const destination=atResult?"Actual s1 = "+signed(r.s1)+(same(view.state.initial?.sp,r.sp)?" · sp matches actual entry":" · compare entry/current sp"):
   entry?"Actual "+latest.name+" entry · a0 = "+signed(r.a0)+" · a1 = "+signed(r.a1):
   returned?"Actual "+latest.name+" return · a0 = "+signed(r.a0):"Actual a0 = "+signed(r.a0)+" · a1 = "+signed(r.a1);
  set("project-result",destination+" · current sp "+hex(r.sp));set("project-observation-status",atResult?"Paused at actual inspect_result.":"Paused at actual linked instruction.");
  renderLiveStepSummary({current:"Paused at "+(atResult?"inspect_result · ":"")+hex(view.pc),inputs:"",last:"",destination,interpretation:null});
 };
}
