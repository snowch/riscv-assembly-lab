// Copyright © 2026 Christopher Snow
import { linkedInstruction } from "./debugging.js";
import { REGISTERS } from "./model.js";
// One compact view of the same captured observations, not another runner or
// another model. The detailed lesson observer remains authoritative.
export function renderLiveStepSummary(data=null){
  const root=document.getElementById('chapter-live-step');if(!root)return;
  root.hidden=!data;
  for(const key of ['current','inputs','last','destination','interpretation']){
    const node=root.querySelector('[data-live-step="'+key+'"]');const value=data?.[key]??'';
    if(node.textContent!==value)node.textContent=value;
    node.hidden=!value;
  }
  const productLink=root.querySelector('a[href="#multiply-evidence"]');
  if(productLink){
    productLink.hidden=!data?.product;
    root.querySelector('a[href="#number-observation"]').hidden=Boolean(data?.product);
  }
  const divisionLink=root.querySelector('a[href="#division-evidence"]');
  if(divisionLink){
    divisionLink.hidden=!data?.division;
    root.querySelector('a[href="#number-observation"]').hidden=Boolean(data?.division);
  }
}
export function liveStepSummaryMarkup(mode){
  const jump=mode==="jump";
  const opening=["machine","instruction","independent","program"].includes(mode);
  const target = ({machine:"#machine-state",instruction:"#instruction-state",independent:"#instruction-state",program:"#program-state"})[mode] ?? (jump?"#jump-history":"#number-observation");
  const current='<div class="live-step-current"><p data-live-step="current"></p><p data-live-step="inputs"></p></div>';
  const result='<div class="live-step-last" aria-live="polite" aria-atomic="true"><p data-live-step="last"></p><p data-live-step="destination"></p></div>';
  return `<section id="chapter-live-step" hidden aria-labelledby="chapter-live-step-heading"${opening?' data-opening-summary':""}>
    <h3 id="chapter-live-step-heading">${opening?"Live machine observation":"Live machine step"}</h3>
    ${opening?result+"\n    "+current:current+"\n    "+result}
    <p data-live-step="interpretation"></p><a href="${target}">${jump ? "Jump history" : "Detailed actual observations"}</a>${mode==="multiply"?'<a href="#multiply-evidence" hidden>View product halves</a>':mode==="division"?'<a href="#division-evidence" hidden>View quotient and remainder pairs</a>':""}
  </section>`;
}

// A disclosure in the existing detailed observation, not a second inspector.
// Only the real consecutive paused snapshots confirmed by the worker trace
// can supply previous/current readings.
export function openingStepDetailMarkup(){
  return `<details id="opening-step-detail" hidden><summary>Previous and current observed register values</summary>
    <p id="opening-step-detail-instruction"></p>
    <p>Previous contents are what was held before this instruction, not necessarily initialized values or inputs. Values are shown as signed decimal.</p>
    <table><thead><tr><th scope="col">Register</th><th scope="col">Previous</th><th scope="col">Current</th></tr></thead><tbody id="opening-step-detail-rows"></tbody></table>
    <p id="opening-step-detail-unchanged" hidden>No displayed register changed during this single step.</p>
  </details>`;
}
function renderOpeningStepDetail(data=null){
  const detail=document.getElementById("opening-step-detail");
  if(!detail)return;
  detail.hidden=!data;
  detail.querySelector("#opening-step-detail-instruction").textContent=data?.instruction??"";
  const rows=detail.querySelector("#opening-step-detail-rows");
  rows.replaceChildren(...(data?.rows??[]).map(([name,before,after])=>{
    const row=document.createElement("tr");
    row.dataset.register=name;
    const heading=document.createElement("th");
    heading.scope="row";heading.textContent=name;
    row.append(heading);
    for(const [kind,value] of [["previous",before],["current",after]]){
      const cell=document.createElement("td"),code=document.createElement("code");
      code.dataset.stepReading=kind;code.textContent=value;cell.append(code);row.append(cell);
    }
    return row;
  }));
  detail.querySelector("table").hidden=!data||data.rows.length===0;
  detail.querySelector("#opening-step-detail-unchanged").hidden=!data||data.changedCount>0;
}

// A deliberately bounded decoder for the actual linked four-byte integer
// instructions used in the opening lessons. Do not classify arbitrary edited
// source text, stores, branches, jumps, system instructions or x0 as a write.
export function openingDestination(instruction, tracked) {
  const bytes=instruction?.bytes?.trim().split(/\s+/);
  if(bytes?.length!==4||!bytes.every(byte=>/^[0-9a-f]{2}$/i.test(byte)))return null;
  const word=bytes.reduce((n,byte,i)=>n|(parseInt(byte,16)<<(8*i)),0)>>>0;
  const opcode=word&0x7f, funct3=(word>>>12)&7, funct7=word>>>25;
  const recognized=(opcode===0x33&&funct3===0&&(funct7===0||funct7===0x20)) // ADD/SUB
    ||((opcode===0x13||opcode===0x1b)&&funct3===0) // ADDI/ADDIW (including linked LI/MV aliases)
    ||opcode===0x37||opcode===0x17; // LUI/AUIPC
  const rd=(word>>>7)&31,name=REGISTERS[rd];
  return recognized&&rd!==0&&tracked.includes(name)?name:null;
}

// Opening lessons reuse the compact live observation, using consecutive
// captured pauses only when the worker's trace confirms a single step.
export function createOpeningStepObserver(lessonId) {
  let build = null, previous = null, last = null;
  const registers = lessonId === "program-structure" ? ["a0","a1","a2","a7","sp"]
    : lessonId === "write-your-own-program" ? ["t0","t1","t3","t2"] : ["t0","t1","t2","zero"];
  const read = (state, name) => BigInt.asIntN(64, BigInt(state.registers[name])).toString();
  const address = value => "0x" + BigInt(value).toString(16).padStart(16, "0");
  return view => {
    const valid = view.context.id === lessonId && !view.stale && !["Stopped","Error"].includes(view.badge);
    const nextBuild = valid ? view.build : null;
    if (!nextBuild || build !== nextBuild) {
      build = nextBuild;
      previous = last = null;
    }
    if (!build || view.busy || !view.paused || !view.state || view.pc == null) {
      if (!view.busy) previous = last = null;
      renderOpeningStepDetail();
      renderLiveStepSummary(valid && lessonId === "program-structure" && view.badge === "Finished" && view.output
        ? {current:"Program finished", destination:"Actual output: " + view.output.trimEnd()} : null);
      return;
    }
    const pc = BigInt(view.pc);
    const instruction = build.disassembly?.find(item => BigInt(item.address) === pc);
    if (previous?.state !== view.state) {
      const trace = view.lastStep;
      last = previous && trace?.from != null && trace?.to != null && BigInt(trace.from) === previous.pc && BigInt(trace.to) === pc
        ? {before:previous, changed:registers.filter(name=>read(previous.state,name)!==read(view.state,name))}
        : null;
      previous = {pc, state:view.state};
    }
    const sourceLine = instruction?.sourceLine;
    const mapped = sourceLine && view.buildSource?.split("\n")[sourceLine-1]?.trim();
    const machine = lessonId === "meet-the-machine";
    // Incoming temporary contents belong in the detailed register display,
    // not ahead of the beginner's actual observed result. Syscall parameters
    // and the independent sum's current input registers remain meaningful.
    const relevantCurrent = lessonId==="program-structure" || lessonId==="write-your-own-program";
    const previousInstruction = last && build.disassembly?.find(item=>BigInt(item.address)===last.before.pc);
    const written = openingDestination(previousInstruction,registers);
    const currentNames=registers.filter(name=>name!==written&&!last?.changed.includes(name)&&!(lessonId==="write-your-own-program"&&name==="t2"));
    const input = relevantCurrent && currentNames.length
      ? "Current registers: "+currentNames.map(name=>name+" = "+read(view.state,name)).join(" · ")
      : machine&&!last ? "x0 = "+read(view.state,"zero") : "";
    const observedNames = last ? [...last.changed] : [];
    if(written&&!observedNames.includes(written)) observedNames.push(written);
    const checkpoint = lessonId === "write-your-own-program" && linkedInstruction(build,"inspect_result");
    const result = checkpoint && BigInt(checkpoint.address) === pc;
    let destination = result ? "Actual t2 = " + read(view.state,"t2") : observedNames.length
      ? "Actual "+observedNames.map(name=>(name==="zero"?"x0":name)+" = "+read(view.state,name)+(last.changed.includes(name)?"":" (unchanged)")).join(" · ")
      : last ? "No displayed register changed." : "";
    if (machine && last) destination += " · x0 = " + read(view.state,"zero");
    if (lessonId === "program-structure" && view.output)
      destination += (destination ? "\n" : "") + "Actual output: " + view.output.trimEnd();
    renderOpeningStepDetail(last?{
      instruction:"Executed: "+(previousInstruction?.text??address(last.before.pc)),
      rows:observedNames.map(name=>[name==="zero"?"x0":name,read(last.before.state,name),read(view.state,name)]),
      changedCount:last.changed.length,
    }:null);
    renderLiveStepSummary({
      current: "Next instruction at PC " + address(pc) + " · " + (instruction?.text ?? "See linked instructions"),
      inputs: mapped && lessonId !== "meet-the-machine" ? "Next source line " + sourceLine + ": " + mapped + (instruction.bytes && !["program-structure","source-to-machine"].includes(lessonId) ? " · linked bytes " + instruction.bytes : "") : "",
      last: last ? "Executed: " + (previousInstruction?.text ?? address(last.before.pc)) : "",
      destination,
      interpretation: input,
    });
  };
}
