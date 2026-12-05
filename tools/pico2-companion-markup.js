// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
import { escape } from "../site/course/html.js";
import { picoTargetSupport } from "../site/pico2/shared-source.js";

export async function loadPicoCompanions(catalogue) {
  const companions = JSON.parse(await readFile(new URL("../content/pico2/companions.json", import.meta.url), "utf8"));
  const known = new Set(catalogue.map(lesson => lesson.id));
  for (const [id, entry] of Object.entries(companions)) {
    if (!known.has(id) || !Array.isArray(entry.outputs) || "source" in entry)
      throw new Error("Invalid or unknown Pico 2 lesson companion: " + id);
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
      const patterns = [...(entry.outputs.length ? ["register-report"] : ["program-output"]),
        ...(entry.memory?.length ? ["memory-report"] : [])];
      return {...item, mode:"browser-build", patterns,
        observation: [entry.outputs.length ? "USB serial: " + [...new Set(entry.outputs.map(o=>o.register))].join(", ") : "USB serial: program output",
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

export function picoCoverageMarkup(rows) {
  const count = mode => rows.filter(row=>row.mode===mode).length;
  const labels = {"browser-build":"Build in browser","host-build":"Host build","planned":"Planned companion","target-limited":"Target-specific comparison needed"};
  return `<main id="main" class="workbench-guide pico-guide"><div class="intro">
    <h1>Pico 2 lesson firmware</h1>
    <p>Every lesson aims to build for Pico 2 from the same editable source where the learning goal transfers. The board uses RV32; not all RV64, operating-system or conceptual model activities run on it.</p>
    <p><strong>${count("browser-build")} single-editor browser builds</strong> · ${count("host-build")} existing host builds. Firmware builds are not physical board tests.</p>
    <p>Four ways to observe a result: program output, selected registers, named memory bytes (all over USB serial), or physical behaviour such as an LED or button. Each lesson uses only the observations relevant to its goal.</p>
    <p><a href="./#flash">Load firmware on a Pico 2</a> · <a href="../">Course overview</a></p>
  </div><section><h2>Available to build</h2><ul>${rows.filter(row=>row.mode==="browser-build"||row.mode==="host-build").map(row=>`<li><a href="../lessons/${escape(row.id)}/${row.mode==="browser-build"?"#pico-companion":""}">${escape(row.title.startsWith(row.unit+" — ")?row.title:row.unit+" — "+row.title)}</a> · ${labels[row.mode]} · ${escape(patternText(row))}<br>${escape(row.observation)}${row.next.startsWith("Compare")?" — "+escape(row.next):""}</li>`).join("")}</ul></section>
  <details class="explanation"><summary>Remaining lesson plans and target limits</summary><ul>${rows.filter(row=>row.mode==="planned"||row.mode==="target-limited").map(row=>`<li><strong>${escape(row.title.startsWith(row.unit+" — ")?row.title:row.unit+" — "+row.title)}</strong> · ${labels[row.mode]}<br>${escape(row.next)}<br>Observation plan: ${escape(patternText(row))}</li>`).join("")}</ul></details></main>`;
}

export function picoCompanionMarkup(id, entry) {
  if (!entry) return {};
  const outputs = escape(JSON.stringify(entry.outputs));
  const memory = entry.memory ?? [];
  const buttons = `<span id="pico-companion" class="pico-shared-actions" data-companion="${escape(id)}" data-outputs="${outputs}" data-memory="${escape(JSON.stringify(memory))}" data-scope="${escape(entry.scope || "")}" hidden><button id="pico-companion-build" type="button" disabled title="Build current editor code for RV32 Pico 2">Build for Pico 2</button><a id="pico-companion-download" download="${escape(id)}-pico2.uf2" hidden>Download UF2</a></span>`;
  const feedback = '<div id="pico-companion-feedback" class="pico-shared-feedback" hidden><p id="pico-companion-status" role="status"></p><a id="pico-companion-guide" href="../../pico2/#flash" hidden>Flash and view output</a><pre id="pico-companion-diagnostics" hidden></pre></div>';
  const registers = [...new Set(entry.outputs.map(output=>output.register))];
  const fields = [...registers, ...memory.map(m=>m.symbol)];
  const summary = fields.length ? "Pico 2 report: " + fields.join(", ") : "Pico 2 target details";
  const report = registers.length
    ? "The supplied lab code captures these registers at exit and prints their values over USB serial: " + registers.join(", ") + ". Other registers are not reported automatically."
    : "The Pico 2 prints the text requested by your program over USB serial.";
  const memoryReport = memory.length ? " At exit it also reads these exact memory ranges in hexadecimal: " + memory.map(m=>m.symbol+" ("+m.bytes+" "+(m.bytes===1?"byte":"bytes")+")").join(", ") + ". Other memory is not reported automatically." : "";
  const {prefix,suffix} = picoTargetSupport(entry.outputs, entry.memory);
  const support = escape(prefix + "\n# The current editor source is inserted here, unchanged.\n" + suffix + "\n");
  const resources = `<details class="explanation pico-target-details"><summary>${escape(summary)}</summary><p>${escape(report+memoryReport)}${entry.scope ? " "+escape(entry.scope) : ""}</p><p>Both builds use the current editor code. The browser runs RV64 xv6; the Pico 2 build supplies RV32 board startup and supports the write and exit calls. Other xv6 system calls and RV64-only instructions are unsupported. The board repeats the program. Register width, addresses and retained memory may differ; this is not a debugger or a physical test.</p><p><a href="../../pico2/#flash">Load the UF2</a> · <a href="../../pico2/#serial">Read USB serial</a> · <a href="../../pico2/THIRD-PARTY-NOTICES.txt">Runtime licences</a></p><details class="explanation"><summary>View supplied Pico 2 support code</summary><p>Read-only. The builder places the editor's unchanged code between these two parts.</p><pre id="pico-support-code" tabindex="0">${support}</pre></details></details><script type="module" src="../../pico2/companion-page.js"></script>`;
  return {buttons,feedback,resources};
}
