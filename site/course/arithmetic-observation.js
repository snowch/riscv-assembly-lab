import { createJumpTracker, jumpRowValues, jumpSourceLine } from "./jump-observation.js";
import { createProductTracker, productSlot } from "./product-observation.js";
import { createDivisionTracker, divisionPairs, divisionSlot, renderDivisionEvidence } from "./division-observation.js";
import { renderLiveStepSummary } from "./live-step-summary.js";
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
const binary=new Set(["add","sub","addw","subw","slt","sltu","xor","and","or","sll","srl","sra","mul","mulh","mulhu","mulhsu","mulw","div","rem","divu","remu","divw","remw","divuw","remuw"]);
const immediate=new Set(["addi","addiw","andi","ori","xori","slli","srli","srai","slti","sltiu"]);
const parseImmediate=value=>value.startsWith("-0x")?-BigInt(value.slice(1)):BigInt(value);
export function decodeArithmetic(instruction) {
  const match=normalizeInstruction(instruction).match(/^(\w+) ([^,]+),([^,]+),([^,]+)$/);
  if(!match)return null;
  const [,operation,destination,left,right]=match;
  const reg=name=>REGISTERS[registerIndex(name)];
  if(!reg(destination)||!reg(left))return null;
  if(binary.has(operation)&&reg(right))return {operation,destination:reg(destination),left:reg(left),right:reg(right)};
  if(immediate.has(operation) && /^-?(?:0x[0-9a-f]+|\d+)$/i.test(right))return {operation,destination:reg(destination),left:reg(left),immediate:right};
  return null;
}
export function actualArithmeticStep(instruction, before, after=null) {
  const decoded=instruction?.text?decodeArithmetic(instruction.text):null;
  if(!decoded||!before)return null;
  const reading=(state,reg)=>state.registers[reg]===undefined?null:registerReading(state.registers[reg]).hex;
  const left=reading(before,decoded.left), old=reading(before,decoded.destination);
  const right=decoded.right?reading(before,decoded.right):null;
  if(left===null || old===null || (decoded.right&&right===null))return null;
  return {instruction:instruction.text, address:instruction.address, operation:decoded.operation, immediate:decoded.immediate,
    inputs:[{name:decoded.left,value:left},decoded.right?{name:decoded.right,value:right}:{name:"Encoded immediate",value:decoded.immediate}],
    destination:decoded.destination, before:old, after:after?reading(after,decoded.destination):null};
}
const hex64=value=>registerReading(value).hex;
const pattern=value=>BigInt.asUintN(64,BigInt(value)).toString(2).padStart(64,"0");
export function wordGroups(value) {
  const hex=hex64(value).slice(2);
  return {high:hex.slice(0,8),low:hex.slice(8),sign:pattern(value)[32]};
}
// These are transformations of captured values and the decoded actual linked
// instruction, not predictions of register results. A result is absent until
// the processor has actually executed the instruction and paused again.
export function derivedBitEvidence(mode,step) {
  if(!step)return null;
  const op=step.operation, left=BigInt(step.inputs[0].value);
  const right=step.immediate===undefined?BigInt(step.inputs[1].value):
    (["slli","srli","srai"].includes(op)?parseImmediate(step.immediate):BigInt.asIntN(12,parseImmediate(step.immediate)));
  const leftBits=pattern(left),result=step.after==null?null:BigInt(step.after);
  const resultBits=result==null?null:pattern(result);
  const base={instruction:step.instruction,complete:result!==null};
  if(mode==="word" && ["addw","subw","addiw","add"].includes(op)){
    return {...base,kind:"word",rows:[{label:"Source 1",value:left},{label:step.immediate===undefined?"Source 2":"Sign-extended immediate",value:right},{label:"Observed destination",value:result}].map(row=>({...row,groups:row.value==null?null:wordGroups(row.value)}))};
  }
  if(mode==="mask"&&["and","andi","or","ori","xor","xori"].includes(op)){
    return {...base,kind:"mask",rows:[{label:"Source",bits:leftBits.slice(-8),hex:hex64(left)},{label:step.immediate===undefined?"Mask register":"Sign-extended mask",bits:pattern(right).slice(-8),hex:hex64(right)},{label:"Observed result",bits:resultBits?.slice(-8)??null,hex:result==null?null:hex64(result)}]};
  }
  if(mode==="shift"&&["sll","srl","sra","slli","srli","srai"].includes(op)){
    const count=Number(BigInt.asUintN(6,right)),isLeft=op.startsWith("sll"),arithmetic=op.startsWith("sra");
    return {...base,kind:"shift",count,countPattern:hex64(right),immediate:step.immediate!==undefined,fill:arithmetic?leftBits[0]:"0",side:isLeft?"low":"high",discarded:count?(isLeft?leftBits.slice(0,count):leftBits.slice(-count)):"none",rows:[{label:"Source",high:leftBits.slice(0,8),low:leftBits.slice(-8)},{label:"Observed result",high:resultBits?.slice(0,8)??null,low:resultBits?.slice(-8)??null}]};
  }
  if(mode==="compare"&&["slt","sltu","slti","sltiu"].includes(op)){
    return {...base,kind:"compare",reading:op.endsWith("u")?"Unsigned":"Signed",rows:[{label:"Source 1",value:registerReading(left)},{label:step.immediate===undefined?"Source 2":"Sign-extended immediate",value:registerReading(right)},{label:"Observed destination",value:result==null?null:registerReading(result)}]};
  }
  return null;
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
// Allow wrapping between values while keeping each observed hexadecimal value whole.
function setJumpValue(element, value) {
  const children = value.split(/(0x[0-9a-f]+)/gi).map((part, index) => {
    if (index % 2 === 0) return document.createTextNode(part);
    const code = document.createElement("code");
    code.textContent = part;
    return code;
  });
  element.replaceChildren(...children);
}

// The authored activity determines which current readings answer its task.
// Do not infer results from arbitrary edited instructions or list uninitialized
// example-only temporaries for a shorter independent exercise.
export function checkpointRegisters(lesson,activity) {
  if(lesson.arithmeticMode==="digit-counter")return ["t0","t2"];
  if(activity==="elapsed")return ["t2"];
  if(lesson.arithmeticMode==="division")return divisionPairs[activity==="exercise"?"exercise":"explore"]
    .flatMap(pair=>[pair.quotient[1],pair.remainder[1]]);
  if(activity==="exercise"){
    const exerciseTargets={
      "add-subtract":["t2"],word:["t2"],mask:["t2"],shift:["t2","t3"],
      compare:["t2","t3"],overflow:["t2","t3","t4"],
    };
    if(exerciseTargets[lesson.arithmeticMode])return exerciseTargets[lesson.arithmeticMode];
  }
  if(lesson.arithmeticMode==="overflow")return ["t2","t3","t4"];
  return lesson.arithmeticResults??["t2","t3","t4","zero"];
}
export function compactArithmeticResult(step) {
  if(!step||step.after==null)return "";
  if(step.destination==="zero")return "Write discarded: x0 remains "+step.after+".";
  return "Actual "+step.destination+" = "+step.after+(step.before===step.after?" (unchanged)":"");
}

export function createArithmeticObserver(root,lesson) {
  let build=null, before=null, completed=null, resultVisible=false;
  const isJump=lesson.arithmeticMode==="jump",jumpTracker=isJump?createJumpTracker():null;
  const productTracker = lesson.arithmeticMode === "multiply" ? createProductTracker() : null;
  const divisionTracker = lesson.arithmeticMode === "division" ? createDivisionTracker() : null;
  const digitCounter = lesson.arithmeticMode === "digit-counter";
  const $=id=>root.querySelector("#"+id);
  const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const jumpHistory = isJump ? document.getElementById("jump-history") : null;
  const stepRows = isJump ? jumpHistory.querySelector("#arithmetic-step-rows") : $("arithmetic-step-rows");
  function labelRegister(reg){return reg==="zero"?"x0":reg;}
  function rowFor(row, kind) {
    const tr=document.createElement("tr");tr.setAttribute("role","row");
    const headings=isJump?["PC before and instruction","Decoded next-PC rule and link","Actual next PC","Observed link before → after"]:["Instruction","Actual inputs","Destination before → after"];
    for(const [index,value] of (isJump?jumpRowValues(row):[
      kind+" · "+row.instruction,
      row.inputs.map(i=>labelRegister(i.name)+" = "+i.value).join("; "),
      labelRegister(row.destination)+": "+row.before+" → "+(row.after??"Not yet executed")
    ]).entries()) {
      const td=document.createElement("td");td.setAttribute("role","cell");
      const label=document.createElement("span");label.className="arith-mobile-label";label.setAttribute("aria-hidden","true");label.textContent=headings[index];
      if (isJump) {
        const reading = document.createElement("span");
        setJumpValue(reading, value);
        td.append(label, reading);
      } else td.append(label, document.createTextNode(value));
      tr.append(td);
    }
    return tr;
  }
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    if (jumpHistory) jumpHistory.hidden = root.hidden;
    if(root.hidden||view.stale||!view.build||["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=before=completed=null;
    }
    if (root.hidden) {
      if (jumpTracker) jumpTracker({...view, build: null}, false);
      productTracker?.(null);
      divisionTracker?.(null);
      renderLiveStepSummary();
      return;
    }
    if(view.build!==build&&!view.stale&&!["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=view.build;before=completed=null;
    }
    const live=view.paused&&!view.busy&&!view.stale&&build&&view.state&&view.pc!=null;
    const pc=live?BigInt(view.pc):null;
    const current=live?build.disassembly.find(i=>BigInt(i.address)===pc):null;
    if(live){
      if(before&&before.pauseId!==view.pauseId){
        const trace=view.lastStep;
        const actualStep = trace && BigInt(trace.from) === before.pc && BigInt(trace.to) === pc;
        const adjacentPause = view.pauseId === before.pauseId + 1;
        completed=actualStep && adjacentPause
          ?actualArithmeticStep(before.instruction??{},before.state,view.state):null;
      }
      if(!before||before.pauseId!==view.pauseId||before.state!==view.state)before={pc,state:view.state,instruction:current,pauseId:view.pauseId};
    }
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
    const atResult=Boolean(live&&checkpoint&&pc===BigInt(checkpoint.address));
    $("arithmetic-result").hidden=!atResult && !(digitCounter && live);
    if (digitCounter) {
      set($("arithmetic-result-heading"), atResult ? "Actual readings at inspect_result" : "Actual register readings at this pause");
      set($("arithmetic-result").querySelector(".arithmetic-next-action"), atResult
        ? "Compare t0 and t2 with your manual predictions. Choose Continue to finish."
        : "Read the current registers. Continue goes to the next configured breakpoint. Step instruction executes one machine instruction.");
    }
    if(atResult!==resultVisible){
      resultVisible=atResult;
      root.toggleAttribute("data-at-result",atResult);
      if (!lesson.referenceShell) {
        $("arithmetic-details").open=!atResult&&!digitCounter;
        const editor=root.parentElement.querySelector(".editor-panel");
        if(atResult)root.parentElement.insertBefore(root,editor);
        else editor.after(root);
      } else if (atResult) $("arithmetic-details").open=false;
      // A composed reference always keeps source → action → live result in
      // the same DOM order, including at the linked checkpoint.
    }
    set($("number-observation-status"),view.stale?"Source changed. Build and observe the current source again.":
      live?"Actual paused PC "+view.pc+(atResult?" · at inspect_result":"")+". "+(current?.text??"No linked instruction at this address."):
      view.badge==="Finished"?"Program finished. Live readings are cleared, not exit register values.":"Start debugging at the selected breakpoint or start stepping.");
    const active=$("arithmetic-active-source");
    const line=current?.sourceLine==null?null:current.sourceLine-build.lineOffset;
    set(active,line>0?`Source line ${line}: ${(view.buildSource.split("\n")[line-1]?.trim()??"Source unavailable")}`:"No active mapped source line.");
    const jump=jumpTracker?.(view,live)??{rows:[],pending:null};
    const pending=!isJump&&current&&!atResult?actualArithmeticStep(current,view.state):null;
    let jumpNote = "";
    const lastJump = jump.rows.at(-1);
    if (isJump) {
      const recent = [...jump.rows, jump.pending].filter(Boolean).slice(-3);
      stepRows.replaceChildren(...recent.map(row => rowFor(row, "")));
      jumpHistory.querySelector("#jump-step-table").hidden = recent.length === 0;
      const link = jump.pending ?? lastJump;
      // This explanation describes the untouched example and its linked first JAL.
      const firstLine = jumpSourceLine(lesson.starter);
      const firstJump = build?.disassembly.find(i => i.sourceLine - build.lineOffset === firstLine);
      if (link && view.buildSource === lesson.starter && firstJump &&
          link.pc === BigInt(firstJump.address)) jumpNote = lesson.firstLinkNote;
      $("jump-active-link").hidden = !link || atResult;
      $("jump-first-link-note").hidden = !jumpNote || atResult;
      if (link) {
        const values = jumpRowValues(link);
        set($("jump-active-label"), jump.pending ? "Current jump link" : "Last captured jump link");
        setJumpValue($("jump-active-next"), "Actual next PC · " + values[2]);
        setJumpValue($("jump-active-values"), values[3]);
      } else {
        set($("jump-active-next"), "");
        set($("jump-active-values"), "");
      }
    } else {
      stepRows.replaceChildren(...(live ? [
        completed && rowFor(completed, "Last step"), pending && rowFor(pending, "Before"),
      ].filter(Boolean) : []));
      $("arithmetic-no-step").hidden = Boolean(live && (completed || pending));
      set($("arithmetic-no-step"), atResult
        ? "Reached inspect_result without an observed single arithmetic step immediately before it."
        : live
          ? "No arithmetic operand mapping for this pause. Inspect the actual machine instructions using Tools → Debugger."
          : "Step a mapped arithmetic instruction to compare genuine input and destination values.");
    }
    let productVisible = false;
    if (productTracker) {
      const captured = productTracker(build, live ? view.state.registers : null, completed);
      const product = $("multiply-evidence");
      productVisible = live && Boolean(productSlot(pending) || Object.keys(captured).length);
      product.hidden = !productVisible;
      for (const half of product.querySelectorAll("[data-product-half]"))
        set(half, captured[half.dataset.productHalf] ?? "—");
    }
    let divisionVisible = false;
    let divisionRegisters = null;
    if (divisionTracker) {
      const activity = view.activity === "exercise" ? "exercise" : "explore";
      const pairs = divisionPairs[activity];
      divisionRegisters = pairs.flatMap(pair => [pair.quotient[1],pair.remainder[1]]);
      const observation = divisionTracker(build,live ? view.state.registers : null,pairs,completed,atResult);
      divisionVisible = Boolean(live && (atResult || divisionSlot(pairs,pending) || Object.keys(observation.values).length));
      renderDivisionEvidence($("division-evidence"),activity,observation,atResult,divisionVisible);
    }
    const evidence=live?derivedBitEvidence(lesson.arithmeticMode,completed)??derivedBitEvidence(lesson.arithmeticMode,pending):null;
    if($("arithmetic-bit-evidence"))renderBitEvidence($("arithmetic-bit-evidence"),evidence);
    const lastEvidence=live&&completed?derivedBitEvidence(lesson.arithmeticMode,completed):null;
    let interpretation="";
    if(lastEvidence?.kind==="word"){
      const groups=lastEvidence.rows.at(-1).groups;
      if(groups)interpretation=`Observed high word ${groups.high} · low word ${groups.low} · bit 31 = ${groups.sign}.`;
    }else if(lastEvidence?.kind==="mask")interpretation=`Actual mask ${lastEvidence.rows[1].hex}; observed low eight bits ${lastEvidence.rows[2].bits}.`;
    else if(lastEvidence?.kind==="shift")interpretation=`Derived from captured operands: count ${lastEvidence.count}, ${lastEvidence.count} × ${lastEvidence.fill} at ${lastEvidence.side} end.`;
    else if(lastEvidence?.kind==="compare")interpretation=lastEvidence.reading+" comparison; destination is an ordinary register.";
    else if (productTracker && productSlot(completed)) {
      const op = completed.operation;
      interpretation = op === "mul" ? "Captured low 64 bits of the product."
        : op === "mulw" ? "Captured the sign-extended low 32-bit product."
        : "Captured high 64 bits for this operand interpretation.";
    }
    else if(completed?.operation==="sltu")interpretation="Unsigned comparison; destination is an ordinary register, not a flag.";
    const operands=step=>step.inputs.map(i=>labelRegister(i.name)+" = "+i.value).join("; ");
    const pairInputs = (productVisible || divisionVisible)
      ? ["t0", "t1"].map(reg => reg + " = " + registerReading(view.state.registers[reg]).hex).join(" · ")
      : "";
    const digitReadings = digitCounter && live
      ? ["t0","t1","t2"].map(reg => reg + " = " + registerReading(view.state.registers[reg]).unsigned).join(" · ")
      : "";
    const jumpSummary = {
      current: "Current PC " + view.pc + " · " + (current?.text ?? "No mapped instruction"),
      inputs: live && isJump
        ? `Actual t2 = ${registerReading(view.state.registers.t2).signed} · t0 = ${registerReading(view.state.registers.t0).hex} · x0 = ${registerReading(view.state.registers.zero).unsigned}.` +
          (jump.pending ? " Decoded · " + jump.pending.rule + ". " + jump.pending.linkRule : "")
        : "",
      last: lastJump ? "Last captured jump: " + lastJump.instruction : "",
      destination: lastJump ? "Actual next PC " + jumpRowValues(lastJump)[2] + " · " + jumpRowValues(lastJump)[3] : "",
      interpretation: jumpNote || (jump.pending ? "Actual next PC is observed after Step instruction." : ""),
    };
    const actualResult = atResult && lesson.referenceShell
      ? checkpointRegisters(lesson,view.activity)
          .filter(reg=>view.state.registers[reg]!==undefined)
          .map(reg=>labelRegister(reg)+" = "+registerReading(view.state.registers[reg])[
            digitCounter||(lesson.arithmeticMode==="overflow"&&(reg==="t3"||reg==="t4"))?"unsigned":"hex"]).join(" · ")
      : "";
    const stepResult=compactArithmeticResult(completed);
    if (actualResult && isJump) {
      if(lastJump)jumpSummary.last += " · "+jumpSummary.destination;
      jumpSummary.destination = "Checkpoint readings: Actual "+actualResult;
    }
    renderLiveStepSummary(live && (lesson.referenceShell || !atResult || productVisible || divisionVisible) ? (isJump ? jumpSummary : {
      current: atResult ? "Paused at inspect_result · PC "+view.pc : "Current PC " + view.pc + " · " + (current?.text ?? "No mapped instruction"),
      // Product/remainder interpretation still needs the actual original operands at the result.
      inputs:pairInputs ? "Actual inputs: " + pairInputs
        : atResult && actualResult ? "" : digitReadings ? "Actual registers (unsigned): " + digitReadings
        : pending ? "Actual inputs: "+operands(pending)+(lesson.referenceShell?"":" · old "+labelRegister(pending.destination)+" = "+pending.before)
        : "No mapped arithmetic operands at this pause; use Tools → Debugger.",
      last:completed?"Last actual step: "+completed.instruction+(actualResult?" · "+stepResult:""):"",
      destination:actualResult?"Checkpoint readings: Actual "+actualResult:completed?stepResult:"",
      interpretation,
      product: productVisible,
      division: divisionVisible,
    }) : null);
    const roles=live&&lesson.arithmeticMode==="overflow"?overflowRoles(view.buildSource,build,pc):{};
    for(const row of root.querySelectorAll("[data-number-register],[data-result-register]")){
      const reg=row.dataset.numberRegister??row.dataset.resultRegister;
      if (divisionRegisters && row.dataset.resultRegister) row.hidden = !divisionRegisters.includes(reg);
      const value=live?registerReading(view.state.registers[reg]):null;
      for(const key of ["hex","signed","unsigned"])set(row.querySelector('[data-read="'+key+'"]'),value?.[key]??"—");
      if(lesson.arithmeticMode==="word")for(const key of ["high","low","sign"])set(row.querySelector('[data-read="'+key+'"]'),value?wordGroups(value.hex)[key]:"—");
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
      (isJump?jumpSourceLine(view.source):chapterStartLine(view.source,lesson.chapterStartBreakpoint.instruction)):null;
    const linked=view.chapterStart?view.build?.disassembly.find(i=>target!=null&&i.sourceLine-view.build.lineOffset===target):checkpoint;
    set(address,view.stale?"Source changed; build again to resolve the selected breakpoint.":
      linked?"Linked to "+registerReading(linked.address).hex+".":
      view.chapterStart&&target===null?"The expected instruction is absent or ambiguous. Use the actual Debugger to choose another breakpoint.":
      view.build?"No linked instruction at the selected breakpoint. Inspect the actual Debugger.":"Build to resolve the selected breakpoint.");
  };
}

function renderBitEvidence(root,evidence) {
  root.hidden=!evidence;
  const content=root.querySelector(".bit-evidence-content");content.replaceChildren();
  if(!evidence)return;
  const element=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const table=(caption,headers,rows,variant="")=>{
    const t=document.createElement("table");t.className="bit-evidence-table "+variant;t.append(element("caption",caption));
    const head=t.createTHead().insertRow();for(const header of ["Value",...headers]){const th=element("th",header);th.scope="col";head.append(th);}
    const body=t.createTBody();for(const [label,...values] of rows){const row=body.insertRow(),th=element("th",label);th.scope="row";row.append(th);for(const value of values)row.append(element("td",value??"—"));}
    content.append(t);
  };
  content.append(element("p",(evidence.complete?"Last actual step: ":"Before actual instruction: ")+evidence.instruction));
  if(evidence.kind==="word"){
    table("Actual bit groups (not a processor datapath)",["High 32 bits","Low 32 bits"],evidence.rows.map(r=>[r.label,r.groups?.high,r.groups?`${r.groups.low}\nbit 31: ${r.groups.sign}`:null]),"word-evidence");
  }else if(evidence.kind==="mask"){
    const headers=[7,6,5,4,3,2,1,0].map(String);
    table("Low eight bits only; upper 56 bits omitted",headers,evidence.rows.map(r=>[r.label,...(r.bits?.split("")??Array(8).fill("—"))]));
    for(const row of evidence.rows)content.append(element("p",row.label+": "+(row.hex??"Not yet observed")));
  }else if(evidence.kind==="shift"){
    content.append(element("p",(evidence.immediate?"Immediate count: ":"Register count "+evidence.countPattern+"; effective low six bits: ")+evidence.count+". Derived fill: "+evidence.count+" × "+evidence.fill+" at the "+evidence.side+" end; discarded source bits: "+evidence.discarded+"."));
    table("High bits (bit 63 is the sign bit)",[63,62,61,60,59,58,57,56].map(String),evidence.rows.map(r=>[r.label,...(r.high?.split("")??Array(8).fill("—"))]));
    content.append(element("p","Middle bits 55–8 omitted; full hexadecimal readings remain available."));
    table("Low bits",[7,6,5,4,3,2,1,0].map(String),evidence.rows.map(r=>[r.label,...(r.low?.split("")??Array(8).fill("—"))]));
  }else if(evidence.kind==="compare"){
    content.append(element("p",evidence.reading+" comparison; predict before stepping, then compare with the observed destination."));
    table("Actual full patterns and interpretations",["Hex and decimal readings"],evidence.rows.map(r=>[r.label,r.value?`${r.value.hex}\nSigned: ${r.value.signed}\nUnsigned: ${r.value.unsigned}`:null]),"compare-evidence");
  }
}
