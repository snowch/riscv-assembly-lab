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
// Each real debugger pause gets a worker-issued ID. An inspection refresh
// shares that ID. The build object identifies the run, even for identical source.
export function createLoopObservation(lesson) {
  let build = null;
  let visits = [];
  let pauseId = null;
  let ordinal = 0;
  return view => {
    const active = view.context.id === lesson.id;
    const ended = ["Stopped", "Error", "Finished", "Earlier result", "Could not start"].includes(view.badge);
    const current = active && !view.stale && !ended ? view.build : null;
    if (!current || current !== build) {
      build = current;
      visits = [];
      pauseId = null;
      ordinal = 0;
    }

    const live = Boolean(build && view.paused && !view.busy && view.state && view.pc != null);
    const pc = live ? BigInt(view.pc) : null;
    const loop = linkedInstruction(build, lesson.loopLabel);
    const done = linkedInstruction(build, lesson.chapterResultLabel);
    if (live && Number.isSafeInteger(view.pauseId) && pauseId !== view.pauseId) {
      const previous = visits.at(-1);
      const trace = view.lastStep;
      if (previous && previous.pauseId === pauseId && view.pauseId === pauseId + 1 && trace &&
          BigInt(trace.from) === previous.instruction.branch && BigInt(trace.to) === pc) {
        previous.after = { pc, path: observedBranchPath(previous.instruction, pc) };
      }

      const instruction = loop && pc === BigInt(loop.address) ? decodeBranch(build, pc) : null;
      if (instruction) {
        visits.push({
          instruction,
          state: view.state,
          pauseId: view.pauseId,
          ordinal: ++ordinal,
          after: null,
        });
        // Retain all specified cases and bound history for arbitrary edited programs.
        if (visits.length > 256) visits.shift();
      }
      pauseId = view.pauseId;
    }

    return {
      active, live, pc, loop, done: done?.address ?? null,
      atDone: live && done && pc === BigInt(done.address),
      state: live ? view.state : null,
      visits: live ? visits : [],
      pauseId,
    };
  };
}

export function mountBranchReference(root,lesson){
  const isLoop = Boolean(lesson.loopLabel);
  const observe = isLoop ? createLoopObservation(lesson) : createBranchObservation(lesson);
  const $=id=>root.querySelector('#'+id);
  const set=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value;};
  let atDone = false;
  let historyIndex = null;
  let lastPauseId = null;
  let lastView;
  let historyLength = 0;

  function showHistory(delta) {
    const index = (historyIndex ?? historyLength - 1) + delta;
    if (index < 0 || index >= historyLength) return;
    historyIndex = index === historyLength - 1 ? null : index;
    render(lastView);
  }

  $("loop-history-previous")?.addEventListener("click", () => showHistory(-1));
  $("loop-history-next")?.addEventListener("click", () => showHistory(1));

  function render(view) {
    lastView = view;
    const observation = observe(view);root.hidden=!observation.active;if(root.hidden){renderLiveStepSummary();return;}
    const done=Boolean(observation.atDone);
    if(done!==atDone){atDone=done;root.toggleAttribute('data-at-result',done);$('branch-path-detail').open=!done;if(!lesson.referenceShell){const editor=root.parentElement.querySelector('.editor-panel');if(done)root.parentElement.insertBefore(root,editor);else editor.after(root);}}
    $('branch-result').hidden=!done;
    set('branch-result-value',done?registerReading(observation.state.registers.t2).hex:'—');
    set('branch-result-signed',done?registerReading(observation.state.registers.t2).signed:'—');
    set('branch-current-pc',address(observation.pc));
    set('branch-status',isLoop && !observation.live && !view.stale ?
      ({Stopped:"Execution stopped. Start debugging to capture fresh visits.",Error:"Execution failed. Check the debugger diagnostics.",Finished:"Program finished. Start debugging to capture fresh visits.","Could not start":"The machine could not start.",Running:"Waiting for the next machine pause."}[view.badge]
        ?? "Start debugging to capture a loop visit.") : view.stale?'Source changed. Start debugging the current source again.':observation.live?(done?'Paused at done.':'Actual machine pause.'):view.badge==='Finished'?'Program finished. Live readings cleared.':'Start debugging before the branch to observe its operands.');
    let {before,after} = observation;
    let browsingHistory = false;
    if (isLoop) {
      const {visits, pauseId} = observation;
      if (pauseId !== lastPauseId || !observation.live) historyIndex = null;
      lastPauseId = pauseId;
      historyLength = visits.length;
      const index = historyIndex ?? visits.length - 1;
      browsingHistory = historyIndex !== null;
      before = visits[index];
      after = before?.after;
      $("loop-history").hidden = !before;
      $("loop-history-previous").setAttribute("aria-disabled", String(index <= 0));
      $("loop-history-next").setAttribute("aria-disabled", String(index >= visits.length - 1));
      set("loop-visit", before ? `Captured visit ${before.ordinal}${browsingHistory ? " · History" : " · Latest capture"}` : "—");
      set("loop-counter", before ? registerReading(before.state.registers.t1).signed : "—");
      set("loop-accumulator", before ? registerReading(before.state.registers.t2).signed : "—");
      set("loop-source-line", before?.instruction.ins.sourceLine != null ?
        `Linked source line ${before.instruction.ins.sourceLine - view.build.lineOffset}` : "");
    }
    const linkedDone=!view.stale?linkedInstruction(view.build,lesson.chapterResultLabel):null;
    const configured=view.build&&!view.stale?resolveBreakpoints(view.build,view.effectiveBreakpoints??{}):[];
    const hasDone=Boolean(linkedDone&&configured.includes(BigInt(linkedDone.address)));
    const otherBreakpoints=configured.filter(pc=>pc!==before?.instruction.branch&&pc!==observation.pc);
    const nextAction=isLoop ? (!observation.live || done || browsingHistory ? "" :
      view.chapterStart && hasDone && observation.loop && configured.includes(BigInt(observation.loop.address))
        ? "Next iteration resumes execution toward the loop and done breakpoints. Another breakpoint may pause first."
        : "Use the Debugger to choose loop and done breakpoints.") : after&&!done?(hasDone?
      (otherBreakpoints.some(pc=>pc!==BigInt(linkedDone.address))?"Choose Continue toward the configured done breakpoint; another breakpoint may pause first.":"Continue toward the configured done breakpoint. Execution may finish or stop elsewhere."):
      otherBreakpoints.length?`No linked done breakpoint is configured. Continue may pause at ${otherBreakpoints.map(address).join(", ")} or finish.`:"No linked done breakpoint is configured. Select a real breakpoint in Tools → Debugger, or Continue to finish."):"";
    $('branch-diagram').hidden=!before;
    $('branch-path-detail').hidden=!before;
    const resultVisit = isLoop ? observation.visits.at(-1) : null;
    const resultAfter = isLoop ? resultVisit?.after : after;
    set('branch-result-path',isLoop
      ? (done && resultAfter ? `Visit ${resultVisit.ordinal} observed next PC ${address(resultAfter.pc)}.` :
        (resultVisit ? "No branch step was captured for the latest loop visit." : "No loop visit was captured in this run."))
      : done&&after?`Observed branch next PC ${address(after.pc)} (${after.path==='same'?'same candidate address':after.path}).`:'No single branch step captured in this run.');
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
      set('branch-outcome',isLoop && !after && (browsingHistory || before.pauseId !== observation.pauseId)
        ? 'This visit has no observed branch step.'
        : !after?'Predict the path, then choose Step instruction. Neither candidate is observed yet.':path==='same'?'Both candidate addresses coincide; PC alone cannot distinguish the condition.':path==='other'?'Observed next PC differs from both decoded candidates. Inspect the actual debugger.':`Observed ${path} path.`);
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
    for(const [name,key] of [['t0','t0'],['t1','t1'],['x0','zero'],...(isLoop?[['t2','t2']]:[])])set('branch-register-'+name,observation.live?registerReading(observation.state.registers[key]).hex:'—');
    const current=observation.live?view.build?.disassembly.find(i=>BigInt(i.address)===observation.pc):null;
    let branchInputs="",candidates="";
    // The live summary follows execution even while the detailed diagram is browsing history.
    const liveCapture = isLoop ? observation.visits.at(-1) : before;
    const liveAfter = isLoop ? liveCapture?.after : after;
    if(liveCapture){
      const ins=liveCapture.instruction,registers=liveCapture.state.registers;
      const reading=ins.op==="beq"||ins.op==="bne"?"hex":ins.op.endsWith("u")?"unsigned":"signed";
      const display=reg=>`${reg==="zero"?"x0":reg} = ${registerReading(registers[reg])[reading]}`;
      branchInputs=`Decoded ${ins.op.toUpperCase()} · ${ins.description}. Actual branch operands (${reading==="hex"?"bit patterns":reading}): ${display(ins.rs1)}; ${display(ins.rs2)}.`;
      candidates=`Decoded target ${address(ins.target)}. Fall-through ${address(ins.fall)}. ${liveAfter?"":"Neither candidate is observed yet."}`;
      if (isLoop) {
        branchInputs = `Visit ${liveCapture.ordinal} · counter t1 = ${registerReading(registers.t1).signed} · accumulator t2 = ${registerReading(registers.t2).signed}. ` + branchInputs;
      }
    }
    renderLiveStepSummary(observation.live&&done&&lesson.referenceShell?{current:`Paused at done · PC ${address(observation.pc)}`,destination:`Actual t2 = ${registerReading(observation.state.registers.t2).signed} · ${registerReading(observation.state.registers.t2).hex}`}:observation.live&&!done?{
      current:`Current PC ${address(observation.pc)} · ${current?.text??"No mapped instruction"}`,
      inputs:branchInputs,
      last:liveAfter?"Last captured branch: "+liveCapture.instruction.ins.text:"",
      destination:liveAfter?`Actual next PC ${address(liveAfter.pc)} · ${liveAfter.path==='same'?'same candidate address; PC alone cannot distinguish':liveAfter.path==='other'?'different from both decoded candidates':liveAfter.path}`:"",
      interpretation:candidates+(after&&nextAction?" "+nextAction:"")
    }:null);
    const breakpoint=document.getElementById('chapter-breakpoint-status');
    if (isLoop) {
      const linkedLoop = !view.stale && linkedInstruction(view.build, lesson.loopLabel);
      const hasLoop = linkedLoop && configured.includes(BigInt(linkedLoop.address));
      breakpoint.textContent = view.stale ? "Source changed. Build again to resolve breakpoints." :
        !view.build ? "Build to resolve the selected breakpoints." :
        hasLoop && hasDone ? `Linked loop ${address(linkedLoop.address)} and done ${address(linkedDone.address)}.` :
        hasDone ? `Linked done ${address(linkedDone.address)}.` :
        hasLoop ? `Linked loop ${address(linkedLoop.address)}. No done breakpoint is configured.` :
        "Select a linked breakpoint in Tools → Debugger.";
      return;
    }
    const targetLine=branchSourceLine(view.source),linked=targetLine==null?null:view.build?.disassembly.find(i=>i.sourceLine-view.build.lineOffset===targetLine);
    const decoded=linked&&decodeBranch(view.build,linked.address);
    breakpoint.textContent=view.stale?'Source changed; build again to resolve breakpoints.':view.chapterStart&&targetLine==null?'A unique conditional branch was not found. Select a real breakpoint in Tools → Debugger.':view.chapterStart&&decoded?`Linked branch ${address(decoded.branch)}${hasDone?" and done "+address(linkedDone.address):"; no linked done breakpoint configured"}.`:!view.chapterStart&&hasDone?"Linked done "+address(linkedDone.address)+".":view.build?"No linked done breakpoint configured. Select a real breakpoint in Tools → Debugger.":"Build to resolve the selected breakpoint.";
  }
  return render;
}
