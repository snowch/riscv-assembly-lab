// Copyright © 2026 Christopher Snow
import { decorateRunner, mountRunnerPanel } from "./header-controls.mjs";
import { mountRuntimeRecovery } from "./runtime-recovery.mjs";
import { saveReadingState } from "./experiment-state.mjs";
const choices = [5, 15, 30, 60],
  key = "riscv-assembly-lab:runner-idle",
  introKey = "riscv-assembly-lab:runner-intro:1";
let port,
  host,
  retiring,
  sequence = 0,
  phase = "Stopped",
  ready = false,
  busy = false,
  origin,
  lastInitiator,
  minutes = 30;
const requests = new Map();
try {
  const saved = Number(localStorage.getItem(key));
  if (choices.includes(saved)) minutes = saved;
} catch {}
const button = document.querySelector("#code-runner-open"),
  summary = document.querySelector("#runner-summary");
document.addEventListener(
  "click",
  (event) => {
    const control = event.target.closest("button");
    if (
      control &&
      (control.closest("#workbench") ||
        control.id === "run" ||
        control === button)
    )
      lastInitiator = control;
  },
  true,
);
document.addEventListener(
  "keydown",
  (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter")
      lastInitiator = document.querySelector("#run");
  },
  true,
);
const dialog = document.createElement("section");
dialog.id = "code-runner-dialog";
dialog.setAttribute("aria-labelledby", "runner-title");
dialog.innerHTML = `<div class="status-heading"><h2 id="runner-title">Code runner</h2><button type="button" data-close>Close</button></div><p data-state role="status">Stopped</p><p>The browser assembler, C compiler and emulator use this device’s CPU and memory. Prepared tools make later runs faster. Each browser run starts a fresh emulated machine. Pico 2 firmware builds do not run the physical board.</p><label class="runner-timeout" for="runner-idle">Keep ready between runs</label><select id="runner-idle" aria-describedby="runner-idle-note">${choices.map((n) => `<option value="${n}">${n} minutes</option>`).join("")}</select><p class="runner-setting-note" id="runner-idle-note">Frees prepared-tool memory after this time without a run. Saved in this browser.</p><div class="status-actions"><button type="button" data-start>Start code runner</button><button type="button" data-stop hidden>Free memory</button></div><p class="runner-setting-note">Free memory keeps your code, predictions, results and saved projects. Browsers do not provide reliable per-runner CPU percentages or total memory measurements.</p>`;
document.body.append(dialog);
const runnerPanel = mountRunnerPanel(button, dialog);
// Availability announcements are independent of execution progress, which
// continues to be announced by the workbench and the open runner dialog.
const announcement = document.createElement("div");
announcement.className = "lab-header-status-announcement";
announcement.setAttribute("role", "status");
document.body.append(announcement);
const intro = document.createElement("dialog");
intro.id = "runner-intro";
intro.setAttribute("aria-labelledby", "runner-intro-title");
intro.innerHTML =
  '<h2 id="runner-intro-title">Code runs on your device</h2><p>The browser assembler, C compiler and emulator use this device’s CPU and memory. Preparing the tools once makes later runs faster. Each browser run starts a fresh emulated machine. Pico 2 firmware builds do not run the physical board.</p><p data-time></p><p>Use Code runner in the header to change the time or free memory sooner. Your code, predictions and saved projects are kept.</p><button type="button" class="primary" data-continue>Continue run</button><button type="button" data-settings>Runner settings</button>';
document.body.append(intro);
export const runtimeRecovery = mountRuntimeRecovery({
  save: saveReadingState,
  beforeOpen() {
    const focus = intro.open
      ? origin
      : runnerPanel.opened()
        ? button
        : document.activeElement;
    if (intro.open) intro.close("cancel");
    if (runnerPanel.opened()) runnerPanel.close();
    return lastInitiator?.isConnected ? lastInitiator : focus;
  },
  runLabel: "Build & Run",
});
function render(state = { phase, ready, busy }) {
  const focusedAction = document.activeElement;
  const wasActive = ready || busy || phase === "Starting";
  ({ phase, ready, busy } = state);
  if (summary.textContent !== phase) summary.textContent = phase;
  const availability = phase === "Could not start" ? "unavailable"
    : busy || phase === "Starting" ? "busy"
      : ready ? "ready" : "neutral";
  const detail = availability === "unavailable" ? "unavailable"
    : availability === "busy" ? (!ready ? "initialising" : "busy")
      : availability === "ready" ? "ready" : "not initialised";
  button.dataset.runnerAvailability = availability;
  button.dataset.runnerDetail = detail;
  decorateRunner(button);
  // External-only routes intentionally hide this tool. Do not announce a
  // status for an action that is unavailable on the current page.
  announcement.hidden = !button.getClientRects().length;
  if (!announcement.hidden && announcement.textContent !== "Code runner: " + detail)
    announcement.textContent = "Code runner: " + detail;
  const stateText = dialog.querySelector("[data-state]");
  if (stateText.textContent !== phase) stateText.textContent = phase;
  dialog.querySelector("[data-start]").hidden = ready;
  dialog.querySelector("[data-start]").disabled = busy || phase === "Starting";
  dialog.querySelector("[data-stop]").hidden =
    !ready && phase !== "Starting" && !busy;
  dialog.querySelector("[data-stop]").textContent = busy
    ? "Stop code and free memory"
    : "Free memory";
  if (runnerPanel.opened() && dialog.contains(focusedAction) &&
      (focusedAction.closest("[hidden]") || focusedAction.disabled))
    dialog.querySelector("[data-close]").focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent("code-runner-state", { detail: state }));
  if (!ready && phase.startsWith("Stopped") && wasActive && !retiring)
    window.dispatchEvent(new Event("runner-free"));
}
function closeConnection(connection) {
  if (connection !== port) return;
  for (const job of requests.values()) {
    clearTimeout(job.timer);
    job.reject(new DOMException("Runner stopped", "AbortError"));
  }
  requests.clear();
  port?.close?.();
  host?.terminate?.();
  port = undefined;
  host = undefined;
  if (retiring?.connection === connection) {
    const pending = retiring;
    retiring = undefined;
    clearTimeout(pending.timer);
    pending.resolve();
  }
}
function connect() {
  if (port) return;
  const url = new URL("./runner-host.js", import.meta.url);
  try {
    if (typeof SharedWorker === "function") {
      host = new SharedWorker(url, { name: "riscv-tools:" + url.href });
      port = host.port;
      port.start();
    } else {
      host = new Worker(url);
      port = host;
    }
  } catch (error) {
    render({ phase: "Could not start", ready: false, busy: false });
    throw Object.assign(error, { runtimeLoad: true });
  }
  const connection = port;
  port.onmessage = ({ data }) => {
    if (connection !== port) return;
    if (data.closed) {
      closeConnection(connection);
      return;
    }
    if (data.state) {
      render(data.state);
      return;
    }
    const job = requests.get(data.id);
    if (!job) return;
    clearTimeout(job.timer);
    requests.delete(data.id);
    if (data.error) {
      const error = Object.assign(Error(data.error.message), data.error);
      job.reject(error);
    } else job.resolve(data.result);
  };
  port.onmessageerror = () => {
    if (connection !== port) return;
    if (retiring?.connection === connection) { render({ phase: "Stopped", ready: false, busy: false }); closeConnection(connection); return; }
    for (const job of requests.values()) {
      clearTimeout(job.timer);
      job.reject(
        Object.assign(
          Error("The browser could not read the prepared runner files."),
          { runtimeLoad: true },
        ),
      );
    }
    requests.clear();
    closeConnection(connection);
    render({ phase: "Could not start", ready: false, busy: false });
    runtimeRecovery.open();
  };
  host.onerror = (event) => {
    if (connection !== port) return;
    if (retiring?.connection === connection) {
      event.preventDefault?.();
      render({ phase: "Stopped", ready: false, busy: false });
      closeConnection(connection); return;
    }
    const required = [...requests.values()].some((job) =>
      ["prepare", "acquire"].includes(job.action),
    );
    event.preventDefault?.();
    for (const job of requests.values()) {
      clearTimeout(job.timer);
      job.reject(
        Object.assign(Error("The runner files could not be loaded."), {
          runtimeLoad: true,
        }),
      );
    }
    requests.clear();
    port = undefined;
    render({ phase: "Could not start", ready: false, busy: false });
    if (required) runtimeRecovery.open();
  };
  request("idle", { minutes }).catch(() => {});
}
function request(action, data = {}) {
  // A free request is acknowledged before the host's close notification.
  // A retry must never acquire the retiring host or be cancelled by its
  // subsequent close event. Old release/phase messages have no new owner.
  if (retiring && action !== "free") {
    if (action === "release" || action === "phase") return Promise.resolve();
    return retiring.promise.then(() => request(action, data));
  }
  connect();
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      requests.delete(id);
      reject(
        Object.assign(
          Error("Runner preparation timed out. Reconnect and try again."),
          { runtimeLoad: true },
        ),
      );
    }, 120000);
    requests.set(id, { action, resolve, reject, timer });
    port.postMessage({ id, action, ...data });
  });
}
let sessionAcknowledged = false;
function acknowledge() {
  sessionAcknowledged = true;
  try {
    localStorage.setItem(introKey, "1");
  } catch {}
}
async function firstUse() {
  let acknowledged = false;
  try {
    acknowledged = localStorage.getItem(introKey) === "1";
  } catch {}
  if (acknowledged || sessionAcknowledged || ready) return;
  origin = lastInitiator?.isConnected ? lastInitiator : document.activeElement;
  intro.querySelector("[data-time]").textContent =
    `The prepared tools are released after ${minutes} minutes without a run.`;
  intro.returnValue = "";
  intro.showModal();
  await new Promise((resolve, reject) =>
    intro.addEventListener(
      "close",
      () => {
        if (intro.returnValue === "continue") {
          acknowledge();
          resolve();
        } else reject(new DOMException("Run cancelled", "AbortError"));
      },
      { once: true },
    ),
  );
}
export async function acquireRunner({ showIntro = true } = {}) {
  if (showIntro) await firstUse();
  try {
    return await request("acquire");
  } catch (error) {
    if (error.runtimeLoad && error.name !== "AbortError")
      runtimeRecovery.open();
    throw error;
  }
}
export const releaseRunner = () =>
  port ? request("release").catch(() => {}) : Promise.resolve();
export const runnerPhase = (value) =>
  port && request("phase", { phase: value }).catch(() => {});
export const runnerStatus = () => ({ phase, ready, busy });
export async function freeRunner() {
  if (retiring) {
    window.dispatchEvent(new Event("runner-free"));
    return retiring.promise;
  }
  if (!port) {
    window.dispatchEvent(new Event("runner-free"));
    render({ phase: "Stopped", ready: false, busy: false });
    return;
  }
  const connection = port;
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  const close = () => {
    if (port !== connection) return;
    render({ phase: "Stopped", ready: false, busy: false });
    closeConnection(connection);
  };
  retiring = { connection, promise, resolve, timer: setTimeout(close, 5000) };
  // Mark the locally requested retirement before notifying active sessions.
  // The subsequent Stopped state is an acknowledgement, not a new cancel.
  window.dispatchEvent(new Event("runner-free"));
  try { await request("free"); } catch { close(); }
  return promise;
}
button.onclick = () => {
  if (runnerPanel.opened()) { runnerPanel.close(true); return; }
  origin = button;
  runnerPanel.open(button);
  if (port) request("status").catch(() => {});
};
dialog.querySelector("[data-start]").onclick = async () => {
  acknowledge();
  try {
    await request("prepare");
  } catch (error) {
    if (error.name !== "AbortError") runtimeRecovery.open();
  }
};
dialog.querySelector("[data-stop]").onclick = () => freeRunner();
dialog.querySelector("#runner-idle").value = String(minutes);
dialog.querySelector("#runner-idle").onchange = (event) => {
  minutes = Number(event.target.value);
  try {
    localStorage.setItem(key, String(minutes));
    dialog.querySelector("#runner-idle-note").textContent = "Frees prepared-tool memory after this time without a run. Saved in this browser.";
  } catch {
    dialog.querySelector("#runner-idle-note").textContent = "Frees prepared-tool memory after this time without a run. The browser could not save this setting.";
  }
  if (port) request("idle", { minutes }).catch(() => {});
};
intro.querySelector("[data-continue]").onclick = () => intro.close("continue");
intro.querySelector("[data-settings]").onclick = () => {
  intro.close("cancel");
  runnerPanel.open(button);
};
intro.addEventListener("cancel", (event) => {
  event.preventDefault();
  intro.close("cancel");
  origin?.focus();
});
addEventListener("pagehide", () => releaseRunner());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && port)
    request("status").catch(() => {});
});
window.riscvRunner = {
  status: runnerStatus,
  free: freeRunner,
  prepare: () => request("prepare"),
};

// A light status connection can attach to tools kept by another lesson. It downloads no WASM.
render();
request("status").catch(() => {});

intro.addEventListener("close", () =>
  setTimeout(() => {
    if (origin?.isConnected && !origin.disabled)
      origin.focus({ preventScroll: true });
    else {
      const status = document.getElementById("run-status");
      if (status) {
        status.tabIndex = -1;
        status.focus({ preventScroll: true });
      }
    }
  }, 0),
);
