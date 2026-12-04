// Copyright © 2026 Christopher Snow
// Static external host transfer, reuses existing download/source ZIP pattern.
import {escape} from "../site/course/html.js";
const block=text=>`<pre><code>${escape(text)}</code></pre>`;
function filesMarkup(files,folder){
 return Object.entries(files).map(([name,source])=>`<details class="transfer-optional rv32-file" open><summary>${escape(name)}</summary><p><a href="./${folder}/${escape(name)}" download>Download ${escape(name)}</a></p><pre data-source-file="${escape(name)}"><code>${escape(source)}</code></pre></details>`).join("");
}
export function rv32HostMarkup(lesson,firmware,checker,navigation,adjacent){
 const h=lesson.externalHostReference,p=lesson.projects.starter;
 return `<div class="course-layout"><main id="main" class="program-transfer rv32-host-reference">${navigation}
 <div class="intro"><h1>${escape(lesson.unit+" — "+lesson.title)}</h1><p>Optional host build · RV32, non-W Pico 2 RP2350 RISC-V target. Host build/checker: no board required.</p></div>
 <p class="rv32-context">Four-byte signed elements; the sum wraps modulo 2<sup>32</sup>. Edit on your host, not in a browser runner. Physical observation: <strong>NOT PERFORMED</strong>.</p>
 <div class="rv32-primary"><a id="rv32-source-download" class="primary transfer-action" href="./rv32-sum-source.zip" download>Download complete source (.zip)</a><a href="#rv32-cpu-checker">CPU-only checker</a></div>
 <section class="rv32-recorded" aria-labelledby="rv32-recorded-heading"><h2 id="rv32-recorded-heading">Recorded evidence — not your edited build</h2><p>Actual pinned host ELF32 and RP2350 RISC-V UF2 build recorded. Actual QEMU virt RV32 CPU-only six numerical/ABI cases passed. Expected starter USB serial <code>sum=0x00000006</code> + LF; not physically observed.</p></section>
 <section aria-labelledby="rv32-host-heading"><h2 id="rv32-host-heading">Edit, build and export on your host</h2><p>${escape(h.prerequisites)}</p>
 <p>Unpack the complete five-file starter and acquire the pinned tools in a new empty tools directory. Use paths without spaces. These files are the editable project; the web page shows the exact starter, not a synchronized view of your local edits.</p>
 ${block(h.setupCommands.join("\n"))}
 <p>Open <code>main.c</code> in a local editor. Change only the ordinary array values to one of the cases below. Each element occupies four bytes. For the empty case explicitly pass a null input and count zero; the routine returns zero without a read. The count comes from the visible array length for nonempty cases. Predict the 32-bit result.</p>
 <p>Build the current complete project in a new directory, not a cached build. The pinned scripts verify versions and SDK identity.</p>
 ${block(h.buildCommand)}
 <p>Successful current build emits <code>build-fresh/lab.elf</code> and <code>build-fresh/lab.uf2</code>. Inspect the current host output; a failed command is not a valid artifact. Correct the complete source and use another new build directory. This page cannot observe your host build or a board.</p>
 <p>Save a source hash record and export exactly your five current host files. Keep this archive, the build log and actual current artifact identities together.</p>${block(h.currentExportCommands.join("\n"))}
 <p><a href="./license-notices.zip" download>Download license notices</a> for the pinned upstream components. ${escape(p.target.replace(/^optional /,"Optional "))}.</p></section>
 <section aria-labelledby="rv32-cases-heading"><h2 id="rv32-cases-heading">Expected numerical cases — not physical observations</h2>
 <table class="rv32-cases"><caption>RV32 wrapping sum</caption><thead><tr>${lesson.caseColumns.map(c=>`<th scope="col">${escape(c)}</th>`).join("")}</tr></thead><tbody>${lesson.cases.map(row=>`<tr><th scope="row">${escape(row[0])}</th><td>${escape(row[1])}</td><td><code>${escape(row[2])}</code></td></tr>`).join("")}</tbody></table></section>
 <section id="rv32-cpu-checker" aria-labelledby="rv32-cpu-heading"><h2 id="rv32-cpu-heading">Check the current algorithm on the host — CPU only</h2>
 <p>The separate ordinary checker calls your current <code>lab.S</code> with the six fixed numerical cases and verifies SP/s0/s1 preservation. It uses QEMU virt RV32, not RP2350, not SDK startup and not USB serial. Never link or flash checker files as firmware.</p><p><a class="primary transfer-action" href="./rv32-sum-checker.zip" download>Download separate CPU-only checker (.zip)</a></p>
 <p>Unpack the checker separately. Set <code>TOOLS</code> to your pinned tools directory, <code>PROJECT_DIR</code> to your edited firmware directory, <code>QEMU_SYSTEM_RISCV32</code> to the installed QEMU 10.0.13 executable path and <code>NEW_CHECK_DIR</code> to a new output directory, then run:</p>${block(h.checkerCommand)}
 <p>Success is the actual exit status zero and six numerical/ABI cases PASS from the checker. A nonzero status or timeout is not a pass. The checker prints the current lab.S and checker ELF SHA-256; it checks the assembly routine, not edits to the SDK C adapter.</p>
 <details class="transfer-optional"><summary>Recorded source/build and CPU-only evidence</summary><p>Previous recorded pinned SDK ELF SHA-256 <code>${escape(h.recordedFirmware.elf)}</code> and UF2 SHA-256 <code>${escape(h.recordedFirmware.uf2)}</code>. <a href="${escape(h.recordedFirmware.evidence)}">Recorded starter artifact hash table</a>. No binary is offered as your current build.</p><p>Actual scoped CPU-only QEMU virt test: lab.S SHA-256 <code>${escape(h.recordedCPU.labSHA256)}</code>; CPU-only ELF SHA-256 <code>${escape(h.recordedCPU.elf)}</code>; ${escape(h.recordedCPU.result)}. Separate from expected physical serial.</p></details>
 <h3>Complete checker sources (separate from firmware)</h3>${filesMarkup(checker,"checker")}</section>
 <section aria-labelledby="rv32-source-heading"><h2 id="rv32-source-heading">Complete firmware starter — five files</h2><p>All files here are the exact downloaded starter, expanded by default. Edit your local copies; your current export comes from the host files, never from this static starter after editing.</p>
 ${filesMarkup(firmware,"source")}</section>
 <section><h2>Reference and scope</h2><ul>${lesson.referenceVersions.map(ref=>`<li><a href="${escape(ref.url)}">${escape(ref.title)}</a></li>`).join("")}</ul><p>${escape(h.scope)}</p></section>
 <fieldset class="transfer-checks"><legend>Confirm your own host observations</legend><label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label><p id="transfer-completion-status" role="status">Saved in this browser when storage is available.</p></fieldset>
 ${adjacent}</main></div>`;
}
