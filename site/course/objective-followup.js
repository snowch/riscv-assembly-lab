// Copyright © 2026 Christopher Snow
// An existing chapter draft can use a different instruction sequence. The
// lesson-specific teaching model remains intact for its original drafts;
// this fallback shows only actual current registers and linked instructions.
import { linkedInstruction } from "./debugging.js";
import { registerReading } from "./number-readings.js";
import { renderLiveStepSummary } from "./live-step-summary.js";

// Recognize only the shipped guarded path and edits to its two visible inputs.
// Other executable edits retain the generic actual register observation.
const scalingShape = source => source.replace(/^    li (t[01]),(?:0[xX][0-9a-fA-F]+|[0-9]+)$/gm, "    li $1,<input>");

export function mountObjectiveFollowup(root,lesson){
 const detail=root?.querySelector("#objective-followup-readings");
 if(!detail)return ()=>false;
 let prior=null,oldLabel=null,oldTab=null,oldAction=null,oldExplanation=null;
 const firstAction=document.querySelector(".reference-first-action"),explanation=document.querySelector(".reference-followup");
 const status=detail.querySelector("#objective-followup-status"),rows=detail.querySelector("#objective-followup-rows");
 function leave(){
  if(!prior)return;
  for(const [node,hidden] of prior)node.hidden=hidden;
  root.setAttribute("aria-labelledby",oldLabel);
  if(oldTab===null)root.removeAttribute("tabindex");else root.setAttribute("tabindex",oldTab);
  detail.hidden=true;rows.replaceChildren();
  if(firstAction)firstAction.textContent=oldAction;
  if(explanation)explanation.hidden=oldExplanation;
  prior=null;
 }
 return view=>{
  const activeDraft=lesson.chapterDrafts?.[view.activity];
  const draft=activeDraft?.objectiveFollowup;
  if(!draft||view.context.id!==lesson.id){leave();return false;}
  if(!prior){
   prior=new Map([...root.children].filter(node=>node!==detail).map(node=>[node,node.hidden]));
   for(const node of prior.keys())node.hidden=true;
   oldLabel=root.getAttribute("aria-labelledby");oldTab=root.getAttribute("tabindex");
   root.setAttribute("aria-labelledby","objective-followup-heading");root.setAttribute("tabindex","-1");
   if(firstAction){oldAction=firstAction.textContent;firstAction.textContent="Edit the complete follow-up program. Choose Run to result to observe the actual checkpoint.";}
   if(explanation){oldExplanation=explanation.hidden;explanation.hidden=true;}
  }
  root.hidden=false;detail.hidden=false;
  const live=!view.stale&&view.paused&&!view.busy&&view.build&&view.state&&view.pc!=null;
  const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
  const atResult=live&&checkpoint&&BigInt(checkpoint.address)===BigInt(view.pc);
  status.textContent=live?(atResult?"Paused at inspect_result · ":"Actual paused PC ")+view.pc:
    view.stale?"Source changed. Run again to observe current source.":view.badge==="Finished"?"Program finished. Live readings cleared.":"Choose Run to result to observe the current program.";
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
  const pair=r=>r+" = "+registerReading(registers[r]).hex;
  renderLiveStepSummary(live?{current:status.textContent+(current?" · "+current.text:""),
    inputs:draft.inputs.filter(r=>!draft.results.includes(r)&&observed(r)).map(pair).join(" · "),
    destination:atResult?"Actual "+draft.results.filter(observed).map(pair).join(" · "):"",
    interpretation:atResult?"Choose Continue to finish; stdout is normally empty.":""}:null);
  const breakpoint=document.getElementById("chapter-breakpoint-status");
  if(breakpoint)breakpoint.textContent=checkpoint?"Linked inspect_result · 0x"+BigInt(checkpoint.address).toString(16):"Build to resolve inspect_result.";
  return true;
 };
}
