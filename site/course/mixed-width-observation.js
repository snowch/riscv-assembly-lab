// Copyright © 2026 Christopher Snow
// Local 9.1 reference: all addresses and widths come from the linked image.
// The selection check is a presentation-only check; it never sets the CPU PC.
import { renderLiveStepSummary } from "./live-step-summary.js";
const hex = value => "0x" + BigInt(value).toString(16);
const signed = value => BigInt.asIntN(64, BigInt(value)).toString();
export function linkedRows(build) {
  return (build?.disassembly ?? []).flatMap(row => {
    const bytes = row.bytes?.split(" ") ?? [];
    if (![2,4].includes(bytes.length) || bytes.some(b => !/^[0-9a-f]{2}$/i.test(b))) return [];
    return [{ ...row, width: bytes.length, address: BigInt(row.address),
      line: row.sourceLine == null ? null : row.sourceLine - build.lineOffset }];
  });
}
export function selectionMessage(rows, input) {
  if (!/^0x[0-9a-f]+$/i.test(input.trim())) return "Enter a hexadecimal linked address (0x…).";
  const address = BigInt(input.trim());
  if (rows.some(row => row.address === address)) return "Linked instruction start at " + hex(address) + ".";
  const enclosing = rows.find(row => address > row.address && address < row.address + BigInt(row.width));
  if (enclosing) return "Address is inside a " + enclosing.width + "-byte instruction. Select an instruction start.";
  return "Not a linked instruction start in this build.";
}
export function mixedWidthMarkup() {
  return `<section id="number-observation" class="number-observation mixed-width-observation" aria-labelledby="mixed-width-heading">
  <h2 id="mixed-width-heading">Actual linked instructions</h2>
  <p id="mixed-width-status" role="status">Start debugging to inspect this program.</p>
  <details id="mixed-width-details" hidden><summary>Linked bytes and source lines</summary>
  <ol id="mixed-width-rows" aria-label="Current linked instructions"></ol>
  <label for="mixed-width-address">Check a linked instruction start (hexadecimal)</label>
  <input id="mixed-width-address" autocomplete="off" spellcheck="false" maxlength="18">
  <p id="mixed-width-selection" role="status">This checks the linked listing only; it does not execute or set the PC.</p>
  </details></section>`;
}
export function mountMixedWidth(root, lesson) {
  const $ = id => root.querySelector("#"+id);
  const status = $("mixed-width-status"), details = $("mixed-width-details"),
    listing = $("mixed-width-rows"), input = $("mixed-width-address"),
    selection = $("mixed-width-selection");
  let build = null, rows = [], previous = null, last = null;
  const clear = () => {
    build=null; rows=[]; previous=last=null; details.hidden=true;
    listing.replaceChildren(); input.value="";
    selection.textContent="This checks the linked listing only; it does not execute or set the PC.";
    renderLiveStepSummary();
  };
  input.addEventListener("input", () => {
    selection.textContent = selectionMessage(rows,input.value) + " Listing check only; no execution.";
  });
  return view => {
    root.hidden=view.context?.id!==lesson.id;
    if(root.hidden || view.stale || !view.build ||
      ["Stopped","Error","Finished","Could not start","Earlier result"].includes(view.badge)) {
      clear();
      status.textContent=view.stale?"Source changed. Start again for current linked observations.":"Start debugging to inspect this program.";
      return;
    }
    if(build!==view.build) {
      clear(); build=view.build; rows=linkedRows(build);
      listing.replaceChildren(...rows.map(row=>{
        const li=document.createElement("li");
        li.dataset.address=hex(row.address);
        li.textContent=hex(row.address)+" · "+row.width+" bytes · "+row.text.trim()+" · "+row.bytes+
          (row.line>0?" · source line "+row.line:" · source line unavailable");
        return li;
      }));
    }
    details.hidden=!rows.length;
    if(!view.paused || view.busy || view.pc==null || view.pauseId==null || view.state?.registers?.t0==null){
      for(const li of listing.children) li.removeAttribute("aria-current");
      status.textContent="Linked listing available; no current paused reading.";
      renderLiveStepSummary(); return;
    }
    const pc=BigInt(view.pc), row=rows.find(row=>row.address===pc), t0=signed(view.state.registers.t0);
    const current={pc,row,t0,pauseId:view.pauseId};
    if(previous?.pauseId!==current.pauseId) {
      const trace=view.lastStep;
      last=previous && previous.pauseId+1===current.pauseId && trace?.from!=null && trace?.to!=null &&
        BigInt(trace.from)===previous.pc && BigInt(trace.to)===pc ? previous : null;
      previous=current;
    }
    for(const li of listing.children) {
      if(li.dataset.address===hex(pc)) li.setAttribute("aria-current","step");
      else li.removeAttribute("aria-current");
    }
    const checkpoint=build.symbols?.find(s=>s.name==="inspect_result");
    const atResult=checkpoint && BigInt(checkpoint.address)===pc;
    status.textContent="Actual pause · PC "+hex(pc)+" · t0 = "+t0;
    renderLiveStepSummary({
      current: "PC "+hex(pc)+(row?" · "+row.text.trim()+" · "+row.width+" bytes · "+row.bytes:" · linked row unavailable"),
      inputs: row?(row.line>0?"Source line "+row.line+" · ":"")+"Sequential boundary "+hex(pc+BigInt(row.width)):"",
      last: last?"Executed "+(last.row?.text.trim()??"linked instruction")+" · "+hex(last.pc)+" → "+hex(pc):"",
      destination: "Actual t0 = "+t0+(atResult?" · result checkpoint":""),
      interpretation: atResult?"Continue finishes the program.":"Step observes one actual instruction."
    });
  };
}
