// Copyright © 2026 Christopher Snow
import { REGISTERS, registerIndex } from "./model.js";
import { linkedInstruction } from "./debugging.js";
import { registerReading } from "./number-readings.js";

export function normalizeInstruction(text) {
  return text.split("#")[0].trim().replace(/\s*,\s*/g,",").replace(/\s+/g," ")
    .replace(/\bx0\b/g,"zero");
}
export function chapterStartLine(source, target) {
  const match=normalizeInstruction(target);
  const lines=source.split("\n").flatMap((line,index)=>normalizeInstruction(line)===match?[index+1]:[]);
  return lines.length===1?lines[0]:null;
}
const binary=new Set(["add","sub","slt","sltu","xor","and","or"]);
export function decodeArithmetic(instruction) {
  const match=normalizeInstruction(instruction).match(/^(\w+) ([^,]+),([^,]+),([^,]+)$/);
  if(!match)return null;
  const [,operation,destination,left,right]=match;
  const reg=name=>REGISTERS[registerIndex(name)];
  if(!reg(destination)||!reg(left))return null;
  if(binary.has(operation)&&reg(right))return {operation,destination:reg(destination),left:reg(left),right:reg(right)};
  if(operation==="addi" && /^-?(?:0x[0-9a-f]+|\d+)$/i.test(right))return {operation,destination:reg(destination),left:reg(left),immediate:right};
  return null;
}
export function actualArithmeticStep(instruction, before, after=null) {
  const decoded=instruction?.text?decodeArithmetic(instruction.text):null;
  if(!decoded||!before)return null;
  const reading=(state,reg)=>state.registers[reg]===undefined?null:registerReading(state.registers[reg]).hex;
  const left=reading(before,decoded.left), old=reading(before,decoded.destination);
  const right=decoded.right?reading(before,decoded.right):null;
  if(left===null || old===null || (decoded.right&&right===null))return null;
  return {instruction:instruction.text, address:instruction.address,
    inputs:[{name:decoded.left,value:left},decoded.right?{name:decoded.right,value:right}:{name:"Encoded immediate",value:decoded.immediate}],
    destination:decoded.destination, before:old, after:after?reading(after,decoded.destination):null};
}
export function mathematicalAddition(left,right) {
  const a=BigInt.asUintN(64,BigInt(left)), b=BigInt.asUintN(64,BigInt(right));
  const signed=BigInt.asIntN(64,a)+BigInt.asIntN(64,b);
  return {sum:registerReading(a+b),carry:a+b>=(1n<<64n)?1:0,overflow:signed<-(1n<<63n)||signed>(1n<<63n)-1n?1:0};
}
const signSequence=["add t2,t0,t1","sltu t3,t2,t0","slt t4,t0,zero","slt t5,t1,zero","slt t6,t2,zero","xor t4,t4,t6","xor t5,t5,t6","and t4,t4,t5"];
// Role labels are valid only for the known straight-line calculation. Edited
// programs still get actual generic register and instruction observations.
export function overflowRoles(source,build,pc) {
  if(!build||pc==null)return {};
  const lines=source.split("\n").map(normalizeInstruction).filter(Boolean);
  const start=lines.indexOf("_start:"), end=lines.indexOf("inspect_result:");
  if(start<0||end!==start+11||!/^li t0,/.test(lines[start+1])||!/^li t1,/.test(lines[start+2])||
     lines.slice(start+3,end).join("|")!==signSequence.join("|"))return {};
  const instructions=build.disassembly;
  const begin=instructions.findIndex(i=>normalizeInstruction(i.text)===signSequence[0]);
  if(begin<0||instructions.slice(begin,begin+8).map(i=>normalizeInstruction(i.text)).join("|")!==signSequence.join("|"))return {};
  const result=linkedInstruction(build,"inspect_result");
  if(!result||result.address!==instructions[begin+7].address+4)return {};
  const now=BigInt(pc);
  if(now>BigInt(result.address))return {};
  const done=index=>now>BigInt(instructions[begin+index].address);
  return {
    t3:done(1)?"Unsigned carry indicator (ordinary register)":"Carry not yet computed",
    t4:done(7)?"Signed-overflow indicator (ordinary register)":done(5)?"First sign mismatch (intermediate value)":done(2)?"Sign of first input (intermediate value)":"Signed overflow not yet computed",
    t5:done(6)?"Second sign mismatch":done(3)?"Sign of second input":"Second sign not yet computed",
    t6:done(4)?"Sign of sum":"Sum sign not yet computed"
  };
}
export function createArithmeticObserver(root,lesson) {
  let build=null, before=null, completed=null, resultVisible=false;
  const $=id=>root.querySelector("#"+id);
  const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function labelRegister(reg){return reg==="zero"?"x0":reg;}
  function rowFor(row, kind) {
    const tr=document.createElement("tr");tr.setAttribute("role","row");
    const headings=["Instruction","Actual inputs","Destination before → after"];
    for(const [index,value] of [
      kind+" · "+row.instruction,
      row.inputs.map(i=>labelRegister(i.name)+" = "+i.value).join("; "),
      labelRegister(row.destination)+": "+row.before+" → "+(row.after??"Not yet executed")
    ].entries()) {
      const td=document.createElement("td");td.setAttribute("role","cell");
      const label=document.createElement("span");label.className="arith-mobile-label";label.setAttribute("aria-hidden","true");label.textContent=headings[index];
      td.append(label,document.createTextNode(value));tr.append(td);
    }
    return tr;
  }
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    if(root.hidden||view.stale||!view.build||["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=before=completed=null;
    }
    if(root.hidden)return;
    if(view.build!==build&&!view.stale&&!["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=view.build;before=completed=null;
    }
    const live=view.paused&&!view.busy&&!view.stale&&build&&view.state&&view.pc!=null;
    const pc=live?BigInt(view.pc):null;
    const current=live?build.disassembly.find(i=>BigInt(i.address)===pc):null;
    if(live){
      if(before&&before.pc!==pc){
        const trace=view.lastStep;
        completed=trace&&BigInt(trace.from)===before.pc&&BigInt(trace.to)===pc
          ?actualArithmeticStep(before.instruction??{},before.state,view.state):null;
      }
      if(!before||before.pc!==pc||before.state!==view.state)before={pc,state:view.state,instruction:current};
    }
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
    const atResult=Boolean(live&&checkpoint&&pc===BigInt(checkpoint.address));
    $("arithmetic-result").hidden=!atResult;
    if(atResult!==resultVisible){
      resultVisible=atResult;
      root.toggleAttribute("data-at-result",atResult);
      $("arithmetic-details").open=!atResult;
      const editor=root.parentElement.querySelector(".editor-panel");
      // Match visual and reading order at the result boundary. The actual
      // source remains unfolded and accessible; the same observer moves.
      if(atResult)root.parentElement.insertBefore(root,editor);
      else editor.after(root);
    }
    set($("number-observation-status"),view.stale?"Source changed. Build and observe the current source again.":
      live?"Actual paused PC "+view.pc+(atResult?" · at inspect_result":"")+". "+(current?.text??"No linked instruction at this address."):
      view.badge==="Finished"?"Program finished. Live readings are cleared, not exit register values.":"Start debugging at the selected breakpoint or start stepping.");
    const active=$("arithmetic-active-source");
    const line=current?.sourceLine==null?null:current.sourceLine-build.lineOffset;
    set(active,line>0?`Source line ${line}: ${(view.buildSource.split("\n")[line-1]?.trim()??"Source unavailable")}`:"No active mapped source line.");
    const pending=current&&!atResult?actualArithmeticStep(current,view.state):null;
    $("arithmetic-step-rows").replaceChildren(...(live?[completed&&rowFor(completed,"Last step"),pending&&rowFor(pending,"Before")].filter(Boolean):[]));
    $("arithmetic-no-step").hidden=Boolean(live&&(completed||pending));
    set($("arithmetic-no-step"),atResult?"Reached inspect_result without an observed single arithmetic step immediately before it.":live?"No arithmetic operand mapping for this pause. Inspect the actual machine instructions using Tools → Debugger.":"Step a mapped arithmetic instruction to compare genuine input and destination values.");
    const roles=live&&lesson.arithmeticMode==="overflow"?overflowRoles(view.buildSource,build,pc):{};
    for(const row of root.querySelectorAll("[data-number-register],[data-result-register]")){
      const reg=row.dataset.numberRegister??row.dataset.resultRegister;
      const value=live?registerReading(view.state.registers[reg]):null;
      for(const key of ["hex","signed","unsigned"])set(row.querySelector('[data-read="'+key+'"]'),value?.[key]??"—");
      const role=row.querySelector("[data-register-role]");
      const label=roles[reg]??(reg==="t2"&&lesson.arithmeticMode==="overflow"&&roles.t3?"Low 64-bit sum":"");
      role.hidden=!label;
      set(role,label);
    }
    if($("arithmetic-reference")){
      const available=live&&view.activity!=="elapsed";
      $("arithmetic-reference").hidden=!available;
      if(available){
        const calculation=mathematicalAddition(view.state.registers.t0,view.state.registers.t1);
        set($("arithmetic-reference-values"),"Expected low 64 bits: "+calculation.sum.hex+" · carry "+calculation.carry+" · signed overflow "+calculation.overflow+".");
      }
    }
    const address=document.getElementById("chapter-breakpoint-status");
    const target=view.chapterStart&&lesson.chapterStartBreakpoint?
      chapterStartLine(view.source,lesson.chapterStartBreakpoint.instruction):null;
    const linked=view.chapterStart?view.build?.disassembly.find(i=>target!=null&&i.sourceLine-view.build.lineOffset===target):checkpoint;
    set(address,view.stale?"Source changed; build again to resolve the selected breakpoint.":
      linked?"Linked to "+registerReading(linked.address).hex+".":
      view.chapterStart&&target===null?"The expected instruction is absent or ambiguous. Use the actual Debugger to choose another breakpoint.":
      view.build?"No linked instruction at the selected breakpoint. Inspect the actual Debugger.":"Build to resolve the selected breakpoint.");
  };
}
