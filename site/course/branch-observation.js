import { renderLiveStepSummary } from "./live-step-summary.js";
// Copyright © 2026 Christopher Snow
import { REGISTERS } from './model.js';
import { registerReading } from './number-readings.js';
import { linkedInstruction,resolveBreakpoints } from './debugging.js';
const descriptions={beq:'equal',bne:'not equal',blt:'signed less than',bge:'signed greater than or equal',bltu:'unsigned less than',bgeu:'unsigned greater than or equal'};
const operations={0:'beq',1:'bne',4:'blt',5:'bge',6:'bltu',7:'bgeu'};
const address=value=>value==null?'—':'0x'+BigInt.asUintN(64,BigInt(value)).toString(16);
// Resolve a unique visible conditional-branch source line, including a learner's
// edited mnemonic. Only its linked instruction bytes determine the diagram.
export function branchSourceLine(source){
  const lines=source.split('\n').flatMap((line,index)=>/^\s*(?:[a-zA-Z_.$][\w.$]*:\s*)?(?:beq|bne|blt|bge|bltu|bgeu)\s+[^#]+/i.test(line)?[index+1]:[]);
  return lines.length===1?lines[0]:null;
}
export function decodeBranch(build,pc){
  const ins=build?.disassembly.find(row=>BigInt(row.address)===BigInt(pc));
  const bytes=ins?.bytes?.split(' ');
  if(bytes?.length!==4||!bytes.every(b=>/^[0-9a-f]{2}$/i.test(b)))return null;
  const w=bytes.reduce((word,b,i)=>word|(BigInt('0x'+b)<<BigInt(i*8)),0n);
  if((w&127n)!==0x63n)return null;
  const op=operations[Number((w>>12n)&7n)];if(!op)return null;
  const immediate=BigInt.asIntN(13,((w>>31n)&1n)<<12n|((w>>7n)&1n)<<11n|((w>>25n)&63n)<<5n|((w>>8n)&15n)<<1n);
  const branch=BigInt(ins.address),target=BigInt.asUintN(64,branch+immediate),fall=BigInt.asUintN(64,branch+4n);
  const label=build.symbols?.find(s=>BigInt(s.address)===target)?.name??null;
  return {op,description:descriptions[op],rs1:REGISTERS[Number((w>>15n)&31n)],rs2:REGISTERS[Number((w>>20n)&31n)],branch,target,fall,label,ins};
}
export function observedBranchPath(instruction,next){
  if(next===instruction.target&&next===instruction.fall)return 'same';
  if(next===instruction.target)return 'taken';
  if(next===instruction.fall)return 'fall-through';
  return 'other';
}
export function createBranchObservation(lesson){
  let build=null,before=null,after=null;
  return view=>{
    const active=view.context.id===lesson.id;
    const current=active&&!view.stale&&!['Stopped','Error','Finished','Earlier result'].includes(view.badge)?view.build:null;
    if(!current||build!==current){build=current;before=after=null;}
    const live=Boolean(build&&view.paused&&!view.busy&&view.state&&view.pc!=null);
    const pc=live?BigInt(view.pc):null;
    if(live){
      const decoded=decodeBranch(build,pc);
      if(before&&!after&&view.lastStep&&BigInt(view.lastStep.from)===before.instruction.branch&&BigInt(view.lastStep.to)===pc){
        after={pc,path:observedBranchPath(before.instruction,pc)};
      } else if(decoded&&before?.state!==view.state){before={instruction:decoded,state:view.state};after=null;}
    }
    const done=linkedInstruction(build,lesson.chapterResultLabel);
    return {active,live,pc,done:done?.address??null,atDone:live&&done&&pc===BigInt(done.address),before:live?before:null,after:live?after:null,state:live?view.state:null};
  };
}
export function mountBranchReference(root,lesson){
  const observe=createBranchObservation(lesson),$=id=>root.querySelector('#'+id);
  const set=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value;};
  let atDone=false;
  return view=>{
    const observation=observe(view);root.hidden=!observation.active;if(root.hidden){renderLiveStepSummary();return;}
    const done=Boolean(observation.atDone);
    if(done!==atDone){atDone=done;root.toggleAttribute('data-at-result',done);$('branch-path-detail').open=!done;const editor=root.parentElement.querySelector('.editor-panel');if(done)root.parentElement.insertBefore(root,editor);else editor.after(root);}
    $('branch-result').hidden=!done;
    set('branch-result-value',done?registerReading(observation.state.registers.t2).hex:'—');
    set('branch-result-signed',done?registerReading(observation.state.registers.t2).signed:'—');
    set('branch-current-pc',address(observation.pc));
    set('branch-status',view.stale?'Source changed. Start debugging the current source again.':observation.live?(done?'Paused at done.':'Actual machine pause.'):view.badge==='Finished'?'Program finished. Live readings cleared.':'Start debugging before the branch to observe its operands.');
    const {before,after}=observation;
    const linkedDone=!view.stale?linkedInstruction(view.build,lesson.chapterResultLabel):null;
    const configured=view.build&&!view.stale?resolveBreakpoints(view.build,view.effectiveBreakpoints??{}):[];
    const hasDone=Boolean(linkedDone&&configured.includes(BigInt(linkedDone.address)));
    const otherBreakpoints=configured.filter(pc=>pc!==before?.instruction.branch&&pc!==observation.pc);
    const nextAction=after&&!done?(hasDone?
      (otherBreakpoints.some(pc=>pc!==BigInt(linkedDone.address))?"Choose Continue toward the configured done breakpoint; another breakpoint may pause first.":"Choose Continue to pause at done, then inspect t2."):
      otherBreakpoints.length?`No linked done breakpoint is configured. Continue may pause at ${otherBreakpoints.map(address).join(", ")} or finish.`:"No linked done breakpoint is configured. Select a real breakpoint in Tools → Debugger, or Continue to finish."):"";
    $('branch-diagram').hidden=!before;
    $('branch-path-detail').hidden=!before;
    set('branch-result-path',done&&after?`Observed branch next PC ${address(after.pc)} (${after.path==='same'?'same candidate address':after.path}).`:'No single branch step captured in this run.');
    $('branch-unavailable').hidden=Boolean(before);
    set('branch-unavailable',observation.live?'No captured conditional branch at this pause. Step at an actual linked branch using the Debugger.':'The paths will appear at an actual linked branch pause.');
    if(before){
      const ins=before.instruction,reg=before.state.registers;
      set('branch-instruction',ins.ins.text);set('branch-pc',address(ins.branch));set('branch-bytes',ins.ins.bytes);
      const left=registerReading(reg[ins.rs1]),right=registerReading(reg[ins.rs2]);set('branch-left-name',ins.rs1==='zero'?'x0':ins.rs1);set('branch-right-name',ins.rs2==='zero'?'x0':ins.rs2);
      for(const [side,value] of [['left',left],['right',right]])for(const key of ['hex','signed','unsigned'])set(`branch-${side}-${key}`,value[key]);
      set('branch-condition',ins.op.toUpperCase()+' · '+ins.description);
      set('branch-target',address(ins.target));set('branch-target-label',ins.label?ins.label:'Decoded destination');set('branch-fall',address(ins.fall));
      set('branch-next-pc',address(after?.pc));
      const path=after?.path;
      set('branch-outcome',!after?'Predict the path, then choose Step instruction. Neither candidate is observed yet.':path==='same'?'Both candidate addresses coincide; PC alone cannot distinguish the condition.':path==='other'?'Observed next PC differs from both decoded candidates. Inspect the actual debugger.':`Observed ${path} path.`);
      set('branch-next-action',nextAction);
      for(const candidate of ['taken','fall-through']){
        const box=$('branch-'+candidate),selected=path===candidate;
        box.toggleAttribute('data-observed',selected);
        set('branch-'+candidate+'-state',!after?'Candidate · not observed':selected?'Observed next PC':path==='same'?'Same address': 'Not observed');
      }
      root.querySelector('.branch-arrows').dataset.path=path??'';
    }else{
      set('branch-next-pc','—');root.querySelector('.branch-arrows').dataset.path='';
      for(const candidate of ['taken','fall-through'])$('branch-'+candidate).removeAttribute('data-observed');
    }
    for(const [name,key] of [['t0','t0'],['t1','t1'],['x0','zero']])set('branch-register-'+name,observation.live?registerReading(observation.state.registers[key]).hex:'—');
    const current=observation.live?view.build?.disassembly.find(i=>BigInt(i.address)===observation.pc):null;
    let branchInputs="",candidates="";
    if(before){
      const ins=before.instruction,registers=before.state.registers;
      const reading=ins.op==="beq"||ins.op==="bne"?"hex":ins.op.endsWith("u")?"unsigned":"signed";
      const display=reg=>`${reg==="zero"?"x0":reg} = ${registerReading(registers[reg])[reading]}`;
      branchInputs=`Decoded ${ins.op.toUpperCase()} · ${ins.description}. Actual branch operands (${reading==="hex"?"bit patterns":reading}): ${display(ins.rs1)}; ${display(ins.rs2)}.`;
      candidates=`Decoded target ${address(ins.target)}; fall-through ${address(ins.fall)}. ${after?"":"Neither candidate is observed yet."}`;
    }
    renderLiveStepSummary(observation.live&&!done?{
      current:`Current PC ${address(observation.pc)} · ${current?.text??"No mapped instruction"}`,
      inputs:branchInputs,
      last:after?"Last captured branch: "+before.instruction.ins.text:"",
      destination:after?`Actual next PC ${address(after.pc)} · ${after.path==='same'?'same candidate address; PC alone cannot distinguish':after.path==='other'?'different from both decoded candidates':after.path}`:"",
      interpretation:candidates+(after&&nextAction?" "+nextAction:"")
    }:null);
    const targetLine=branchSourceLine(view.source),linked=targetLine==null?null:view.build?.disassembly.find(i=>i.sourceLine-view.build.lineOffset===targetLine);
    const decoded=linked&&decodeBranch(view.build,linked.address);
    const breakpoint=document.getElementById('chapter-breakpoint-status');
    breakpoint.textContent=view.stale?'Source changed; build again to resolve breakpoints.':view.chapterStart&&targetLine==null?'A unique conditional branch was not found. Select a real breakpoint in Tools → Debugger.':view.chapterStart&&decoded?`Linked branch ${address(decoded.branch)}${hasDone?" and done "+address(linkedDone.address):"; no linked done breakpoint configured"}.`:!view.chapterStart&&hasDone?"Linked done "+address(linkedDone.address)+".":view.build?"No linked done breakpoint configured. Select a real breakpoint in Tools → Debugger.":"Build to resolve the selected breakpoint.";
  };
}
