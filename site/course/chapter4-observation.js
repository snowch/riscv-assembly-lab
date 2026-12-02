// Copyright © 2026 Christopher Snow
// Chapter IV uses the accepted adjacent actual-observation shell. Named
// ranges come from the linked ELF, bytes/registers from the paused worker.
import { REGISTERS } from "./model.js";
import { linkedInstruction } from "./debugging.js";
import { chapterStartLine } from "./arithmetic-observation.js";
import { registerReading } from "./number-readings.js";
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
    const symbol=build?.dataSymbols?.find(x=>x.name===name);
    const address=Number.isSafeInteger(symbol?.address)?BigInt(symbol.address):null;
    const valid=address!=null&&build.segments?.some(seg=>(seg.flags&2)&&
      address>=BigInt(seg.address)&&address+BigInt(length)<=BigInt(seg.address)+BigInt(seg.fileSize));
    return {name,length,address:valid?address:null,bytes:valid?capturedSpan(state?.memory,address,length):null};
  });
}
export function memoryAccessAt(instruction,state) {
  const op=decodeMemoryAccess(instruction);
  if(!op||state?.registers?.[op.base]==null||state?.registers?.[op.register]==null)return null;
  const base=u(state.registers[op.base]),address=u(base+BigInt(op.offset));
  return {...op,baseValue:base,address,value:u(state.registers[op.register]),bytes:capturedSpan(state.memory,address,op.width)};
}
export function createMemoryTracker(lessonId) {
  let build=null,activity=null,previous=null,last=null;
  return view=>{
    const valid=view.context?.id===lessonId&&!view.stale&&!["Stopped","Error","Finished","Earlier result","No snapshot","Could not start"].includes(view.badge);
    const next=valid?view.build:null;
    if(!next||build!==next||activity!==view.activity){build=next;activity=view.activity;previous=last=null;}
    if(!build||view.busy||!view.paused||!view.state||view.pc==null){if(!view.busy)previous=last=null;return null;}
    const pc=u(view.pc),instruction=build.disassembly?.find(row=>BigInt(row.address)===pc);
    const access=memoryAccessAt(instruction,view.state);
    if(previous&&previous.pauseId!==view.pauseId){
      const trace=view.lastStep,op=previous.access;
      const confirmed=trace&&previous.pauseId+1===view.pauseId&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc&&pc===previous.pc+4n;
      const after=confirmed&&op?capturedSpan(view.state.memory,op.address,op.width):null;
      last=confirmed&&op&&view.state.registers[op.register]!=null?{...op,pc:previous.pc,after,
        afterValue:u(view.state.registers[op.register]),changes:after&&op.bytes?after.map((b,i)=>b!==null&&op.bytes[i]!==null&&b!==op.bytes[i]):null}:null;
    }
    if(!previous||previous.pauseId!==view.pauseId||previous.state!==view.state)
      previous={pc,pauseId:view.pauseId,state:view.state,access};
    return {pc,instruction,access,last,state:view.state,build};
  };
}
function textShape(source) {
  if(typeof source!=="string"||!/^\.text\s*$/m.test(source))return null;
  return source.split(/^\.text\s*$/m).at(-1).split("\n").map(line=>line.split("#")[0].trim().replace(/\s*,\s*/g,",").replace(/\s+/g," ")).filter(Boolean).join("\n");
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
  <p id="chapter4-status" role="status">${lesson.chapterStartBreakpoint?"Start debugging":"Run to result"} to observe the current program.</p>
  <p id="chapter4-access" hidden></p><p id="chapter4-last" hidden></p><p id="chapter4-meaning" hidden></p>
  <details id="chapter4-details"><summary>Actual linked data bytes and registers</summary>
  <p>Addresses are linked in this build. Byte values and registers are from the same actual pause. Unknown bytes are shown as ?; outlined bytes are addressed by the current or last real load/store. Δ means an observed byte changed between consecutive pauses.</p>
  <div id="chapter4-memory"></div>
  <table class="arith-register-table"><thead><tr><th scope="col">Register</th><th scope="col">Actual current readings</th></tr></thead><tbody id="chapter4-registers"></tbody></table>
  </details></section>`;
}
export function mountChapterFour(root,lesson) {
  const track=createMemoryTracker(lesson.id),$=id=>root.querySelector("#"+id);
  const cfg=lesson.chapterFourMemory;
  const display=(id,value)=>{const node=$(id);node.textContent=value??"";node.hidden=!value;};
  const clear=()=>{for(const id of ["chapter4-access","chapter4-last","chapter4-meaning"])display(id,null);$("chapter4-memory").replaceChildren();$("chapter4-registers").replaceChildren();renderLiveStepSummary();};
  const pair=(reg,registers,format="signed")=>reg+" = "+(registers[reg]==null?"—":registerReading(registers[reg])[format]);
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const result=track(view);
    const status=$("chapter4-status"),breakpoint=document.getElementById("chapter-breakpoint-status");
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
    if(breakpoint){
      const start=lesson.chapterStartBreakpoint&&document.getElementById("chapter-start-breakpoint")?.checked;
      const line=start?chapterStartLine(view.source??"",lesson.chapterStartBreakpoint.instruction):null;
      const linked=!view.stale&&start&&view.build?.disassembly?.find(row=>line!=null&&row.sourceLine-view.build.lineOffset===line);
      breakpoint.textContent=start?(linked?"Linked source line "+line+" at "+hex(linked.address)+".":line==null?"Start instruction absent or ambiguous; use the actual Debugger selection.":"Build to resolve the start instruction."):checkpoint?"Linked inspect_result at "+hex(checkpoint.address)+".":"Build to resolve the current breakpoint.";
    }
    if(!result){
      clear();
      status.textContent=view.stale?"Source changed. Build and observe the current source again.":view.badge==="Finished"?"Program finished. Live readings cleared.":view.badge==="Error"?"No actual result observed. Inspect the diagnostic.":view.badge==="Stopped"?"Stopped. Run or step again.":(lesson.chapterStartBreakpoint?"Start debugging":"Run to result")+" to observe the current program.";
      return;
    }
    const {pc,instruction,access,last,state,build}=result,registers=state.registers;
    const atResult=checkpoint&&pc===BigInt(checkpoint.address);
    const regions=namedMemoryRegions(build,state,cfg.regions);
    const sameBody=textShape(view.buildSource)===textShape(lesson.starter);
    const empty=Boolean(lesson.id==="array-indexing"&&atResult&&sameBody&&registers.t1!=null&&u(registers.t1)===0n&&u(registers.t2)===0n);
    status.textContent=(atResult?"Actual paused at inspect_result · ":"Actual paused PC ")+hex(pc)+".";
    display("chapter4-access",access?access.operation+" address (derived from captured operands): "+hex(access.baseValue)+" + ("+access.offset+") = "+hex(access.address)+" · "+access.width+" byte(s) · "+vector(access.bytes):null);
    display("chapter4-last",last?"Actual "+last.operation+" at "+hex(last.pc)+" · "+hex(last.address)+" · "+(last.load?"observed "+last.register+" = "+hex(last.afterValue):"before "+vector(last.bytes)+" → after "+vector(last.after)):null);
    const region=name=>regions.find(r=>r.name===name);
    const meaning=empty?"Empty array: no minimum or maximum was computed.":lesson.id==="bounded-strings"&&atResult&&sameBody&&registers.t6!=null&&u(registers.t6)===1n?"t4 is the actual number scanned, not a string length.":null;
    display("chapter4-meaning",meaning);
    $("chapter4-memory").replaceChildren(...regions.map(r=>{
      const section=document.createElement("section");section.dataset.memorySymbol=r.name;
      const heading=document.createElement("p");heading.className="chapter4-memory-heading";heading.textContent=r.name+" · "+(r.address==null?"linked symbol unavailable":hex(r.address));section.append(heading);
      if(!r.bytes){const p=document.createElement("p");p.textContent="No current captured bytes for this named range.";section.append(p);return section;}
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
      row.dataset.memoryRegister=reg;heading.scope="row";heading.textContent=reg;
      const reading=registers[reg]==null||empty&&["t5","t6"].includes(reg)?null:registerReading(registers[reg]);
      for(const [name,kind] of [["Hex","hex"],["Signed","signed"],["Unsigned","unsigned"]]){
        const line=document.createElement("div"),code=document.createElement("code");code.dataset.read=kind;code.textContent=reading?.[kind]??"—";line.append(name+" ",code);cell.append(line);
      }if(empty&&["t5","t6"].includes(reg))cell.append("Not an extrema result (empty array).");
      row.append(heading,cell);return row;
    }));
    const results=cfg.results.filter(reg=>!empty||!["t5","t6"].includes(reg));
    let destination=atResult?"Actual "+results.map(reg=>pair(reg,registers,cfg.hexResults?"hex":"signed")).join(" · "):last?
      last.load?"Actual "+last.register+" = "+hex(last.afterValue):"Actual stored bytes: "+vector(last.after):"";
    if(atResult&&cfg.resultMemory){
      const r=region(cfg.resultMemory.name),values=cfg.resultMemory.kind==="dword"?signedDoublewords(r?.bytes):r?.bytes?.map(byteText);
      if(values)destination+=" · "+cfg.resultMemory.name+" = ["+values.join(", ")+"]";
    }
    const inputs=access?access.operation+" address "+hex(access.address)+" · "+access.base+" signed offset "+access.offset+" · "+access.width+" byte(s)"+(lesson.id==="addresses-and-values"?" · Actual "+pair("t0",registers,"hex")+" · "+pair("t1",registers,"hex")+" · "+pair("t4",registers):""):
      (!atResult&&cfg.inputs?.length?"Actual "+cfg.inputs.map(reg=>pair(reg,registers,"hex")).join(" · "):"");
    renderLiveStepSummary({current:(atResult?"Paused at inspect_result · ":"Current PC ")+hex(pc)+(instruction?" · "+instruction.text:""),
      inputs,last:last?"Last actual step: "+last.operation+" · "+hex(last.address):"",destination,interpretation:meaning??(atResult?"Choose Continue to finish.":"Read the actual current pause; detailed bytes below.")});
  };
}
