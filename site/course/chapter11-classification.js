// Copyright © 2026 Christopher Snow
// Read-only educational classification and accepted historical records.
import {escape} from "./html.js";
const table=(caption,heads,rows)=>`<table class="xi-classification-table" data-columns="${heads.length}"><caption>${escape(caption)}</caption><thead><tr>${heads.map(h=>`<th scope="col">${escape(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${escape(row[0])}</th>${row.slice(1).map(c=>`<td>${escape(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const question=(prompt,answer)=>`<details class="explanation"><summary>Check your classification</summary><p>${escape(prompt)}</p><details><summary>Reveal answer</summary><p>${escape(answer)}</p></details></details>`;
export function classificationMarkup(lesson){
 const model=lesson.classification;
 if(!model)return "";
 const paragraphs=values=>values.map(value=>`<p>${escape(value)}</p>`).join("");
 return `<section class="xi-classification" aria-labelledby="xi-model-heading">
 <h2 id="xi-model-heading">${escape(model.heading)}</h2>${paragraphs(model.intro)}
 ${table(model.caption,model.heads,model.rows)}${paragraphs(model.explanation)}${question(model.prompt,model.answer)}</section>`;
}
const archivedPath=name=>"docs/review-evidence/chapter11-"+{timer:"timer-preemption",ecall:"ecall-trace",elf:"elf-stack"}[name];
const recordLink=(name,d)=>`https://github.com/snowch/riscv-assembly-lab/blob/${d.head}/${archivedPath(name)}/wasm-runs.jsonl`;
const archiveLink=(name,d)=>`https://github.com/snowch/riscv-assembly-lab/tree/${d.head}/${archivedPath(name)}`;
const acceptanceLink=(name,d)=>`https://github.com/snowch/riscv-assembly-lab/pull/${{timer:125,ecall:126,elf:127}[name]}#issuecomment-${d.comment}`;
const octets=hex=>hex.match(/.{2}/g)?.join(" ")??"";
const mask=value=>value+" (0x"+Number(value).toString(16)+")";

export function recordedMarkup(name,d){
 if(!d)return "";
 let observations="";
 if(name==="elf"){
  const e=d.entry;
  observations=`<p>Recorded entry PC ${escape(e.pc)}, SP ${escape(e.sp)}, argc ${escape(e.argc)}, argv ${escape(e.argv)}; argv[0] recorded hexadecimal bytes <code>${escape(octets(e.argv0Hex))}</code> (ASCII “workbench” followed by NUL).</p>${table("Recorded historical mapped flags versus declared ELF flags",["Recorded page","Mapped flags","ELF flags"],e.programMappedPages.map(p=>[p.page,mask(p.flags),mask(p.declaredElfFlags)]))}<p>Recorded stack flags: ${escape(mask(e.stackFlags))}. These numbers are bitmasks, not page sizes. Recorded PTE mask 31 (0x1f) represents V, R, W, X and U in its low bits. ELF segment flags use a different layout: 5 means read/execute and 6 means read/write. These are historical recorded flags, not current mapped permissions or enforcement.</p>`;
 }else if(name==="ecall"){
  observations=table("Recorded normal user write transition",["Stage","User PC","Recorded result"],d.events.map(e=>[e.event,e.pc,e.cause?"Cause "+e.cause:e.result?"a0 "+e.result:"s0 "+e.s0+"; serial hex "+octets(e.serialHex)+" (Hi, LF)"]));
 }else if(name==="timer"){
  observations=table("Recorded positive CPU-bound example",["Event","Recorded observation"],d.events.map(e=>[e.event,e.cause?"Pinned supervisor interrupt cause "+e.cause+"; saved PC "+e.pc:e.from?"PID "+e.from+" → "+e.to:"PID "+e.pid+" resumed at "+e.pc]));
  observations+="<p>The pinned runtime forwarded a machine timer as a supervisor software interrupt. Blocking on sleep/wait is not proof of preemption; this historical example does not establish current timer activity or measured timing.</p>";
 }
 return `<details class="explanation xi-classification xi-recorded"><summary>Recorded reference — not this run</summary><p>Accepted historical starter/cold record; not current source, guest state or runtime qualification.</p>${observations}<details><summary>Exact recorded provenance</summary><p>Source SHA-256 <code>${escape(d.sourceSHA256)}</code></p><p>ELF SHA-256 <code>${escape(d.elfSHA256)}</code></p><p>Kernel SHA-256 <code>${escape(d.kernelSHA256)}</code></p><p><a href="${recordLink(name,d)}">Exact recorded log</a> · <a href="${archiveLink(name,d)}">Original evidence tree</a> · <a href="${acceptanceLink(name,d)}">Original acceptance review</a></p></details></details>`;
}
