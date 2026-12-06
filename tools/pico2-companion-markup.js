// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
import { escape, resourceSummary } from "../site/course/html.js";
import { picoTargetSupport } from "../site/pico2/shared-source.js";

export async function loadPicoCompanions(catalogue) {
  const companions = JSON.parse(await readFile(new URL("../content/pico2/companions.json", import.meta.url), "utf8"));
  const known = new Set(catalogue.map(lesson => lesson.id));
  for (const [id, entry] of Object.entries(companions)) {
    if (!known.has(id) || !Array.isArray(entry.outputs) || "source" in entry)
      throw new Error("Invalid or unknown Pico 2 lesson companion: " + id);
    if(entry.drafts && (!Array.isArray(entry.drafts)||entry.drafts.some(d=>typeof d!=="string")))throw new Error("Invalid Pico 2 drafts: "+id);
    picoTargetSupport(entry.outputs, entry.memory);
  }
  return companions;
}

const patternLabels = {"program-output":"Program output","register-report":"Register report","memory-report":"Memory report","physical-behaviour":"Physical behaviour"};
const patternText = row => row.patterns.map(p=>patternLabels[p]).join(" + ") || "No direct board observation";

export async function loadPicoCoverage(catalogue, companions) {
  const pending = JSON.parse(await readFile(new URL("../content/pico2/coverage.json", import.meta.url), "utf8"));
  const rows = catalogue.map(item => {
    if (companions[item.id]) {
      if (pending[item.id]) throw new Error("Pico coverage duplicates " + item.id);
      const entry = companions[item.id];
      const patterns = entry.host?entry.patterns:[...(entry.outputs.length ? ["register-report"] : entry.memory?.length?[]:["program-output"]),
        ...(entry.memory?.length ? ["memory-report"] : [])];
      return {...item, mode:"browser-build", patterns, ...(entry.buildLocation ? {buildLocation:entry.buildLocation} : {}), ...(entry.comparison?{comparison:true}:{}), ...(entry.drafts?{drafts:entry.drafts}:{}), ...(entry.standalone?{standalone:true}:{}), ...(entry.external?{external:true}:{}), ...(entry.host?{hostProject:true}:{}),
        observation: entry.host?entry.observation:[...(entry.outputs.length ? ["USB serial: " + [...new Set(entry.outputs.map(o=>o.register))].join(", ")] : entry.memory?.length?[]:["USB serial: program output"]),
          ...(entry.memory?.length ? ["hex bytes at " + entry.memory.map(m=>m.symbol+" ("+m.bytes+" bytes)").join(", ")] : [])].join("; "),
        next:entry.scope || "Build the current lesson editor source for Pico 2."};
    }
    const entry = pending[item.id];
    if (!entry || !["planned","target-limited","host-build"].includes(entry.mode) || !entry.next?.trim() || !Array.isArray(entry.patterns) || entry.patterns.some(p=>!Object.hasOwn(patternLabels,p)) || (entry.mode==="host-build"&&!entry.observation))
      throw new Error("Missing Pico coverage plan for " + item.id);
    return {...item, ...entry};
  });
  if (Object.keys(pending).length + Object.keys(companions).length !== catalogue.length)
    throw new Error("Pico coverage contains unknown lesson IDs.");
  return rows;
}

export function picoBuildHelp(row, {prefix = "../../", inPlayground = false} = {}) {
  let action = "Choose Compile for Pico 2, then Download UF2.";
  if (row.standalone && !inPlayground) {
    action = "Open your complete program in Playground, then choose Compile for Pico 2 and Download UF2.";
  } else if (row.id === "hello-world") {
    action = "Choose Compile for Pico 2 beside Build &amp; Run. When the build finishes, choose Download UF2 to save the firmware.";
  } else if (row.hostProject) {
    action = "Choose Build Pico 2, then Download UF2.";
  } else if (row.drafts && !row.drafts.includes("explore")) {
    action = "Choose a board-supported activity in this lesson, then Compile for Pico 2 and Download UF2.";
  }
  const appendix = ["hello-world", "meet-the-machine", "source-to-machine"].includes(row.id)
    ? `<p class="pico-appendix-link"><a href="${prefix}pico2/how-code-runs.html#${escape(row.id)}">Technical appendix: How code runs on Pico 2</a></p>` : "";
  return `<details id="pico-build-help" class="explanation resource-row">${resourceSummary("Build and install on Pico 2","guide")}<div class="explanation-body"><p>Lessons offer a board download when the Pico 2 can show a result the exercise asks you to check.</p><p>${action}</p><p>Hold BOOTSEL while connecting your Pico 2 by USB. When the RP2350 drive appears, release BOOTSEL and copy the UF2 file onto the drive. The board restarts and runs your program.</p><p><a href="${prefix}pico2/#flash">Illustrated board setup</a> · <a href="${prefix}pico2/#serial">Read USB serial output</a></p>${appendix}</div></details>`;
}

export function picoCoverageMarkup(rows) {
  const count = mode => rows.filter(row=>row.mode===mode).length;
  const labels = {"browser-build":"Build in browser","host-build":"Host build","planned":"Planned companion","target-limited":"Target-specific (no direct board run)"};
  return `<main id="main" class="workbench-guide pico-guide"><div class="intro">
    <h1>Pico 2 lesson firmware</h1>
    <p>Every lesson aims to build for Pico 2 from the same editable source where the learning goal transfers. The board uses RV32; not all RV64, operating-system or conceptual model activities run on it.</p>
    <p><strong>${count("browser-build")} single-editor browser builds</strong>${count("host-build")?` · ${count("host-build")} host-only builds`:""}. ${rows.filter(row=>row.comparison).length} routes are marked as alternative comparisons, not native executions of unsupported mechanisms. Other routes can also have target-specific drafts. Firmware builds are not physical board tests.</p>
    <p>Four ways to observe a result: program output, selected registers, named memory bytes (all over USB serial), or physical behaviour such as an LED or button. Each lesson uses only the observations relevant to its goal.</p>
    <p><a href="./#flash">Load firmware on a Pico 2</a> · <a href="../">Course overview</a></p>
  </div><section><h2>Available to build</h2><ul>${rows.filter(row=>row.mode==="browser-build"||row.mode==="host-build").map(row=>`<li><a href="../lessons/${escape(row.id)}/${row.buildLocation==="playground"?"#open-lesson-playground":row.mode==="browser-build"&&!row.standalone&&(!row.drafts||row.drafts.includes("explore"))?"#pico-companion":""}">${escape(row.title.startsWith(row.unit+" — ")?row.title:row.unit+" — "+row.title)}</a> · ${row.buildLocation==="playground"?"Open a copy in Playground to build":row.hostProject?"Build in browser; run on board":row.comparison?"Build in browser — scoped comparison":labels[row.mode]} · ${escape(patternText(row))}<br>${escape(row.observation)}${row.mode==="browser-build"?" — "+escape(row.next):""}</li>`).join("")}</ul></section>
  ${count("planned")+count("target-limited")?`<details class="explanation"><summary>Remaining target limits</summary><ul>${rows.filter(row=>row.mode==="planned"||row.mode==="target-limited").map(row=>`<li><strong>${escape(row.title.startsWith(row.unit+" — ")?row.title:row.unit+" — "+row.title)}</strong> · ${labels[row.mode]}<br>${escape(row.next)}<br>Observation plan: ${escape(patternText(row))}</li>`).join("")}</ul></details>`:""}</main>`;
}

export function picoCompanionMarkup(id, entry, prefix="../../", {opening=false, inline=false}={}) {
  if (!entry) return {};
  const outputs = escape(JSON.stringify(entry.outputs));
  const memory = entry.memory ?? [];
  const scope = entry.boardTask
    ? `<small class="pico-scope">${escape(entry.boardTask)}</small>`
    : `<small class="pico-scope">${entry.external?"Run and inspect externally using Linux tools.":"Run and inspect in the browser."} Compile for Pico 2 creates separate firmware from the same source.</small>`;
  const scopeDetail = entry.scope ? `<small class="pico-scope">${escape(entry.scope)}</small>` : "";
  const buttons = `<div id="pico-companion" class="pico-shared-actions" data-companion="${escape(id)}"${opening?' data-opening="true"':""} data-mode="${entry.standalone?"standalone":entry.external?"external":"lesson"}" data-outputs="${outputs}" data-memory="${escape(JSON.stringify(memory))}" data-scope="${escape(entry.scope || "")}" data-project="${entry.project===true}" data-multicore="${entry.multicore===true}" data-c-compiler="${entry.cCompiler===true}" data-require-edit="${entry.requireEdit===true}" data-drafts="${escape(JSON.stringify(entry.drafts??null))}" hidden>${opening||inline?"":scope}<button id="pico-companion-build" type="button" disabled title="${opening?"Create a UF2 file from your current code (does not run the board)":"Build current editor code for RV32 Pico 2 (does not run the board)"}">Compile for Pico 2</button><a id="pico-companion-download" download="${escape(id)}-pico2.uf2" hidden>Download UF2</a>${entry.project?`<a id="pico-companion-elf" download="${escape(id)}-pico2.elf" hidden>Download ELF32</a>`:""}${opening||inline?"":scopeDetail}</div>`;
  const feedback = `<div id="pico-companion-feedback" class="pico-shared-feedback" hidden><p id="pico-companion-status" role="status"></p><a id="pico-companion-guide" href="${prefix}pico2/#flash" hidden>${opening?"Load the UF2 and view output":"Flash and view output"}</a><pre id="pico-companion-diagnostics" hidden></pre></div>`;
  const registers = [...new Set(entry.outputs.map(output=>output.register))];
  const fields = [...registers, ...memory.map(m=>m.symbol)];
  const summary = fields.length ? "Pico 2 report: " + fields.join(", ") : "Pico 2 target details";
  const report = registers.length
    ? "The supplied lab code captures these registers at exit and prints their values over USB serial: " + registers.join(", ") + ". Other registers are not reported automatically."
    : memory.length ? "The supplied lab code reports the named memory ranges over USB serial." : "The Pico 2 prints the text requested by your program over USB serial.";
  const memoryReport = memory.length ? " At exit it "+(registers.length?"also ":"")+"reads these exact memory ranges in hexadecimal: " + memory.map(m=>m.symbol+" ("+m.bytes+" "+(m.bytes===1?"byte":"bytes")+")").join(", ") + ". Keep the named allocations at these sizes. Other memory is not reported automatically." : "";
  const resources = `<p id="pico-draft-unavailable" hidden>${entry.standalone?"Pico 2 build requires a complete assembly program. Open or import one.":entry.comparison&&entry.drafts?.includes("integer")?"This native floating-point activity cannot run on Pico 2. Choose Optional integer comparison (Pico 2) in the lesson activities to build firmware.":entry.comparison&&entry.drafts?.includes("scalar")?"This native vector activity cannot run on Pico 2. Select Optional scalar comparison (Pico 2) above to build firmware.":"Pico 2 build is unavailable for this draft. Return to a supported example or exercise. See the lesson coverage for its scope."}</p><details class="explanation pico-target-details"><summary>${escape(summary)}</summary><p>${escape(report+memoryReport)}</p><p>Both builds use the current editor code. ${entry.external?"The Linux commands and recorded results are for RV64 external execution, not Pico.":"Run, Step, debugger results and case tables belong to the browser target."} Pico firmware must be loaded onto a physical board; building it is not running it.${entry.project?" All assembly files are assembled separately. Pico 2 uses the supplied board linker script; the browser linker script is not used. The board ELF32 download is distinct from the browser ELF64 inspector.":""} ${entry.cCompiler?"C source is compiled independently with GCC 15.2 RV32 ILP32, then assembled and linked. These freestanding examples do not provide C library headers. long is 32 bits on Pico, 64 in the browser. ":""}LAB_PICO2 is set for Pico builds. With .ifndef LAB_PICO2 the first branch is for the RV64 target; with .ifdef LAB_PICO2 the first branch is for Pico. .else selects the other target. Edits outside the branches apply to both; edits inside apply only to that target. ${entry.external?"External Linux runs RV64 using its own exit convention;":"The browser runs RV64 (xv6 or its scoped bare-metal target);"} the Pico 2 build supplies RV32 board startup and expands ecall into calls to its write/exit support. Other xv6 system calls and RV64-only instructions are unsupported on Pico. For register or memory reports, the board runs the program once per reset and repeats only its captured report. Text-only examples repeat the program. Register width and addresses may differ; this is not a debugger or a physical test.</p>${entry.linkerComparison?`<p><a href="${prefix}pico2/runtime.ld" download>Inspect the actual Pico linker script</a> (read-only, not your browser layout.ld).</p>`:""}<p><a href="${prefix}pico2/#flash">Load the UF2</a> · <a href="${prefix}pico2/#serial">Read USB serial</a> · <a href="${prefix}pico2/THIRD-PARTY-NOTICES.txt">Runtime licences</a></p><details id="pico-support-details" class="explanation"><summary>View supplied Pico 2 support code</summary><p>Read-only. The builder places the ${entry.project?"entry file’s unchanged code":"editor’s unchanged code"} between these two parts.${entry.project?" Additional assembly files receive the same prefix, not the suffix.":""}</p><pre id="pico-support-code" tabindex="0"></pre></details></details><script type="module" src="${prefix}pico2/companion-page.js"></script>`;
  if(opening){
    return {buttons,feedback,resources:`<p id="pico-draft-unavailable" hidden></p><script type="module" src="${prefix}pico2/companion-page.js"></script>`};
  }
  if (inline) return {inline:buttons, inlineFeedback:feedback, resources:`<div id="pico-inline-scope" hidden>${scope}${scopeDetail}</div>`+resources};
  return {buttons,feedback,resources};
}

// Chapter XIII uses the learner's actual main and SDK functions; it never gets
// the xv6-call adapter or inferred register reports.
export function hostPicoMarkup(id,entry,prefix="../../"){
 if(!entry?.host)return "";
 return `<div id="pico-companion" class="pico-shared-actions" data-companion="${escape(id)}" data-mode="host" data-project="true" data-c-compiler="true" data-sdk-profile="${escape(entry.sdkProfile)}" data-outputs="[]" data-memory="[]" hidden><div><button id="pico-companion-build" class="primary" type="button">Build Pico 2</button> <a id="pico-companion-download" class="text-button" download="${escape(id)}-pico2.uf2" hidden>Download UF2</a> <a id="pico-companion-elf" class="text-button" download="${escape(id)}-pico2.elf" hidden>Download ELF32</a></div></div><div id="pico-companion-feedback" class="pico-shared-feedback" hidden><p id="pico-companion-status" role="status"></p><a id="pico-companion-guide" href="${prefix}pico2/#flash" hidden>Flash and view the result</a><pre id="pico-companion-diagnostics" hidden></pre></div><p id="pico-draft-unavailable" hidden></p><details class="explanation pico-target-details"><summary>Pico 2 build details</summary><p>Build the current main.c and any lab.S in your project with GCC 15.2 RV32 ILP32, using the pinned Pico SDK 2.3.1 headers and runtime. Assembly .S goes through the real C preprocessor before GNU as. The board runs your own main; no added reporting code. The browser does not execute the board peripherals. The original CMake/acquisition/build files select the pinned configuration; changed settings must be built on a computer. The native host GCC version is different; binaries need not be byte-identical.</p><p>${escape(entry.scope)}</p><p><a href="${prefix}pico2/#flash">Load UF2</a> · <a href="${prefix}pico2/#serial">USB serial</a> · <a href="${prefix}NOTICE.md">Toolchain licences</a></p></details><script type="module" src="${prefix}pico2/companion-page.js"></script>`;
}


export function picoExecutionAppendixMarkup(catalogue, companions) {
  const ids=["hello-world","meet-the-machine","source-to-machine"];
  const reports={
    "hello-world":"The editor program writes its message, finishes, and runs again after a delay.",
    "meet-the-machine":"The editor program runs once per reset. The report records the final t0, t1 and t2 values and prints that saved report repeatedly.",
    "source-to-machine":"The editor program runs once per reset. The report records the final t0 and t2 values and prints that saved report repeatedly."
  };
  const lessons=ids.map(id=>catalogue.find(lesson=>lesson.id===id));
  return `<main id="main" class="workbench-guide pico-guide"><p><a class="guide-back" href="./">← Pico 2 board setup</a></p>
  <div class="intro"><h1>Technical appendix — How code runs on Pico 2</h1><p>Optional reference for readers familiar with assembly, function calls, registers, stack frames and linking. You do not need this appendix to complete the opening lessons.</p></div>
  <section id="how-it-works"><h2>From the editor to the board</h2>
  <ol><li><strong>Build:</strong> the assembler receives your editor source unchanged, between a supplied prefix and suffix. It assembles RV32 instructions; the linker combines these with the board runtime and creates an executable which is packaged as UF2. Build does not execute the firmware.</li>
  <li><strong>Start:</strong> on the board, Pico SDK startup calls the supplied <code>main</code>. It initializes USB serial and calls the editor's <code>_start</code> through the supplied wrapper.</li>
  <li><strong>Services:</strong> the prefix defines <code>LAB_PICO2</code> and an assembler macro for <code>ecall</code>. It saves registers, dispatches the supported xv6-style write or exit request to the board adapter, and restores registers when returning from a write. On exit the wrapper returns to the SDK reporter. Pico 2 does not run xv6; other xv6 services and RV64-only instructions are not translated.</li>
  <li><strong>Observe:</strong> text-only examples repeat the program. Register-report examples execute the program once per reset and repeat only the captured values. The reporter is not a debugger, and building is not a physical board test.</li></ol>
  <p>Later lessons may use conditional assembly: <code>.ifdef LAB_PICO2</code> selects code for the board; <code>.ifndef LAB_PICO2</code> selects code for the browser or external target. <code>.else</code> selects the other branch. Edits outside those branches affect both builds. The first three lessons do not need these directives in the editor.</p>
  <p>Learn about <a href="../lessons/program-structure/">program entry and exit</a>, <a href="../lessons/word-results/">RV32 and RV64 differences</a>, <a href="../lessons/stack-frame/">stack frames</a> and <a href="../lessons/linker-scripts-placement/">linker scripts</a> before investigating the low-level details.</p>
  <p><a href="./runtime.ld" download>Inspect the actual board linker script</a> · <a href="./THIRD-PARTY-NOTICES.txt">Runtime source and licences</a></p>
  </section>
  <nav class="guide-contents" aria-label="Support code by lesson">${lessons.map(lesson=>`<a href="#${escape(lesson.id)}">${escape(lesson.title.startsWith(lesson.unit+" — ")?lesson.title:lesson.unit+" — "+lesson.title)}</a>`).join("")}</nav>
  ${lessons.map(lesson=>{
    const entry=companions[lesson.id];
    const {prefix,suffix}=picoTargetSupport(entry.outputs,entry.memory);
    const support=prefix+"\n# The current editor source is inserted here, unchanged.\n"+suffix+"\n";
    return `<section id="${escape(lesson.id)}"><h2>${escape(lesson.title.startsWith(lesson.unit+" — ")?lesson.title:lesson.unit+" — "+lesson.title)}</h2><p>${escape(reports[lesson.id])}</p><p><a href="#how-it-works">How the build and runtime work</a> · <a href="../lessons/${escape(lesson.id)}/${lesson.id==="hello-world"?"#pico-companion":"#workbench"}">Return to lesson</a></p>
      <details class="explanation"><summary>Inspect the actual supplied assembly code</summary><p>Read-only. This is the prefix and suffix generated by the same function used by the firmware builder, with the insertion point for your current editor source marked. The editor source itself is not included here; the separately linked SDK runtime is not reproduced in this listing.</p><pre tabindex="0" aria-label="Supplied Pico 2 assembly support" style="overflow-x:auto;max-width:100%;white-space:pre;"><code>${escape(support)}</code></pre></details></section>`;
  }).join("")}
  </main>`;
}
