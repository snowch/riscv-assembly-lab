// Copyright © 2026 Christopher Snow
import { sharedPicoSource, picoTargetSupport } from "./shared-source.js";

// Both targets use the single current workbench source. Never maintain a second
// draft, or silently select an unrelated board example.
const group = document.getElementById("pico-companion");
if (group) {
  const id = group.dataset.companion;
  const outputs = JSON.parse(group.dataset.outputs);
  const memory = JSON.parse(group.dataset.memory);
  const build = document.getElementById("pico-companion-build");
  const download = document.getElementById("pico-companion-download");
  const feedback = document.getElementById("pico-companion-feedback");
  const status = document.getElementById("pico-companion-status");
  const diagnostics = document.getElementById("pico-companion-diagnostics");
  const guide = document.getElementById("pico-companion-guide");
  const support = document.getElementById("pico-support-details");
  const supportCode = document.getElementById("pico-support-code");
  // Show the actual target adapter only when the learner asks to inspect it;
  // the lesson source and the browser executable never include this code.
  support.addEventListener("toggle", () => {
    if (support.open && !supportCode.textContent) {
      const {prefix,suffix} = picoTargetSupport(outputs, memory);
      supportCode.textContent = prefix + "\n# The current editor source is inserted here, unchanged.\n" + suffix + "\n";
    }
  });
  let worker, timer, url, captured;
  function snapshot() {
    const value = window.riscvWorkbench?.snapshot();
    if (!value?.curriculum || value.lesson.id !== id ||
        value.lesson.language !== "asm" || value.lesson.kind !== "program") return null;
    return value.source;
  }
  function clearDownload() {
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    download.hidden = true;
    download.removeAttribute("href");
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
    diagnostics.hidden = false;
    feedback.hidden = false;
    build.disabled = snapshot() === null;
  }
  function refresh() {
    const source = snapshot();
    group.hidden = source === null;
    if (source === null || (captured !== undefined && captured !== source)) {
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
  download.addEventListener("click", event => {
    if (captured === undefined || snapshot() !== captured) {
      event.preventDefault();
      refresh();
    }
  });
  build.addEventListener("click", () => {
    const source = snapshot();
    if (source === null) return;
    if (!source.trim()) return fail("Enter code in the lesson editor first.");
    stop();
    clearDownload();
    diagnostics.hidden = true;
    captured = source;
    feedback.hidden = false;
    build.disabled = true;
    status.textContent = "Building current code for Pico 2…";
    try {
      const active = new Worker(new URL("./build-worker.js", import.meta.url));
      worker = active;
      timer = setTimeout(() => fail("The firmware build timed out."), 30000);
      active.onmessage = ({data}) => {
        if (worker !== active || snapshot() !== captured) { refresh(); return; }
        if (data.error) return fail(data.error);
        stop();
        url = URL.createObjectURL(new Blob([data.firmware],{type:"application/octet-stream"}));
        download.href = url;
        download.hidden = false;
        guide.hidden = false;
        diagnostics.textContent = data.diagnostics;
        diagnostics.hidden = !data.diagnostics;
        const registers = [...new Set(outputs.map(output => output.register))];
        const list = registers.length > 1
          ? registers.slice(0,-1).join(", ") + " and " + registers.at(-1)
          : registers[0];
        const memoryLabels = memory.map(m=>m.label).join(", ");
        status.textContent = memory.length
          ? `Firmware ready. USB serial shows ${registers.length ? list + " and " : ""}the bytes at ${memoryLabels} at exit.`
          : registers.length
          ? `Firmware ready. USB serial shows the final value${registers.length===1?"":"s"} of ${list}.`
          : "Firmware ready. Program output appears over USB serial.";
        if (group.dataset.scope) status.textContent += " " + group.dataset.scope;
        build.disabled = false;
      };
      active.onerror = event => {
        if (worker === active) fail(event.message || "Could not start the firmware builder.");
      };
      active.postMessage({source:sharedPicoSource(captured, outputs, memory),filename:id+"-pico2.s"});
    } catch(error) { fail(error.message); }
  });
  window.addEventListener("pagehide", () => { stop(); clearDownload(); });
  refresh();
}
