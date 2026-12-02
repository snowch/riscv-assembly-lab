// Copyright © 2026 Christopher Snow
// #70 3.5 local reference. Source statements select actual GNU-mapped rows;
// all word, relocation, target and register evidence is derived from the same build.
import { REGISTERS } from "./model.js";
import { renderLiveStepSummary } from "./live-step-summary.js";
const choices=[
 ["first","First LI",/^li\s+(?:t0|x5)\s*,/i],["second","Second LI",/^li\s+(?:t1|x6)\s*,/i],
 ["la","LA",/^la\s+(?:t2|x7)\s*,/i],["call","CALL",/^call\s+/i]
];
const address=n=>"0x"+BigInt(n).toString(16);
const word=n=>"0x"+BigInt(n).toString(16).padStart(8,"0");
const u64=n=>BigInt.asUintN(64,n);
const upper=w=>BigInt.asIntN(32,BigInt(w)&0xfffff000n);
const low=w=>BigInt.asIntN(12,BigInt(w)>>20n);
const opcode=w=>Number(BigInt(w)&127n);
const field=(w,n)=>Number((BigInt(w)>>BigInt(n))&31n);
const signed=(state,name)=>state?.registers?.[name]==null?null:BigInt.asIntN(64,BigInt(state.registers[name])).toString();
const sourceLine=(source,pattern)=>{
 const rows=source.split("\n").map((text,i)=>({text:text.split("#")[0].trim(),line:i+1})).filter(r=>pattern.test(r.text));
 return rows.length===1?rows[0]:null;
};
export function pseudoStartLine(source){return sourceLine(source,choices[0][2])?.line??null;}
export function pseudoGroups(build,source){
 const info=build?.objectInspection;
 if(!info?.correspondence?.applicable)return [];
 return choices.flatMap(([id,label,pattern])=>{
  const statement=sourceLine(source,pattern);if(!statement)return [];
  const rows=info.correspondence.rows.filter(row=>row.sourceLine-build.lineOffset===statement.line);
  return rows.length?[{id,label,...statement,rows}]:[];
 });
}
export function pseudoPairCalculation(group){
 if(!group||!["la","call"].includes(group.id)||group.rows.length!==2)return null;
 const [hi,lo]=group.rows, w=hi.linked.word,l=lo.linked.word,rd=group.id==="la"?7:1;
 if(opcode(w)!==0x17||field(w,7)!==rd||opcode(l)!==(group.id==="la"?0x13:0x67)||field(l,7)!==rd||field(l,15)!==rd||((BigInt(l)>>12n)&7n)!==0n)return null;
 const pc=BigInt(hi.linked.address),high=upper(w),lower=low(l);
 const target=u64(pc+high+lower)&(group.id==="call"?~1n:0xffffffffffffffffn);
 return {pc,high,lower,target,link:group.id==="call"?BigInt(lo.linked.address)+4n:null};
}
function linkedWord(row){
 const bytes=row?.bytes?.split(" ");
 return bytes?.length===4&&bytes.every(b=>/^[0-9a-f]{2}$/i.test(b))?bytes.reduce((n,b,i)=>n|(BigInt("0x"+b)<<BigInt(i*8)),0n):null;
}
function instructionDestination(row){
 const w=linkedWord(row);if(w===null)return null;
 const op=opcode(w),rd=field(w,7),funct3=(w>>12n)&7n;
 return rd!==0&&([0x37,0x17].includes(op)||[0x13,0x1b,0x67].includes(op)&&funct3===0n)?REGISTERS[rd]:null;
}
export function mountPseudoLink(root,lesson){
 const $=id=>root.querySelector("#"+id);
 const buttons=[...root.querySelectorAll("[data-pseudo-select]")];
 let build=null,previous=null,last=null,selected="first",view=null,groups=[],observed=new Map();
 const write=(id,value)=>{$(id).textContent=value;};
 function cells(row,values,labels){for(const [i,value] of values.entries()){const td=document.createElement("td");td.dataset.label=labels[i];td.setAttribute("role","cell");td.textContent=value;row.append(td);}}
 function fillTable(id,rows){const labels=[...$(id).closest("table").querySelectorAll("th")].map(th=>th.textContent);$(id).replaceChildren(...rows.map(values=>{const tr=document.createElement("tr");tr.setAttribute("role","row");cells(tr,values,labels);return tr;}));}
 function clear(){
  groups=[];previous=last=null;observed.clear();
  $("pseudo-live").hidden=true;$("pseudo-object").open=false;
  for(const id of ["pseudo-linked-rows","pseudo-object-rows","pseudo-registers"])$(id).replaceChildren();
  for(const id of ["pseudo-mapping","pseudo-calculation","pseudo-symbol","pseudo-observed","pseudo-current","pseudo-section"])write(id,"");
  for(const b of buttons){b.disabled=true;b.setAttribute("aria-pressed","false");}
  renderLiveStepSummary();
 }
 function selectedRows(){
  const group=groups.find(g=>g.id===selected);
  for(const b of buttons){const g=groups.find(g=>g.id===b.dataset.pseudoSelect);b.disabled=!g;b.setAttribute("aria-pressed",String(g?.id===selected));b.textContent=g?g.label+": "+g.text:b.dataset.label+" — not mapped";}
  const info=build?.objectInspection;
  if(!group){
   write("pseudo-mapping",info?.correspondence?.reason??build?.objectInspectionError??"Selected source statement lacks a unique actual mapping. Use the generic linked instruction view.");
   fillTable("pseudo-linked-rows",[]);fillTable("pseudo-object-rows",[]);write("pseudo-calculation","");write("pseudo-symbol","");write("pseudo-observed","");return;
  }
  write("pseudo-mapping","Source line "+group.line+" · "+group.rows.length+" actual linked instruction"+(group.rows.length===1?"":"s"));
  fillTable("pseudo-linked-rows",group.rows.map(r=>[address(r.linked.address),word(r.linked.word)+" · "+r.linked.bytes,r.linked.text,BigInt(r.linked.address)===BigInt(view.pc)?"Next instruction at PC":""]));
  fillTable("pseudo-object-rows",group.rows.map(r=>[r.object.section+" + "+address(r.object.offset),word(r.object.word)+" · "+r.object.bytes,r.object.relocations.length?r.object.relocations.map(x=>(x.typeName??String(x.type))+" · "+(x.symbol.name||"(unnamed)")+" · addend "+x.addend+" · symbol #"+x.symbolIndex+(x.symbol.sectionName?" ("+x.symbol.sectionName+" + "+address(x.symbol.value)+")":"")).join("; "):"None",address(r.linked.address)+" · "+word(r.linked.word)]));
  const pair=pseudoPairCalculation(group);
  const relocation=group.rows[0].object.relocations.find(r=>group.id==="la"?r.typeName==="R_RISCV_PCREL_HI20":["R_RISCV_CALL","R_RISCV_CALL_PLT"].includes(r.typeName));
  const symbols=relocation?info.linkedSymbols.filter(s=>s.name===relocation.symbol.name&&s.sectionIndex!==0):[];
  const linked=symbols.length===1?symbols[0]:null;
  write("pseudo-calculation",pair?"Calculated "+(group.id==="la"?"address":"target")+" (not observed): P "+address(pair.pc)+" + ("+pair.high+") + ("+pair.lower+") = "+address(pair.target)+(pair.link===null?"":" · calculated link "+address(pair.link)):"");
  write("pseudo-symbol",linked?"Actual linked symbol "+linked.name+" = "+address(linked.address)+(pair?" · "+(pair.target===linked.address?"matches calculated target":"differs from calculated target"):""):"");
  const reading=observed.get(group.id);
  write("pseudo-observed",reading ? "Last observed after this statement · pause "+reading.pauseId+" / PC "+address(reading.pc)+" — "+reading.text : "Awaiting actual final instruction observation for this statement.");
 }
 buttons.forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.pseudoSelect;selectedRows();}));
 return next=>{
  view=next;
  root.hidden=view.context.id!==lesson.id;
  if(root.hidden||view.stale||!view.build||["Stopped","Error","Finished","Could not start","Earlier result"].includes(view.badge)){
   build=null;clear();write("pseudo-status",view.stale?"Source changed; build again to inspect current object and linked words.":"Start debugging to inspect the current build.");return;
  }
  if(build!==view.build){clear();build=view.build;selected="first";}
  if(!view.paused||view.busy||!view.state||view.pc==null){$("pseudo-live").hidden=true;renderLiveStepSummary();return;}
  const pc=BigInt(view.pc),row=build.disassembly.find(r=>BigInt(r.address)===pc),info=build.objectInspection;
  groups=pseudoGroups(build,view.buildSource);
  if(!groups.some(g=>g.id===selected))selected=groups[0]?.id??"";
  if(!previous||previous.pauseId!==view.pauseId){
   last=null;const trace=view.lastStep;
   if(previous&&trace?.from!=null&&trace?.to!=null&&view.pauseId===previous.pauseId+1&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc){
    const prior=previous.row,rd=instructionDestination(prior),reading=rd&&signed(view.state,rd);
    const destination=reading!==null&&reading!==false&&rd?"Actual "+rd+" = "+reading:"Actual next PC "+address(pc);
    last={text:(prior?.text??address(previous.pc)).split("#")[0].trim()+(linkedWord(prior)!==null?" · word "+word(linkedWord(prior)):""),destination};
    const group=groups.find(g=>BigInt(g.rows.at(-1).linked.address)===previous.pc);
    if(group)observed.set(group.id,{pauseId:view.pauseId,pc,text:group.id==="la"?"Actual t2 after pair = "+address(view.state.registers.t2):group.id==="call"?"Actual ra = "+address(view.state.registers.ra)+" · actual next PC "+address(pc):destination});
   }
   previous={pc,row,pauseId:view.pauseId};
  }
  $("pseudo-live").hidden=false;
  write("pseudo-status",info?.correspondence?.applicable?"Same successful build: ELF64 object (ET_REL) and linked executable.":info?.correspondence?.reason??build.objectInspectionError??"Object correspondence unavailable; generic linked state only.");
  write("pseudo-section",info?.type==="ET_REL"?".text section offsets; object size "+build.objectBytes+" bytes.":"Object metadata unavailable.");
  write("pseudo-current","Actual paused state · pause "+view.pauseId+" · "+(row?"Actual next PC "+address(pc)+" · "+row.text+" · linked bytes "+(row.bytes??"unavailable"):"Actual PC "+address(pc)));
  fillTable("pseudo-registers",lesson.observe.map(reg=>[reg==="zero"?"x0":reg,signed(view.state,reg)??"—",view.state.registers[reg]!=null?address(u64(BigInt(view.state.registers[reg]))):"—"]));
  selectedRows();
  const checkpoint=build.symbols?.find(s=>s.name==="inspect_result");
  const result=checkpoint&&BigInt(checkpoint.address)===pc;
  renderLiveStepSummary({current:"Next instruction at PC "+address(pc)+(row?" · "+row.text.split("#")[0].trim()+(linkedWord(row)!==null?" · word "+word(linkedWord(row)):""):""),last:last?"Executed: "+last.text:"",
   destination:result?"Actual t0 = "+signed(view.state,"t0")+" · t1 = "+signed(view.state,"t1")+" · t2 = "+address(view.state.registers.t2)+" · ra = "+address(view.state.registers.ra):last?.destination??"",interpretation:"Select an actual source statement in Detailed actual observations."});
 };
}
