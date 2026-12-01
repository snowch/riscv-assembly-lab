// Isolated #103 technical worker, outside the course release and learner UI.
import init, { ChapterXHartPair } from "./riscv_emu_rust_wasm.js";

const runtime = init();
let machine, project, state = "empty", generation = 0, active = 0;
let steps = 0;

function observation() {
  if (!machine) return null;
  const harts = [0, 1].map(hart => Array.from(machine.snapshot(hart), String));
  return { harts, steps, counter: machine.read_ram(BigInt(project.symbols.counter)).toString(),
    lock: (machine.read_ram(BigInt(project.symbols.lock)) & 0xffffffffn).toString(),
    done: machine.read_ram(BigInt(project.symbols.done)).toString(),
    sourceSHA256: project.sourceSHA256, elfSHA256: project.elfSHA256 };
}

function publish(type, id, extra = {}) {
  postMessage({ type, id, generation, state, observation: observation(), ...extra });
}

function stop() {
  active += 1;
}

function resetMachine() {
  stop();
  if (machine) machine.free();
  machine = undefined;
  machine = ChapterXHartPair.load(new Uint8Array(project.elf));
  generation += 1;
  steps = 0;
  state = "ready";
}

function startRun(data) {
  if (state !== "ready") throw new Error("A fresh ready state is required");
  if (!Number.isInteger(data.budget) || data.budget <= 0 || data.budget > 100000) {
    throw new Error("Invalid technical step budget");
  }
  const order = data.order;
  if (!Array.isArray(order) || order.length === 0 || order.some(hart => ![0, 1].includes(hart))) {
    throw new Error("Invalid technical schedule");
  }
  stop();
  const ticket = active;
  state = "running";
  let selected = 0;
  function chunk() {
    if (ticket !== active || state !== "running") return;
    try {
      for (let n = 0; n < 16 && selected < data.budget; n++) {
        const hart = order[selected % order.length];
        if (!machine.step(hart)) throw new Error("Selected Step rejected");
        selected += 1;
        steps += 1;
        if (machine.snapshot(0)[0] === BigInt(project.symbols.inspect_result)) {
          state = "linked-result";
          publish("terminal", data.id, { selected });
          return;
        }
      }
      if (selected === data.budget) {
        state = "bounded-no-result";
        publish("terminal", data.id, { selected });
      } else {
        publish("progress", data.id, { selected });
        setTimeout(chunk, 0);
      }
    } catch (error) {
      state = "error";
      publish("error", data.id, { error: String(error) });
    }
  }
  setTimeout(chunk, 0);
}

self.onmessage = async ({ data }) => {
  let pendingLoad = null;
  try {
    if (data.command === "load") {
      stop();
      const ticket = active;
      pendingLoad = ticket;
      if (machine) machine.free();
      machine = undefined;
      project = undefined;
      state = "loading";
      const response = await fetch(data.path);
      if (!response.ok) throw new Error("Missing technical project");
      const loaded = await response.json();
      await runtime;
      if (ticket !== active) return;
      pendingLoad = null;
      project = loaded;
      resetMachine();
      publish("ready", data.id);
    } else if (data.command === "reset") {
      if (!project) throw new Error("Load a project first");
      resetMachine();
      publish("ready", data.id);
    } else if (data.command === "step") {
      if (state !== "ready" || !machine.step(data.hart)) throw new Error("Selected Step unavailable");
      steps += 1;
      publish("step", data.id);
    } else if (data.command === "run") {
      startRun(data);
    } else if (data.command === "cancel") {
      if (state !== "running") throw new Error("No active run");
      stop();
      state = "cancelled";
      publish("cancelled", data.id);
    } else {
      throw new Error("Unknown technical command");
    }
  } catch (error) {
    if (pendingLoad !== null && pendingLoad !== active) return;
    if (data.command === "load" || data.command === "reset") state = "error";
    publish("error", data.id, { error: String(error) });
  }
};
