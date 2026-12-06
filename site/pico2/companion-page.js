// Copyright © 2026 Christopher Snow
import { sharedPicoSource, picoTargetSupport } from "./shared-source.js";
import {picoHostProjectSource} from "./host-project-source.js";
import { picoProjectSource } from "./project-source.js";

// Both targets use the single current workbench source. Never maintain a second
// draft, or silently select an unrelated board example.
const group = document.getElementById("pico-companion");
if (group) {
  const id = group.dataset.companion;
  const mode = group.dataset.mode || "lesson";
  const host=mode==="host";
  const opening=group.dataset.opening==="true";
  const current = () => mode==="external" ? window.riscvExternalEditor?.snapshot() : window.riscvWorkbench?.snapshot();
  const defaultOutputs = JSON.parse(group.dataset.outputs);
  const profiles = JSON.parse(document.getElementById("playground-firmware")?.textContent || "{}");
  let outputs = defaultOutputs;
  const drafts = JSON.parse(group.dataset.drafts || "null");
  const isProject = group.dataset.project === "true";
  const allowC=group.dataset.cCompiler==="true";
  const defaultMemory = JSON.parse(group.dataset.memory);
  let memory = defaultMemory;
  const build = document.getElementById("pico-companion-build");
  const download = document.getElementById("pico-companion-download");
  const elfDownload = document.getElementById("pico-companion-elf");
  const inlineScope = document.getElementById("pico-inline-scope");
  const targetDetails = document.querySelector(".pico-target-details");
  const unavailable = document.getElementById("pico-draft-unavailable");
  const feedback = document.getElementById("pico-companion-feedback");
  const status = document.getElementById("pico-companion-status");
  const diagnostics = document.getElementById("pico-companion-diagnostics");
  const guide = document.getElementById("pico-companion-guide");
  const support = document.getElementById("pico-support-details");
  const supportCode = document.getElementById("pico-support-code");
  // Show the actual target adapter only when the learner asks to inspect it;
  // the lesson source and the browser executable never include this code.
  support?.addEventListener("toggle", () => {
    if (support.open && !supportCode.textContent) {
      const {prefix,suffix} = picoTargetSupport(outputs, memory);
      supportCode.textContent = prefix + "\n# The current editor source is inserted here, unchanged.\n" + suffix + "\n";
    }
  });
  let worker, timer, url, elfUrl, captured;
  function profileFor(value) {
    const origin = value?.lesson.origin;
    return mode === "standalone" && origin && Object.hasOwn(profiles, origin.id)
      ? profiles[origin.id] : null;
  }
  function supportedDraft(value) {
    const profile = profileFor(value);
    return !profile?.drafts || profile.drafts.includes(value.lesson.origin.draft ?? "explore");
  }
  function snapshot() {
    const value = current();
    if (!value || (!host&&value.lesson.language !== "asm") || value.lesson.kind !== "program") return null;
    if(host){
      if(value.lesson.id!==id||!value.project)return null;
      const authored=value.lesson.projectDrafts?.[value.activity];
      const configUnchanged=Boolean(authored&&authored.files.length===value.project.files.length&&value.project.files.every(f=>authored.files.some(a=>a.name===f.name&&(/\.(c|S)$/.test(f.name)||a.source===f.source))));
      return {key:JSON.stringify(value.project),project:value.project,scriptUnchanged:configUnchanged};
    }
    if(mode==="standalone" ? value.curriculum : (!value.curriculum || value.lesson.id !== id)) return null;
    if ((drafts && !drafts.includes(value.draft)) || !supportedDraft(value)) return null;
    if (isProject) {
      if (!value.project) return null;
      const authored = value.lesson.projectDrafts?.[value.draft];
      const scriptsUnchanged = value.project.files.filter(f=>f.name.endsWith(".ld"))
        .every(f=>authored?.files.some(a=>a.name===f.name && a.source===f.source));
      const scriptUnchanged = scriptsUnchanged &&
        value.project.buildOptions?.linkerScript === authored?.buildOptions?.linkerScript &&
        value.project.buildOptions?.hartCount === authored?.buildOptions?.hartCount;
      return {key:JSON.stringify(value.project), project:value.project, scriptUnchanged};
    }
    return {key:mode==="standalone"?JSON.stringify([value.lesson.id,value.source]):mode==="external"?JSON.stringify([value.draft,value.source]):value.source, source:value.source, unchangedBroken:group.dataset.requireEdit==="true" && value.draft==="explore" && (value.source===value.lesson.starter || value.source.includes(".else\n    nop\n.endif"))};
  }
  function clearDownload() {
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    download.hidden = true;
    download.removeAttribute("href");
    if(elfUrl) URL.revokeObjectURL(elfUrl);
    elfUrl=undefined;
    if(elfDownload){elfDownload.hidden=true;elfDownload.removeAttribute("href");}
    guide.hidden = true;
  }
  function stop() {
    worker?.terminate();
    worker = undefined;
    clearTimeout(timer);
  }
  function fail(message) {
    stop();
    clearDownload();
    status.textContent = "Pico 2 build failed.";
    diagnostics.textContent = message;
    if (/\.s:\d+:/.test(message)) diagnostics.textContent += host?"\nAssembler line numbers refer to the preprocessed .S (or compiler-generated assembly).":"\nAssembler line numbers refer to generated source, including the supplied support prefix.";
    if (/unrecognized opcode|illegal operands/i.test(message) && group.dataset.scope && !opening) diagnostics.textContent += "\nOlder saved drafts may lack current target branches. Keep your edits and compare with the current starter.";
    if(id==="aggregate-layout-abi"&&/multiple definition.*memset|memset.*multiple definition/i.test(message))diagnostics.textContent+="\nKeep your edits; compare start.s and memset.s with the current starter. The Pico SDK already provides memset.";
    diagnostics.hidden = false;
    feedback.hidden = false;
    build.disabled = snapshot() === null;
  }
  let lastProfile;
  function updatePlaygroundReport(view) {
    const profile = profileFor(view);
    if (profile === lastProfile) return;
    lastProfile = profile;
    outputs = profile?.outputs ?? defaultOutputs;
    memory = profile?.memory ?? defaultMemory;
    const fields = [...new Set(outputs.map(o => o.register)), ...memory.map(m => m.symbol)];
    const scope = profile?.scope || group.dataset.scope;
    group.querySelector(".pico-scope:last-child").textContent = scope;
    targetDetails.querySelector("summary").textContent = "Pico 2 report: " + fields.join(", ");
    targetDetails.querySelector("p").textContent = "At exit, USB serial reports only these named values: " + fields.join(", ") + ".";
    const supportParts = picoTargetSupport(outputs, memory);
    supportCode.textContent = support.open
      ? supportParts.prefix + "\n# The current editor source is inserted here, unchanged.\n" + supportParts.suffix + "\n" : "";
    download.download = (profile ? view.lesson.origin.id : id) + "-pico2.uf2";
  }
  function refresh() {
    const source = snapshot();
    group.hidden = source === null;
    if (inlineScope) inlineScope.hidden = source === null;
    if (targetDetails) targetDetails.hidden = source === null;
    const view=current();
    if (mode === "standalone") {
      updatePlaygroundReport(view);
      unavailable.textContent = supportedDraft(view)
        ? "Pico 2 build requires a complete assembly program. Open or import one."
        : "This lesson draft uses browser-only instructions. Open a supported lesson draft in Playground to build firmware.";
    }
    unavailable.hidden=mode==="standalone" ? !(view && !view.curriculum && (view.lesson.kind!=="program" || !supportedDraft(view))) : !(view?.curriculum && view.lesson.id===id && drafts && !drafts.includes(view.draft));
    if (source === null || (captured !== undefined && captured !== source.key)) {
      stop();
      clearDownload();
      captured = undefined;
      diagnostics.hidden = true;
      status.textContent = "";
      feedback.hidden = true;
    }
    build.disabled = source === null || !!worker;
  }
  window.addEventListener("riscv-workbench-ready", refresh);
  window.addEventListener("riscv-workbench-source-changed", refresh);
  const guardDownload = event => {
    if (captured === undefined || snapshot()?.key !== captured) {
      event.preventDefault();
      refresh();
    }
  };
  download.addEventListener("click", guardDownload);
  elfDownload?.addEventListener("click",guardDownload);
  build.addEventListener("click", () => {
    const source = snapshot();
    if (source === null) return;
    if (mode==="external") {
      // Preserve historical saved sources and edits. They still download for
      // Linux; don't silently package a Linux exit as a board request.
      if (!/\.ifn?def LAB_PICO2/.test(source.source) || !/\.else\s+li a7,2\s+\.endif/.test(source.source))
        return fail("This source lacks the visible Pico target exit branch. Keep your edits and compare with the current shared starter.");
      if(id==="scalar-vector-add"){
        const countWords=name=>source.source.match(new RegExp("^"+name+": \\.word (.+)$","m"))?.[1].split(",").length;
        const counts=[...source.source.matchAll(/^\s*li a3,(\d+)\s*$/gm)].map(m=>Number(m[1]));
        if(countWords("a")!==11||countWords("b")!==11||!/^scalar_out: \.zero 44$/m.test(source.source)||!/^guard_scalar: \.word /m.test(source.source)||counts.length!==2||counts.some(n=>n>11))
          return fail("Pico comparison uses the original eleven-word allocations and counts 0–11. The extended array remains an external Linux exercise.");
      }
    }
    if (source.unchangedBroken) return fail("Repair both target branches of the broken return first, then verify your program in the browser.");
    if (host&&!source.scriptUnchanged)return fail("Browser Build uses the original pinned CMake/acquisition/build settings. Restore those files, or download the current source ZIP and build it on a computer.");
    if (source.project && !source.scriptUnchanged) return fail("Pico 2 uses its supplied board linker script, not edited browser linker or hart settings. Restore the browser script and hart settings before building for Pico 2.");
    if (!source.project && !source.source.trim()) return fail("Enter code in the lesson editor first.");
    stop();
    clearDownload();
    diagnostics.hidden = true;
    captured = source.key;
    feedback.hidden = false;
    build.disabled = true;
    status.textContent = "Building current code for Pico 2…";
    try {
      const active = new Worker(new URL("./build-worker.js", import.meta.url));
      worker = active;
      timer = setTimeout(() => fail("The firmware build timed out."), allowC?90000:30000);
      active.onmessage = ({data}) => {
        if (worker !== active || snapshot()?.key !== captured) { refresh(); return; }
        if (data.error) return fail(data.error);
        stop();
        url = URL.createObjectURL(new Blob([data.firmware],{type:"application/octet-stream"}));
        download.href = url;
        download.hidden = false;
        if(elfDownload && data.elf){
          elfUrl=URL.createObjectURL(new Blob([data.elf],{type:"application/octet-stream"}));
          elfDownload.href=elfUrl;elfDownload.hidden=false;
        }
        guide.hidden = false;
        diagnostics.textContent = data.diagnostics;
        diagnostics.hidden = !data.diagnostics;
        const registers = [...new Set(outputs.map(output => output.register))];
        const list = registers.length > 1
          ? registers.slice(0,-1).join(", ") + " and " + registers.at(-1)
          : registers[0];
        const memoryLabels = memory.map(m=>m.label).join(", ");
        status.textContent = opening?
          (registers.length? `UF2 ready. After loading it on Pico 2, expect the final values of ${list}.` : "UF2 ready. After loading it on Pico 2, expect your message in the USB serial terminal."):host?"Firmware ready. Flash the current build on Pico 2; compare the expected board behaviour below. Physical execution is not verified.":memory.length
          ? `Firmware ready. After flashing, expected USB serial report: ${registers.length ? list + " and " : ""}the bytes at ${memoryLabels} at exit.`
          : registers.length
          ? `Firmware ready. After flashing, expected USB serial report: the final value${registers.length===1?"":"s"} of ${list}.`
          : "Firmware ready. After flashing, expect program output over USB serial.";

        build.disabled = false;
      };
      active.onerror = event => {
        if (worker === active) fail(event.message || "Could not start the firmware builder.");
      };
      active.postMessage(host?picoHostProjectSource(source.project,group.dataset.sdkProfile):source.project ? {...picoProjectSource(source.project,outputs,memory,allowC),multicore:group.dataset.multicore==="true"} : {source:sharedPicoSource(source.source, outputs, memory),filename:id+"-pico2.s"});
    } catch(error) { fail(error.message); }
  });
  window.addEventListener("pagehide", () => { stop(); clearDownload(); });
  refresh();
}
