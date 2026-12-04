// Copyright © 2026 Christopher Snow
import {linkedEncoding,decodeRArithmetic,decodeIS,decodeBJ,pcRelative,fieldLabel} from "./encoding-observation.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
const addr=value=>"0x"+BigInt(value).toString(16);
const word=value=>"0x"+value.toString(16).padStart(8,"0");
const signed=value=>value==null?"Unknown":BigInt.asIntN(64,BigInt(value)).toString();
const register=(registers,name)=>registers[name]==null?null:BigInt(registers[name]);
const observed=["t0","t1","t2","zero"];
const name=reg=>reg==="zero"?"x0":reg;
const readings=registers=>observed.map(reg=>name(reg)+" = "+signed(registers[reg])).join(" · ");
const noActive=new Set(["Stopped","Error","Could not start","Earlier result"]);

function decodedNext(decoded,registers){
 if(decoded.format==="B"){
  const a=register(registers,decoded.rs1),b=register(registers,decoded.rs2);
  if(a===null||b===null)return "Comparison operands unknown.";
  const {target,fallthrough}=pcRelative(decoded);
  const selected=(decoded.operation==="BEQ"?a===b:a!==b)?target:fallthrough;
  return "Calculated target "+addr(target)+", fall-through "+addr(fallthrough)+", predicted next PC "+addr(selected)+".";
 }
 if(decoded.format==="J")return "Calculated target and predicted next PC "+addr(pcRelative(decoded).target)+".";
 return "Calculated next PC "+addr(decoded.pc+4n)+".";
}
function actualChange(before,after) {
 const changed=observed.filter(reg=>before[reg]!=null&&after[reg]!=null&&BigInt(before[reg])!==BigInt(after[reg]));
 return changed.length?changed.map(reg=>name(reg)+": "+signed(before[reg])+" → "+signed(after[reg])).join(" · "):"No observed register changed";
}

export function mountLoopDecode(root,lesson){
 const get=id=>root.querySelector("#"+id),set=(id,text)=>{get(id).textContent=text;};
 const fields=[...root.querySelectorAll("[data-loop-prediction]")];
 let build=null,activity=null,previous=null,rows=[],captured=0,gaps=0,current=null;
 const readPrediction=()=>fields.map(field=>field.value.trim()).filter(Boolean).join(" · ");
 function clearPrediction(){
  for(const field of fields)field.value="";
  get("loop-decoded").hidden=true;get("loop-reveal-decode").disabled=true;
  if(current)current.prediction="";
 }
 for(const field of fields)field.addEventListener("input",()=>{
  if(current)current.prediction=readPrediction();
  get("loop-decoded").hidden=true;
  get("loop-reveal-decode").disabled=!current?.decoded||!readPrediction();
 });
 get("loop-clear-prediction").addEventListener("click",clearPrediction);
 get("loop-reveal-decode").addEventListener("click",()=>{
  if(!current?.decoded||!readPrediction())return;
  const d=current.decoded;
  set("loop-decoded-operation",d.operation+" · "+d.format+" format");
  set("loop-decoded-fields",d.fields.map(f=>fieldLabel(f.id)+" = "+f.bits+(f.reg?" (x"+f.value+", "+name(f.reg)+")":"")).join(" · ")
   +(d.immediate===null?"":" · signed immediate "+d.immediate));
  set("loop-decoded-next",decodedNext(d,current.registers)+" This is a calculation.");
  get("loop-decoded").hidden=false;
 });
 get("loop-return-step").addEventListener("click",event=>{
  event.preventDefault();const step=document.getElementById("step");
  if(step&&!step.disabled&&step.getClientRects().length){step.focus({preventScroll:true});step.scrollIntoView({block:"center",behavior:"instant"});}
 });
 function renderRows(){
  const list=get("loop-trace-rows");list.replaceChildren(...rows.map(row=>{
   const element=document.createElement("li");element.dataset.traceKind=row.kind;
   const parts=row.kind==="step"
    ? [["Pause",String(row.pauseId)],["PC / word",addr(row.from)+" · "+row.word],["Prediction",row.prediction||"None recorded"],
       ["Actual register change",row.change],...(row.loadAddress!=null?[["Linked LD effective address (from actual t0)",addr(row.loadAddress)],["Actual loaded t3",row.loaded]]:[]),["Actual next PC",addr(row.to)]]
    : [["Pause",String(row.pauseId)],["Previous → current PC",addr(row.from)+" → "+addr(row.to)],["Unobserved","Intermediate instructions were not captured by Step."]];
   for(const [label,value] of parts){
    const cell=document.createElement("div"),heading=document.createElement("strong");heading.textContent=label;
    const text=document.createElement("span");text.textContent=value;
    cell.append(heading,text);element.append(cell);
   }
   return element;
  }));
  set("loop-trace-count",captured+" captured loop-region step"+(captured===1?"":"s")+(gaps?" · "+gaps+" unobserved interval"+(gaps===1?"":"s"):""));
  get("loop-after-attempt").hidden=captured===0||!lesson.afterAttemptEvidence?.length;
  if(!captured)get("loop-after-attempt").open=false;
 }
 function clear(){
  build=previous=current=null;activity=null;rows=[];captured=gaps=0;
  clearPrediction();renderRows();get("loop-prediction").hidden=true;renderLiveStepSummary();
 }
 return view=>{
  root.hidden=view.context?.id!==lesson.id;
  if(root.hidden||view.stale||!view.build||noActive.has(view.badge)){
   clear();set("loop-decode-status",view.stale?"Source changed. Predictions and trace cleared; rebuild for current observations.":"Start debugging at loop to capture real linked instructions.");return;
  }
  if(build!==view.build||activity!==view.activity){clear();build=view.build;activity=view.activity;}
  if(view.badge==="Finished"){
   get("loop-prediction").hidden=true;renderLiveStepSummary();
   set("loop-decode-status","Program finished. Captured trace from this completed build; skipped instructions remain unobserved.");return;
  }
  if(!view.paused||view.busy||!view.state||view.pc==null||view.pauseId==null){
   get("loop-prediction").hidden=true;renderLiveStepSummary();return;
  }
  const pc=BigInt(view.pc),registers={...view.state.registers},evidence=linkedEncoding(build,pc);
  const decoded=decodeRArithmetic(evidence)??decodeIS(evidence)??decodeBJ(evidence);
  const supported=decoded&&["ADD","SUB","ADDI","BEQ","BNE","JAL"].includes(decoded.operation)?decoded:null;
  const loop=build.symbols?.find(symbol=>symbol.name==="loop"),end=build.symbols?.find(symbol=>symbol.name==="inspect_result");
  const newPause=previous?.pauseId!==view.pauseId;
  if(newPause){
   const trace=view.lastStep,loopRegion=previous&&loop&&end&&previous.pc>=BigInt(loop.address)&&previous.pc<BigInt(end.address);
   if(loopRegion){
    if(view.pauseId===previous.pauseId+1&&trace?.from!=null&&trace?.to!=null&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc){
     rows.push({kind:"step",pauseId:view.pauseId,from:previous.pc,to:pc,word:previous.evidence?.word==null?"Unavailable":word(previous.evidence.word),prediction:previous.prediction,...(lesson.assessmentWorksheet&&previous.evidence?.word===0x0002be03n&&previous.registers.t0!=null&&registers.t3!=null?{loadAddress:BigInt(previous.registers.t0),loaded:signed(registers.t3)}:{}),change:actualChange(previous.registers,registers)+(lesson.assessmentWorksheet&&previous.registers.t3!=null&&registers.t3!=null&&previous.registers.t3!==registers.t3?" · t3: "+signed(previous.registers.t3)+" → "+signed(registers.t3):"")});
     captured++;
    }else{
     rows.push({kind:"gap",pauseId:view.pauseId,from:previous.pc,to:pc});gaps++;
    }
   }
   current={pc,pauseId:view.pauseId,registers,evidence,decoded:supported,prediction:""};
   previous=current;clearPrediction();renderRows();
  }
  get("loop-prediction").hidden=false;
  set("loop-decode-status","Actual pause "+view.pauseId+" · "+addr(pc));
  set("loop-linked-current",evidence?.word!=null?"PC "+addr(pc)+" · word "+word(evidence.word)+" · bytes "+evidence.bytes.join(" "):"Linked word unavailable at "+addr(pc));
  set("loop-registers",readings(registers)+(lesson.assessmentWorksheet?" · t3 = "+signed(registers.t3):""));
  const last=rows.at(-1),atResult=end&&pc===BigInt(end.address);
  renderLiveStepSummary({
   current:"Next instruction at PC "+addr(pc)+(evidence?.word!=null?" · word "+word(evidence.word):""),
   inputs:readings(registers),
   last:last?.kind==="step"?"Captured Step at "+addr(last.from):last?.kind==="gap"?"Intermediate instructions unobserved":"",
   destination:atResult?(lesson.assessmentWorksheet?"Actual t2 = "+signed(registers.t2):"Actual result · "+readings(registers)):last?.kind==="step"?last.change+" · actual next PC "+addr(last.to):"",
   interpretation:supported?"Predict from the word, then reveal the decoder.":"This independent decoder is unavailable for the current instruction; actual observations remain available.",
  });
 };
}
