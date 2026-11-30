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
const name = reg => reg === "zero" ? "x0 (zero)" : reg;
const addr = value => "0x" + BigInt(value).toString(16);
const hex32 = value => "0x" + value.toString(16).padStart(8,"0");
const reading = (state,reg) => state?.registers?.[reg] == null ? null : registerReading(state.registers[reg]);
// Selection only: source identifies a candidate breakpoint, never instruction bits.
export function encodingSourceLine(source){
  const lines=source.split("\n").flatMap((line,i)=>/^\s*(?:[\w.$]+:\s*)?(?:add|sub)\s+[^,]+,[^,]+,[^#;]+(?:#.*)?$/i.test(line)?[i+1]:[]);
  return lines.length===1?lines[0]:null;
}
export function linkedEncoding(build,pc){
  const row=build?.disassembly?.find(i=>BigInt(i.address)===BigInt(pc));
  if(!row)return null;
  const bytes=row.bytes?.trim().split(/\s+/);
  if(!bytes?.length||!bytes.every(b=>/^[0-9a-f]{2}$/i.test(b)))return null;
  return {row,pc:BigInt(pc),bytes,word:bytes.length===4?bytes.reduce((w,b,i)=>w|(BigInt("0x"+b)<<BigInt(i*8)),0n):null};
}
export function decodeRAdd(evidence){
  if(!evidence||evidence.word===null||evidence.bytes.length!==4)return null;
  const w=evidence.word;
  if((w&127n)!==0x33n||((w>>12n)&7n)!==0n||((w>>25n)&127n)!==0n)return null;
  const fields=rFields.map(([id,high,low,meaning])=>{
    const width=high-low+1,value=Number((w>>BigInt(low))&((1n<<BigInt(width))-1n));
    return {id,high,low,width,value,bits:value.toString(2).padStart(width,"0"),meaning,reg:["rd","rs1","rs2"].includes(id)?REGISTERS[value]:null};
  });
  const reg=id=>fields.find(f=>f.id===id).reg;
  return {...evidence,fields,rd:reg("rd"),rs1:reg("rs1"),rs2:reg("rs2")};
}
export function mappedEncoding(build,pc){
  const evidence=linkedEncoding(build,pc);
  if(!evidence)return {evidence:null,decoded:null,reason:"No linked instruction at the actual PC."};
  const line=evidence.row.sourceLine;
  if(!Number.isInteger(line)||build.disassembly.filter(i=>i.sourceLine===line).length!==1)
    return {evidence,decoded:null,reason:"The source-to-instruction mapping is absent or ambiguous."};
  const decoded=decodeRAdd(evidence);
  return {evidence,decoded,reason:decoded?"":"The ADD decoder is not applicable to this linked instruction."};
}
export function createEncodingTracker(){
  let build=null,previous=null,last=null;
  return view=>{
    if(view.stale||!view.build||view.context?.id!=="read-add-bits"||["Stopped","Error","Finished","Earlier result"].includes(view.badge)){
      build=previous=last=null;return null;
    }
    if(view.build!==build){build=view.build;previous=last=null;}
    if(!view.paused||view.busy||!view.state||view.pc==null)return null;
    const pc=BigInt(view.pc),current=mappedEncoding(build,pc),trace=view.lastStep;
    if(!previous||view.pauseId!==previous.pauseId){
      last=null;
      if(previous?.current.decoded&&trace&&view.pauseId===previous.pauseId+1&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc){
        const decoded=previous.current.decoded;
        const before=reading(previous.state,decoded.rd),after=reading(view.state,decoded.rd);
        const left=reading(previous.state,decoded.rs1),right=reading(previous.state,decoded.rs2);
        if(before&&after&&left&&right)last={decoded,before,after,left,right,next:pc};
      }
      previous={pc,pauseId:view.pauseId,state:view.state,current};
    }
    return {pc,current,last,state:view.state};
  };
}
export function mountEncoding(root,lesson){
  const track=createEncodingTracker(),$=id=>root.querySelector("#"+id);
  const buttons=[...root.querySelectorAll("[data-encoding-field]")];
  let selected="rd",shown=null;
  function selection(){
    for(const button of buttons){
      const active=button.dataset.encodingField===selected;
      button.setAttribute("aria-pressed",String(active));
      button.querySelector("[data-selected]").hidden=!active;
    }
    const field=shown?.fields.find(f=>f.id===selected);
    $("encoding-selected").textContent=field?field.id+" ["+field.high+":"+field.low+"], "+field.width+" bits: "+field.value+(field.reg?" = x"+field.value+" ("+field.reg+")":" ("+"0x"+field.value.toString(16)+")")+". "+field.meaning:"Select a field to read its meaning.";
  }
  for(const button of buttons)button.addEventListener("click",()=>{selected=button.dataset.encodingField;selection();});
  const set=(id,value)=>{$(id).textContent=value;};
  function draw(decoded,last){
    shown=decoded;
    $("encoding-detail").hidden=!decoded;
    if(!decoded){
      set("encoding-word","—");set("encoding-detail-title","");set("encoding-detail-pc","");
      for(const node of root.querySelectorAll("[data-encoding-byte]")){node.querySelector("dt").textContent="—";node.querySelector("dd").textContent="—";}
      for(const button of buttons){button.querySelector("[data-bits]").textContent="—";button.querySelector("[data-value]").textContent="—";}
      selection();return;
    }
    set("encoding-word",hex32(decoded.word));
    set("encoding-detail-title",last?"Last captured ADD — actual linked word":"ADD at the current pause — actual linked word");
    set("encoding-detail-pc",addr(decoded.pc)+" · "+decoded.row.text);
    for(const [i,node] of [...root.querySelectorAll("[data-encoding-byte]")].entries()){
      node.querySelector("dt").textContent=addr(decoded.pc+BigInt(i));
      node.querySelector("dd").textContent=decoded.bytes[i];
    }
    for(const field of decoded.fields){
      const button=buttons.find(b=>b.dataset.encodingField===field.id);
      button.querySelector("[data-bits]").textContent=field.bits;
      button.querySelector("[data-value]").textContent=field.reg?"x"+field.value+" ("+field.reg+")":String(field.value);
    }
    selection();
  }
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const observation=track(view);
    const selectedLine=encodingSourceLine(view.source);
    const candidate=view.chapterStart?view.build?.disassembly.filter(i=>selectedLine!==null&&i.sourceLine-view.build.lineOffset===selectedLine):null;
    const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
    const status=document.getElementById("chapter-breakpoint-status");
    if(status)status.textContent=view.stale?"Source changed; build again.":view.chapterStart?
      selectedLine===null?"The ADD/SUB candidate is absent or ambiguous. Use the actual Debugger to choose a breakpoint.":candidate?.length===1?"Linked candidate "+addr(candidate[0].address)+".":view.build?"No unique linked candidate; use the actual Debugger.":"Build to resolve the selected instruction.":
      checkpoint?"Linked inspect_result "+addr(checkpoint.address)+".":"Build to resolve inspect_result.";
    if(!observation||root.hidden){
      draw(null,false);$("encoding-live").hidden=true;$("encoding-step").hidden=true;
      for(const id of ["encoding-current","encoding-applicable","encoding-inputs","encoding-last-pc","encoding-last-inputs","encoding-last-destination"])set(id,"");
      for(const reading of root.querySelectorAll("[data-hex],[data-signed]"))reading.textContent="—";
      set("encoding-status",view.stale?"Source changed; rebuild to observe the current program.":"Start debugging to observe actual linked bytes.");
      renderLiveStepSummary();return;
    }
    const {current,last,pc,state}=observation;
    $("encoding-live").hidden=false;
    set("encoding-status","Actual machine pause at "+addr(pc)+".");
    set("encoding-current",current.evidence?addr(pc)+" · "+current.evidence.row.text+(current.decoded?"":" · bytes "+current.evidence.bytes.join(" ")+(current.evidence.word===null?"":" · word "+hex32(current.evidence.word))):"No linked instruction at "+addr(pc));
    set("encoding-applicable",current.decoded?"ADD decoder applies to the current linked instruction.":current.reason);
    const decoded=current.decoded??last?.decoded??null;
    draw(decoded,!current.decoded&&Boolean(last));
    $("encoding-step").hidden=!last;
    if(!last)for(const id of ["encoding-last-pc","encoding-last-inputs","encoding-last-destination"])set(id,"");
    if(last){
      set("encoding-last-pc",addr(last.decoded.pc)+" → "+addr(last.next));
      set("encoding-last-inputs",name(last.decoded.rs1)+" = "+last.left.hex+" ("+last.left.signed+") ; "+name(last.decoded.rs2)+" = "+last.right.hex+" ("+last.right.signed+")");
      set("encoding-last-destination",name(last.decoded.rd)+": "+last.before.hex+" ("+last.before.signed+") → "+last.after.hex+" ("+last.after.signed+")");
    }
    let inputs="";
    if(current.decoded){
      const d=current.decoded,l=reading(state,d.rs1),r=reading(state,d.rs2),old=reading(state,d.rd);
      if(l&&r&&old)inputs=name(d.rs1)+" = "+l.hex+"; "+name(d.rs2)+" = "+r.hex+"; old "+name(d.rd)+" = "+old.hex;
    }
    set("encoding-inputs",inputs||"Read the actual current registers below.");
    for(const row of root.querySelectorAll("[data-encoding-register]")){
      const value=reading(state,row.dataset.encodingRegister);
      row.querySelector("[data-hex]").textContent=value?.hex??"—";
      row.querySelector("[data-signed]").textContent=value?.signed??"—";
    }
    renderLiveStepSummary({current:"Current PC "+addr(pc)+(current.evidence?" · "+current.evidence.row.text:""),inputs,last:last?"Last captured ADD at "+addr(last.decoded.pc)+" · actual next PC "+addr(last.next):"",destination:last?$("encoding-last-destination").textContent:"",interpretation:current.decoded?"Select an instruction field; it does not change the processor.":current.reason});
  };
}
