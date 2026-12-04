// Copyright © 2026 Christopher Snow
// Presentation of bounded current typed Chapter XIV observations. No runtime
// reads or synthesized result. The park phase keeps the actual result snapshot
// visibly distinguished from the final actual UART drain.
import {projectReferenceMarkup} from "./project-reference.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
import {escape} from "./html.js";
const hx=v=>v==null?"unavailable":"0x"+BigInt.asUintN(64,BigInt(v)).toString(16).padStart(16,"0");
const signed=v=>v==null?"unavailable":BigInt.asIntN(64,BigInt(v)).toString();
const same=(a,b)=>a!=null&&b!=null&&BigInt(a)===BigInt(b);
const bytes=a=>Array.isArray(a)&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255)?a.map(v=>v.toString(16).padStart(2,"0")).join(" "):"unavailable";
const word=(a,i=0)=>Array.isArray(a)&&a.length>=i+8?a.slice(i,i+8).reduce((n,v,j)=>n|(BigInt(v)<<BigInt(j*8)),0n):null;
const uart=a=>Array.isArray(a)&&a.every(v=>v===10||v===13||v>=32&&v<=126)?a.length+" "+(a.length===1?"byte":"bytes")+" · "+JSON.stringify(String.fromCharCode(...a))+" · hex "+(a.length?bytes(a):"(none)"):"unavailable";
const named=(view,n)=>view.build?.symbols?.find(s=>s.name===n)?.address;
export function currentPortObservation(view,lesson){
 if(view.context.id!==lesson.id||lesson.typedPortReference!==true||view.stale||view.build?.project?.hartCount!==1||["Error","Stopped"].includes(view.badge))return null;
 const b=view.build?.portIdentity,a=view.state?.portObservation,park=view.parkObservation,p=park?.portObservation;
 const identity=x=>b&&x&&x.runId===b.runId&&x.elfSHA256===b.elfSHA256&&x.projectSHA256===b.projectSHA256&&x.projectOperation===b.projectOperation;
 const result=identity(a)&&a.atResult===true&&a.phase==="pause"&&same(a.pc,named(view,"inspect_result"));
 if(result&&view.paused&&!view.busy&&a.pauseId===view.pauseId&&same(a.pc,view.pc))return {result:a,phase:"pause",uartBytes:a.uartBytes};
 if(result&&identity(p)&&p.phase==="park"&&view.badge==="Finished"&&park.projectOperation===b.projectOperation&&p.checkpointPauseId===a.pauseId&&same(p.checkpointPC,a.pc)&&same(p.pc,park.arrivalPC))return {result:a,phase:"park",uartBytes:p.uartBytes,park};
 return null;
}
export function portMarkup(lesson){
 return projectReferenceMarkup(lesson,'<section id="port-current" aria-label="Actual current qualified port observations"><p id="port-result" hidden></p><p id="port-uart" hidden></p><details id="port-detail" hidden><summary>Detailed actual output, ABI and artifact observations</summary><p id="port-output"></p><p id="port-guards"></p><p id="port-entry"></p><p id="port-return"></p><p id="port-load-count"></p><details><summary>Actual in-range input load observations</summary><ol id="port-load-rows"></ol></details><p id="port-park"></p><p id="port-artifact"></p></details><p>The browser direct ELF entry and one-hart bounded park are not the external QEMU boot path or physical timing. UART 0 and newline indicate progress, never correctness.</p></section>');
}
export function mountPort(root,lesson){
 const $=id=>root.querySelector("#"+id),set=(id,t="")=>$(id).textContent=t;
 const link=document.querySelector('#chapter-live-step a[href="#number-observation"]');
 if(link){link.href="#port-detail";link.textContent="Detailed current observations";link.addEventListener("click",()=>{if(!$("port-detail").hidden)$("port-detail").open=true;});}
 return view=>{
  const current=currentPortObservation(view,lesson);
  for(const id of ["port-result","port-uart","port-detail"])$(id).hidden=!current;
  $("project-result-detail").hidden=true;$("project-artifact-result").hidden=true;
  for(const id of ["port-result","port-uart","port-output","port-guards","port-entry","port-return","port-load-count","port-park","port-artifact"])set(id);
  $("port-load-rows").replaceChildren();
  if(!current){
   set("project-observation-status",view.stale?"Files changed; earlier observations are not current.":view.badge==="Stopped"?"Stopped; observations cleared.":view.badge==="Linked"?"Actual current ELF linked; no execution observed.":view.paused?"Actual linked manual pause; result not yet observed.":"Choose a qualified current pair to Run; other editable ports are build/export-only.");
   renderLiveStepSummary();return;
  }
  const {result:a,phase,uartBytes,park}=current,values=[a.s0,a.s1,a.s2].map(signed),out=a.windows?.out;
  const words=out?.bytes?.length===24?[0,8,16].map(i=>signed(word(out.bytes,i))):null;
  const summary="Actual literal s0 "+values[0]+" · s1 "+values[1]+" · s2 "+values[2];
  const marker=(phase==="pause"?"Actual UART at result: ":"Final actual UART after park: ")+uart(uartBytes);
  set("port-result",(phase==="park"?"Observed earlier at inspect_result: ":"")+summary);
  set("port-uart",marker+" (progress marker only)");
  set("port-output",words?"Actual linked out @ "+hx(out.address)+" · +0/+8/+16 "+words.join(" · ")+" · bytes "+bytes(out.bytes):"Actual output unavailable.");
  set("port-guards","Actual fixed guard words: "+["before","after","out_before","out_after"].map(n=>n+" "+hx(word(a.windows?.[n]?.bytes))).join(" · "));
  const e=a.entry,r=a.returned,matched=e?.saved?.length===12&&r?.saved?.length===12?e.saved.every((x,i)=>same(x,r.saved[i])):null;
  set("port-entry","Actual stats entry "+hx(e?.pc)+" · a0 "+hx(e?.a0)+" · a1 "+signed(e?.a1)+" · a2 "+hx(e?.a2)+" · SP "+hx(e?.sp)+" · RA "+hx(e?.ra));
  set("port-return","Actual caller return "+hx(r?.pc)+" · SP "+hx(r?.sp)+" · RA "+hx(r?.ra)+" · SP "+(same(e?.sp,r?.sp)?"matches entry":"unavailable or differs")+" · RA "+(same(e?.ra,r?.ra)?"matches entry":"unavailable or differs")+" · s0–s11 "+(matched===null?"unavailable":matched?"all twelve match entry":"differ from entry"));
  const reads=a.reads??[],distinct=new Set(reads.map(x=>x.address)).size;
  set("port-load-count","Actual input loads "+reads.length+" · distinct addresses "+distinct+(a.count===0?" · explicit null/zero, no input load": " · the fixed reference initially loads its first element twice."));
  for(const item of reads){const li=document.createElement("li");li.textContent="PC "+hx(item.pc)+" · address "+hx(item.address)+" · actual loaded "+signed(item.value);$("port-load-rows").append(li);}
  if(park)set("port-park","Actual park "+park.arrivalPC+" · after bounded "+park.drainCycles+" cycles "+park.afterPC+" · no physical timing or OS exit claim.");
  set("port-artifact","Current ELF SHA-256 "+a.elfSHA256+" · project SHA-256 "+a.projectSHA256);
  set("project-observation-status",phase==="pause"?"Paused at actual inspect_result.":"Completed bounded actual park observation.");
  renderLiveStepSummary({current:phase==="pause"?"Actual inspect_result":"Actual park; result earlier",last:summary,destination:words?"Actual out: "+words.join(" · "):"Actual out unavailable",interpretation:(phase==="pause"?"UART at result: ":"Final UART: ")+uart(uartBytes)+(phase==="pause"?" · Continue for drain.":" · progress only.")});
 };
}
const button=(key,label)=>'<button type="button" data-chapter-draft="'+escape(key)+'">'+escape(label)+'</button>';
export function portContractMarkup(lesson){
 return '<section class="reference-introduction" aria-label="Assessment contract"><div class="reference-introduction-copy"><p>'+escape(lesson.primaryTask)+'</p><p>The own lesson.s is genuinely blank; the visible lab.ld is a separate editable linker file. Only eleven exact qualified ordinary source/linker pairs can Run in-browser. Other edits are build/export-only; no automatic reference copy.</p><details><summary>Port contract and target distinction</summary>'+lesson.before.map(t=>'<p>'+escape(t)+'</p>').join("")+'</details></div></section>';
}
export function portPracticeMarkup(lesson){
 return '<section class="next-step" id="port-activities"><div><h2>Own port and separately qualified examples</h2><p>Use your own complete source with the same routine. The reference examples are explicit separate drafts, not answers inserted into your editor. Browser Run is limited to the exact authored pairs. Export own linked ELF and source/options separately.</p><details><summary>External ordinary QEMU workflow</summary><p>With the current visible lesson.s, lab.ld and RV64IMA/Zicsr/Zifencei LP64 one-hart options, assemble and link only, download the current ELF as lab.elf, then use the same ordinary QEMU virt workflow as <a href="../boot-print/">12.1</a>:</p><pre><code>qemu-system-riscv64 -machine virt -smp 1 -m 128M -bios none -kernel lab.elf -nographic</code></pre><p>The program parks; use the normal QEMU exit control to finish. The marker is progress only. The external target differs from direct browser ELF entry. See the independently retained <a href="https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7313274707">historical native result/guard/return evidence</a>; not actual current external execution. Optional RV32 adaptation remains conceptual under that separate word-size contract.</p></details><ul>'+lesson.caseTable.map(row=>'<li><details><summary>'+escape(row.id)+' · expected '+escape(row.expected.join(", "))+'</summary><p>Input '+escape(row.input.join(", ")||"null / zero")+'</p>'+button(row.id==="starter"?"reference":"ref-"+row.id,"Open separate qualified example")+'</details></li>').join("")+'</ul></div></section>';
}
