// Copyright © 2026 Christopher Snow
// Scoped external-only lesson composition. The browser editor does not execute anything.
import {escape} from "../site/course/html.js";
const e=escape;
const table=(headers,rows)=>`<table class="external-record-table"><thead><tr>${headers.map(h=>`<th scope="col">${e(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${e(String(x))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const recordsFor=(lesson,records)=>records.filter(r=>r.label.startsWith(lesson.unit));
const hex=value=>"0x"+Number(value).toString(16).padStart(8,"0");

function recorded(lesson,rows) {
 const rendered=rows.map(r=>{
  const v=r.values,profile=r.cpu.match(/vlen=(\d+)/)?.[1]??"Zbb/scalar";
  switch(lesson.unit){
   case "9.2":return [r.label.includes("scalar")?"Scalar baseline":"Zbb starter",v[0],r.label.includes("scalar")?"—":v[1],r.label.includes("scalar")?v[1]:v[2],r.label.includes("scalar")?"—":v[3].slice(2).match(/.{4}/g).join(" ")];
   case "9.3":return [profile,v[0],v[2],v[1],v[3],"0x"+v[4].toString(16)];
   case "9.4":return [profile,v[0],v.slice(9,13).join(", "),hex(v[12]>>>0),hex(v[13])];
   case "9.5":return [profile,r.iterations.map(it=>it.join(" / ")).join("; "),v.slice(2,13).join(", "),v[0],v[1],hex(v[13])];
   case "9.6":return [profile,v.slice(1,12).join(", "),v.slice(12,23).join(", "),v[0],hex(v[23])+" / "+hex(v[24])];
  }
 });
 const starter=lesson.unit==="9.2"?rows.find(r=>r.label==="9.2 Zbb starter"):null;
 const observedBits=starter?BigInt(starter.values[4]).toString(2).padStart(64,"0"):"";
 const headings={
 "9.2":["Recorded source","CPOP / s0","CLZ / s1","CTZ / s2","ROR / s3 (hex groups)"],
 "9.3":["VLEN profile","AVL t0","vlenb t2","Returned vl t1","CSR vl t3","Raw vtype t4"],
 "9.4":["VLEN profile","vl","out (signed)","Last raw word","Guard"],
 "9.5":["VLEN profile","Each vl / offset / remaining","values (signed)","Remaining","Final offset","Guard"],
 "9.6":["VLEN profile","scalar_out (signed)","vector_out (signed)","Remaining","Both guards"]
 };
 return `<section class="external-record" aria-labelledby="external-record-heading"><h2 id="external-record-heading">Recorded external observations</h2>
 <p><strong>Previously executed, not live.</strong> Actual original-source QEMU Linux / RV64 GDB readings. Rebuild externally for your current source.</p>
 ${starter?`<p>Actual starter input t0 (hex): <code>${e(starter.values[4].slice(2).match(/.{4}/g).join(" "))}</code> · rotate input t1 = ${e(String(starter.values[5]))}</p><div class="external-bit-groups" role="img" aria-label="Recorded input bits with one-bits highlighted">${observedBits.match(/.{16}/g).map(group=>`<span>${[...group].map(bit=>bit==="1"?"<mark>1</mark>":"0").join("")}</span>`).join("")}</div>`:""}
 ${lesson.unit==="9.4"?'<p>Actual input arrays remained unchanged; signed and raw output were read from their named memory regions.</p>':""}
 ${lesson.unit==="9.5"?'<p>Actual vl, byte offset from values and remaining are recorded immediately after each ordinary store and before advancing. Strip-mining memory bounds alone do not establish vector/tail register contents.</p>':""}
 ${lesson.unit==="9.6"?'<p>Recorded results use the repaired reference, not the unmodified subtraction attempt. No measured hardware speed is implied.</p>':""}
 ${lesson.unit==="9.3"?`<ul class="external-csr-record">${rendered.map(r=>`<li><strong>VLEN ${e(r[0])}</strong> · AVL ${e(String(r[1]))}<div>vlenb ${e(String(r[2]))} · returned vl ${e(String(r[3]))} · CSR vl ${e(String(r[4]))} · vtype ${e(r[5])}</div></li>`).join("")}</ul>`:`<div class="external-table-region" role="region" aria-label="Recorded external results" tabindex="0">${table(headings[lesson.unit],rendered)}</div>`}</section>`;
}
export function vectorLengthModelMarkup(){
 return `<section id="external-vector-model" aria-labelledby="external-vector-model-heading"><h2 id="external-vector-model-heading">Conceptual element slots</h2>
 <p>Conceptual range, not physical lanes or machine state.</p>
 <div class="external-model-controls"><label>VLEN (bits)<select id="model-vlen"><option>128</option><option>256</option></select></label>
 <label>LMUL<select id="model-lmul"><option>1</option><option>2</option></select></label>
 <label>Requested AVL<select id="model-avl">${[0,1,3,11,16].map(n=>`<option${n===11?' selected':''}>${n}</option>`).join("")}</select></label></div>
 <p id="model-range" role="status"></p><div id="model-slots" role="img" aria-label="Conceptual slots"></div>
 <p>32-bit abstract slots: solid = guaranteed active, dashed = permitted additional (not an observed active lane), empty = inactive. Agnostic values are not predicted.</p></section>`;
}
function safe95Records(observations) {
 const rows=observations.safe95.records;
 const profile=r=>r.cpu.match(/vlen=(\d+)/)[1];
 const stripRows=limit=>rows.filter(limit).map(r=>[profile(r),r.label.match(/n(\d+)/)?.[1]??"11",r.iterations.map(it=>it.join(" / ")).join("; ")||"No iteration",r.values.slice(2,-1).join(", "),r.values[0],r.values[1],hex(r.values.at(-1))]);
 const stripTable=limit=>table(["VLEN","n","vl / offset / remaining","Actual values","Remaining","Final offset","Guard"],stripRows(limit));
 const tailRows=rows.filter(r=>r.label.includes("preservation")).map(r=>[r.label.match(/preservation (.+) VLEN/)[1],profile(r),r.csr.map(([vl,vtype])=>vl+" / 0x"+vtype.toString(16)).join(" → "),r.values.slice(5,-1).join(", "),hex(r.values.at(-1))]);
 return `<section id="external-safe95-record" class="external-record" aria-labelledby="safe95-heading"><h2 id="safe95-heading">Recorded activity observations</h2><p><strong>Previously executed, not live.</strong> These are actual external recordings for the named example source, not your current edits.</p>
 <div data-external-recording="explore"><p>The corrected named <code>advance</code> path advances by exactly 4 × vl bytes. Fresh cases use the explicit allocated buffers.</p>
 <div class="external-table-region" tabindex="0" role="region" aria-label="Recorded corrected strip-mining outcomes">${stripTable(r=>r.label.includes("corrected n11"))}</div>
 <details><summary>Actual fresh cases n=0,1,5,17</summary><div class="external-table-region" tabindex="0" role="region" aria-label="Recorded fresh strip-mining cases">${stripTable(r=>r.label.includes("corrected")&&!r.label.includes("n11"))}</div></details></div>
 <div data-external-recording="exercise" hidden><p>The zero stride safely repeats the beginning of the original allocated array while remaining decreases. Compare surviving negatives; repair to the ordinary full-word stride before your next comparison.</p><div class="external-table-region" tabindex="0" role="region" aria-label="Recorded zero-stride outcomes">${stripTable(r=>r.label.includes("zero-stride"))}</div></div>
 <div data-external-recording="preservation" hidden><p>Actual full initialized group contents are observed through a real store after restoring vl. This source allocates eight words for VLEN128/256 only; never select a larger profile. The four unwritten words at VLEN128 retain −99. No direct vector debugger API or agnostic-state grade.</p><div class="external-table-region" tabindex="0" role="region" aria-label="Recorded mask and tail preservation">${table(["Case","VLEN","Actual vl / vtype full → reduced → full","Actual out","Guard"],tailRows)}</div><p>Fresh A: set t1=1 and add −2. Fresh B: set t2=2 and add 5. Predict retained initialized elements before comparing the actual store.</p></div></section>`;
}
function expectedCases(lesson){
 if(lesson.unit==="9.2")return table(lesson.caseColumns,lesson.cases);
 if(lesson.unit==="9.3")return table(["VLEN (bits)","LMUL","AVL 0","AVL 1","AVL 3","AVL 16","Expected raw vtype"],[[128,"m1",0,1,3,4,"0xd0"],[128,"m2",0,1,3,8,"0xd1"],[256,"m1",0,1,3,8,"0xd0"],[256,"m2",0,1,3,16,"0xd1"]]);
 if(lesson.unit==="9.4")return table(["Input a","Input b","Expected out"],lesson.cases.map(row=>row.map(x=>x.join(", "))));
 if(lesson.unit==="9.5")return table(["n","Expected"],[[0,"No access, all input words unchanged"],[1,"First word becomes 7; rest unchanged"],[5,"First five processed"],[11,"All 11 processed"],[17,"Use explicit 17-word buffer; -1…-17 become 9…-7"]]);
 if(lesson.unit==="9.6")return table(["n","Inputs and expected repaired outputs (both buffers)"],[[0,"Original arrays; all 11 words zero"],[1,"Original arrays; first word 12, remaining 10 zero"],[5,"Original arrays; first 5 words 12, remaining 6 zero"],[11,"Original arrays; all 11 words 12"],[17,"a[i]=i, b[i]=-2*i for i=0..16; both 17-word outputs 0, -1, ..., -16"],["2 (modulo boundary)","2147483647 + 1, -1 + 1; first two words -2147483648 (raw 0x80000000), 0; remaining 9 zero"]]);
 return "";
}
function arrayFreshProcedure(){
 return `<div id="external-array-procedure">
 <p>For n=0, 1, 5 and 11, keep the original eleven-word input arrays and both eleven-word output buffers (<code>.zero 44</code>). Change both <code>li a3,11</code> counts to n. After repair, the first n output words equal 12; the remaining words stay zero.</p>
 <p>For n=17, set a[i]=i and b[i]=-2*i for i=0..16. Replace the complete input declarations with:</p>
 <pre>a: .word 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16
b: .word 0,-2,-4,-6,-8,-10,-12,-14,-16,-18,-20,-22,-24,-26,-28,-30,-32</pre>
 <p>Allocate both <code>scalar_out: .zero 68</code> and <code>vector_out: .zero 68</code>, set both <code>li a3,17</code> counts, download and rebuild. At inspect_result use <code>x/17dw &amp;scalar_out</code> and <code>x/17dw &amp;vector_out</code>. Expect both outputs 0, -1, ..., -16 and both original guards unchanged.</p>
 <p>For the n=2 modulo boundary case, retain the original eleven-word input and output allocations; replace the first two a values by 2147483647 and -1, the first two b values by 1 and 1, and set both counts to 2. Expect -2147483648 (raw 0x80000000) and 0 in both outputs followed by nine zeros; both original guards stay unchanged.</p>
 </div>`;
}
export function externalLessonMarkup(lesson, observations, pico={}){
 const rows=recordsFor(lesson,observations.records);
 const source=lesson.externalDrafts.explore.source;
 const evidence=lesson.unit==="9.5"?safe95Records(observations):recorded(lesson,rows);
 const model=lesson.unit==="9.3"?`${vectorLengthModelMarkup()}<details class="explanation"><summary>Scoped ELEN64 configuration proof</summary><p>Configured ELEN64 supports a legal e64,m1 setting in the recorded external profiles (actual vtype 0xd8). This does not establish broad e64 operation support.</p></details>`:"";
 const adjacent=["9.3","9.5"].includes(lesson.unit);
 const drafts=Object.entries(lesson.externalDrafts).map(([key,d])=>`<option value="${e(key)}"${key===lesson.externalReferenceAttempt?' disabled':''}>${e(d.title)}</option>`).join("");
 return `<section class="reference-first-action external-target"><strong>${pico.buttons?"External Linux RV64 execution; Pico 2 firmware build.":"External Linux RV64 only."}</strong> Edit and download; use local QEMU. There is no browser Run for this extension.</section>
 <section class="external-workbench" aria-labelledby="external-source-title">
 <div class="external-editor-header"><h2 id="external-source-title">${pico.buttons?"Complete shared assembly source":"Complete Linux source"}</h2><label${Object.keys(lesson.externalDrafts).length===1?" hidden":""}>Activity <select id="external-draft">${drafts}</select></label></div>
 ${lesson.externalReferenceAttempt?'<p id="external-reference-note">The deliberate reference becomes available after you edit your own attempt. An edit is not a correctness check.</p>':""}
 <p id="external-task" class="external-task"></p><div class="external-source-frame"><textarea id="external-source" spellcheck="false" aria-label="Complete external Linux assembly source" wrap="off">${e(source)}</textarea></div>
 <div class="external-actions"><button type="button" id="external-download" class="primary">Download current source</button><button type="button" id="external-restore">Restore starter</button><button type="button" id="external-import">Import source</button><input id="external-file" type="file" accept=".s,.asm,text/plain" hidden></div>
 ${pico.buttons??""}${pico.feedback??""}${pico.resources??""}
 <p id="external-save" role="status">Source is editable; use Download for the current file.</p>
 </section>
 ${adjacent?evidence+model:""}
 <section class="external-command-region" aria-labelledby="external-command-heading"><h2 id="external-command-heading">Build and observe externally</h2>
 <p>Tested: ${e(observations.gnu)}, ${e(observations.qemu)}, ${e(observations.gdb)}. Use an RV64-capable GNU GDB (the tested executable accepts <code>riscv:rv64</code>; use the name installed on your machine). These commands require local tools, not this browser.</p>
 <h3>Terminal one — build and start the local process</h3><p>Save the downloaded file as <code>lesson.s</code>. The RV64 path uses Linux exit 93; it is not an xv6 source or hidden wrapper. ${pico.buttons?"The supplied Pico build uses the visible exit branch and board support. Previously recorded results refer to the earlier RV64 source, not current edits or Pico.":""}</p>
 <pre id="external-build-command" tabindex="0"></pre><p>Use a private temporary Unix socket for your own local QEMU process. Keep this terminal open; copy its printed socket path to the next terminal. Rebuild and use a fresh socket after each edit.</p>
 <h3>Terminal two — read the actual named result</h3><pre id="external-debug-command" tabindex="0"></pre>${lesson.unit==="9.5"?'<p>For strip-mining and safe repair use the linked <code>advance</code> breakpoint. For preservation read actual vl/vtype at the configured source steps, then named out and guard at inspect_result. Use only the specified allocated buffers and profiles.</p>':""}
 ${["9.5","9.6"].includes(lesson.unit)?'<p>For an explicitly extended valid array, adjust the named GDB word count to the actual allocated array length; never read past that named buffer.</p>':""}
 ${lesson.unit==="9.5"?'<p>The archived halfword-stride variant is not an executable activity. Use the safe zero-stride draft and ordinary corrected reference only.</p>':""}
 </section>
 ${adjacent?"":evidence+model}
 <section class="next-step" aria-labelledby="external-practice-heading"><div><h2 id="external-practice-heading">Edit and compare</h2><p>${e(lesson.experiment.task)}</p><p><strong>Expected readings, not current results:</strong> ${e(lesson.firstObservation)}</p><p>${e(lesson.experiment.hint)}</p>${lesson.unit==="9.6"?arrayFreshProcedure():""}${lesson.unit==="9.3"?'<p>The table is expected specification math for SEW32: each AVL column gives the permitted vl (t1 and t3). It is not recorded or live machine state.</p>':""}${lesson.unit==="9.6"?'<p>Conceptual only: two 4-byte reads and one 4-byte write per element give 12 × n logical bytes for either algorithm. If B bytes/s is sustained memory throughput with no overhead, 12 × n / B seconds is a lower bound in that ideal model, not measured cache traffic, instruction counts or hardware time.</p>':""}<div class="external-table-region" role="region" aria-label="Expected fresh readings" tabindex="0">${expectedCases(lesson)}</div></div></section>`;
}
