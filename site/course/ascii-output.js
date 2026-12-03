// Copyright © 2026 Christopher Snow
// Scoped 11.9 observation of the actual current linked 32-byte output buffer.
import {renderLiveStepSummary} from "./live-step-summary.js";
const capacity=32,name="output",checkpoint="inspect_result";
const scoped=lesson=>lesson.id==="ascii-uppercase"&&lesson.asciiReference===true&&lesson.kind==="program"&&lesson.language==="asm";
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const same=(a,b)=>{try{return a!=null&&b!=null&&BigInt(a)===BigInt(b);}catch{return false;}};
const signedSame=(a,b)=>{try{return same(BigInt.asIntN(64,BigInt(a)),b);}catch{return false;}};
const bytesHex=bytes=>bytes.map(b=>b.toString(16).padStart(2,"0")).join(" ");
export function linkedAsciiOutput(lesson,elf,segments){
 if(!scoped(lesson))return null;
 // A size-zero assembly symbol is not size evidence. In the complete
 // authored source output is the final 32 bytes of writable .data;
 // require that actual linked tail (or an explicit exact ELF size).
 const named=label=>[...elf.tables.values()].flat().filter(s=>s.name===label);
 const symbols=named(name),targets=named(checkpoint);
 if(symbols.length!==1||targets.length!==1)return null;
 const s=symbols[0],t=targets[0],section=elf.sections[s.section],code=elf.sections[t.section];
 const address=s.value,end=address+capacity,pc=t.value;
 if(!integer(address)||address%8!==0||!integer(end)||!integer(pc)||pc%4!==0||
   !section||![1,8].includes(section.type)||(section.flags&3)!==3||
   address<section.address||end>section.address+section.size||
   !(s.size===capacity||s.size===0&&end===section.address+section.size)||
   !segments.some(seg=>(seg.flags&2)&&address>=seg.address&&end<=seg.address+seg.memorySize)||
   !code||!(code.flags&4)||pc<code.address||pc>=code.address+code.size)return null;
 return {name,address,capacity,checkpoint,pc};
}
export function sampleAsciiOutput({lesson,binding,registers,pc,runRevision,pauseId,observe}){
 if(!scoped(lesson)||!binding||binding.name!==name||binding.capacity!==capacity||
   binding.checkpoint!==checkpoint||!same(pc,binding.pc)||!same(registers.t1,binding.address)||
   !Number.isSafeInteger(runRevision)||runRevision<1||!Number.isSafeInteger(pauseId)||pauseId<1)return null;
 let length,count;
 try{
  const raw=BigInt(registers.t2);if(raw<0n||raw>BigInt(capacity))return null;length=Number(raw);
  count=BigInt.asIntN(64,BigInt(registers.s0)).toString();
 }catch{return null;}
 // Only after the actual current linked region, pause and register agree.
 // Read its exact 32 mapped bytes; any unavailable byte suppresses sample.
 const all=observe(BigInt(binding.address),capacity);
 if(!Array.isArray(all)||all.length!==capacity||!all.every(b=>integer(b)&&b<=255))return null;
 return {runRevision,pauseId,pc:pc.toString(),address:binding.address,length,count,bytes:all.slice(0,length)};
}
export function currentAsciiOutput(view){
 const actual=view.state?.asciiOutput,binding=view.build?.asciiOutputBinding,registers=view.state?.registers;
 if(!actual||!binding||!registers||view.stale||!view.paused||view.busy||view.source!==view.buildSource||
   actual.runRevision!==view.runRevision||actual.pauseId!==view.pauseId||
   binding.name!==name||binding.capacity!==capacity||binding.checkpoint!==checkpoint||
   !same(actual.pc,view.pc)||!same(view.pc,binding.pc)||!same(actual.address,binding.address)||
   !same(registers.t1,binding.address)||!same(registers.t2,actual.length)||
   !integer(actual.length)||actual.length>capacity||!signedSame(registers.s0,actual.count)||
   actual.bytes?.length!==actual.length||!actual.bytes.every(b=>integer(b)&&b<=255))return null;
 return actual;
}
export function asciiOutputMarkup(){
 return '<section id="number-observation" class="number-observation" aria-labelledby="number-observation-heading"><h2 id="number-observation-heading">Actual output utility observations</h2><p id="ascii-output-status" role="status">Run to result to observe the actual current output bytes and registers.</p><div id="ascii-output-detail" hidden><p>Linked output <code id="ascii-output-address"></code> · actual t2 (shown bytes) <strong id="ascii-output-length"></strong></p><p>Raw output memory (hex): <code id="ascii-output-bytes"></code></p><p>Actual s0: <strong id="ascii-output-count"></strong> · actual a0: <strong id="ascii-output-a0"></strong></p><p id="ascii-terminal-note"></p><pre id="ascii-terminal-text" aria-label="Actual decoded terminal text" hidden></pre></div><p>In the starter, write returns its count in a0 and the next instruction copies it to s0. Source edits can change either register; compare their literal current values and the raw bytes, not an inferred write result or successful conversion. The terminal cannot faithfully expose all raw bytes.</p></section>';
}
export function mountAsciiOutput(){
 const $=id=>document.getElementById(id);
 return view=>{
  const actual=currentAsciiOutput(view),detail=$("ascii-output-detail");
  detail.hidden=!actual;$("ascii-terminal-text").hidden=true;$("ascii-terminal-text").textContent="";
  if(!actual){
   for(const id of ["ascii-output-address","ascii-output-length","ascii-output-bytes","ascii-output-count","ascii-output-a0","ascii-terminal-note"])$(id).textContent="";
   $("ascii-output-status").textContent=view.stale?"Source changed. Run again for current observations.":view.badge==="Finished"?"Run ended; live output-buffer readings cleared.":"Run to result to observe actual current output bytes and registers.";
   renderLiveStepSummary();return;
  }
  const hex=bytesHex(actual.bytes)||"(empty)";
  let a0="Unavailable";try{if(view.state.registers.a0!=null)a0=BigInt.asIntN(64,BigInt(view.state.registers.a0)).toString();}catch{}
  $("ascii-output-status").textContent="At the actual current inspect_result checkpoint.";
  $("ascii-output-address").textContent="0x"+actual.address.toString(16);
  $("ascii-output-length").textContent=String(actual.length);
  $("ascii-output-bytes").textContent=hex;$("ascii-output-count").textContent=actual.count;$("ascii-output-a0").textContent=a0;
  const supported=actual.bytes.every(b=>b===9||b===10||b===13||b>=32&&b<=126);
  $("ascii-terminal-note").textContent=!supported?"Raw terminal stream unverified; the hex above is actual output memory.":view.output?"Actual decoded terminal text (not a raw-byte stream):":"No decoded terminal text at this pause; raw memory and current registers are shown above.";
  if(supported&&view.output){$("ascii-terminal-text").hidden=false;$("ascii-terminal-text").textContent=view.output;}
  renderLiveStepSummary({current:"Actual inspect_result",last:"Output memory (hex): "+hex,destination:"Actual s0 "+actual.count+" · a0 "+a0,interpretation:supported?"Continue to finish.":"Raw terminal/completion unverified; Stop clears result."});
 };
}
