// Copyright © 2026 Christopher Snow
import { hex, REGISTERS } from "./model.js";
import { rv64ActiveSourceLines } from "./source-target-lines.js";
import { boundedDataWindow } from "./named-data-window.js";
import { renderLiveStepSummary } from "./live-step-summary.js";

const unsigned = value => BigInt.asUintN(64, BigInt(value));
const byteText = value => value === null ? "Unknown" : value.toString(16).padStart(2, "0");
const byteVector = bytes => bytes.map(byteText).join(" ");

// Decode the linked instruction bytes, not the source mnemonic or a prediction.
// Only the RV64 eight-byte operations in the approved reference are modelled.
export function decodeLoadStore(instruction) {
  const bytes = instruction?.bytes?.trim().split(/\s+/);
  if (bytes?.length !== 4 || !bytes.every(byte => /^[0-9a-f]{2}$/i.test(byte))) return null;
  const word = bytes.reduce((n, byte, i) => n | (parseInt(byte, 16) << (8*i)), 0) >>> 0;
  const opcode = word & 127;
  if (((word >>> 12) & 7) !== 3 || ![3, 0x23].includes(opcode)) return null;
  const load = opcode === 3;
  const imm = load ? word >>> 20 : ((word >>> 25) << 5) | ((word >>> 7) & 31);
  return {operation:load ? "LD" : "SD", base:REGISTERS[(word>>>15)&31],
    register:REGISTERS[load ? (word>>>7)&31 : (word>>>20)&31],
    offset:Number(BigInt.asIntN(12,BigInt(imm)))};
}

// Source selection only locates a unique breakpoint line; semantic evidence
// always comes from the actual linked instruction and real worker snapshots.
export function loadStoreStartLine(source) {
  const candidates = rv64ActiveSourceLines(source).flatMap((line,index) =>
    /^\s*l(?:d|w|wu|h|hu|b|bu)\s+[^#]+(?:#.*)?$/i.test(line) ? [index+1] : []);
  return candidates.length === 1 ? candidates[0] : null;
}

// The worker's default memory view may fall back to a segment if lesson_data
// is absent. Never name that fallback as the lesson's linked data.
export function namedDataWindow(build,state) {
  if (!build?.hasDataSymbol || !Number.isSafeInteger(build.data) || !state?.memory) return null;
  const A = BigInt(build.data);
  if (A < 0n || unsigned(state.memory.address) !== A) return null;
  const window=boundedDataWindow(build,"lesson_data",24);
  if(!window||window.address!==A||window.length!==24)return null;
  const bytes=state.memory.bytes?.slice(0,24);
  if (!bytes || bytes.length!==24 || !bytes.every(byte=>byte===null||Number.isInteger(byte)&&byte>=0&&byte<=255)) return null;
  return {...window,bytes};
}
function access(instruction, state, memory) {
  const decoded = decodeLoadStore(instruction);
  if (!decoded || !memory || state?.registers?.[decoded.base] == null || state.registers[decoded.register] == null) return null;
  const base=unsigned(state.registers[decoded.base]), address=unsigned(base+BigInt(decoded.offset));
  const offset=address-memory.address;
  if (offset<0n || offset+8n>24n || address%8n!==0n) return null;
  return {...decoded,baseRegister:decoded.base,base,address,index:Number(offset),bytes:memory.bytes.slice(Number(offset),Number(offset)+8),
    value:unsigned(state.registers[decoded.register])};
}

export function createLoadStoreTracker(lessonId="load-store-eight-bytes") {
  let build=null, previous=null, last=null, activity=null;
  return view => {
    const valid = view.context?.id===lessonId && !view.stale && !["Stopped","Error","Finished","Earlier result","No snapshot"].includes(view.badge);
    const next=valid?view.build:null;
    if (!next || build!==next || activity!==view.activity) {
      build=next;activity=view.activity;previous=last=null;
    }
    if (!build || view.busy || !view.paused || !view.state || view.pc==null) {
      if (!view.busy) previous=last=null;
      return null;
    }
    const pc=unsigned(view.pc), instruction=build.disassembly?.find(row=>BigInt(row.address)===pc);
    const memory=namedDataWindow(build,view.state);
    const current=access(instruction,view.state,memory);
    if (previous && previous.pauseId!==view.pauseId) {
      const trace=view.lastStep;
      const op=previous.access;
      const confirmed=trace && previous.pauseId+1===view.pauseId &&
        BigInt(trace.from)===previous.pc && BigInt(trace.to)===pc && pc===previous.pc+4n;
      last=confirmed&&op&&memory&&previous.memory?.address===memory.address&&view.state.registers[op.register]!=null
        ? {...op,pc:previous.pc,after:memory.bytes.slice(op.index,op.index+8),
          afterValue:unsigned(view.state.registers[op.register]),
          changes:memory.bytes.slice(op.index,op.index+8).map((byte,index)=>
            byte!==null&&op.bytes[index]!==null&&byte!==op.bytes[index])} : null;
    }
    if (!previous || previous.pauseId!==view.pauseId || previous.state!==view.state)
      previous={pc,pauseId:view.pauseId,state:view.state,access:current,memory};
    return {pc,instruction,memory,current,last,registers:view.state.registers};
  };
}

export function loadStoreMarkup() {
  return `<section id="number-observation" class="number-observation ldst-observation" aria-labelledby="number-observation-heading">
    <h2 id="number-observation-heading">Actual memory and register observations</h2>
    <p id="ldst-status" role="status">Start debugging to observe the current program.</p>
    <div id="ldst-detail" hidden>
      <p id="ldst-address"></p><p id="ldst-calc"></p><p id="ldst-direction"></p>
      <p id="ldst-register"></p>
      <details open><summary>Actual bytes in increasing address order</summary>
        <p>This is a 24-byte linked window bounded by the current ELF object or next label/section; an untyped label does not declare object size. Outlined bytes are the addressed span; Δ marks a changed byte between two real consecutive pauses. An unchanged byte can still have been written.</p>
        <div id="ldst-bytes" class="ldst-bytes" aria-label="Observed memory bytes"></div>
      </details>
      <details id="ldst-last" hidden><summary>Previous and current actual readings</summary>
        <p id="ldst-last-operation"></p><p id="ldst-before"></p><p id="ldst-after"></p>
      </details>
    </div>
  </section>`;
}

export function mountLoadStore(root, lesson) {
  const track=createLoadStoreTracker(lesson.id), $=id=>root.querySelector("#"+id);
  const set=(id,text)=>{const node=$(id);if(node.textContent!==text)node.textContent=text;};
  const clear=()=>{ $("ldst-detail").hidden=true; $("ldst-last").hidden=true; $("ldst-bytes").replaceChildren();
    for(const id of ["ldst-address","ldst-calc","ldst-direction","ldst-register","ldst-last-operation","ldst-before","ldst-after"]) set(id,"");
    renderLiveStepSummary(); };
  return view=>{
    root.hidden=view.context.id!==lesson.id;
    const target=loadStoreStartLine(view.source??"");
    const linked=!view.stale&&view.build?.disassembly?.find(row=>target!=null&&row.sourceLine-view.build.lineOffset===target);
    const status=document.getElementById("chapter-breakpoint-status");
    if(status) status.textContent=linked?"Linked source line "+target+" at "+hex(linked.address)+".":target===null?"Load absent or ambiguous; use actual Debugger selection.":"Build to resolve the load.";
    const data=track(view);
    if(!data){clear();set("ldst-status",view.stale?"Source changed. Start debugging again for current observations.":"Start debugging to observe the current program.");return;}
    const {pc,instruction,memory,current,last,registers}=data;
    const currentText="Current PC "+hex(pc)+" · "+(instruction?.text??"Instruction unavailable");
    const actualRegisters=[...new Set(["t0","t1",...(current?[current.baseRegister,current.register]:last?[last.baseRegister,last.register]:[])])].filter(name=>registers[name]!=null).map(name=>name+" = "+hex(registers[name])).join(" · ");
    const detail=Boolean(memory && (current||last));
    set("ldst-status",detail?"Paused at "+hex(pc)+". Readings are from the current worker snapshot.":memory?
      "This is not a supported eight-byte reference step. The actual generic debugger remains available.":
      "The current linked lesson_data symbol or its observed range is unavailable. Use the actual generic debugger.");
    if(!detail){
      clear();renderLiveStepSummary({current:currentText,inputs:"Actual "+actualRegisters,interpretation:$("ldst-status").textContent});return;
    }
    $("ldst-detail").hidden=false;
    const op=current??last, direction=op.operation==="LD"?"Memory → register "+op.register:op.register+" → memory";
    set("ldst-address","Actual linked lesson_data: "+hex(memory.address));
    set("ldst-calc",(current?"Current":"Executed")+" address calculation (derived from captured operands): "+hex(op.base)+" + ("+op.offset+") = "+hex(op.address));
    set("ldst-direction",op.operation+" · "+direction+" · eight addressed bytes");
    set("ldst-register","Actual "+actualRegisters);
    const cells=memory.bytes.map((byte,index)=>{
      const cell=document.createElement("div");cell.setAttribute("role","listitem");
      const address=hex(memory.address+BigInt(index));
      const addressed=index>=op.index&&index<op.index+8;
      const changed=last?.operation==="SD"&&index>=last.index&&index<last.index+8&&last.changes[index-last.index];
      cell.className="ldst-byte";cell.dataset.address=address;cell.dataset.addressed=String(addressed);cell.dataset.changed=String(Boolean(changed));
      cell.setAttribute("aria-label",address+" · "+byteText(byte)+(addressed?" · addressed":"")+(changed?" · changed":""));
      cell.title=address;
      const addr=document.createElement("code");addr.className="ldst-byte-address";addr.textContent="+"+(index%8);
      const value=document.createElement("code");value.className="ldst-byte-value";value.textContent=byte===null?"?":byteText(byte);
      if(changed){const delta=document.createElement("span");delta.className="ldst-byte-delta";delta.textContent="Δ";delta.setAttribute("aria-hidden","true");addr.append(delta);}
      cell.append(addr,value);
      return cell;
    });
    $("ldst-bytes").replaceChildren(...Array.from({length:3},(_,row)=>{
      const group=document.createElement("div");group.className="ldst-byte-row";
      const heading=document.createElement("code");heading.textContent=hex(memory.address+BigInt(row*8));
      const strip=document.createElement("div");strip.className="ldst-byte-strip";strip.setAttribute("role","list");strip.append(...cells.slice(row*8,row*8+8));
      group.append(heading,strip);return group;
    }));
    $("ldst-last").hidden=!last;
    if(last){
      set("ldst-last-operation","Actual "+last.operation+" at "+hex(last.pc)+" · "+hex(last.address));
      set("ldst-before","Before: "+byteVector(last.bytes)+" · "+last.register+" = "+hex(last.value));
      set("ldst-after","After: "+byteVector(last.after)+" · "+last.register+" = "+hex(last.afterValue));
    }else for(const id of ["ldst-last-operation","ldst-before","ldst-after"])set(id,"");
    renderLiveStepSummary({current:currentText,inputs:current?
      current.operation+" address "+hex(current.address)+" · "+current.baseRegister+" signed offset "+current.offset+" · actual bytes "+byteVector(current.bytes)+(current.operation==="SD"?" · actual "+current.register+" = "+hex(current.value):""):"Actual "+actualRegisters,
      last:last?"Last actual step: "+last.operation+" · "+hex(last.address):null,
      destination:last?(last.operation==="LD"?"Actual "+last.register+" = "+hex(last.afterValue):
        "Actual stored bytes: "+byteVector(last.after)+(last.bytes.includes(null)||last.after.includes(null)?" · comparison incomplete":last.changes.some(Boolean)?"":" · no observed byte changed")):null,
      interpretation:current?"Derived address calculation; byte values are actual observations.":null});
  };
}
