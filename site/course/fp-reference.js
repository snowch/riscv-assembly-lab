// Copyright © 2026 Christopher Snow
// Local review: direct, identity-bound User-mode architectural observations.
// No synthetic results, hidden program instructions, or new memory access.
import { decodeFloat, decodedReading } from "./floating-model.js";
import { boundedDataWindow } from "./named-data-window.js";
import { renderLiveStepSummary } from "./live-step-summary.js";

const regions=[["src_s",4],["guard",4],["src_d",8],["dst_s",4],["guard2",4],["dst_d",8]];
const hex64 = /^0x[0-9a-f]{16}$/;
const flags = ["NX","UF","OF","DZ","NV"];
const row = (cells,heading=true)=>{
  const tr=document.createElement("tr");
  for(const [i,value] of cells.entries()){
    const cell=document.createElement(i===0&&heading?"th":"td");
    if(i===0&&heading)cell.scope="row";
    cell.textContent=value;tr.append(cell);
  }
  return tr;
};
export function currentFp(view){
  const fp=view.state?.fpObservation, id=view.build?.fpIdentity;
  if(!view.paused||view.busy||view.stale||!fp?.available||!id||fp.source!=="architectural-user-fpr"||
    view.pc!==fp.pc||view.pauseId!==fp.pauseId||!["runId","elfSHA256","programSHA256"].every(k=>typeof id[k]==="string"&&id[k]===fp[k])||
    !Array.isArray(fp.registers)||fp.registers.length!==32||!fp.registers.every(v=>typeof v==="string"&&hex64.test(v))||
    !hex64.test(fp.fcsr)||!Number.isInteger(fp.frm)||fp.frm<0||fp.frm>7||!Number.isInteger(fp.fflags)||fp.fflags<0||fp.fflags>31||
    Number(BigInt(fp.fcsr)&31n)!==fp.fflags||Number((BigInt(fp.fcsr)>>5n)&7n)!==fp.frm)return null;
  return fp;
}
export function fpReading(raw,bits){
  if(!hex64.test(raw))return "Unavailable";
  if(bits===32&&!raw.startsWith("0xffffffff"))return "Not NaN-boxed; no binary32 value claimed";
  const decoded=decodeFloat(raw.slice(bits===32?-8:-16),bits),reading=decodedReading(decoded);
  return (bits===32?"S, boxed · ":"D · ")+decoded.kind+" · "+reading.exact+(reading.exact!==reading.decimal?" ≈ "+reading.decimal:"");
}
export function fpBytes(view,name,width){
  const window=boundedDataWindow(view.build,name,width), memory=view.state?.memory;
  if(!window||window.length!==width||!hex64.test(memory?.address)||!Array.isArray(memory.bytes))return null;
  const offset=Number(window.address-BigInt(memory.address));
  if(!Number.isSafeInteger(offset)||offset<0||offset+width>memory.bytes.length)return null;
  const bytes=memory.bytes.slice(offset,offset+width);
  if(!bytes.every(b=>Number.isInteger(b)&&b>=0&&b<=255))return null;
  return ["0x"+window.address.toString(16),bytes.map(b=>b.toString(16).padStart(2,"0")).join(" ")];
}
// The compact view is a projection of the same *current* identity-matched
// observation. Shorten a binary32 reading only when actual upper bits are ones.
function compactRaw(raw,bits){
  return bits===32&&raw.startsWith("0xffffffff")? "0x"+raw.slice(-8)+" (boxed S)" : raw;
}
// For an ordinary single store step, its linked instruction and post-step
// base register (stores do not write the GPR) identify a named teaching window.
// Do not attribute data to a store if the trace, linked operand, address or
// observed bytes are absent; do not calculate any bytes from register values.
export function touchedDestination(view){
  const trace=view.lastStep;
  if(!trace||trace.to!==view.pc||!hex64.test(trace.from)||!hex64.test(trace.to)||
    BigInt(trace.to)!==BigInt(trace.from)+4n)return null;
  const ins=view.build?.disassembly?.find(i=>BigInt(i.address)===BigInt(trace.from));
  const match=ins?.text?.match(/^(fsw|fsd)\s+[^,]+,\s*(-?\d+)\((\w+)\)/);
  if(!match)return null;
  const [name,width]=match[1]==="fsw"?["dst_s",4]:["dst_d",8];
  const base=view.state?.registers?.[match[3]], observed=fpBytes(view,name,width);
  if(!hex64.test(base)||!observed||BigInt(observed[0])!==BigInt.asUintN(64,BigInt(base)+BigInt(match[2])))return null;
  return name;
}
export function compactFpSummary(view,fp,transfer,bits,atResult,next,accrued){
  const pause=atResult?"Actual inspect_result":"Before "+(next?.text?.split(/\s+/)[0]??("PC "+fp.pc))+" · current (may be incoming)";
  const current=pause+" · fflags "+fp.fflags+" ("+accrued+")";
  if(transfer){
    const touched=touchedDestination(view);
    const bytes=(name,width)=>{
      const value=fpBytes(view,name,width);
      return name+(touched===name?" (stored)":"")+": "+(value?value[1]:"Unavailable");
    };
    return {current,
      inputs:"ft0 "+compactRaw(fp.registers[0],32)+"\nft1 "+fp.registers[1],
      last:bytes("dst_s",4),destination:bytes("dst_d",8)};
  }
  return {current,
    last:"RNE ft2 "+compactRaw(fp.registers[2],bits),
    destination:"RUP ft3 "+compactRaw(fp.registers[3],bits)};
}
export function fpReferenceMarkup(lesson){
  return `<section id="number-observation" class="number-observation fp-observation" aria-labelledby="fp-heading"><h2 id="fp-heading">Actual floating-point observations</h2><p id="fp-status" role="status">Run to result or Start debugging to observe the current program.</p>
  <p id="fp-result" hidden></p>
  <details id="fp-details" hidden><summary>Raw FPR and decoded readings, CSR${lesson.fpReference==="transfer"?", memory":""}</summary>
  <p>Direct architectural floating-register readings, not values inferred from integer moves. Decodes interpret the named teaching registers as S or D for this activity; arbitrary edited instructions may use other formats. Incoming registers before their writes are not results. RNE/RUP name the teaching register slots, not proof of any rounding instruction in edited source.</p>
  <table><thead><tr><th scope="col">FPR</th><th scope="col">Actual raw and decoded</th></tr></thead><tbody id="fp-registers"></tbody></table>
  <p id="fp-flags"></p><p>frm is the current dynamic rounding mode in fcsr, not the explicit rounding operand of an individual instruction.</p>
  ${lesson.fpReference==="transfer"?'<table><thead><tr><th scope="col">Linked byte window</th><th scope="col">Actual address and little-endian bytes</th></tr></thead><tbody id="fp-memory"></tbody></table><p>Four-byte S and eight-byte D windows use current linked labels and observed memory only. Guard words are ordinary adjacent data.</p>':""}
  <h3>Actual integer cross-checks</h3><p>Integer registers are separate observations, not the source of the FPR display.</p><table><thead><tr><th scope="col">GPR</th><th scope="col">Raw RV64</th></tr></thead><tbody id="fp-integers"></tbody></table></details></section>`;
}
export function mountFpReference(root,lesson){
  const $=id=>root.querySelector("#"+id);
  const put=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
  return view=>{
    const fp=currentFp(view);
    $("fp-details").hidden=!fp;$("fp-result").hidden=!fp;
    if(!fp){
      put("fp-status",view.stale?"Source changed; rebuild for current observations.":view.badge==="Stopped"?"Stopped; live readings cleared.":view.paused?"Direct floating-point state is unavailable at this pause.":"Run to result or Start debugging to observe the current program.");
      put("fp-result","");put("fp-flags","");
      for(const id of ["fp-registers","fp-memory","fp-integers"])$(id)?.replaceChildren();
      renderLiveStepSummary();return;
    }
    const transfer=lesson.fpReference==="transfer", bits=view.activity==="double"?64:32;
    const names=transfer?[["ft0",0,32],["ft1",1,64]]:[["ft0",0,bits],["ft1",1,bits],["ft2",2,bits],["ft3",3,bits]];
    $("fp-registers").replaceChildren(...names.map(([name,i,width])=>row([name,fp.registers[i]+" · "+fpReading(fp.registers[i],width)])));
    const accrued=flags.filter((_,i)=>fp.fflags&(1<<i)).join(" | ")||"none";
    put("fp-flags","fcsr "+fp.fcsr+" · frm "+fp.frm+" · fflags "+fp.fflags+" ("+accrued+")");
    $("fp-integers").replaceChildren(...lesson.observe.map(name=>row([name,view.state.registers?.[name]??"Unavailable"])));
    if(transfer)$("fp-memory").replaceChildren(...regions.map(([name,width])=>{
      const value=fpBytes(view,name,width);
      return row([name+" ("+width+" B)",value?value.join(" · "):"Unavailable in current linked window"]);
    }));
    const checkpoint=view.build.symbols?.find(s=>s.name==="inspect_result");
    const atResult=checkpoint&&BigInt(checkpoint.address)===BigInt(fp.pc);
    const next=view.build.disassembly?.find(i=>BigInt(i.address)===BigInt(fp.pc));
    const resultNames=transfer?names:names.slice(2);
    const summary=resultNames.map(([name,i])=>name+" "+fp.registers[i]).join(" · ");
    put("fp-status",atResult?"At actual inspect_result; Continue to finish.":"At a current architectural pause; registers may still be incoming.");
    put("fp-result",summary+" · fflags "+fp.fflags);
    renderLiveStepSummary(compactFpSummary(view,fp,transfer,bits,atResult,next,accrued));
  };
}
