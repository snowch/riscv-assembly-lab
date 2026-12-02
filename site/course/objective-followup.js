// Copyright © 2026 Christopher Snow
// An existing chapter draft can use a different instruction sequence. The
// lesson-specific teaching model remains intact for its original drafts;
// this fallback shows only actual current registers and linked instructions.
import { linkedInstruction } from "./debugging.js";
import { registerReading } from "./number-readings.js";
import { renderLiveStepSummary } from "./live-step-summary.js";
import { decodeBranch, observedBranchPath } from "./branch-observation.js";

// Recognize only the shipped guarded path and edits to its two visible inputs.
// Other executable edits retain the generic actual register observation.
const scalingShape = source => source.replace(/^    li (t[01]),(?:0[xX][0-9a-fA-F]+|[0-9]+)$/gm, "    li $1,<input>");

// Reuse the linked conditional-branch decoder. A path is an actual observed
// next PC only when adjacent worker pause IDs and the trace agree.
const branchAddress = value => "0x"+BigInt(value).toString(16);
const branchCandidates = ins => "Linked target "+branchAddress(ins.target)+" · fall-through "+branchAddress(ins.fall);
const pathLabel=path=>path==="same"?"PC alone cannot distinguish":path==="other"?"neither candidate":path;
const branchReading = ({instruction,next,path}) => instruction.op.toUpperCase()+" at "+branchAddress(instruction.branch)+
  ": actual next PC "+branchAddress(next)+" · "+pathLabel(path)+
  " · "+branchCandidates(instruction);
export function createObjectiveBranchTrace(){
 let build=null,previous=null,records=[],last=null,draft=null;
 return (view,enabled)=>{
  const current=enabled&&!view.stale&&!["Stopped","Error","Finished","Earlier result","Could not start"].includes(view.badge)?view.build:null;
  if(!current||current!==build||view.activity!==draft){build=current;previous=null;records=[];last=null;draft=view.activity;}
  const live=Boolean(build&&view.paused&&!view.busy&&view.state&&view.pc!=null);
  if(live&&Number.isSafeInteger(view.pauseId)&&previous?.pauseId!==view.pauseId){
   const pc=BigInt(view.pc),trace=view.lastStep;
   last=null;
   if(previous?.instruction&&view.pauseId===previous.pauseId+1&&trace&&
      BigInt(trace.from)===previous.instruction.branch&&BigInt(trace.to)===pc){
    last={instruction:previous.instruction,next:pc,path:observedBranchPath(previous.instruction,pc)};
    records=[...records,last].slice(-16);
   }
   previous={pauseId:view.pauseId,instruction:decodeBranch(build,pc)};
  }
  return {pending:live?previous?.instruction:null,last:live?last:null,records:live?records:[]};
 };
}

// Manual Step evidence only: count real linked SRLI transitions in one
// continuous session; direct Run-to-result is not an instruction trace.
export function createObjectiveShiftTrace(){
 let build=null,activity=null,previous=null,count=0,steps=0;
 return (view,enabled)=>{
  const current=enabled&&!view.stale&&!["Stopped","Error","Finished","Earlier result","Could not start"].includes(view.badge)?view.build:null;
  if(!current||current!==build||view.activity!==activity){build=current;activity=view.activity;previous=null;count=steps=0;}
  if(!build||!view.paused||view.busy||!view.state||view.pc==null)return null;
  const pc=BigInt(view.pc),trace=view.lastStep;
  if(previous&&previous.pauseId!==view.pauseId){
    if(previous.pauseId+1===view.pauseId&&trace&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc){
      steps++;
      if(/^srli\s/.test(previous.instruction??""))count++;
    }else{count=steps=0;}
  }
  if(!previous||previous.pauseId!==view.pauseId)previous={pc,pauseId:view.pauseId,instruction:build.disassembly?.find(r=>BigInt(r.address)===pc)?.text};
  return steps?{count,steps}:null;
 };
}
export function mountObjectiveFollowup(root,lesson){
 const detail=root?.querySelector("#objective-followup-readings");
 if(!detail)return ()=>false;
 let prior=null,oldLabel=null,oldTab=null,oldAction=null,oldExplanation=null;
 const firstAction=document.querySelector(".reference-first-action"),explanation=document.querySelector(".reference-followup");
 const status=detail.querySelector("#objective-followup-status"),rows=detail.querySelector("#objective-followup-rows");
 const branchTrace=detail.querySelector("#objective-branch-trace"),observeBranches=createObjectiveBranchTrace(),observeShifts=createObjectiveShiftTrace();
 function leave(){
  if(!prior)return;
  for(const [node,hidden] of prior)node.hidden=hidden;
  root.setAttribute("aria-labelledby",oldLabel);
  if(oldTab===null)root.removeAttribute("tabindex");else root.setAttribute("tabindex",oldTab);
  detail.hidden=true;rows.replaceChildren();branchTrace.hidden=true;branchTrace.textContent="";
  if(firstAction)firstAction.textContent=oldAction;
  if(explanation)explanation.hidden=oldExplanation;
  prior=null;
 }
 return view=>{
  const activeDraft=lesson.chapterDrafts?.[view.activity];
  const draft=activeDraft?.objectiveFollowup;
  if(!draft||view.context.id!==lesson.id){observeBranches(view,false);observeShifts(view,false);leave();return false;}
  if(!prior){
   prior=new Map([...root.children].filter(node=>node!==detail).map(node=>[node,node.hidden]));
   for(const node of prior.keys())node.hidden=true;
   oldLabel=root.getAttribute("aria-labelledby");oldTab=root.getAttribute("tabindex");
   root.setAttribute("aria-labelledby","objective-followup-heading");root.setAttribute("tabindex","-1");
   if(firstAction){oldAction=firstAction.textContent;firstAction.textContent=draft.id==="early-zero-halving"&&activeDraft.startAtBranch?"Use Start debugging and Step to inspect the wrong first branch. Do not run the wrong enormous-count source to completion. Repair the missing zero check before running the fresh cases.":"Edit the complete follow-up program. Choose Run to result to observe the actual checkpoint.";}
   if(explanation){oldExplanation=explanation.hidden;explanation.hidden=true;}
  }
  root.hidden=false;detail.hidden=false;
  const live=!view.stale&&view.paused&&!view.busy&&view.build&&view.state&&view.pc!=null;
  const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
  const atResult=live&&checkpoint&&BigInt(checkpoint.address)===BigInt(view.pc);
  status.textContent=live?(atResult?"Paused at inspect_result · ":"Actual paused PC ")+view.pc:
    view.stale?"Source changed. Run again to observe current source.":view.badge==="Finished"?"Program finished. Live readings cleared.":draft.id==="early-zero-halving"&&activeDraft.startAtBranch?"Start debugging to inspect the selected loop check.":"Choose Run to result to observe the current program.";
  rows.replaceChildren();
  const registers=view.state?.registers;
  const skippedProduct=Boolean(atResult&&draft.id==="guarded-scaling"&&view.buildSource&&
    registers?.t1!=null&&BigInt(registers.t1)===0n&&scalingShape(view.buildSource)===scalingShape(activeDraft.starter));
  const wanted=[...new Set([...draft.inputs,...draft.results,"zero"])];
  const observed=reg=>live&&registers?.[reg]!=null&&!(skippedProduct&&reg==="t3");
  for(const reg of wanted){
   const row=document.createElement("tr"),heading=document.createElement("th"),cell=document.createElement("td");
   row.dataset.objectiveRegister=reg;heading.scope="row";heading.textContent=reg==="zero"?"x0":reg;
   const read=observed(reg)?registerReading(registers[reg]):null;
   const code=document.createElement("code");code.textContent=read?.hex??"—";cell.append(code);
   if(read)for(const [label,key] of [["Unsigned","unsigned"],["Signed","signed"]]){
    const line=document.createElement("div");line.textContent=label+" "+read[key];cell.append(line);
   }
   if(skippedProduct&&reg==="t3"){
    const explanation=document.createElement("div");
    explanation.textContent="The zero-divisor branch skips the instructions that write t3. No product was computed on this path.";
    cell.append(explanation);
   }
   row.append(heading,cell);rows.append(row);
  }
  const current=live?view.build.disassembly.find(i=>BigInt(i.address)===BigInt(view.pc)):null;
  const branches=observeBranches(view,["priority-conditions","unsigned-maximum","exclusive-count","early-zero-halving"].includes(draft.id));
  const shifts=observeShifts(view,draft.id==="early-zero-halving");
  branchTrace.hidden=!branches.records.length&&!branches.pending&&!shifts;
  branchTrace.textContent=[branches.records.length?"Observed branches in this run: "+branches.records.map(branchReading).join(" · "):"",
    branches.pending?"Before "+branches.pending.op.toUpperCase()+": "+branchCandidates(branches.pending):"",shifts?"Actual consecutive manual Step trace: "+shifts.count+" linked SRLI instruction(s) executed in "+shifts.steps+" steps.":""].filter(Boolean).join(" · ");
  const pair=r=>{const reading=registerReading(registers[r]);return r+" = "+reading.hex+(draft.id==="early-zero-halving"?" (unsigned "+reading.unsigned+")":"");};
  renderLiveStepSummary(live?{current:status.textContent+(current?" · "+current.text:""),
    inputs:[draft.inputs.filter(r=>!draft.results.includes(r)&&observed(r)).map(pair).join(" · "),
      branches.pending?branchCandidates(branches.pending):""].filter(Boolean).join(" · "),
    last:branches.last?(atResult?"Last actual branch: "+branchReading(branches.last):"Executed "+branches.last.instruction.op.toUpperCase()+" · "+branchCandidates(branches.last.instruction)):"",
    destination:atResult?"Actual "+draft.results.filter(observed).map(pair).join(" · "):branches.last?"Actual next PC "+branchAddress(branches.last.next)+" · "+pathLabel(branches.last.path):"",
    interpretation:atResult?"Choose Continue to finish; stdout is normally empty.":""}:null);
  const breakpoint=document.getElementById("chapter-breakpoint-status");
  if(breakpoint){
   const start=activeDraft.startBreakpoint?.symbol&&document.getElementById("chapter-start-breakpoint")?.checked;
   const linked=start?linkedInstruction(view.stale?null:view.build,activeDraft.startBreakpoint.symbol):checkpoint;
   const name=start?activeDraft.startBreakpoint.symbol:"inspect_result";
   breakpoint.textContent=linked?"Linked "+name+" · 0x"+BigInt(linked.address).toString(16):"Build to resolve "+name+".";
  }
  return true;
 };
}
