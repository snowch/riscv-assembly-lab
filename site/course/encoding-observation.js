// Copyright © 2026 Christopher Snow
import { REGISTERS } from "./model.js";
import { registerReading } from "./number-readings.js";
import { linkedInstruction } from "./debugging.js";
import { renderLiveStepSummary } from "./live-step-summary.js";

export const rFields = [
  ["funct7",31,25,"Function: distinguishes operations with the same opcode and funct3."],
  ["rs2",24,20,"Second source register."],
  ["rs1",19,15,"First source register."],
  ["funct3",14,12,"Function: further selects the operation."],
  ["rd",11,7,"Destination register; x0 discards the write."],
  ["opcode",6,0,"Opcode: selects the instruction family."],
];
export const iFields = [
  ["imm",31,20,"Encoded 12-bit immediate; interpret it as signed."],
  ["rs1",19,15,"Source or base register."],
  ["funct3",14,12,"Function: further selects the operation."],
  ["rd",11,7,"Destination register; x0 discards the write."],
  ["opcode",6,0,"Opcode: selects the instruction family."],
];
export const sFields = [
  ["imm-high",31,25,"High seven bits of the signed immediate."],
  ["rs2",24,20,"Source register holding the value to store."],
  ["rs1",19,15,"Base address register."],
  ["funct3",14,12,"Function: selects the store width."],
  ["imm-low",11,7,"Low five bits of the signed immediate."],
  ["opcode",6,0,"Opcode: selects the instruction family."],
];
export const bFields = [
  ["imm-12",31,31,"Sign bit of the branch displacement."],
  ["imm-10-5",30,25,"Displacement bits 10 through 5."],
  ["rs2",24,20,"Second source register."],
  ["rs1",19,15,"First source register."],
  ["funct3",14,12,"Branch comparison operation."],
  ["imm-4-1",11,8,"Displacement bits 4 through 1."],
  ["imm-11",7,7,"Displacement bit 11."],
  ["opcode",6,0,"Branch opcode."],
];
export const jFields = [
  ["imm-20",31,31,"Sign bit of the jump displacement."],
  ["imm-10-1",30,21,"Displacement bits 10 through 1."],
  ["imm-11",20,20,"Displacement bit 11."],
  ["imm-19-12",19,12,"Displacement bits 19 through 12."],
  ["rd",11,7,"Link destination; x0 discards the link."],
  ["opcode",6,0,"JAL opcode."],
];
export const uFields = [
  ["imm-upper",31,12,"Upper 20 encoded bits; append twelve zero bits and sign-extend the resulting 32-bit value."],
  ["rd",11,7,"Destination register; x0 discards the write."],
  ["opcode",6,0,"Selects LUI or AUIPC."],
];
export const fieldLabel=id=>({"imm":"imm[11:0]","imm-high":"imm[11:5]","imm-low":"imm[4:0]","imm-12":"imm[12]","imm-10-5":"imm[10:5]","imm-4-1":"imm[4:1]","imm-11":"imm[11]","imm-20":"imm[20]","imm-10-1":"imm[10:1]","imm-19-12":"imm[19:12]","imm-upper":"imm[31:12]"})[id]??id;
const fieldGroup=id=>id.startsWith("imm")?"immediate":id;
const name = reg => reg === "zero" ? "x0 (zero)" : reg;
const addr = value => "0x" + BigInt(value).toString(16);
const hex32 = value => "0x" + value.toString(16).padStart(8,"0");
const reading = (state,reg) => state?.registers?.[reg] == null ? null : registerReading(state.registers[reg]);
// Selection only: source identifies a candidate breakpoint, never instruction bits.
export function encodingSourceLine(source,mode="r-add"){
  const pattern=mode==="u"?/^\s*(?:[\w.$]+:\s*)?(?:lui|auipc)\s+[^,]+,[^#;]+(?:#.*)?$/i:mode==="b-j"?/^\s*(?:[\w.$]+:\s*)?(?:beq|bne)\s+[^,]+,[^,]+,[^#;]+(?:#.*)?$/i:mode==="i-s"?/^\s*(?:[\w.$]+:\s*)?addi\s+(?:t1|x6)\s*,\s*(?:x0|zero)\s*,\s*[^#;]+(?:#.*)?$/i:/^\s*(?:[\w.$]+:\s*)?(?:add|sub)\s+[^,]+,[^,]+,[^#;]+(?:#.*)?$/i;
  const lines=source.split("\n").flatMap((line,i)=>pattern.test(line)?[i+1]:[]);
  return mode==="u"?(lines[0]??null):lines.length===1?lines[0]:null;
}
export function linkedEncoding(build,pc){
  const row=build?.disassembly?.find(i=>BigInt(i.address)===BigInt(pc));
  if(!row)return null;
  const bytes=row.bytes?.trim().split(/\s+/);
  if(!bytes?.length||!bytes.every(b=>/^[0-9a-f]{2}$/i.test(b)))return null;
  return {row,pc:BigInt(pc),bytes,word:bytes.length===4?bytes.reduce((w,b,i)=>w|(BigInt("0x"+b)<<BigInt(i*8)),0n):null};
}
export function decodeRArithmetic(evidence) {
  if (!evidence || evidence.word === null || evidence.bytes.length !== 4) return null;
  const w = evidence.word;
  if ((w & 127n) !== 0x33n || ((w >> 12n) & 7n) !== 0n) return null;
  const funct7 = (w >> 25n) & 127n;
  if (funct7 !== 0n && funct7 !== 0x20n) return null;
  return decodeFields(evidence, funct7 === 0n ? "ADD" : "SUB", "R", rFields);
}
export function decodeRAdd(evidence) {
  const decoded = decodeRArithmetic(evidence);
  return decoded?.operation === "ADD" ? decoded : null;
}
function decodeFields(evidence,operation,format,spec){
  const w=evidence.word;
  const fields=spec.map(([id,high,low,meaning])=>{
    const width=high-low+1,value=Number((w>>BigInt(low))&((1n<<BigInt(width))-1n));
    return {id,high,low,width,value,bits:value.toString(2).padStart(width,"0"),meaning,reg:["rd","rs1","rs2"].includes(id)?REGISTERS[value]:null};
  });
  const reg=id=>fields.find(f=>f.id===id)?.reg??null;
  const width=format==="U"?32:format==="B"?13:format==="J"?21:12;
  const imm=format==="U"?Number(w&0xfffff000n):format==="B"?Number(((w>>31n)&1n)<<12n|((w>>7n)&1n)<<11n|((w>>25n)&63n)<<5n|((w>>8n)&15n)<<1n):format==="J"?Number(((w>>31n)&1n)<<20n|((w>>12n)&255n)<<12n|((w>>20n)&1n)<<11n|((w>>21n)&1023n)<<1n):format==="I"?Number((w>>20n)&0xfffn):format==="S"?Number(((w>>25n)&127n)<<5n|((w>>7n)&31n)):null;
  return {...evidence,operation,format,fields,rd:reg("rd"),rs1:reg("rs1"),rs2:reg("rs2"),
    immediate:imm===null?null:BigInt.asIntN(width,BigInt(imm)),immediateBits:imm===null?null:imm.toString(2).padStart(width,"0")};
}
export function decodeIS(evidence){
  if(!evidence||evidence.word===null||evidence.bytes.length!==4)return null;
  const w=evidence.word,opcode=w&127n,funct3=(w>>12n)&7n;
  if(opcode===0x13n&&funct3===0n)return decodeFields(evidence,"ADDI","I",iFields);
  if(opcode===0x03n&&funct3===3n)return decodeFields(evidence,"LD","I",iFields);
  if(opcode===0x23n&&funct3===3n)return decodeFields(evidence,"SD","S",sFields);
  return null;
}
export function decodeBJ(evidence){
  if(!evidence||evidence.word===null||evidence.bytes.length!==4)return null;
  const w=evidence.word,opcode=w&127n,funct3=(w>>12n)&7n;
  if(opcode===0x63n&&(funct3===0n||funct3===1n))return decodeFields(evidence,funct3===0n?"BEQ":"BNE","B",bFields);
  if(opcode===0x6fn)return decodeFields(evidence,"JAL","J",jFields);
  return null;
}
export function decodeU(evidence){
  if(!evidence||evidence.word===null||evidence.bytes.length!==4)return null;
  const opcode=evidence.word&127n;
  if(opcode===0x37n||opcode===0x17n)return decodeFields(evidence,opcode===0x37n?"LUI":"AUIPC","U",uFields);
  return null;
}
export function pcRelative(decoded){
  if(!decoded||!["B","J"].includes(decoded.format))return null;
  const target=BigInt.asUintN(64,decoded.pc+decoded.immediate),next=BigInt.asUintN(64,decoded.pc+4n);
  return {target,fallthrough:decoded.format==="B"?next:null,link:decoded.format==="J"?next:null};
}
export function decodedCalculation(decoded,state){
  if(!decoded||decoded.immediate===null)return null;
  if(decoded.format==="U")return {kind:"upper",immediate:decoded.immediate,value:BigInt.asUintN(64,(decoded.operation==="AUIPC"?decoded.pc:0n)+decoded.immediate)};
  const relative=pcRelative(decoded);if(relative)return {...relative,kind:"relative",immediate:decoded.immediate};
  const base=reading(state,decoded.rs1);
  if(!base)return null;
  const value=BigInt.asUintN(64,BigInt(base.hex)+decoded.immediate);
  return {base,immediate:decoded.immediate,value,kind:decoded.operation==="ADDI"?"sum":"address"};
}
export function mappedEncoding(build,pc,mode="r-add"){
  const evidence=linkedEncoding(build,pc);
  if(!evidence)return {evidence:null,decoded:null,reason:"No linked instruction at the actual PC."};
  const line=evidence.row.sourceLine;
  if(!Number.isInteger(line)||build.disassembly.filter(i=>i.sourceLine===line).length!==1)
    return {evidence,decoded:null,reason:"The source-to-instruction mapping is absent or ambiguous."};
  const decoded=mode==="u"?decodeU(evidence):mode==="b-j"?decodeBJ(evidence):mode==="i-s"?decodeIS(evidence):decodeRAdd(evidence);
  return {evidence,decoded,reason:decoded?"":mode==="u"?"The LUI/AUIPC decoder is not applicable to this linked instruction.":mode==="b-j"?"The BEQ/BNE/JAL decoder is not applicable to this linked instruction.":mode==="i-s"?"The ADDI/LD/SD decoder is not applicable to this linked instruction.":"The ADD decoder is not applicable to this linked instruction."};
}
export function createEncodingTracker(mode="r-add",lessonId="read-add-bits"){
  let build=null,previous=null,last=null;
  return view=>{
    if(view.stale||!view.build||view.context?.id!==lessonId||["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=previous=last=null;return null;
    }
    if(view.build!==build){build=view.build;previous=last=null;}
    if(!view.paused||view.busy||!view.state||view.pc==null)return null;
    const pc=BigInt(view.pc),current=mappedEncoding(build,pc,mode),trace=view.lastStep;
    if(!previous||view.pauseId!==previous.pauseId){
      last=null;
      if(previous?.current.decoded&&trace&&view.pauseId===previous.pauseId+1&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc){
        const decoded=previous.current.decoded;
        const register=decoded.rd??decoded.rs2;
        const before=reading(previous.state,register),after=reading(view.state,register);
        const left=reading(previous.state,decoded.rs1),right=reading(previous.state,decoded.rs2);
        if((["J","U"].includes(decoded.format)&&before&&after)||(decoded.format==="B"&&left&&right)||(before&&after&&left&&(!decoded.rs2||right)))last={decoded,before,after,left,right,next:pc,calculation:decodedCalculation(decoded,previous.state)};
      }
      previous={pc,pauseId:view.pauseId,state:view.state,current};
    }
    return {pc,current,last,state:view.state};
  };
}
const instructionName=evidence=>evidence?.row?.text.trim().split(/\s+/)[0].toUpperCase()??"the next instruction";
const calculationText=(decoded,calc)=>calc?.kind==="upper"?"Calculated expected destination: "+(decoded.operation==="AUIPC"?addr(decoded.pc)+" + ("+calc.immediate+") = ":"")+registerReading(calc.value).hex+(decoded.rd==="zero"?" (discarded by x0)":"")+". Calculation, not observed register result.":calc?.kind==="relative"?"Decoded target: "+addr(decoded.pc)+" + ("+calc.immediate+") = "+addr(calc.target)+(calc.fallthrough!==null?"; fall-through: "+addr(calc.fallthrough)+(calc.target===calc.fallthrough?" (both candidates are identical)":""):"; decoded link PC + 4: "+addr(calc.link)+(decoded.rd==="zero"?" (discarded by x0)":""))+". Calculation, not observed next PC.":calc? (calc.kind==="sum"?"Decoded sum (calculation, not observed result): ":"Decoded byte address (calculation, not observed memory data): ")+
  name(decoded.rs1)+" "+calc.base.hex+" + ("+calc.immediate+") = "+addr(calc.value):"";
export function mountEncoding(root,lesson){
  const mode=lesson.encodingMode,track=createEncodingTracker(mode,lesson.id),$=id=>root.querySelector("#"+id);
  const groups=[...root.querySelectorAll("[data-encoding-format]")],buttons=[...root.querySelectorAll("[data-encoding-field]")];
  let selected="rd",shown=null;
  const set=(id,value)=>{const node=$(id);if(node&&node.textContent!==value)node.textContent=value;};
  function selection(){
    if(shown&&!shown.fields.some(f=>fieldGroup(f.id)===selected))selected=["S","B"].includes(shown.format)?"immediate":"rd";
    for(const button of buttons){
      const active=Boolean(shown&&button.closest("[data-encoding-format]").dataset.encodingFormat===shown.format&&fieldGroup(button.dataset.encodingField)===selected);
      button.setAttribute("aria-pressed",String(active));button.querySelector("[data-selected]").hidden=!active;
    }
    const field=shown?.fields.find(f=>fieldGroup(f.id)===selected);
    const immediate=field&&selected==="immediate";
    set("encoding-selected",immediate&&["B","J"].includes(shown.format)?"All encoded displacement fragments selected. Reorder the bits by immediate position; bit 0 is implicit, not an encoded field.":immediate&&shown.format==="S"?"Both immediate fragments selected: high imm[11:5] and low imm[4:0]. Join them before interpreting the signed number.":field?
      fieldLabel(field.id)+" ["+field.high+":"+field.low+"], "+field.width+" bits: "+field.value+(field.reg?" = x"+field.value+" ("+field.reg+")":" (0x"+field.value.toString(16)+")")+". "+field.meaning:"Select a field to read its meaning.");
    if($("encoding-immediate")){
      $("encoding-immediate").hidden=!immediate;
      set("encoding-immediate-bits",immediate?shown.immediateBits:"—");
      set("encoding-offset-bits",immediate?shown.immediateBits.slice(0,-1):"—");
      set("encoding-offset-width",immediate?String(shown.immediateBits.length):"—");
      if(shown?.format==="U"&&immediate){
        set("encoding-u-encoded-sign",shown.immediateBits[0]);set("encoding-u-encoded-rest",shown.immediateBits.slice(1,20));
        set("encoding-u-shifted-sign",shown.immediateBits[0]);set("encoding-u-shifted-rest",shown.immediateBits.slice(1,20));
        set("encoding-u-shifted-hex",hex32(BigInt.asUintN(32,shown.immediate)));
      }else for(const id of ["encoding-u-encoded-sign","encoding-u-encoded-rest","encoding-u-shifted-sign","encoding-u-shifted-rest","encoding-u-shifted-hex"])set(id,"—");
      set("encoding-immediate-signed",immediate?String(shown.immediate):"—");
      set("encoding-immediate-extended",immediate?registerReading(shown.immediate).hex:"—");
    }
  }
  for(const button of buttons)button.addEventListener("click",()=>{selected=fieldGroup(button.dataset.encodingField);selection();});
  function draw(decoded,last){
    shown=decoded;$("encoding-detail").hidden=!decoded;
    for(const group of groups)group.hidden=!decoded||group.dataset.encodingFormat!==decoded.format;
    if(!decoded){
      set("encoding-word","—");set("encoding-detail-title","");set("encoding-detail-pc","");
      for(const node of root.querySelectorAll("[data-encoding-byte]")){node.querySelector("dt").textContent="—";node.querySelector("dd").textContent="—";}
      for(const button of buttons){button.querySelector("[data-bits]").textContent="—";button.querySelector("[data-value]").textContent="—";}
      selection();return;
    }
    set("encoding-word",hex32(decoded.word));
    set("encoding-detail-title",(last?"Last captured ":"Current ")+decoded.operation+" — actual linked word ("+decoded.format+" format)");
    set("encoding-detail-pc",addr(decoded.pc)+" · "+decoded.row.text);
    for(const [i,node] of [...root.querySelectorAll("[data-encoding-byte]")].entries()){
      node.querySelector("dt").textContent=addr(decoded.pc+BigInt(i));node.querySelector("dd").textContent=decoded.bytes[i];
    }
    const group=groups.find(g=>g.dataset.encodingFormat===decoded.format);
    for(const field of decoded.fields){
      const button=group.querySelector('[data-encoding-field="'+field.id+'"]');
      button.querySelector("[data-bits]").textContent=field.bits;
      button.querySelector("[data-value]").textContent=field.reg?"x"+field.value+" ("+field.reg+")":String(field.value);
    }
    selection();
  }
  function clear(){
    draw(null,false);$("encoding-live").hidden=true;$("encoding-step").hidden=true;
    for(const id of ["encoding-current","encoding-applicable","encoding-inputs","encoding-calculation","encoding-no-rd","encoding-last-heading-text","encoding-last-pc","encoding-last-inputs","encoding-last-destination","encoding-last-calculation"])set(id,"");
    for(const reading of root.querySelectorAll("[data-hex],[data-signed]"))reading.textContent="—";
    renderLiveStepSummary();
  }
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const observation=track(view),selectedLine=encodingSourceLine(view.source,mode);
    const candidate=view.chapterStart?view.build?.disassembly.filter(i=>selectedLine!==null&&i.sourceLine-view.build.lineOffset===selectedLine):null;
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result"),status=document.getElementById("chapter-breakpoint-status");
    if(status)status.textContent=view.stale?"Source changed; choose Start debugging again.":view.chapterStart?
      selectedLine===null?(mode==="u"?"The first U-format":mode==="b-j"?"The BEQ/BNE":mode==="i-s"?"The ADDI t1":"The ADD/SUB")+" candidate is absent or ambiguous. Use the actual Debugger to choose a breakpoint.":candidate?.length===1?"Linked candidate "+addr(candidate[0].address)+".":view.build?"No unique linked candidate; use the actual Debugger.":"Build to resolve the selected instruction.":
      checkpoint?"Linked inspect_result "+addr(checkpoint.address)+".":"Build to resolve inspect_result.";
    if(!observation||root.hidden){clear();set("encoding-status",view.stale?"Source changed; choose Start debugging again.":"Start debugging to observe actual linked bytes.");return;}
    const {current,last,pc,state}=observation;
    $("encoding-live").hidden=false;set("encoding-status","Actual machine pause at "+addr(pc)+".");
    set("encoding-current",current.evidence?addr(pc)+" · "+current.evidence.row.text+(current.decoded?"":" · bytes "+current.evidence.bytes.join(" ")+(current.evidence.word===null?"":" · word "+hex32(current.evidence.word))):"No linked instruction at "+addr(pc));
    const interpretation=current.decoded?"Select an instruction field; it does not change the processor.":last?
      "The current PC is now at "+instructionName(current.evidence)+". The captured "+last.decoded.operation+"'s bytes remain below.":current.reason;
    set("encoding-applicable",current.decoded?current.decoded.operation+" decoder applies to the current linked instruction.":interpretation);
    const decoded=current.decoded??last?.decoded??null;draw(decoded,!current.decoded&&Boolean(last));
    $("encoding-step").hidden=!last;
    if(!last){for(const id of ["encoding-last-heading-text","encoding-last-pc","encoding-last-inputs","encoding-last-destination","encoding-last-calculation"])set(id,"");}
    if(last){
      set("encoding-last-heading-text","Last actual "+last.decoded.operation+" step");
      set("encoding-last-pc",addr(last.decoded.pc)+" → "+addr(last.next));
      set("encoding-last-inputs",last.decoded.format==="U"?"No source registers; decoded signed immediate "+last.decoded.immediate:last.decoded.format==="J"?"No source registers; decoded displacement "+last.decoded.immediate:name(last.decoded.rs1)+" = "+last.left.hex+" ("+last.left.signed+")"+(last.right?" ; "+name(last.decoded.rs2)+" = "+last.right.hex+" ("+last.right.signed+")":" ; decoded immediate "+last.decoded.immediate));
      set("encoding-last-destination",last.decoded.format==="B"?"No destination register; actual next PC "+addr(last.next)+(last.calculation.target===last.calculation.fallthrough?" (both candidates identical)":last.next===last.calculation.target?" (matches decoded target)":last.next===last.calculation.fallthrough?" (matches fall-through)":" (matches neither candidate)"): (last.decoded.rd?name(last.decoded.rd):"No destination register; actual store source "+name(last.decoded.rs2))+": "+last.before.hex+" ("+last.before.signed+") → "+last.after.hex+" ("+last.after.signed+")");
      set("encoding-last-calculation",calculationText(last.decoded,last.calculation));
    }
    let inputs="",calc="";
    if(current.decoded){
      const d=current.decoded,l=reading(state,d.rs1),r=reading(state,d.rs2),old=reading(state,d.rd);
      if(["J","U"].includes(d.format)&&old)inputs="No source registers; old "+name(d.rd)+" = "+old.hex;
      else if(l)inputs=name(d.rs1)+" = "+l.hex+(r?"; "+name(d.rs2)+" = "+r.hex:"; decoded immediate "+d.immediate)+(old?"; old "+name(d.rd)+" = "+old.hex:"");
      calc=calculationText(d,decodedCalculation(d,state));
    }
    set("encoding-no-rd",current.decoded?.format==="U"?"Neither instruction jumps."+(current.decoded.rd==="zero"?" The destination x0 discards the result.":""):current.decoded?.format==="B"?"No destination register; actual branch chooses its next PC.":current.decoded?.format==="J"&&current.decoded.rd==="zero"?"JAL link is discarded by x0.":current.decoded?.operation==="SD"?"No destination register. SD uses rs2 as the value to store.":"");
    set("encoding-inputs",inputs||"Read the actual current registers below.");set("encoding-calculation",calc);
    for(const row of root.querySelectorAll("[data-encoding-register]")){
      const value=reading(state,row.dataset.encodingRegister);
      row.querySelector("[data-hex]").textContent=value?.hex??"—";row.querySelector("[data-signed]").textContent=value?.signed??"—";
    }
    renderLiveStepSummary({current:"Next instruction at PC "+addr(pc)+(current.evidence?" · "+current.evidence.row.text.split(" #")[0]:"")+(current.evidence?.word!=null?" · word "+hex32(current.evidence.word):""),inputs:current.decoded&&!last?calc:"",last:last?"Executed: "+last.decoded.operation+" at "+addr(last.decoded.pc)+" · word "+hex32(last.decoded.word):"",destination:last?(last.decoded.format==="B"?$("encoding-last-destination").textContent:last.decoded.operation==="SD"?"Actual store source "+name(last.decoded.rs2)+" = "+last.after.signed:"Actual "+name(last.decoded.rd)+" = "+last.after.signed):"",interpretation});
  };
}
