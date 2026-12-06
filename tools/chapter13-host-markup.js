// Copyright © 2026 Christopher Snow
import {escape as e} from "../site/course/html.js";
import {hostPicoMarkup} from "./pico2-companion-markup.js";
import {workbenchMarkup} from "../site/course/workbench-markup.js";
import toolCopy from "../site/course/tool-context-copy.js";
const code=s=>"<pre><code>"+e(s)+"</code></pre>";
const paragraphs=items=>(items??[]).map(s=>"<p>"+e(s)+"</p>").join("");
const activityKey=v=>"decimal-"+v.key;
const hostDraft=p=>({entry:p.entry,files:p.files,hostProfile:{
 target:"pico2-rv32-host",id:p.id,manifest:p.exportFiles
}});
export function hostProjectLesson(unit){
 const drafts={explore:hostDraft(unit.project)},labels={explore:"Starter project"};
 for(const v of unit.decimalFollowUp?.variants??[]){
  drafts[activityKey(v)]=hostDraft(v);labels[activityKey(v)]="Decimal · "+v.key;
 }
 return {id:unit.id,unit:unit.unit,title:unit.unit+" — "+unit.title,
  module:"chapter-13",kind:"program",language:"c",starter:unit.project.files[0].source,
  projectReference:true,hostProjectReference:true,hostPicoBuild:true,foldSource:false,
  projectDrafts:drafts,hostActivityLabels:labels};
}
function table(columns,rows){
 if(!columns?.length||!rows?.length)return "";
 return '<div class="host-case-region" role="region" aria-label="Expected cases" tabindex="0"><table class="host-case-table"><thead><tr>'+
  columns.map(c=>'<th scope="col">'+e(c)+'</th>').join("")+
  "</tr></thead><tbody>"+rows.map(row=>"<tr>"+row.map((c,i)=>
   i===0?'<th scope="row">'+e(String(c))+'</th>':"<td>"+e(String(c))+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
}
function instructions(p,key,records){
 const reference=key==="explore"?"starterArtifactTable":"decimalBuilds";
 const projectRef=records[reference],sourceCommit=key==="explore"?records.starterArtifactTable.commit:records.decimalBuilds.commit;
 return '<section data-host-activity="'+e(key)+'"'+(key==="explore"?"":" hidden")+'><h3>'+e(p.id)+'</h3>'+
  '<p>'+e(p.host.prerequisites)+'</p><p>Download current source ZIP, unpack it in a new project directory and acquire the pinned tools only if not already available. Use paths without spaces.</p>'+
  code(p.host.setupCommands.join("\n"))+'<p>Build those current files in a fresh build directory:</p>'+code(p.host.buildCommand)+
  '<p>Expected native host artifact names (separate from browser artifacts): '+e(p.host.artifacts.join(", "))+'. A failure is not a valid artifact. Inspect the ELF produced by your current host build:</p>'+
  code('"$TOOLS/toolchain/bin/riscv32-pico-elf-readelf" -h -A "build-fresh/'+p.host.artifacts[0]+'"')+
  '<p>Check the ELF header says ELF32 and RISC-V; the architecture attributes describe the linked RISC-V image. The UF2 is a separate actual output of a successful host build, not a physical board observation.</p>'+
  '<p>After further local edits, hash and export the current source:</p>'+code(p.host.currentExportCommands.join("\n"))+
  (p.expectedSerial?'<p>Unmodified selected example — expected USB serial (not physically observed); for your edited source, calculate your own expected result. <code>'+e(p.expectedSerial)+'</code></p>':"")+
  '<p>Historical pinned build record only: <a href="'+e(projectRef.link)+'">recorded artifact evidence</a> · <a href="https://github.com/snowch/riscv-assembly-lab/tree/'+e(sourceCommit)+'/content/chapter-13/'+e(p.id)+'">recorded source</a>. No current host or board result displayed.</p><p>Recorded original ELF SHA-256 <code>'+e(p.recordedArtifacts.elf)+'</code>; UF2 SHA-256 <code>'+e(p.recordedArtifacts.uf2)+'</code>. These are not outputs of current edits.</p></section>';
}
function checkerMarkup(c,type,record){
 return '<section data-host-checker="'+e(type)+'"'+(type==="sum"?"":" hidden")+'><h3>Separate current assembly CPU-only checker</h3><p>'+e(c.scope)+'</p>'+
  '<a class="primary" download href="./'+e(type)+'-checker.zip">Download separate '+e(type)+' CPU-only checker ZIP</a>'+
  '<p>Unpack in a separate checker directory. Set TOOLS to the pinned tools folder, PROJECT_DIR to the current unpacked/edited firmware project, QEMU_SYSTEM_RISCV32 to the installed pinned QEMU executable and NEW_CHECK_DIR to a fresh directory.</p>'+code(c.command)+
  '<p>Actual host success criterion: '+e(c.success)+'. Nonzero status or timeout is not success. It checks lab.S, not changes to main.c or SDK USB transport.</p>'+
  '<p><a href="'+e(record.link)+'">Historical actual CPU-only record</a> — not a result for current edits.</p>'+
  c.files.map(f=>'<details class="host-checker-file" open><summary>'+e(f.name)+'</summary><pre><code>'+e(f.source)+'</code></pre></details>').join("")+'</section>';
}
export function chapter13HostMarkup(unit,chapter,navigation,adjacent,picoObservation,picoEntry){
 const lesson=hostProjectLesson(unit),d=unit.decimalFollowUp,records=chapter.records;
 const selector=d?'<label class="host-activity-control">Project <select id="host-project-activity">'+Object.entries(lesson.hostActivityLabels).map(([key,label])=>'<option value="'+e(key)+'">'+e(label)+'</option>').join("")+'</select></label>':"";
 const decimal=d?'<details class="host-section"><summary>13.2 optional decimal follow-up</summary>'+paragraphs(d.before)+
  '<p>'+e(d.task)+'</p><p>'+e(d.hint)+'</p><p>'+e(d.conceptualModel.label)+'</p>'+
  '<p>Initial terminator: index '+d.conceptualModel.initialTerminator.index+' = '+e(d.conceptualModel.initialTerminator.byte)+'.</p>'+
  table(d.conceptualModel.columns,d.conceptualModel.steps)+
  '<p>Returned index '+d.conceptualModel.returnedIndex+'; '+e(d.conceptualModel.prefix)+'</p>'+
  table(["Index","Conceptual byte"],d.conceptualModel.buffer.map((v,i)=>[i,v]))+
  '<p>For zero: index '+d.conceptualModel.zero.returnedIndex+', byte '+e(d.conceptualModel.zero.byte)+'.</p>'+table(d.caseColumns,d.cases)+'</details>':"";
 return '<div class="course-layout"><main id="main" class="host-project-reference">'+navigation+
  '<div class="intro"><h1>'+e(lesson.title)+'</h1></div>'+
  '<p class="host-brief" aria-live="polite"><span data-host-activity="explore">'+e(unit.firstTask)+'</span>'+
  (d?d.variants.map(v=>'<span data-host-activity="'+e(activityKey(v))+'" hidden>'+e(d.firstTask)+'</span>').join(""):"")+
  ' <span>Build Pico 2 here, or export for a host build. No browser Run.</span></p>'+
  selector+workbenchMarkup(lesson,{identity:toolCopy.identity,feedback:toolCopy.lessonFeedback})+hostPicoMarkup(unit.id,picoEntry)+
  '<details id="host-build-instructions" class="host-section"><summary>Host build instructions</summary><p>'+e(chapter.scope)+'</p><p>Pinned '+e(chapter.pins.board)+' · SDK '+e(chapter.pins.sdk)+' ('+e(chapter.pins.sdkCommit)+') · GCC '+e(chapter.pins.gcc)+' · picotool '+e(chapter.pins.picotool)+' · CMake '+e(chapter.pins.cmake)+'.</p><p>Import expects the ZIP exported from this selected activity; the ZIP profile comment identifies it. Unpacking does not require that comment for a host build.</p>'+
  instructions(unit.project,"explore",records)+(d?d.variants.map(v=>instructions(v,activityKey(v),records)).join(""):"")+
  '<p><a href="./license-notices.zip" download>Download license notices</a> · '+e(chapter.licensing)+'</p></details>'+
  (picoObservation?'<p><strong>Expected on Pico 2:</strong> '+e(picoObservation)+'</p>':"")+
  '<p class="host-physical"><strong>Not tested on a physical board.</strong> No board is required for the host build or separate arithmetic checker. A successful firmware build is not physical GPIO, USB, IRQ, timing or multicore evidence.</p>'+
  (unit.id==="board-led"?'<p><a href="../../pico2/#setup">Optional board setup: Pico 2, USB and BOOTSEL illustrations</a>.</p>':["button-polling","button-irq","combined-events"].includes(unit.id)?'<p><a href="../../pico2/#button">Optional button wiring and board setup</a>: disconnect USB before GP15-to-GND wiring.</p>':'')+
  '<section><h2>Activity</h2>'+paragraphs(unit.before)+'<p>'+e(unit.task)+'</p><p>'+e(unit.hint)+'</p>'+table(unit.caseColumns,unit.cases)+'</section>'+
  decimal+(d?checkerMarkup(unit.checker,"sum",records.sumCpu)+checkerMarkup(d.checker,"decimal",records.decimalCpu):'<p>'+e(unit.checkerStatus)+' <a href="'+e(records.independentCpu.link)+'">Recorded independent CPU-only evidence</a> (not a current checker action).</p>')+
  (unit.setup?.safety?'<details class="host-section"><summary>Optional physical board scope and safety</summary><p>'+e(unit.setup.safety)+'</p></details>':'')+
  '<section><h2>Recorded qualification</h2><p>Historical pinned target and actual artifact records only; do not treat them as evidence of current edits.</p><ul><li><a href="'+e(records.starterArtifactTable.link)+'">Original starter artifact hash table</a></li><li><a href="'+e(records.independentSdkArtifacts.link)+'">Independent pinned SDK artifact record</a></li></ul></section>'+
  '<div class="lesson-completion"><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p id="transfer-completion-status" role="status">Saved in this browser when storage is available.</p></div>'+adjacent+'</main></div>';
}
