// Copyright © 2026 Christopher Snow
import { hex } from "./model.js";
import { openingDestination, renderLiveStepSummary } from "./live-step-summary.js";
const u=value=>BigInt.asUintN(64,BigInt(value));
const signed=value=>BigInt.asIntN(64,BigInt(value)).toString();
const bytesText=bytes=>bytes.map(b=>b===null?"?":b.toString(16).padStart(2,"0")).join(" ");
const reg=(state,name)=>state?.registers?.[name]==null?null:u(state.registers[name]);
const imm12=x=>Number(BigInt.asIntN(12,BigInt(x)));

// Decode linked bytes, not editable mnemonics. Only the specified RV64
// conventional call/return and stack operations are classified.
export function decodeCallStack(instruction) {
  const bytes=instruction?.bytes?.trim().split(/\s+/);
  if(bytes?.length!==4||!bytes.every(x=>/^[0-9a-f]{2}$/i.test(x)))return null;
  const w=bytes.reduce((v,b,i)=>v|(parseInt(b,16)<<(8*i)),0)>>>0;
  const opcode=w&127,rd=(w>>>7)&31,f3=(w>>>12)&7,rs1=(w>>>15)&31,rs2=(w>>>20)&31;
  if(opcode===0x6f&&rd===1){
    const raw=((w>>>31)<<20)|(((w>>>12)&255)<<12)|(((w>>>20)&1)<<11)|(((w>>>21)&1023)<<1);
    return {kind:"call",offset:Number(BigInt.asIntN(21,BigInt(raw)))};
  }
  if(opcode===0x67&&rd===0&&rs1===1&&f3===0&&imm12(w>>>20)===0)return {kind:"return"};
  if(opcode===0x13&&rd===2&&rs1===2&&f3===0){
    const offset=imm12(w>>>20);if(offset===-16||offset===16)return {kind:offset<0?"allocate":"release",offset};
  }
  if(opcode===0x23&&f3===3&&rs1===2&&rs2===1&&imm12(((w>>>25)<<5)|rd)===8)return {kind:"save"};
  if(opcode===3&&f3===3&&rs1===2&&rd===1&&imm12(w>>>20)===8)return {kind:"restore"};
  const slotRegisters={5:"t0",8:"s0",10:"a0"};
  if(opcode===0x23&&f3===3&&rs1===2&&slotRegisters[rs2]&&imm12(((w>>>25)<<5)|rd)===0)
    return {kind:"save0",register:slotRegisters[rs2]};
  if(opcode===3&&f3===3&&rs1===2&&slotRegisters[rd]&&imm12(w>>>20)===0)
    return {kind:"restore0",register:slotRegisters[rd]};
  const destination=openingDestination(instruction,["a0","a1","t0","t2","t3","s0","s1","s2","s3"]);
  return destination?{kind:"register",destination}:null;
}

// Locate the assigned breakpoint without assuming absolute PC or hidden
// labels. In the faulty nested starter only the NOP within the outer body
// is detected; caller NOPs cannot accidentally select the wrong pause.
// After the repair, use the unique outer call so allocation/save is traced.
// The browser assembles the RV64 path. Keep original source line numbers
// while excluding only the inactive, explicitly named Pico branch from
// the breakpoint/readiness heuristic. This does not change assembled code.
const sourceLines=source=>{
  const lines=source.split("\n").map(x=>x.split("#")[0].trim().replace(/\s*,\s*/g,",").replace(/\s+/g," "));
  const branches=[];
  return lines.map(line=>{
    if(/^\.if(?:ndef|def) LAB_PICO2$/.test(line)){
      branches.push({target:true,active:line.startsWith(".ifndef")});return "";
    }
    if(/^\.if(?:\s|def|ndef|eq|ne|lt|gt|le|ge|b|nb|c|nc)/.test(line)){
      branches.push({target:false,active:true});return line;
    }
    if(line===".else"&&branches.length){
      const top=branches.at(-1);if(top.target)top.active=!top.active;return "";
    }
    if(line===".endif"&&branches.length){branches.pop();return "";}
    return branches.every(b=>b.active)?line:"";
  });
};
export function callStackMissingSave(source,lesson) {
  if(lesson.id!=="nested-call-repair")return null;
  const lines=sourceLines(source),outer=lines.indexOf("add_then_double:"),inner=lines.indexOf("after_inner:");
  if(outer<0||inner<0)return null;
  const nop=lines.flatMap((line,i)=>i>outer&&i<inner&&line==="nop"?[i+1]:[]);
  return nop.length===1?nop[0]:null;
}
export function callStackStartLine(source,lesson,activity) {
  const lines=sourceLines(source),missing=callStackMissingSave(source,lesson);
  if(missing!==null)return missing;
  if(lesson.id==="stack-arguments-recursion"){
    const boundary=lines.indexOf("ninth_plus_first:");
    const reservations=lines.flatMap((line,i)=>i<boundary&&line==="addi sp,sp,-16"?[i+1]:[]);
    return reservations.length===1?reservations[0]:null;
  }
  const configured=lesson.chapterDrafts?.[activity]?.completeOutput&&lesson.chapterDrafts[activity].startBreakpoint?.instruction;
  if(configured){
    const needle=sourceLines(configured)[0],matches=lines.flatMap((line,i)=>line===needle?[i+1]:[]);
    return matches.length===1?matches[0]:null;
  }
  const target=lines.includes("combine:")?"combine":lesson.id==="leaf-call"||lesson.id==="argument-return-convention"?"add_pair":"add_then_double";
  const matches=lines.flatMap((line,i)=>line==="jal ra,"+target?[i+1]:[]);
  return matches.length===1?matches[0]:null;
}
export function currentStackSlot(state,offset=8) {
  const sp=reg(state,"sp"),stack=state?.stack;
  if(sp===null||!stack||u(stack.address)!==sp||!Array.isArray(stack.bytes)||stack.bytes.length<16)return null;
  const bytes=stack.bytes.slice(offset,offset+8);
  if(!bytes.every(b=>b===null||Number.isInteger(b)&&b>=0&&b<=255))return null;
  return {address:u(sp+BigInt(offset)),bytes};
}
const unpack=bytes=>bytes.includes(null)?null:bytes.reduce((x,b,i)=>x|(BigInt(b)<<BigInt(i*8)),0n);
function linkedName(build,address) {
  return build.symbols?.find(s=>BigInt(s.address)===address)?.name??null;
}
export function createCallStackTracker(lessonId) {
  let build=null,previous=null,last=null,frames=[],saved=null,saved0=null,activity=null;
  return view=>{
    const valid=view.context?.id===lessonId&&!view.stale&&!["Stopped","Error","Finished","Earlier result","No snapshot"].includes(view.badge);
    const next=valid?view.build:null;
    if(!next||build!==next||activity!==view.activity){build=next;activity=view.activity;previous=last=saved=saved0=null;frames=[];}
    if(!build||view.busy||!view.paused||!view.state||view.pc==null){
      if(!view.busy){previous=last=saved=saved0=null;frames=[];}
      return null;
    }
    const pc=u(view.pc),state=view.state,sp=reg(state,"sp"),ra=reg(state,"ra"),slot=currentStackSlot(state),slot0=currentStackSlot(state,0);
    const instruction=build.disassembly?.find(i=>BigInt(i.address)===pc);
    if(previous&&previous.pauseId!==view.pauseId){
      const op=decodeCallStack(previous.instruction),trace=view.lastStep;
      const exact=trace&&previous.pauseId+1===view.pauseId&&u(trace.from)===previous.pc&&u(trace.to)===pc;
      last=null;
      // Do not claim intermediate frame or call history across Continue or a
      // missed observation. Retained saved bytes remain an earlier snapshot.
      if(!exact)frames=[];
      if(exact&&op){
        const oldSp=reg(previous.state,"sp"),oldRa=reg(previous.state,"ra");
        if(op.kind==="call")last={...op,from:previous.pc,to:pc,ra,expectedLink:u(previous.pc+4n),
          expectedTarget:u(previous.pc+BigInt(op.offset)),name:linkedName(build,pc)};
        else if(op.kind==="return")last={...op,from:previous.pc,to:pc,expectedTarget:oldRa===null?null:oldRa&~1n,name:linkedName(build,pc)};
        else if(pc===u(previous.pc+4n)){
          if(op.kind==="allocate"&&oldSp!==null&&sp===u(oldSp-16n)){
            frames.push({base:sp,originalSp:oldSp,entryRa:oldRa,pauseId:view.pauseId,save0:null,save8:null});saved=null;saved0=null;
            last={...op,sp,previousSp:oldSp};
          }else if(op.kind==="release"&&oldSp!==null&&sp===u(oldSp+16n)){
            last={...op,sp,previousSp:oldSp};if(frames.at(-1)?.base===oldSp&&frames.at(-1)?.originalSp===sp)frames.pop();else frames=[];
          }else if(op.kind==="save"&&sp===oldSp&&slot){
            saved={...slot,pc,pauseId:view.pauseId,sourceRa:oldRa};
            last={...op,slot,savedValue:unpack(slot.bytes),sourceRa:oldRa};
            if(frames.at(-1)?.base===sp&&unpack(slot.bytes)===oldRa)frames.at(-1).save8=saved;
          }else if(op.kind==="restore"&&sp===oldSp&&previous.slot){
            last={...op,slot:previous.slot,ra,loadedValue:unpack(previous.slot.bytes)};
          }else if(op.kind==="save0"&&sp===oldSp&&slot0){
            const sourceValue=reg(previous.state,op.register);
            saved0={...slot0,pc,pauseId:view.pauseId,register:op.register,sourceValue};
            last={...op,slot:slot0,sourceValue,storedValue:unpack(slot0.bytes)};
            if(frames.at(-1)?.base===sp&&sourceValue!==null&&unpack(slot0.bytes)===sourceValue)frames.at(-1).save0=saved0;
          }else if(op.kind==="restore0"&&sp===oldSp&&previous.slot0){
            last={...op,slot:previous.slot0,value:reg(state,op.register),loadedValue:unpack(previous.slot0.bytes)};
          }else if(op.kind==="register"&&reg(state,op.destination)!==null)
            last={...op,value:reg(state,op.destination)};
        }
      }
    }
    if(frames.length&&sp!==frames.at(-1).base)frames=[];
    const frame=frames.at(-1)??null;
    if(!previous||previous.pauseId!==view.pauseId||previous.state!==state)
      previous={pc,pauseId:view.pauseId,state,instruction,slot,slot0};
    return {pc,state,sp,ra,slot,slot0,instruction,last,frame,saved,saved0,depth:frames.length,pauseId:view.pauseId,name:linkedName(build,pc)};
  };
}

export function callStackMarkup(){
  return `<section id="number-observation" class="number-observation callstack-observation" aria-labelledby="number-observation-heading">
    <h2 id="number-observation-heading">Actual call and stack observations</h2>
    <p id="callstack-status" role="status">Run to result or Start debugging to observe the current program.</p>
    <div id="callstack-detail" hidden>
      <p id="callstack-pc"></p><p id="callstack-registers"></p><p id="callstack-initial"></p>
      <dl class="callstack-register-list" id="callstack-values"></dl>
      <p id="callstack-last"></p><p id="callstack-derived" class="callstack-derived"></p>
      <details id="callstack-slot-details" hidden><summary>Current sp-relative bytes</summary>
        <p id="callstack-frame"></p><div id="callstack-frame-padding" class="callstack-frame-padding" hidden></div><p id="callstack-slot-address"></p>
        <div id="callstack-slot-bytes" class="callstack-byte-row" role="list"></div>
        <p>These are actual bytes at sp + 8, not necessarily an initialized return address. ? = unavailable.</p>
        <div id="callstack-slot0" hidden><p id="callstack-slot0-label"></p><div id="callstack-slot0-bytes" class="callstack-byte-row" role="list"></div></div>
        <p id="callstack-depth" hidden></p>
      </details>
      <details id="callstack-history" hidden><summary>Earlier captured save (read-only)</summary>
        <p id="callstack-history-label"></p><div id="callstack-history-bytes" class="callstack-byte-row" role="list"></div>
        <div id="callstack-history0" hidden><p id="callstack-history0-label"></p><div id="callstack-history0-bytes" class="callstack-byte-row" role="list"></div></div>
        <p>Opening this record does not execute or change the current worker pause.</p>
      </details>
    </div>
  </section>`;
}
function renderBytes(node,slot){
  node.replaceChildren(...(slot?.bytes??[]).map((b,i)=>{
    const item=document.createElement("div");item.setAttribute("role","listitem");
    item.setAttribute("aria-label",hex(slot.address+BigInt(i))+" · "+(b===null?"unavailable":b.toString(16).padStart(2,"0")));
    item.title=hex(slot.address+BigInt(i));
    const pos=document.createElement("code"),value=document.createElement("code");
    pos.textContent="+"+i;value.textContent=b===null?"?":b.toString(16).padStart(2,"0");
    item.append(pos,value);return item;
  }));
}
export function mountCallStack(root,lesson){
  const track=createCallStackTracker(lesson.id),$=id=>root.querySelector("#"+id);
  const set=(id,text)=>{const node=$(id);if(node.textContent!==text)node.textContent=text;};
  const clear=()=>{
    $("callstack-detail").hidden=true;$("callstack-slot-details").hidden=true;$("callstack-history").hidden=true;$("callstack-frame-padding").hidden=true;
    $("callstack-slot0").hidden=true;$("callstack-depth").hidden=true;$("callstack-history0").hidden=true;
    $("callstack-values").replaceChildren();renderBytes($("callstack-slot0-bytes"),null);renderBytes($("callstack-history0-bytes"),null);renderBytes($("callstack-slot-bytes"),null);renderBytes($("callstack-history-bytes"),null);
    for(const id of ["callstack-pc","callstack-registers","callstack-initial","callstack-last","callstack-derived","callstack-frame","callstack-slot-address","callstack-history-label","callstack-slot0-label","callstack-history0-label","callstack-depth"])set(id,"");
  };
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const target=callStackStartLine(view.source??"",lesson,view.activity);
    const completeOutput=Boolean(lesson.chapterDrafts?.[view.activity]?.completeOutput);
    if(Object.values(lesson.chapterDrafts??{}).some(d=>d.completeOutput)){
      const heading=document.getElementById("chapter-live-step-heading");
      if(heading) heading.textContent=completeOutput&&view.badge==="Finished"&&!view.stale?"Program output":"Live machine step";
    }
    const checkpoint=view.stale?null:view.build?.symbols?.find(s=>s.name==="inspect_result");
    const linked=!view.stale&&view.build?.disassembly?.find(i=>target!=null&&i.sourceLine-view.build.lineOffset===target);
    const startSelected=document.getElementById("chapter-start-breakpoint")?.checked;
    const status=document.getElementById("chapter-breakpoint-status");
    if(status)status.textContent=!startSelected||view.resultRun?checkpoint?"Linked inspect_result at "+hex(checkpoint.address)+".":"Build to resolve inspect_result.":linked?"Linked source line "+target+" at "+hex(linked.address)+".":target===null?"Expected call or save site absent/ambiguous; use actual Debugger selection.":"Build to resolve the current breakpoint.";
    const data=track(view);
    if(!data){
      clear();
      if(completeOutput&&!view.stale&&!view.busy&&view.badge==="Finished"&&view.build){
        const output=view.output,bytes=new TextEncoder().encode(output).length;
        renderLiveStepSummary({current:"Program finished · no live register readings",destination:"Actual stdout: "+JSON.stringify(output)+" · "+bytes+" UTF-8 bytes displayed"+(bytes?(output.endsWith("\n")?" · trailing LF":" · no trailing LF"):" · empty output")});
        set("callstack-status","Program finished; live readings cleared. Actual output shown beside the editor and in Tools.");
        return;
      }
      renderLiveStepSummary();
      set("callstack-status",view.stale?"Source changed. Start debugging again for current observations.":view.badge==="Finished"?"Program finished; live readings cleared.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.badge==="Error"?"Execution or build error; no current pause. See diagnostics.":callStackMissingSave(view.source??"",lesson)!==null?"Start debugging the missing save; no result is promised before repair.":completeOutput?"Build & Run to completion or Start debugging to observe the current program.":"Run to result or Start debugging to observe the current program.");
      return;
    }
    const {pc,state,ra,sp,slot,slot0,last,frame,saved,saved0,depth,pauseId,instruction,name}=data;
    const keep=sourceLines(view.buildSource??"").includes("combine:");
    const recursion=lesson.id==="stack-arguments-recursion",extended=keep||recursion;
    $("callstack-detail").hidden=false;
    const current="Current PC "+hex(pc)+(name?" · "+name:"")+" · "+(instruction?.text??"Instruction unavailable");
    const atResult=checkpoint&&pc===BigInt(checkpoint.address);
    const sentinel=sourceLines(view.buildSource??"").includes("mv t3,s0");
    const initialSp=state.initial?.sp==null?null:u(state.initial.sp);
    const balanced=initialSp==null||sp==null?null:initialSp===sp;
    set("callstack-status",atResult&&view.resultRun?"Paused at inspect_result. Readings are from the current worker.":"Paused at actual instruction. Readings are from the current worker.");
    set("callstack-initial",initialSp==null?"Actual entry stack pointer unavailable.": "Actual entry sp = "+hex(initialSp)+" · current sp = "+hex(sp)+" · "+(balanced?"same":"different"));
    set("callstack-pc",current);set("callstack-registers","Actual ra = "+hex(ra)+" · sp = "+hex(sp));
    $("callstack-values").replaceChildren(...Array.from(new Set([...lesson.observe,...(sentinel?["t3"]:[]),...(extended?["s0","s1","s2","s3","t0"]:[])])).filter(x=>!["ra","sp"].includes(x)&&state.registers[x]!=null).flatMap(x=>{
      const dt=document.createElement("dt"),dd=document.createElement("dd"),code=document.createElement("code");
      dt.textContent=x;code.dataset.callRegister=x;code.textContent=signed(state.registers[x]);dd.append(code);return [dt,dd];
    }));
    let lastText="",destination="",derived="";
    if(last){
      if(last.kind==="call"){
        lastText="Last actual step: JAL call";
        destination="Actual PC "+hex(last.to)+(last.name?" ("+last.name+")":"")+" · ra = "+hex(last.ra);
        derived="Derived from linked JAL: next sequential address "+hex(last.expectedLink)+" · decoded target "+hex(last.expectedTarget)+(last.ra===last.expectedLink&&last.to===last.expectedTarget?" (matches observed)":" (compare actual values)");
      }else if(last.kind==="return"){
        lastText="Last actual step: JALR return through ra";
        destination="Actual next PC "+hex(last.to)+(last.name?" ("+last.name+")":"")+(completeOutput&&reg(state,"a0")!==null?" · Actual a0 = "+signed(reg(state,"a0")):"");
        derived=last.expectedTarget===null?"Prior ra unavailable.":"Derived from prior observed ra: "+hex(last.expectedTarget)+(last.to===last.expectedTarget?" (matches actual next PC)":" (differs from actual next PC)");
      }else if(last.kind==="allocate"||last.kind==="release"){
        lastText="Last actual step: "+(last.kind==="allocate"?"Reserve 16 bytes":"Release 16 bytes");
        destination="Actual sp = "+hex(last.sp);derived="Previous sp "+hex(last.previousSp)+"; this is a frame annotation, not discovered call-stack metadata.";
      }else if(last.kind==="save"){
        lastText="Last actual step: SD ra at 8(sp)";
        destination="Actual stored bytes: "+bytesText(last.slot.bytes);
        derived="Actual address "+hex(last.slot.address)+" · captured source ra "+hex(last.sourceRa);
      }else if(last.kind==="restore"){
        lastText="Last actual step: LD ra at 8(sp)";
        destination="Actual ra = "+hex(last.ra);derived="Previous actual bytes at "+hex(last.slot.address)+": "+bytesText(last.slot.bytes);
      }else if(last.kind==="save0"){
        lastText="Last actual step: SD "+last.register+" at 0(sp)";
        destination="Actual stored bytes: "+bytesText(last.slot.bytes);
        derived="Actual address "+hex(last.slot.address)+" · captured "+last.register+" = "+(last.sourceValue==null?"unavailable":signed(last.sourceValue));
      }else if(last.kind==="restore0"){
        lastText="Last actual step: LD "+last.register+" at 0(sp)";
        destination="Actual "+last.register+" = "+(last.value==null?"unavailable":signed(last.value));
        derived="Previous actual bytes at "+hex(last.slot.address)+": "+bytesText(last.slot.bytes);
      }else{
        lastText="Last actual register-writing instruction";
        destination="Actual "+last.destination+" = "+signed(last.value);
      }
    }
    set("callstack-last",[lastText,destination].filter(Boolean).join(" · "));set("callstack-derived",derived);
    const showSlot=Boolean(slot&&(lesson.id==="stack-frame"||lesson.id==="nested-call-repair"||recursion));
    $("callstack-slot-details").hidden=!showSlot;
    if(showSlot){
      set("callstack-frame",frame?"Observed 16-byte reservation: "+hex(frame.base)+" through "+hex(frame.base+15n)+(extended?". Classify each slot only after its actual store.":". Padding is unspecified."):"Current sp-relative observation only; no active frame inferred.");
      $("callstack-frame-padding").hidden=!frame||extended;
      set("callstack-frame-padding",frame&&!extended?"Frame annotation: "+hex(frame.base)+"–"+hex(frame.base+7n)+" · padding/unused, unspecified":"");
      const savedRaHere=frame?.save8;
      const raNote=extended?(savedRaHere?(unpack(slot.bytes)===savedRaHere.sourceRa?" · observed store of ra":" · prior observed ra store; current bytes differ"):recursion&&frame?.save0?.register==="t0"?" · caller’s second slot unspecified":" · not classified as a saved slot"):"";
      set("callstack-slot-address","Actual address "+hex(slot.address)+raNote);renderBytes($("callstack-slot-bytes"),slot);
      $("callstack-slot0").hidden=!extended||!slot0;
      $("callstack-depth").hidden=!extended;
      if(extended&&slot0){
        const savedHere=frame?.save0;
        set("callstack-slot0-label","Actual sp+0 address "+hex(slot0.address)+(savedHere?(unpack(slot0.bytes)===savedHere.sourceValue?" · observed store of "+savedHere.register:" · prior observed store of "+savedHere.register+"; current bytes differ"):" · not classified as a saved slot"));
        renderBytes($("callstack-slot0-bytes"),slot0);
        set("callstack-depth","Observed active 16-byte reservations: "+depth+" (only consecutive actual allocation/release steps).");
      }else renderBytes($("callstack-slot0-bytes"),null);
    }else {renderBytes($("callstack-slot-bytes"),null);$("callstack-slot0").hidden=true;$("callstack-depth").hidden=true;}
    $("callstack-history").hidden=!saved&&!(extended&&saved0);
    $("callstack-history-label").hidden=!saved;$("callstack-history-bytes").hidden=!saved;
    if(saved){
      set("callstack-history-label","Earlier pause "+saved.pauseId+" at PC "+hex(saved.pc)+" · saved address "+hex(saved.address)+(slot?.address===saved.address&&frame?" (same current address)":" (not presented as current frame)"));
      renderBytes($("callstack-history-bytes"),saved);
    }else renderBytes($("callstack-history-bytes"),null);
    $("callstack-history0").hidden=!extended||!saved0;
    if(extended&&saved0){
      set("callstack-history0-label","Earlier pause "+saved0.pauseId+" · observed "+saved0.register+" at "+hex(saved0.address)+" (historical bytes, not a live slot)");
      renderBytes($("callstack-history0-bytes"),saved0);
    }else renderBytes($("callstack-history0-bytes"),null);
    if(atResult&&view.resultRun){
      const observed=keep?["s1","s0","s3"]:recursion?["s1","s2","s3"]:["t2",...(sentinel?["t3"]:[])];
      const readings=observed.map(r=>r+" = "+(reg(state,r)==null?"—":signed(reg(state,r))));
      destination=(keep?"Actual Returned value: "+readings[0]+" · Caller s0 restored? "+readings[1]+" · Stack balanced? "+readings[2]:"Actual "+readings.join(" · "))+(balanced==null?" · entry sp unavailable":balanced?" · sp matches actual entry":" · sp differs from actual entry");
    }
    renderLiveStepSummary({current:atResult&&view.resultRun?"Paused at inspect_result · "+hex(pc):current,inputs:atResult&&view.resultRun?"":last?"Actual sp = "+hex(sp):"Actual ra = "+hex(ra)+" · sp = "+hex(sp),last:lastText,destination,interpretation:null});
  };
}
