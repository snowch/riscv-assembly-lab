// Copyright © 2026 Christopher Snow
// Existing current paused user registers only; never read actual memory or privilege state here.
import {linkedInstruction} from "./debugging.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
const signed=value=>BigInt.asIntN(64,BigInt(value)).toString();
const hex=value=>"0x"+BigInt.asUintN(64,BigInt(value)).toString(16);
export function currentPositiveXi(view,lesson){
 if(!lesson.positiveXiReference||!["privilege-csr","guard-page-fault"].includes(lesson.id)||view.context?.id!==lesson.id||!view.paused||view.stale||view.busy||view.source!==view.buildSource||!view.state?.registers||!view.build||view.pc==null)return null;
 const checkpoint=linkedInstruction(view.build,"inspect_result");
 if(!checkpoint||BigInt(checkpoint.address)!==BigInt(view.pc))return null;
 const r=view.state.registers;
 return lesson.id==="privilege-csr"&&r.t2!=null?{pc:hex(view.pc),value:signed(r.t2)}:
  lesson.id==="guard-page-fault"&&r.a3!=null&&r.a4!=null?{pc:hex(view.pc),value:signed(r.a4),address:hex(r.a3)}:null;
}
export function positiveXiMarkup(){return '<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual current user registers</h2><p id="positive-xi-status" role="status">Run to result for current register values.</p><p id="positive-xi-value" hidden></p><p id="positive-xi-address" hidden></p><p>These register readings do not establish actual privilege or page permissions.</p></section>';}
export function mountPositiveXi(lesson){
 const field=id=>document.getElementById("positive-xi-"+id);
 return view=>{
  const sample=currentPositiveXi(view,lesson);
  const value=field("value"),address=field("address");
  value.hidden=!sample;address.hidden=!sample?.address;value.textContent=sample?"Actual "+(lesson.id==="privilege-csr"?"t2 ":"a4 value ")+sample.value:"";address.textContent=sample?.address?"Actual a3 address "+sample.address:"";
  field("status").textContent=sample?"Actual inspect_result PC "+sample.pc:view.stale?"Source changed; run again for current observations.":view.badge==="Finished"?"Finished; current readings cleared.":"Run to result for current register values.";
  renderLiveStepSummary(sample?{current:"Actual inspect_result PC "+sample.pc,last:address.textContent,destination:value.textContent,interpretation:"Continue to finish."}:null);
 };
}
