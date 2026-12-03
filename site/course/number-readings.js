// Copyright © 2026 Christopher Snow
// Scratch arithmetic is independent of the actual machine observation.
import { linkedInstruction } from "./debugging.js";
export const bits8 = value => Array.from({length:8}, (_, index) => (value >>> (7-index)) & 1);
export function byteReading(value) {
  if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError("Expected eight bits");
  const bits = bits8(value);
  return {
    bits,
    binary: bits.join(""),
    hex: value.toString(16).padStart(2,"0").toUpperCase(),
    unsigned: value,
    signed: value < 128 ? value : value - 256,
    weights: bits.map((bit,i) => bit ? 2 ** (7-i) : 0),
    signedWeights: bits.map((bit,i) => bit ? (i === 0 ? -128 : 2 ** (7-i)) : 0),
  };
}
export function negationStage(input, stage) {
  byteReading(input);
  if (![0,1,2].includes(stage)) throw new RangeError("Expected stage 0–2");
  const complemented = input ^ 255;
  const value = [input, complemented, (complemented + 1) & 255][stage];
  let carry = 1;
  const addition = [];
  for (let bit=0; bit<8; bit++) {
    const before = (complemented >>> bit) & 1;
    const sum = before + carry;
    addition.push({bit,before,carryIn:carry,result:sum & 1,carryOut:sum >>> 1});
    carry = sum >>> 1;
  }
  return {...byteReading(value), changed: stage === 0 ? [] :
    bits8(stage === 1 ? input ^ value : complemented ^ value),
    addition, discardedCarry:carry};
}
export function registerReading(value) {
  const bits = BigInt.asUintN(64,BigInt(value));
  return {
    hex: "0x" + bits.toString(16).padStart(16,"0"),
    unsigned: bits.toString(),
    signed: BigInt.asIntN(64,bits).toString(),
    low: byteReading(Number(bits & 255n)),
  };
}
export function hexConstructionFeedback(value, target=0x93) {
  const got=byteReading(value), expected=byteReading(target);
  const errors=[];
  if (got.hex[0] !== expected.hex[0]) errors.push("Left group: "+got.binary.slice(0,4)+"; use "+expected.binary.slice(0,4)+" for "+expected.hex[0]+".");
  if (got.hex[1] !== expected.hex[1]) errors.push("Right group: "+got.binary.slice(4)+"; use "+expected.binary.slice(4)+" for "+expected.hex[1]+".");
  return errors.join(" ") || "Correct: both four-bit groups match 0x"+expected.hex+".";
}
export function readPatternFeedback(hex, decimal) {
  const errors=[];
  const digits=hex.trim().replace(/^0x/i,"").toUpperCase();
  if (!/^[0-9A-F]{2}$/.test(digits)) errors.push("Use two hexadecimal digits for the two four-bit groups.");
  else {
    if(digits[0]!=="6") errors.push("The left group 0110 is 6 (4 + 2).");
    if(digits[1]!=="5") errors.push("The right group 0101 is 5 (4 + 1).");
  }
  if (!/^\d+$/.test(decimal.trim()) || BigInt(decimal.trim()) !== 101n)
    errors.push("Add the set weights: 64 + 32 + 4 + 1 = 101.");
  return errors.join(" ") || "Correct: 01100101 = 0x65 = 101.";
}
export function mountNumberScratch(root, mode, practice = null) {
  if (!root || !mode) return;
  const $ = id => root.querySelector("#"+id) ?? practice?.querySelector("#"+id);
  const signed=mode==="signed";
  const initial=signed?5:42;
  let input=initial, stage=0;
  const buttons=[...root.querySelectorAll("[data-scratch-bit]")];
  const set=(id,text)=>{const field=$(id); if(field && field.textContent!==text)field.textContent=text;};
  function render() {
    const reading=signed?negationStage(input,stage):byteReading(input);
    for(const [index,button] of buttons.entries()){
      const bit=7-index, b=reading.bits[index];
      button.textContent=String(b);
      button.setAttribute("aria-pressed",String(Boolean(b)));
      button.setAttribute("aria-label",`Bit ${bit}, weight ${2**bit}, value ${b}`);
      button.disabled=signed && stage!==0;
      button.classList.toggle("changed-bit",signed && Boolean(reading.changed[index]));
    }
    set("scratch-binary","0b"+reading.binary.slice(0,4)+" "+reading.binary.slice(4));
    set("scratch-hex","0x"+reading.hex);
    set("scratch-unsigned",String(reading.unsigned));
    set("scratch-unsigned-sum",(reading.weights.filter(Boolean).join(" + ")||"0")+" = "+reading.unsigned);
    if(signed){
      set("scratch-signed",String(reading.signed));
      set("scratch-signed-sum",(reading.signedWeights.filter(Boolean).join(" + ")||"0")+" = "+reading.signed);
      set("scratch-stage",(root.closest(".reference-composition")?"Model only · ":"")+["Starting pattern (edit the bits)","Complement: every bit flipped","Add one; keep eight bits"][stage]);
      $("scratch-prev").disabled=stage===0;
      $("scratch-next").disabled=stage===2;
      const details=$("scratch-addition");
      details.hidden=stage!==2;
      if(stage===2){
        const active=reading.addition.filter(item=>item.carryIn);
        set("scratch-carry",active.map(item=>`Bit ${item.bit}: ${item.before} + 1 → ${item.result}${item.carryOut?", carry 1":""}`).join("; ")+(reading.discardedCarry?". The ninth bit is discarded.":". No ninth bit remains."));
      }
      set("scratch-boundary",stage===2 && input===128?"0x80 maps back to 0x80. Positive 128 cannot be represented in signed eight bits.":stage===2 && input===0?"The result is zero; the ninth carry is discarded.":"");
    }
  }
  for(const button of buttons)button.addEventListener("click",()=>{
    if(stage!==0)return;
    input ^= 1 << Number(button.dataset.scratchBit);
    set("scratch-construction-feedback","");
    render();
  });
  $("scratch-reset").addEventListener("click",()=>{
    input=initial; stage=0; set("scratch-construction-feedback",""); render();
  });
  $("scratch-prev")?.addEventListener("click",()=>{stage=Math.max(0,stage-1);render();});
  $("scratch-next")?.addEventListener("click",()=>{stage=Math.min(2,stage+1);render();});
  $("scratch-check-construction")?.addEventListener("click",()=>set("scratch-construction-feedback",hexConstructionFeedback(input)));
  $("scratch-check-reading")?.addEventListener("click",()=>set("scratch-reading-feedback",readPatternFeedback($("scratch-answer-hex").value,$("scratch-answer-decimal").value)));
  render();
}
// Track only real paused snapshots of this build. The trace must join the
// previous and current PCs; repeated UI notifications do not invent changes.
const stepReadings = new WeakMap();
function renderSignedStep(root, view, lesson, live) {
  const summary = root.querySelector("#number-step-summary");
  if (!summary) return;
  let prior = stepReadings.get(root);
  if (view.stale || !view.build || prior?.build !== view.build || ["Stopped", "Error", "Finished"].includes(view.badge)) {
    prior = null;
    stepReadings.delete(root);
  }
  if (!live) { summary.hidden = true; summary.textContent = ""; return; }
  if (prior?.pauseId !== view.pauseId || !prior) {
    const registers = Object.fromEntries(lesson.observe.map(reg => [reg, view.state.registers[reg]]));
    const trace = view.lastStep;
    const joined = prior?.pc != null && trace && BigInt(trace.from) === BigInt(prior.pc) && BigInt(trace.to) === BigInt(view.pc);
    const changed = joined ? lesson.observe.filter(reg => BigInt(registers[reg]) !== BigInt(prior.registers[reg])) : [];
    const pair = reg => { const r = registerReading(registers[reg]); return `${reg}: signed ${r.signed} · ${r.hex}`; };
    const text = joined ? changed.length ? "Changed: " + changed.map(pair).join("; ") : "No displayed register changed in this step." : "Actual pause: " + lesson.observe.map(pair).join("; ");
    prior = { build: view.build, pauseId: view.pauseId, pc: view.pc, registers, text, changed };
    stepReadings.set(root, prior);
  }
  summary.textContent = prior.text;
  summary.hidden = false;
}

export function renderNumberObservation(root, view, lesson) {
  if(!root)return;
  root.hidden=view.context.id!==lesson.id;
  if(root.hidden){stepReadings.delete(root);return;}
  const live=view.paused && !view.stale && view.build && view.state && view.pc!=null;
  renderSignedStep(root,view,lesson,live);
  const checkpoint=linkedInstruction(view.stale?null:view.build,"inspect_result");
  const field=root.querySelector("#number-observation-status");
  const atResult=live && checkpoint && BigInt(view.pc)===BigInt(checkpoint.address);
  const status=view.stale?"Source changed. Build and observe the current source again.":
    live?`Actual paused PC ${view.pc}${atResult?" · at inspect_result":""}.`:
    view.badge==="Finished"?"Program finished. The live readings are cleared; they are not exit register values.":
    view.badge==="Error"?"No actual result observed. Check the run status and diagnostics.":
    view.badge==="Stopped"?"Stopped. Run or step again to observe new register values.":
    lesson.referenceShell==="result"?"Choose Run to result to observe this source at inspect_result.":"Start stepping or debug at inspect_result to see genuine register values.";
  if(field.textContent!==status)field.textContent=status;
  for(const row of root.querySelectorAll("[data-number-register]")){
    const reading=live?registerReading(view.state.registers[row.dataset.numberRegister]):null;
    for(const key of ["hex","unsigned","signed"]){
      const element=row.querySelector('[data-read="'+key+'"]');
      if(element)element.textContent=reading?.[key]??"—";
    }
    const low=row.querySelector('[data-read="low"]');
    if(low)low.textContent=reading?`0x${reading.low.hex} · ${reading.low.binary.slice(0,4)} ${reading.low.binary.slice(4)}`:"—";
  }
  const disassembly=root.querySelector("#number-disassembly");
  if(disassembly){
    const instructions=view.stale?null:view.build?.disassembly;
    disassembly.textContent=instructions?instructions.filter(i=>/\bxori\b/i.test(i.text)).map(i=>i.text).join("\n")||"No XORI instruction in this build.":"Build to inspect the linked instructions.";
  }
  const address=document.getElementById("chapter-breakpoint-status");
  if(address)address.textContent=view.stale?"Source changed. Build to resolve inspect_result again.":
    checkpoint?`Linked to 0x${BigInt(checkpoint.address).toString(16).padStart(16,"0")}.`:
    view.build?"The current build has no linked inspect_result instruction. Check the label.":"Build to resolve inspect_result.";
}
