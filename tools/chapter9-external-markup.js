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
 <p><strong>Previously executed, not live.</strong> These actual original-source observations came from QEMU Linux user mode and RV64 GDB. Editing this page does not update them; run your current downloaded source externally.</p>
 ${starter?`<p>Actual starter input t0 (hex): <code>${e(starter.values[4].slice(2).match(/.{4}/g).join(" "))}</code> · rotate input t1 = ${e(String(starter.values[5]))}</p><div class="external-bit-groups" role="img" aria-label="Recorded input bits with one-bits highlighted">${observedBits.match(/.{16}/g).map(group=>`<span>${[...group].map(bit=>bit==="1"?"<mark>1</mark>":"0").join("")}</span>`).join("")}</div>`:""}
 ${lesson.unit==="9.4"?'<p>Actual input arrays remained unchanged; signed and raw output were read from their named memory regions.</p>':""}
 ${lesson.unit==="9.5"?'<p>Actual vl, byte offset from values and remaining are recorded immediately after each ordinary store and before advancing. Mask illustrates the input sign test; vector/tail register state is not established by memory evidence.</p>':""}
 ${lesson.unit==="9.6"?'<p>Recorded results use the repaired reference, not the unmodified subtraction attempt. No measured hardware speed is implied.</p>':""}
 ${lesson.unit==="9.3"?`<ul class="external-csr-record">${rendered.map(r=>`<li><strong>VLEN ${e(r[0])}</strong> · AVL ${e(String(r[1]))}<div>vlenb ${e(String(r[2]))} · returned vl ${e(String(r[3]))} · CSR vl ${e(String(r[4]))} · vtype ${e(r[5])}</div></li>`).join("")}</ul>`:`<div class="external-table-region" role="region" aria-label="Recorded external results" tabindex="0">${table(headings[lesson.unit],rendered)}</div>`}</section>`;
}
export function vectorLengthModelMarkup(){
 return `<section id="external-vector-model" aria-labelledby="external-vector-model-heading"><h2 id="external-vector-model-heading">Conceptual element slots</h2>
 <p>Choose VLEN, LMUL and AVL. This computes a specification range, not physical lanes or a machine observation.</p>
 <div class="external-model-controls"><label>VLEN (bits)<select id="model-vlen"><option>128</option><option>256</option></select></label>
 <label>LMUL<select id="model-lmul"><option>1</option><option>2</option></select></label>
 <label>Requested AVL<select id="model-avl">${[0,1,3,11,16].map(n=>`<option${n===11?' selected':''}>${n}</option>`).join("")}</select></label></div>
 <p id="model-range" role="status"></p><div id="model-slots" role="img" aria-label="Conceptual slots"></div>
 <p>Slot groups are abstract 32-bit elements. Solid = guaranteed active count; outlined = additional slots permitted by the specification; empty = outside the permitted active count. Agnostic inactive values are not predicted.</p></section>`;
}
function expectedCases(lesson){
 if(lesson.unit==="9.2")return table(lesson.caseColumns,lesson.cases);
 if(lesson.unit==="9.4")return table(["Input a","Input b","Expected out"],lesson.cases.map(row=>row.map(x=>x.join(", "))));
 if(lesson.unit==="9.5")return table(["n","Expected"],[[0,"No access, all input words unchanged"],[1,"First word becomes 7; rest unchanged"],[5,"First five processed"],[11,"All 11 processed"],[17,"Use explicit 17-word buffer; -1…-17 become 9…-7"]]);
 if(lesson.unit==="9.6")return table(["n","Expected"],[[0,"Both output buffers unchanged (zeros)"],[1,"First sum only"],[5,"First five sums only"],[11,"All eleven sums"],[17,"Matching 17-word arrays and outputs: sums -i"]]);
 return "";
}
export function externalLessonMarkup(lesson, observations){
 const rows=recordsFor(lesson,observations.records);
 const source=lesson.externalDrafts.explore.source;
 const drafts=Object.entries(lesson.externalDrafts).map(([key,d])=>`<option value="${e(key)}"${key===lesson.externalReferenceAttempt?' disabled':''}>${e(d.title)}</option>`).join("");
 return `<section class="reference-first-action external-target"><strong>External Linux RV64 only.</strong> Edit and download; use local QEMU. There is no browser Run for this extension.</section>
 <section class="external-workbench" aria-labelledby="external-source-title">
 <div class="external-editor-header"><h2 id="external-source-title">Complete Linux source</h2><label${Object.keys(lesson.externalDrafts).length===1?" hidden":""}>Activity <select id="external-draft">${drafts}</select></label></div>
 ${lesson.externalReferenceAttempt?'<p id="external-reference-note">The deliberate reference becomes available after you edit your own attempt. An edit is not a correctness check.</p>':""}
 <p id="external-task" class="external-task"></p><div class="external-source-frame"><textarea id="external-source" spellcheck="false" aria-label="Complete external Linux assembly source" wrap="off">${e(source)}</textarea></div>
 <div class="external-actions"><button type="button" id="external-download" class="primary">Download current source</button><button type="button" id="external-restore">Restore starter</button><button type="button" id="external-import">Import source</button><input id="external-file" type="file" accept=".s,.asm,text/plain" hidden></div>
 <p id="external-save" role="status">Source is editable; use Download for the current file.</p>
 </section>
 <section class="external-command-region" aria-labelledby="external-command-heading"><h2 id="external-command-heading">Build and observe externally</h2>
 <p>Tested: ${e(observations.gnu)}, ${e(observations.qemu)}, ${e(observations.gdb)}. Use an RV64-capable GNU GDB (the tested executable accepts <code>riscv:rv64</code>; use the name installed on your machine). These commands require local tools, not this browser.</p>
 <h3>Terminal one — build and start the local process</h3><p>Save the downloaded file as <code>lesson.s</code>. The complete source uses Linux exit 93; it is not an xv6 source or hidden wrapper.</p>
 <pre id="external-build-command" tabindex="0"></pre><p>Use a private temporary Unix socket for your own local QEMU process. Keep this terminal open; copy its printed socket path to the next terminal. Rebuild and use a fresh socket after each edit.</p>
 <h3>Terminal two — read the actual named result</h3><pre id="external-debug-command" tabindex="0"></pre>${lesson.unit==="9.5"?'<p>For each iteration, use the actual source line containing <code>slli t1,t0,2</code> and the listed ordinary source breakpoint. After an edit recalculate that line. Use normal Continue, not manually set PC. Direct tail-state exercise remains gated.</p>':""}
 ${["9.5","9.6"].includes(lesson.unit)?'<p>For an explicitly extended valid array, adjust the named GDB word count to the actual allocated array length; never read past that named buffer.</p>':""}
 ${lesson.unit==="9.5"?'<p>The pointer-scale repair variant remains held pending a safe approved external exercise. Use the valid canonical source and explicitly allocated buffer for normal edit cases only.</p>':""}
 </section>
 ${recorded(lesson,rows)}${lesson.unit==="9.3"?`<p>Separate ordinary configuration proof: configured ELEN64 supports a legal e64,m1 setting in the recorded external profiles (actual vtype 0xd8). This does not establish broad e64 operation support.</p>${vectorLengthModelMarkup()}`:""}
 <section class="next-step" aria-labelledby="external-practice-heading"><div><h2 id="external-practice-heading">Edit and compare</h2><p>${e(lesson.experiment.task)}</p><p><strong>Expected readings, not current results:</strong> ${e(lesson.firstObservation)}</p><p>${e(lesson.experiment.hint)}</p>${lesson.unit==="9.6"?'<p>Conceptual only: two 4-byte reads and one 4-byte write per element give 12 × n logical bytes for either algorithm. If B bytes/s is sustained memory throughput with no overhead, 12 × n / B seconds is a lower bound in that ideal model, not measured cache traffic, instruction counts or hardware time.</p>':""}<div class="external-table-region" role="region" aria-label="Expected fresh readings" tabindex="0">${expectedCases(lesson)}</div></div></section>`;
}
