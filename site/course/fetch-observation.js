// Copyright © 2026 Christopher Snow
// #70 3.6: conceptual predictions from actual linked bytes and a paused
// register snapshot. Model navigation never calls the execution controller.
import { REGISTERS } from "./model.js";
import { linkedEncoding, decodeRAdd, decodeBJ, pcRelative } from "./encoding-observation.js";
import { renderLiveStepSummary } from "./live-step-summary.js";
import { datapathPrediction, datapathStages, datapathText, renderDatapath } from "./datapath-observation.js";
import { cycleTitle, modelCycles, renderCycle, mountTiming } from "./multicycle-observation.js";
const u = n => BigInt.asUintN(64, BigInt(n));
const address = n => "0x" + u(n).toString(16);
const word = n => "0x" + n.toString(16).padStart(8, "0");
const signed = n => BigInt.asIntN(64, u(n)).toString();
const value = (regs, reg) => regs?.[reg] == null ? null : u(regs[reg]);
const name = reg => reg === "zero" ? "x0" : reg;
const display = n => signed(n) + " (" + address(n) + ")";
const stages = ["Fetch", "Decode", "Execute", "Commit / next PC"];
// Source selects a breakpoint candidate, never determines the model.
export function fetchStartLine(source) {
  const lines = source.split("\n").flatMap((line,i) =>
    /^\s*(?:[\w.$]+:\s*)?add\s+\w+\s*,\s*\w+\s*,\s*\w+\s*$/i.test(line.split("#")[0]) ? [i+1] : []);
  return lines.length === 1 ? lines[0] : null;
}
export function fetchPrediction(evidence, regs) {
  const decoded = decodeRAdd(evidence) ?? decodeBJ(evidence);
  if (!decoded || !["ADD","BEQ","BNE"].includes(decoded.operation)) return null;
  const left = value(regs,decoded.rs1), right = value(regs,decoded.rs2);
  if (left===null || right===null) return null;
  if (decoded.operation==="ADD") return {decoded,left,right,sum:u(left+right),next:u(decoded.pc+4n)};
  const {target,fallthrough}=pcRelative(decoded);
  const equal = left===right, taken = decoded.operation==="BEQ" ? equal : !equal;
  return {decoded,left,right,equal,taken,target,fallthrough,next:taken?target:fallthrough};
}
function actualStep(previous, current, trace) {
  if (!previous || current.pauseId!==previous.pauseId+1 || trace?.from==null || trace?.to==null ||
    BigInt(trace.from)!==previous.pc || BigInt(trace.to)!==current.pc) return null;
  const changedRegisters=REGISTERS.filter(reg=>value(previous.regs,reg)!==null&&value(current.regs,reg)!==null&&value(previous.regs,reg)!==value(current.regs,reg));
  const changes=changedRegisters.map(reg=>name(reg)+": "+signed(value(previous.regs,reg))+" → "+signed(value(current.regs,reg)));
  const complete=REGISTERS.every(reg=>value(previous.regs,reg)!==null&&value(current.regs,reg)!==null);
  const prediction=previous.prediction, rd=prediction?.decoded.rd,
    prev=rd?value(previous.regs,rd):null, after=rd?value(current.regs,rd):null;
  const destination=rd && prev!==null && after!==null ?
    "Actual "+name(rd)+" = "+signed(after)+" (previous "+signed(prev)+")"+(rd==="zero"?" · x0 discards writes":"") :
    changes.length?"Actual changed registers: "+changes.join("; "):complete?"No integer register changed":"No complete register comparison available";
  return {instruction:previous.evidence?.row.text.split("#")[0].trim()??"Instruction at "+address(previous.pc),
    from:previous.pc,to:current.pc,pauseId:current.pauseId,destination,changedRegisters,
    branch:prediction?.decoded.format==="B"?"Branch has no integer destination register. ":""};
}
export function mountFetchModel(root,lesson) {
  const $=id=>root.querySelector("#"+id), write=(id,text)=>{$(id).textContent=text;};
  const datapath=lesson.datapathModel;
  const multicycle=lesson.multicycleModel;
  const titles=datapath?datapathStages:stages;
  let build=null, previous=null,last=null,current=null,stage=0;
  const lastStage=()=>multicycle?(current?.cycles?.length??1)-1:titles.length-1;
  if(multicycle)mountTiming(root);
  function clear(){
    current=previous=last=null;stage=0;
    $("fetch-live").hidden=true;$("fetch-model").hidden=true;$("fetch-return-step").hidden=true;
    for(const id of ["fetch-current","fetch-operands","fetch-last","fetch-stage-title","fetch-stage-content","fetch-stage-count","fetch-registers","fetch-unavailable"])write(id,"");
    if(datapath)renderDatapath(root,null);
    renderLiveStepSummary();
  }
  function renderStage(){
    const prediction=current?.prediction;
    $("fetch-model").hidden=!prediction;
    $("fetch-return-step").hidden=!prediction||stage!==lastStage();
    const instructions=datapath?"ADD, LD, BEQ and BNE":"ADD, BEQ and BNE";
    write("fetch-unavailable",prediction?"":"This conceptual model is available for linked "+instructions+" only. Use the actual debugger and observed step above.");
    if(datapath)renderDatapath(root,prediction);
    if(!prediction)return;
    if(multicycle){
      const cycle=current.cycles[stage];
      write("fetch-stage-title",cycleTitle[cycle.action]);
      write("fetch-stage-count","Model period "+cycle.cycle+" of "+current.cycles.length);
      write("fetch-stage-content","Actual machine still paused at "+address(current.pc)+". Model periods do not execute it.");
      renderCycle(root,cycle);
      for(const [index,button] of [...root.querySelectorAll("[data-fetch-stage]")].entries()){
        const period=current.cycles[index];
        button.parentElement.hidden=!period;
        if(period)button.textContent=period.cycle+". "+cycleTitle[period.action];
      }
    }else{
    const {decoded,left,right}=prediction, add=decoded.operation==="ADD", d=decoded;
    const text=datapath?datapathText(prediction).stages:[
      "Use the actual current PC "+address(d.pc)+" to identify linked bytes "+d.bytes.join(" ")+" (word "+word(d.word)+"). This describes fetch, not a measured bus transaction.",
      "Operation "+d.operation+" · "+d.format+" format. Opcode "+d.fields.find(x=>x.id==="opcode").bits+", funct3 "+d.fields.find(x=>x.id==="funct3").bits+". Sources "+name(d.rs1)+" (x"+REGISTERS.indexOf(d.rs1)+") and "+name(d.rs2)+" (x"+REGISTERS.indexOf(d.rs2)+"). "+(add?"Destination "+name(d.rd)+" (x"+REGISTERS.indexOf(d.rd)+").":"No integer destination; decoded displacement "+d.immediate+" bytes from this branch PC."),
      add?"Conceptual prediction: "+signed(left)+" + "+signed(right)+" → low 64 bits "+display(prediction.sum)+".":"Conceptual prediction: "+name(d.rs1)+" "+(prediction.equal?"equals":"differs from")+" "+name(d.rs2)+"; "+d.operation+" selects "+(prediction.taken?"target":"fall-through")+". Target "+address(prediction.target)+"; fall-through "+address(prediction.fallthrough)+".",
      "Conceptual prediction: "+(add?(d.rd==="zero"?"discard the write to x0":name(d.rd)+" = "+display(prediction.sum)):"no integer destination or condition flag")+"; next PC "+address(prediction.next)+"."
    ];
    write("fetch-stage-title",titles[stage]);write("fetch-stage-count","Stage "+(stage+1)+" of "+titles.length);
    write("fetch-stage-content",text[stage]);
    }
    $("fetch-prev").disabled=stage===0;$("fetch-next").disabled=stage===lastStage();
    for(const [i,el] of [...root.querySelectorAll("[data-fetch-stage]")].entries())
      if(i===stage)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");
  }
  $("fetch-prev").addEventListener("click",()=>{if(stage>0){stage--;renderStage();}});
  $("fetch-next").addEventListener("click",()=>{if(stage<lastStage()){stage++;renderStage();}});
  if(datapath)for(const [index,button] of [...root.querySelectorAll("[data-fetch-stage]")].entries())
    button.addEventListener("click",()=>{if(index<=lastStage()){stage=index;renderStage();}});
  $("fetch-reset").addEventListener("click",()=>{stage=0;renderStage();});
  // Presentation navigation only: focus the existing real action, never invoke it.
  $("fetch-return-step").addEventListener("click",event=>{
    event.preventDefault();
    const step=document.getElementById("step");
    if(!step||step.disabled||!step.getClientRects().length)return;
    step.focus({preventScroll:true});
    step.scrollIntoView({block:"center",behavior:"instant"});
  });
  return view=>{
    root.hidden=view.context?.id!==lesson.id;
    const unavailable=root.hidden||view.stale||!view.build||["Stopped","Error","Finished","Could not start","Earlier result"].includes(view.badge);
    if(unavailable){
      build=null;clear();
      const guide=fetchStartLine(view.source??"")===null?" Before ADD requires one uniquely identifiable ADD source line. Select an actual debugger breakpoint in Tools.":"";
      write("fetch-status",(view.stale?"Source changed; build again for actual current observations.":"Start debugging to observe the current linked instruction.")+guide);
      return;
    }
    if(build!==view.build){clear();build=view.build;}
    if(!view.paused||view.busy||!view.state||view.pc==null||view.pauseId==null){
      $("fetch-live").hidden=true;renderLiveStepSummary();return;
    }
    const pc=BigInt(view.pc),evidence=linkedEncoding(build,pc),regs={...view.state.registers};
    const prediction=datapath?datapathPrediction(evidence,regs,build):fetchPrediction(evidence,regs);
    const next={pc,evidence,regs,prediction,pauseId:view.pauseId,cycles:multicycle?modelCycles(prediction,regs,build):null};
    if(!previous||previous.pauseId!==next.pauseId){
      last=actualStep(previous,next,view.lastStep);
      previous=next;stage=0;
    }
    current=next;$("fetch-live").hidden=false;
    write("fetch-status",view.chapterStart&&fetchStartLine(view.source??"")===null?"Before ADD has no unique source match; select an actual debugger breakpoint in Tools.":"");
    const instruction=evidence?.row.text.split("#")[0].trim()??"Linked instruction unavailable";
    const currentText="Next instruction at PC "+address(pc)+" · "+instruction+(evidence?.word!=null?" · word "+word(evidence.word)+" · bytes "+evidence.bytes.join(" "):"");
    const operands=prediction?"Actual inputs: "+name(prediction.decoded.rs1)+" = "+display(prediction.left)+(prediction.decoded.rs2?" · "+name(prediction.decoded.rs2)+" = "+display(prediction.right):" · linked signed offset "+prediction.decoded.immediate):"";
    const latest=last?"Last observed step · pause "+last.pauseId+" · "+address(last.from)+" → "+address(last.to)+" · "+last.instruction+". "+last.branch+last.destination:"No actual single-step observation captured at this pause.";
    write("fetch-current","Actual pause "+view.pauseId+" · PC "+address(pc));
    write("fetch-operands",operands);
    write("fetch-last",latest);
    const readings=lesson.observe.map(r=>name(r)+" = "+(value(regs,r)===null?"—":display(value(regs,r)))).join(" · ");
    write("fetch-registers",readings);
    renderStage();
    const checkpoint=build.symbols?.find(s=>s.name==="inspect_result");
    const atResult=checkpoint&&BigInt(checkpoint.address)===pc;
    const resultRegister=lesson.result;
    const result=atResult&&value(regs,resultRegister)!==null?"Actual "+resultRegister+" = "+signed(value(regs,resultRegister)):"";
    const repeatedResult=result&&last?.changedRegisters.length===1&&last.changedRegisters[0]===resultRegister;
    const detail=last?[last.branch+(repeatedResult?"":last.destination),"actual next PC "+address(last.to)].filter(Boolean).join(" · "):"";
    renderLiveStepSummary({current:currentText,inputs:operands,last:last?"Executed: "+last.instruction+" at "+address(last.from):"",
      destination:[result,detail].filter(Boolean).join(" · "),
      interpretation:prediction?(multicycle?"Model clock periods below; Step observes one actual instruction.":"Conceptual stages below; Step observes."):"Conceptual model unavailable for this instruction; actual observations still apply."});
  };
}
