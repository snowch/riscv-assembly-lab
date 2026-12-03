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
// Activity-local labels are teaching slots, not reconstructed execution.
// Each row reads the current direct identity-bound snapshot.
const FT32=[["ft0",0,32],["ft1",1,32],["ft2",2,32],["ft3",3,32],["ft4",4,32]];
const FT64=FT32.map(([n,i])=>[n,i,64]);
const ABI=[["fa0",10,64],["fa1",11,64],["fs0",8,64],["fs1",9,64]];
function activityRegisters(mode,activity){
  if(mode==="transfer")return [FT32[0],FT64[1]];
  if(mode==="abi")return ABI;
  if(mode==="calibration")return FT64.slice(0,4);
  if(activity==="conversion")return FT64.slice(0,1);
  if(activity==="divisionD")return FT64.slice(0,3);
  if(activity==="divisionS")return FT32.slice(0,3);
  if(["compare","sticky"].includes(activity))return FT64;
  if(activity==="fused")return FT32;
  return (activity==="double"?FT64:FT32).slice(0,4);
}
function activityGprs(lesson,activity){
  if(lesson.fpReference!=="rounding")return lesson.observe;
  return ({"divisionS":["s0","s1"],"divisionD":["s0","s1"],"fused":["s0","s1","s2","s3"],
    "conversion":["s0","s1","s2","s3"],"compare":["s0","s1","s2","s3","s4","s5","s6","s7","s8"],"sticky":["s0","s1","s2"]})[activity]??["s0","s1","s2","s3","s4","s5","s6"];
}
const gpr=(view,name)=>hex64.test(view.state?.registers?.[name])?view.state.registers[name]:null;
const signedGpr=(view,name)=>gpr(view,name)?BigInt.asIntN(64,BigInt(gpr(view,name))).toString():"Unavailable";
const regText=(view,name)=>name+" "+signedGpr(view,name);
const fpText=(fp,name,i,width)=>name+" "+compactRaw(fp.registers[i],width);
const byteText=bytes=>bytes.map(b=>Number.isInteger(b)&&b>=0&&b<=255?b.toString(16).padStart(2,"0"):"?").join(" ");
function stackWindow(view){
  const sp=gpr(view,"sp"),stack=view.state?.stack,entry=view.state?.initial?.sp;
  if(!sp||!hex64.test(entry)||sp!==stack?.address||BigInt(sp)>=BigInt(entry)||
    !Array.isArray(stack.bytes)||stack.bytes.length<16)return null;
  const bytes=stack.bytes.slice(8,16);
  return bytes.every(b=>Number.isInteger(b)&&b>=0&&b<=255)?["0x"+(BigInt(sp)+8n).toString(16),byteText(bytes)]:null;
}
// Current captured bytes at the unique linked label, within the file-backed
// data segment; this observed window is not a declared ELF object extent.
function projectParams(view){
  const labels=view.build?.project?.dataSymbols?.filter(s=>s.name==="params"), memory=view.state?.memory;
  if(labels?.length!==1||!Number.isSafeInteger(labels[0].address)||!hex64.test(memory?.address)||!Array.isArray(memory.bytes))return null;
  const address=labels[0].address,width=24;
  if(!view.build.segments?.some(s=>(s.flags&2)&&Number.isSafeInteger(s.address)&&Number.isSafeInteger(s.fileSize)&&address>=s.address&&address+width<=s.address+s.fileSize))return null;
  const offset=Number(BigInt(address)-BigInt(memory.address));
  if(!Number.isSafeInteger(offset)||offset<0||offset+width>memory.bytes.length)return null;
  const bytes=memory.bytes.slice(offset,offset+width);
  if(!bytes.every(b=>Number.isInteger(b)&&b>=0&&b<=255))return null;
  return ["m","x","b"].map((name,i)=>[name+" @ 0x"+(address+8*i).toString(16),byteText(bytes.slice(i*8,i*8+8))]);
}
// Read only the actual current build's RISC-V ELF64 little-endian
// header. e_flags encodes the floating ABI; it does not prove every ABI rule.
export function fpElfFlags(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<64||
    ![0x7f,0x45,0x4c,0x46,2,1].every((b,i)=>bytes[i]===b))return null;
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint16(18,true)!==243)return null;
  const flags=v.getUint32(48,true);
  return "0x"+flags.toString(16)+" ("+["soft-float","single-float","double-float","quad-float"][(flags&6)>>1]+" ABI)";
}
function abiBuildFlags(view){
  const objects=view.build?.project?.artifactObjects;
  const entries=Array.isArray(objects)?objects.map(o=>o.name+" e_flags "+(fpElfFlags(o.bytes)??"Unavailable")):[];
  return [...entries,"Linked ELF e_flags "+(fpElfFlags(view.build?.elf)??"Unavailable")].join(" · ");
}
function fpStatus(view,fp,atResult,next,accrued){
  return (atResult?"Actual inspect_result":"Before "+(next?.text?.split(/\s+/)[0]??("PC "+fp.pc))+" · current (may be incoming)")+" · fflags "+fp.fflags+" ("+accrued+")";
}
export function activityFpSummary(view,fp,mode,atResult,next,accrued){
  const activity=view.activity??"explore",current=fpStatus(view,fp,atResult,next,accrued);
  if(mode==="transfer")return compactFpSummary(view,fp,true,32,atResult,next,accrued);
  if(mode==="rounding"&&["explore","double"].includes(activity)){
    const bits=activity==="double"?64:32;
    return {current,last:fpText(fp,"RNE slot ft2",2,bits),destination:fpText(fp,"RUP slot ft3",3,bits)};
  }
  if(mode==="rounding"&&activity==="negative")return {current,last:fpText(fp,"RDN slot ft2",2,32),destination:fpText(fp,"RUP slot ft3",3,32)};
  if(mode==="rounding"&&["divisionS","divisionD"].includes(activity))return {current,destination:fpText(fp,"Quotient slot ft2",2,activity==="divisionD"?64:32)};
  if(mode==="rounding"&&activity==="fused")return {current,last:fpText(fp,"Separate slot ft3",3,32)+" · flags "+regText(view,"s0"),destination:fpText(fp,"Fused slot ft4",4,32)+" · flags "+regText(view,"s1")};
  if(mode==="rounding"&&activity==="conversion")return {current,last:"RNE slot "+regText(view,"s1")+" · flags "+signedGpr(view,"s0"),destination:"RMM slot "+regText(view,"s3")+" · flags "+signedGpr(view,"s2")};
  if(mode==="rounding"&&activity==="compare")return {current,inputs:"±0 FEQ "+signedGpr(view,"s0")+" · flags "+signedGpr(view,"s1")+"\nNaN FEQ "+signedGpr(view,"s2")+" · flags "+signedGpr(view,"s3"),last:"NaN FLT "+signedGpr(view,"s4")+" · flags "+signedGpr(view,"s5"),destination:"Class s6/s7/s8: "+["s6","s7","s8"].map(n=>signedGpr(view,n)).join("/")};
  if(mode==="rounding"&&activity==="sticky")return {current,last:"Saved flags s0/s1/s2",destination:["s0","s1","s2"].map(n=>signedGpr(view,n)).join(" → ")};
  if(mode==="abi"){
    const sp=gpr(view,"sp"),entry=view.state?.initial?.sp,balanced=sp&&hex64.test(entry)&&sp===entry;
    const relation=sp?(balanced?"sp matches entry":"sp differs from entry")+(BigInt(sp)%16n===0n?" · aligned":" · not aligned"):"sp Unavailable";
    const trace=view.lastStep,slot=stackWindow(view);
    const saved=trace?.to===view.pc&&hex64.test(trace.from)&&hex64.test(trace.to)&&BigInt(trace.to)===BigInt(trace.from)+4n&&
      /^fsd\s+fs0,\s*8\(sp\)/.test(view.build?.disassembly?.find(i=>BigInt(i.address)===BigInt(trace.from))?.text??"")&&slot;
    return {current,inputs:fpText(fp,"fa0",10,64),last:fpText(fp,"fs0",8,64),
      destination:relation+(saved?"\nStored sp+8: "+slot[1]:"")};
  }
  if(mode==="calibration")return {current,last:fpText(fp,"ft3",3,64),destination:"Saved flags "+regText(view,"t1")};
  return {current,destination:"Current detailed readings"};
}
export function fpReferenceMarkup(lesson){
  return `<section id="number-observation" class="number-observation fp-observation" aria-labelledby="fp-heading"><h2 id="fp-heading">Actual floating-point observations</h2><p id="fp-status" role="status">Run to result or Start debugging to observe the current program.</p>
  <p id="fp-result" hidden></p>
  <details id="fp-details" hidden><summary>Raw FPR and decoded readings, CSR${["transfer","abi","calibration"].includes(lesson.fpReference)?", memory":""}</summary>
  <p>Direct architectural floating-register readings, not values inferred from integer moves. Decodes interpret the named teaching registers as S or D for this activity; arbitrary edited instructions may use other formats. Incoming registers before their writes are not results. Activity labels name teaching slots, not proof of any instruction in edited source.</p>
  <table><thead><tr><th scope="col">FPR</th><th scope="col">Actual raw and decoded</th></tr></thead><tbody id="fp-registers"></tbody></table>
  <p id="fp-flags"></p><p>frm is the current dynamic rounding mode in fcsr, not the explicit rounding operand of an individual instruction.</p>
  ${["transfer","abi","calibration"].includes(lesson.fpReference)?'<table><thead><tr><th scope="col">Observed byte window</th><th scope="col">Actual address and little-endian bytes</th></tr></thead><tbody id="fp-memory"></tbody></table><p>Current captured bytes only, never reconstructed from register bits.</p>':""}
  ${lesson.fpReference==="abi"?'<p id="fp-abi-state"></p><p id="fp-abi-build"></p><p>ELF floating ABI flags are actual linked/object header readings, not proof of all ABI behavior.</p>':""}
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
      put("fp-result","");put("fp-flags","");if($("fp-abi-state")){put("fp-abi-state","");put("fp-abi-build","");}
      for(const id of ["fp-registers","fp-memory","fp-integers"])$(id)?.replaceChildren();
      renderLiveStepSummary();return;
    }
    const mode=lesson.fpReference, transfer=mode==="transfer",activity=view.activity??"explore";
    const names=activityRegisters(mode,activity);
    $("fp-registers").replaceChildren(...names.map(([name,i,width])=>row([name,fp.registers[i]+" · "+fpReading(fp.registers[i],width)])));
    const accrued=flags.filter((_,i)=>fp.fflags&(1<<i)).join(" | ")||"none";
    put("fp-flags","fcsr "+fp.fcsr+" · frm "+fp.frm+" · fflags "+fp.fflags+" ("+accrued+")");
    $("fp-integers").replaceChildren(...activityGprs(lesson,activity).map(name=>row([name,view.state.registers?.[name]??"Unavailable"])));
    if(transfer)$("fp-memory").replaceChildren(...regions.map(([name,width])=>{
      const value=fpBytes(view,name,width);
      return row([name+" ("+width+" B)",value?value.join(" · "):"Unavailable in current linked window"]);
    }));
    if(mode==="abi"){
      const slot=stackWindow(view);
      $("fp-memory").replaceChildren(row(["Current sp+8 (8 B)",slot?slot.join(" · "):"Unavailable in current frame"]));
      put("fp-abi-build",abiBuildFlags(view));
      put("fp-abi-state","Current PC "+fp.pc+" · ra "+(gpr(view,"ra")??"Unavailable")+" · entry sp "+(view.state.initial?.sp??"Unavailable")+" · current sp "+(gpr(view,"sp")??"Unavailable"));
    }
    if(mode==="calibration")$("fp-memory").replaceChildren(...(projectParams(view)??[["params","Unavailable in current linked observed window"]]).map(r=>row(r)));
    const checkpoint=view.build.symbols?.find(s=>s.name==="inspect_result");
    const atResult=checkpoint&&BigInt(checkpoint.address)===BigInt(fp.pc);
    const next=view.build.disassembly?.find(i=>BigInt(i.address)===BigInt(fp.pc));
    const resultNames=transfer?names:mode==="abi"?names.filter(([name])=>name==="fa0"||name==="fs0"):mode==="calibration"?names.slice(3):["fused","sticky"].includes(activity)?names.slice(3):names.slice(2);
    const summary=resultNames.map(([name,i])=>name+" "+fp.registers[i]).join(" · ")||
      activityGprs(lesson,activity).map(name=>name+" "+(gpr(view,name)??"Unavailable")).join(" · ");
    put("fp-status",atResult?"At actual inspect_result; Continue to finish.":"At a current architectural pause; registers may still be incoming.");
    put("fp-result",summary+" · fflags "+fp.fflags);
    renderLiveStepSummary(activityFpSummary(view,fp,mode,atResult,next,accrued));
  };
}
