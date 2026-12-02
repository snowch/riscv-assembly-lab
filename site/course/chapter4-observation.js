// Copyright © 2026 Christopher Snow
// Chapter IV uses the accepted adjacent actual-observation shell. Named
// ranges come from the linked ELF, bytes/registers from the paused worker.
import { REGISTERS } from "./model.js";
import { linkedInstruction } from "./debugging.js";
import { chapterStartLine } from "./arithmetic-observation.js";
import { registerReading } from "./number-readings.js";
import { boundedDataWindow, windowEvidence } from "./named-data-window.js";
import { renderLiveStepSummary } from "./live-step-summary.js";

const u = value => BigInt.asUintN(64, BigInt(value));
const hex = value => "0x" + u(value).toString(16).padStart(16,"0");
const byteText = byte => byte == null ? "?" : byte.toString(16).padStart(2,"0");
const vector = bytes => bytes?.map(byteText).join(" ") ?? "Not observed";

export function decodeMemoryAccess(instruction) {
  const bytes = instruction?.bytes?.trim().split(/\s+/);
  if (bytes?.length !== 4 || !bytes.every(b=>/^[0-9a-f]{2}$/i.test(b))) return null;
  const word = bytes.reduce((n,b,i)=>n|(parseInt(b,16)<<(i*8)),0)>>>0;
  const op=word&127, f=(word>>>12)&7;
  const load=op===3, store=op===0x23;
  const loads=["LB","LH","LW","LD","LBU","LHU","LWU"],stores=["SB","SH","SW","SD"];
  const operation=load?loads[f]:store?stores[f]:null;
  if(!operation)return null;
  const immediate=load?word>>>20:((word>>>25)<<5)|((word>>>7)&31);
  return {operation,load,width:1<<(f&3),base:REGISTERS[(word>>>15)&31],
    register:REGISTERS[load?(word>>>7)&31:(word>>>20)&31],
    offset:Number(BigInt.asIntN(12,BigInt(immediate)))};
}
function capturedSpan(memory,address,length) {
  if (!memory?.bytes || memory.address==null || !Number.isSafeInteger(length) || length<1) return null;
  const start=u(memory.address),offset=address-start;
  if(offset<0n||offset+BigInt(length)>BigInt(memory.bytes.length))return null;
  const bytes=memory.bytes.slice(Number(offset),Number(offset)+length);
  return bytes.every(b=>b===null||Number.isInteger(b)&&b>=0&&b<=255)?bytes:null;
}
export function namedMemoryRegions(build,state,regions) {
  return regions.map(({name,length})=>{
    const window=boundedDataWindow(build,name,length);
    return window?{name,...window,bytes:capturedSpan(state?.memory,window.address,window.length)}:
      {name,length,address:null,bytes:null};
  });
}
export function memoryAccessAt(instruction,state) {
  const op=decodeMemoryAccess(instruction);
  if(!op||state?.registers?.[op.base]==null||state?.registers?.[op.register]==null)return null;
  const base=u(state.registers[op.base]),address=u(base+BigInt(op.offset));
  return {...op,baseValue:base,address,value:u(state.registers[op.register]),bytes:capturedSpan(state.memory,address,op.width)};
}
export function createMemoryTracker(lessonId) {
  let build=null,activity=null,previous=null,last=null,path=[],pathStart=null;
  return view=>{
    const valid=view.context?.id===lessonId&&!view.stale&&!["Stopped","Error","Finished","Earlier result","No snapshot","Could not start"].includes(view.badge);
    const next=valid?view.build:null;
    if(!next||build!==next||activity!==view.activity){build=next;activity=view.activity;previous=last=null;path=[];pathStart=null;}
    if(!build||view.busy||!view.paused||!view.state||view.pc==null){if(!view.busy){previous=last=null;path=[];pathStart=null;}return null;}
    const pc=u(view.pc),instruction=build.disassembly?.find(row=>BigInt(row.address)===pc);
    const access=memoryAccessAt(instruction,view.state);
    if(previous&&previous.pauseId!==view.pauseId){
      const trace=view.lastStep,op=previous.access;
      const contiguous=trace&&previous.pauseId+1===view.pauseId&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc;
      if(contiguous&&path.length<512)path.push({from:previous.pc,to:pc,access:op});
      else{path=[];pathStart=pc;}
      const confirmed=contiguous&&pc===previous.pc+4n;
      const after=confirmed&&op?capturedSpan(view.state.memory,op.address,op.width):null;
      last=confirmed&&op&&view.state.registers[op.register]!=null?{...op,pc:previous.pc,after,
        afterValue:u(view.state.registers[op.register]),changes:after&&op.bytes?after.map((b,i)=>b!==null&&op.bytes[i]!==null&&b!==op.bytes[i]):null}:null;
    }
    if(pathStart==null)pathStart=pc;
    if(!previous||previous.pauseId!==view.pauseId||previous.state!==view.state)
      previous={pc,pauseId:view.pauseId,state:view.state,access};
    return {pc,instruction,access,last,state:view.state,build,path,pathStart};
  };
}
function textShape(source) {
  if(typeof source!=="string"||!/^\.text\s*$/m.test(source))return null;
  return source.split(/^\.text\s*$/m).at(-1).split("\n").map(line=>line.split("#")[0].trim().replace(/\s*,\s*/g,",").replace(/\s+/g," ")).filter(Boolean).join("\n");
}
// Only label registers semantically for the approved instruction body under
// the explicitly described input/mask edits. Other edits retain raw readings.
function alignmentBody(source) {
  return textShape(source)?.replace(/li t1,[^\n]+/g,"li t1,INPUT").replace(/andi t6,t4,[37](?=\n|$)/g,"andi t6,t4,MASK");
}
function signedDoublewords(bytes) {
  if(!bytes||bytes.length%8||bytes.some(b=>b==null))return null;
  return Array.from({length:bytes.length/8},(_,index)=>{
    const word=bytes.slice(index*8,index*8+8).reduce((n,b,i)=>n|(BigInt(b)<<BigInt(i*8)),0n);
    return BigInt.asIntN(64,word).toString();
  });
}
export function chapterFourMarkup(lesson) {
  return `<section id="number-observation" class="number-observation ldst-observation chapter4-observation" aria-labelledby="number-observation-heading">
  <h2 id="number-observation-heading">Actual memory and register observations</h2>
  <p id="chapter4-status" role="status">${lesson.chapterStartBreakpoint?.startInExample!==false&&lesson.chapterStartBreakpoint?"Start debugging":"Run to result"} to observe the current program.</p>
  <p id="chapter4-access" hidden></p><p id="chapter4-last" hidden></p><p id="chapter4-meaning" hidden></p>
  <details id="chapter4-details"><summary>Actual linked data bytes and registers</summary>
  <p>Addresses are linked in this build. A linked window is capped by the current declared ELF object size or the next label/section boundary; untyped labels do not establish an exact object size. Byte values and registers are from the same actual pause. Unknown bytes are shown as ?; outlined bytes are addressed by the current or last real load/store. Δ means an observed byte changed between consecutive pauses.</p>
  <p id="chapter4-path" hidden></p><div id="chapter4-memory"></div>
  <table class="arith-register-table"><thead><tr><th scope="col">Register</th><th scope="col">Actual current readings</th></tr></thead><tbody id="chapter4-registers"></tbody></table>
  </details></section>`;
}
export function mountChapterFour(root,lesson) {
  const track=createMemoryTracker(lesson.id),$=id=>root.querySelector("#"+id);
  const defaultCfg=lesson.chapterFourMemory;
  const display=(id,value)=>{const node=$(id);node.textContent=value??"";node.hidden=!value;};
  const clear=()=>{for(const id of ["chapter4-access","chapter4-last","chapter4-meaning","chapter4-path"])display(id,null);$("chapter4-memory").replaceChildren();$("chapter4-registers").replaceChildren();renderLiveStepSummary();};
  const pair=(reg,registers,format="signed")=>reg+" = "+(registers[reg]==null?"—":registerReading(registers[reg])[format]);
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const cfg=lesson.chapterDrafts?.[view.activity]?.memoryObservation??defaultCfg;
    const result=track(view);
    const status=$("chapter4-status"),breakpoint=document.getElementById("chapter-breakpoint-status");
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
    if(breakpoint){
      const startBreakpoint=lesson.chapterDrafts?.[view.activity]?.startBreakpoint??lesson.chapterStartBreakpoint;
      const start=startBreakpoint&&document.getElementById("chapter-start-breakpoint")?.checked;
      const line=start?chapterStartLine(view.source??"",startBreakpoint.instruction):null;
      const linked=!view.stale&&start&&view.build?.disassembly?.find(row=>line!=null&&row.sourceLine-view.build.lineOffset===line);
      breakpoint.textContent=start?(linked?"Linked source line "+line+" at "+hex(linked.address)+".":line==null?"Start instruction absent or ambiguous; use the actual Debugger selection.":"Build to resolve the start instruction."):checkpoint?"Linked inspect_result at "+hex(checkpoint.address)+".":"Build to resolve the current breakpoint.";
    }
    if(!result){
      clear();
      status.textContent=view.stale?"Source changed. Build and observe the current source again.":view.badge==="Finished"?"Program finished. Live readings cleared.":view.badge==="Error"?"No actual result observed. Inspect the diagnostic.":view.badge==="Stopped"?"Stopped. Run or step again.":(lesson.chapterDrafts?.[view.activity]?.startAtBranch||view.activity==="explore"&&lesson.chapterStartBreakpoint?.startInExample!==false&&lesson.chapterStartBreakpoint?"Start debugging":"Run to result")+" to observe the current program.";
      return;
    }
    const {pc,instruction,access,last,state,build,path,pathStart}=result,registers=state.registers;
    const atResult=checkpoint&&pc===BigInt(checkpoint.address);
    const regions=namedMemoryRegions(build,state,cfg.regions);
    const sameBody=textShape(view.buildSource)===textShape(lesson.starter);
    const repair=cfg.alignment&&view.activity==="exercise";
    const alignmentKnown=cfg.alignment&&alignmentBody(view.buildSource)!=null&&alignmentBody(view.buildSource)===alignmentBody(lesson.chapterDrafts?.[view.activity]?.starter??lesson.starter);
    const guardLine=repair?chapterStartLine(view.buildSource??"",lesson.chapterDrafts.exercise.startBreakpoint.instruction):null;
    const guardInstruction=build.disassembly?.find(row=>guardLine!=null&&row.sourceLine-build.lineOffset===guardLine);
    const observedGuard=alignmentKnown&&repair&&atResult&&guardInstruction&&pathStart===BigInt(guardInstruction.address)&&path.length>0;
    const wideShape=source=>textShape(source)?.replace(/li (t1|t2),[^\n]+/g,"li $1,INPUT").replace(/lwu? (s1|t6),/g,"LOAD $1,");
    const wideKnown=cfg.widenedArray&&wideShape(view.buildSource)!=null&&wideShape(view.buildSource)===wideShape(lesson.chapterDrafts?.[view.activity]?.starter);
    const noSelected=wideKnown&&atResult&&u(registers.s2??1)===0n;
    const indexLine=cfg.widenedArray?chapterStartLine(view.buildSource??"","bgeu t2,t1,sum_loop"):null;
    const indexCheck=build.disassembly?.find(row=>indexLine!=null&&row.sourceLine-build.lineOffset===indexLine);
    const selectedInstruction=linkedInstruction(build,"inspect_index"),sampleInstruction=linkedInstruction(build,"inspect_sample");
    const completeWidePath=wideKnown&&atResult&&indexCheck&&pathStart===BigInt(indexCheck.address)&&path.length>0;
    const selectedSteps=completeWidePath&&selectedInstruction?path.filter(step=>step.access?.load&&step.from===BigInt(selectedInstruction.address)):[];
    const sampleSteps=completeWidePath&&sampleInstruction?path.filter(step=>step.access?.load&&step.from===BigInt(sampleInstruction.address)):[];
    display("chapter4-path",cfg.widenedArray?(completeWidePath?"Actual selected load(s): "+(selectedSteps.map(step=>hex(step.access.address)).join(", ")||"none")+" · Actual sum load addresses ("+sampleSteps.length+"): "+(sampleSteps.map(step=>hex(step.access.address)).join(", ")||"none")+" · Total observed loads: "+path.filter(step=>step.access?.load).length:"To observe the actual linked load sequence, Start debugging before the selected-index check and Step through to inspect_result. Run to result alone is not an instruction trace."):null);
    const empty=Boolean(!cfg.widenedArray&&lesson.id==="array-indexing"&&atResult&&sameBody&&registers.t1!=null&&u(registers.t1)===0n&&u(registers.t2)===0n);
    status.textContent=(atResult?"Actual paused at inspect_result · ":"Actual paused PC ")+hex(pc)+".";
    display("chapter4-access",access?access.operation+" address (derived from captured operands): "+hex(access.baseValue)+" + ("+access.offset+") = "+hex(access.address)+" · "+access.width+" byte(s) · "+vector(access.bytes):null);
    display("chapter4-last",last?"Actual "+last.operation+" at "+hex(last.pc)+" · "+hex(last.address)+" · "+(last.load?"observed "+last.register+" = "+hex(last.afterValue):"before "+vector(last.bytes)+" → after "+vector(last.after)):null);
    const region=name=>regions.find(r=>r.name===name);
    const meaning=noSelected?"s1 = 0 is a placeholder; s2 = 0 means the selected read was skipped (use manual Step for the actual path).":alignmentKnown?(repair?(observedGuard?"Observed contiguous guard-to-result steps: "+path.filter(step=>step.access?.load).length+" actual load instruction(s). t3 is the accepted-load flag; t6 is the actual mask result when the mask ran.":"t3 is the accepted-load flag, not an alignment remainder. Use Step from the actual bounds check to observe the path."):"t3 is the actual alignment remainder. Alignment alone does not establish bounds or accessibility."):empty?"Empty array: no minimum or maximum was computed.":lesson.id==="bounded-strings"&&atResult&&sameBody&&registers.t6!=null&&u(registers.t6)===1n?"t4 is the actual number scanned, not a string length.":null;
    display("chapter4-meaning",meaning);
    $("chapter4-memory").replaceChildren(...regions.map(r=>{
      const section=document.createElement("section");section.dataset.memorySymbol=r.name;
      const heading=document.createElement("p");heading.className="chapter4-memory-heading";heading.textContent=r.name+" · "+(r.address==null?"linked window unavailable":hex(r.address)+" · "+r.length+" byte(s) · "+windowEvidence(r));section.append(heading);
      if(!r.bytes){const p=document.createElement("p");p.textContent="No current captured bytes for a defensibly bounded linked window. Use the actual generic Debugger memory/register readings.";section.append(p);return section;}
      for(let start=0;start<r.bytes.length;start+=8){
        const row=document.createElement("div");row.className="ldst-byte-row";
        const address=document.createElement("code");address.textContent=hex(r.address+BigInt(start));
        const strip=document.createElement("div");strip.className="ldst-byte-strip";strip.setAttribute("role","list");
        for(let i=start;i<Math.min(start+8,r.bytes.length);i++){
          const cell=document.createElement("div"),addr=r.address+BigInt(i),op=access??last;
          const addressed=Boolean(op&&addr>=op.address&&addr<op.address+BigInt(op.width));
          const changed=Boolean(last&&!last.load&&addr>=last.address&&addr<last.address+BigInt(last.width)&&last.changes?.[Number(addr-last.address)]);
          cell.className="ldst-byte";cell.dataset.byteOffset=String(i);cell.dataset.addressed=String(addressed);cell.dataset.changed=String(changed);
          cell.setAttribute("role","listitem");cell.setAttribute("aria-label",hex(addr)+" · "+byteText(r.bytes[i])+(addressed?" · addressed":"")+(changed?" · changed":""));
          const value=document.createElement("code");value.className="ldst-byte-value";value.textContent=byteText(r.bytes[i]);cell.append(value);
          if(changed){const delta=document.createElement("span");delta.className="ldst-byte-delta";delta.textContent="Δ";delta.setAttribute("aria-hidden","true");cell.append(delta);}
          strip.append(cell);
        }row.append(address,strip);section.append(row);
      }
      return section;
    }));
    $("chapter4-registers").replaceChildren(...[...new Set([...lesson.observe,...(cfg.extra??[])])].map(reg=>{
      const row=document.createElement("tr"),heading=document.createElement("th"),cell=document.createElement("td");
      row.dataset.memoryRegister=reg;heading.scope="row";heading.textContent=reg+(alignmentKnown&&reg==="t3"?(repair?" · Accepted-load flag":" · Alignment remainder"):"");
      const reading=registers[reg]==null||empty&&["t5","t6"].includes(reg)?null:registerReading(registers[reg]);
      for(const [name,kind] of [["Hex","hex"],["Signed","signed"],["Unsigned","unsigned"]]){
        const line=document.createElement("div"),code=document.createElement("code");code.dataset.read=kind;code.textContent=reading?.[kind]??"—";line.append(name+" ",code);cell.append(line);
      }if(empty&&["t5","t6"].includes(reg))cell.append("Not an extrema result (empty array).");
      if(noSelected&&reg==="s1")cell.append("Placeholder, not a selected read.");
      row.append(heading,cell);return row;
    }));
    const results=cfg.results.filter(reg=>(!empty||!["t5","t6"].includes(reg))&&(!noSelected||reg!=="s1")&&(!cfg.alignment||["t2","t3"].includes(reg)));
    let destination=atResult?"Actual "+results.map(reg=>pair(reg,registers,cfg.hexResults||cfg.alignment&&["t2","t4"].includes(reg)?"hex":cfg.unsignedResults?"unsigned":"signed")).join(" · ")+(alignmentKnown?(repair?" · t3 accepted-load flag":" · t3 alignment remainder"):""):last?
      last.load?"Actual "+last.register+" = "+hex(last.afterValue):"Actual stored bytes: "+vector(last.after):"";
    if(atResult&&cfg.resultMemory){
      const r=region(cfg.resultMemory.name),values=cfg.resultMemory.kind==="dword"?signedDoublewords(r?.bytes):r?.bytes?.map(byteText);
      if(values&&r?.bound==="object-size"&&r.length===r.extent)
        destination+=" · "+cfg.resultMemory.name+" = ["+values.join(", ")+"]";
      else if(values)
        destination+=" · "+cfg.resultMemory.name+" linked window = ["+values.join(", ")+"]";
      else destination+=" · Named result window unavailable; use actual memory/register readings.";
    }
    const maskLine=repair?chapterStartLine(view.buildSource??"","bne t6, x0, inspect_result"):null;
    const beforeMaskBranch=alignmentKnown&&repair&&maskLine!=null&&instruction?.sourceLine-build.lineOffset===maskLine;
    const inputs=beforeMaskBranch?"Actual "+pair("t6",registers)+" (mask result) · "+pair("t4",registers,"hex"):access?access.operation+" address "+hex(access.address)+" · "+access.base+" signed offset "+access.offset+" · "+access.width+" byte(s)"+(cfg.alignment?" · Actual "+pair(repair?"t6":"t3",registers)+" ("+(alignmentKnown?(repair?"mask result":"alignment remainder"):"raw register")+")":lesson.id==="addresses-and-values"?" · Actual "+pair("t0",registers,"hex")+" · "+pair("t1",registers,"hex")+" · "+pair("t4",registers):""):
      (!atResult&&cfg.inputs?.length?"Actual "+cfg.inputs.map(reg=>pair(reg,registers,"hex")).join(" · "):"");
    renderLiveStepSummary({current:(atResult?"Paused at inspect_result · ":"Current PC ")+hex(pc)+(instruction?" · "+instruction.text:""),
      inputs,last:last?"Last actual step: "+last.operation+" · "+hex(last.address):"",destination,interpretation:meaning??(atResult?"Choose Continue to finish.":"Read the actual current pause; detailed bytes below.")});
  };
}
