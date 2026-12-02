// Copyright © 2026 Christopher Snow
// Local positive 12.6 reference. The only historical evidence is a real
// current-build debugger pause or Step; never infer an execution timeline.
import { renderLiveStepSummary } from "./live-step-summary.js";
import { readElf } from "./elf.js";
const hex = v => v == null ? "unavailable" : "0x"+BigInt(v).toString(16).padStart(16,"0");
const same = (a,b) => a != null && b != null && BigInt(a)===BigInt(b);
const signed = v => v == null ? "unavailable" : BigInt.asIntN(64,BigInt(v)).toString();
// Matching PCs alone are not evidence of a single Step. The caller keeps the
// previous observed pause only for this current build/session.
export function consecutiveTrapStep(previous,current,trace){
 return Boolean(previous&&current&&Number.isSafeInteger(previous.pause)&&
  Number.isSafeInteger(current.pause)&&current.pause===previous.pause+1&&
  same(trace?.from,previous.pc)&&same(trace?.to,current.pc));
}

export function trapPlan(source,starter){
 const lines=source?.split("\n")??[],base=starter.split("\n");
 if(lines.length!==base.length)return null;
 const t0=base.indexOf("    li t0,0x1234"),t1=base.indexOf("    li t1,0x5678"),delta=base.indexOf(".equ DELTA,10000");
 if(t0<0||t1<0||delta<0)return null;
 const pair=[lines[t0].trim(),lines[t1].trim()].join("\n");
 const allowed=["li t0,0x1234\nli t1,0x5678","li t0,7\nli t1,9","li t0,-1\nli t1,0","li t0,0x55\nli t1,0xaa"];
 if(!allowed.includes(pair)||!/^\.equ DELTA,(1000|10000|100000)$/.test(lines[delta]))return null;
 if(lines.some((line,i)=>![t0,t1,delta].includes(i)&&line!==base[i]))return null;
 const u=v=>BigInt.asUintN(64,BigInt(v));
 const frame=lines.findIndex(l=>l.trim()==="csrr s1,mcause")+1;
 const mret=lines.findIndex(l=>l.trim()==="mret")+1;
 const compare=lines.findIndex(l=>l.trim()==="sd t2,0(t3)")+1;
 return {frame,mret,compare,t0:u(lines[t0].split(",")[1]),t1:u(lines[t1].split(",")[1])};
}
export function trapReferenceMarkup(){
 return '<section id="number-observation" class="number-observation project-reference-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual timer and trap observations</h2><p id="trap-status" role="status">Run to result, or Start debugging to observe actual handler pauses.</p><p id="trap-result" hidden></p><details id="trap-boundaries" hidden><summary>Observed saved frame, before mret and resumed PC</summary><ol id="trap-boundary-rows"></ol><p id="trap-compare-observation" hidden></p><p>Historical saved words retain their original absolute address and pause identity. These are actual pauses, not a reconstructed timeline.</p></details><details id="project-artifacts" hidden><summary>Actual build commands, entry and linked instructions</summary><p>The browser starts at the ELF entry; this is not a hardware reset or ROM handoff.</p><h3>Invocations</h3><pre id="project-commands" tabindex="0"></pre><h3>Actual visible linker input</h3><pre id="project-linker-script" tabindex="0"></pre><h3>Linked instructions</h3><pre id="project-disassembly" tabindex="0"></pre></details></section>';
}
function frameWords(stack){
 return [0,8,16,24].map(offset=>{
  const bytes=stack?.bytes?.slice(offset,offset+8);
  if(bytes?.length!==8||bytes.some(b=>b===null))return null;
  return bytes.reduce((v,b,i)=>v+(BigInt(b)<<(8n*BigInt(i))),0n);
 });
}
export function mountTrapReference(root,lesson){
 const $=id=>root.querySelector("#"+id);
 const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
 let build=null,frame=null,before=null,resumed=null,entry=null,stackTop=null,comparePending=null,compare=null,previous=null;
 function reset(){frame=before=resumed=entry=comparePending=compare=previous=null;$("trap-boundaries").open=false;}
 return view=>{
  if(view.context.id!==lesson.id)return;
  const valid=!view.stale&&view.build?.project&&view.badge!=="Error"&&view.badge!=="Stopped";
  $("project-artifacts").hidden=!valid;
  if(valid&&build!==view.build){
   build=view.build;reset();
   const p=build.project;
   set("project-commands","GNU as "+p.buildOptions.assemblerArgs.join(" ")+"\nGNU ld "+p.buildOptions.linkerArgs.join(" "));
   set("project-linker-script",p.files["lab.ld"]);
   set("project-disassembly",build.disassembly.map(i=>hex(i.address)+"  "+i.text).join("\n"));
   try{stackTop=readElf(build.elf).symbols.get("stack_top")?.value??null;}catch{stackTop=null;}
  }else if(!valid){build=null;stackTop=null;reset();for(const id of ["project-commands","project-linker-script","project-disassembly"])set(id,"");}
  const current=valid&&view.paused&&!view.busy&&view.state&&view.pc!=null;
  $("trap-result").hidden=!current;
  $("trap-boundaries").hidden=!current;
  if(!current){
   if(!view.busy)reset();
   set("trap-result","");$("trap-boundary-rows").replaceChildren();$("trap-compare-observation").hidden=true;set("trap-compare-observation","");
   set("trap-status",view.stale?"Source changed; rebuild the complete project.":view.badge==="Error"?"Build or execution failed; see diagnostics.":view.badge==="Stopped"?"Stopped; live readings cleared.":"Run to result, or Start debugging to observe actual handler pauses.");
   renderLiveStepSummary();return;
  }
  const r=view.state.registers,pc=view.pc,id=view.pauseId;
  const plan=trapPlan(build.project.files["lesson.s"],lesson.starter);
  const linked=name=>build.symbols.find(s=>s.name===name)?.address;
  const linePC=line=>build.disassembly.find(i=>i.sourceLine-build.lineOffset===line)?.address;
  const atResult=same(pc,linked("inspect_result")),atEntry=plan&&same(pc,linked("handler"));
  const atFrame=plan&&same(pc,linePC(plan.frame)),atBefore=plan&&same(pc,linePC(plan.mret));
  const atCompare=plan&&same(pc,linePC(plan.compare));
  const currentPause={pause:id,pc};
  if(id!==previous?.pause||!same(pc,previous?.pc)){
   const stepped=consecutiveTrapStep(previous,currentPause,view.lastStep);
   if(plan&&stepped&&comparePending?.pause===previous.pause&&same(comparePending.pc,previous.pc))
    compare={...comparePending,afterPause:id,afterPC:pc};
   if(plan&&stepped&&before?.pause===previous.pause&&same(before.pc,previous.pc))
    resumed={pause:id,fromPause:before.pause,pc,t2:r.t2,mepc:before.mepc};
   if(atEntry)entry={pause:id,sp:r.sp};
   if(atFrame&&view.state.stack)frame={pause:id,pc,sp:view.state.stack.address,words:frameWords(view.state.stack)};
   if(atBefore)before={pause:id,pc,t2:r.t2,sp:r.sp,mepc:r.s2};
   if(atCompare)comparePending={pause:id,pc,address:r.t3,value:r.t2};
   previous=currentPause;
  }
  const rows=[];
  function row(text,words=null){
   const li=document.createElement("li");li.textContent=text;
   if(words){
    const list=document.createElement("ul");list.id="trap-frame-words";
    for(const word of words){
     const item=document.createElement("li");item.textContent=word;list.append(item);
    }
    li.append(list);
   }
   rows.push(li);
  }
  if(plan&&frame)row("Saved frame · pause "+frame.pause+" at "+hex(frame.pc),frame.words.map((w,i)=>"t"+i+" · address "+hex(BigInt(frame.sp)+8n*BigInt(i))+" · value "+hex(w)));
  if(plan&&before)row("Before mret · pause "+before.pause+" · actual t2 = "+signed(before.t2)+" · SP "+hex(before.sp)+(entry&&same(entry.sp,before.sp)?" (matches observed handler entry SP at pause "+entry.pause+")":"")+" · mepc copied to s2 "+hex(before.mepc));
  if(plan&&resumed)row("After actual mret Step · pause "+resumed.pause+" from pause "+resumed.fromPause+" · resumed PC "+hex(resumed.pc)+" · t2 = "+signed(resumed.t2)+(same(resumed.pc,resumed.mepc)?" · matches observed mepc":" · compare observed mepc"));
  $("trap-boundary-rows").replaceChildren(...rows);
  $("trap-boundaries").hidden=!rows.length&&!compare;
  $("trap-compare-observation").hidden=!compare;
  set("trap-compare-observation",compare?"Actual stepped compare store · pause "+compare.pause+" at "+hex(compare.pc)+" · address operand "+hex(compare.address)+" · value operand "+hex(compare.value)+" · next actual pause "+compare.afterPause+" at "+hex(compare.afterPC)+". No device readback observed here.":"");
  const registers="Actual t2 = "+signed(r.t2)+" · t0 "+hex(r.t0)+" · t1 "+hex(r.t1)+" · SP "+hex(r.sp);
  let summary=registers,detail=registers,interpretation=null,status="Paused at actual linked instruction.";
  if(atResult){
   status="Paused at actual inspect_result.";
   summary="Actual t2 = "+signed(r.t2)+" · t0 = "+signed(r.t0)+" · t1 = "+signed(r.t1);
   if(plan){
    const matches=same(r.t2,8)&&same(r.t0,plan.t0)&&same(r.t1,plan.t1)&&same(r.sp,stackTop);
    interpretation=matches?"Observed scratch values and SP match the visible program.":"Compare actual scratch values and SP with the visible program.";
    detail=registers+" · mcause copied to s1 "+hex(r.s1)+" · mepc copied to s2 "+hex(r.s2);
   }else{
    interpretation="Current source differs from the recognized teaching program; raw actual readings.";
    detail=registers+" · s1 "+hex(r.s1)+" · s2 "+hex(r.s2);
   }
  }else if(atEntry){summary="Actual handler entry · "+registers;status="Paused at actual linked handler.";}
  else if(atFrame&&frame){summary="Actual saved t2 = "+signed(frame.words[2])+" · address "+hex(BigInt(frame.sp)+16n);status="Paused after the four actual stores.";}
  else if(atCompare){summary="Actual compare store operands · address "+hex(r.t3)+" · value "+hex(r.t2);status="Paused before actual compare store.";}
  else if(compare&&compare.afterPause===id){summary="Actual stepped compare store · address "+hex(compare.address)+" · value "+hex(compare.value);status="Paused after actual compare store Step.";}
  else if(atBefore){summary="Before mret: "+registers;interpretation="Observed mepc copied to s2 "+hex(r.s2);status="Paused at actual mret.";}
  else if(resumed&&resumed.pause===id){summary="Actual resumed PC "+hex(pc)+" · t2 = "+signed(r.t2);interpretation=same(pc,resumed.mepc)?"Resumed PC matches observed mepc.":"Compare resumed PC with observed mepc.";status="Paused after actual mret Step.";}
  set("trap-result",(atResult?detail:summary)+(interpretation?" · "+interpretation:""));
  set("trap-status",status);
  renderLiveStepSummary({current:status+" "+hex(pc),destination:summary,interpretation,inputs:"",last:""});
 };
}
