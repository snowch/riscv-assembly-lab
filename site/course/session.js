// Copyright © 2026 Christopher Snow
import {
  acquireRunner,
  releaseRunner,
  freeRunner,
  runnerPhase,
} from "../runner-controls.mjs";
export class Session {
  constructor(onEvent) {
    this.onEvent = onEvent;
    this.worker = null;
    this.timer = null;
    this.cancelled = false;
    this.epoch = 0;
    this.projectGeneration = 0;
    this.projectOperation = null;
    this.captureReady = false;
    this.currentPhase = "idle";
    addEventListener("runner-free", () => {
      if (this.worker || this.preparing) this.stop(true, false);
    });
  }
  async start(payload, { showIntro = true } = {}) {
    this.stop(false);
    this.cancelled = false;
    this.preparing = true;
    this.projectOperation = payload.project?.buildOptions ? ++this.projectGeneration : null;
    this.currentPhase = "loading";
    const epoch = ++this.epoch;
    let prepared;
    try {
      prepared = await acquireRunner({ showIntro });
      if (epoch !== this.epoch)
        throw new DOMException("Run cancelled", "AbortError");
    } catch (error) {
      if (epoch === this.epoch) {
        this.preparing = false;
        this.onEvent({
          type: error.name === "AbortError" ? "stopped" : "error",
          message: error.message,
          runtimeLoad: !!error.runtimeLoad,
        });
      }
      throw error;
    }
    this.preparing = false;
    return new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
      const fail = (message) => {
        if (epoch !== this.epoch) return;
        const rejectCurrent = this.reject;
        this.onEvent({ type: "error", message, runtimeLoad: true,
          ...(this.projectOperation !== null ? {projectOperation:this.projectOperation} : {}) });
        if (epoch === this.epoch) this.stop(false);
        rejectCurrent?.(new Error(message));
      };
      this.deadline = (ms, message) => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => fail(message), ms);
      };
      try {
        this.worker = new Worker(new URL("./worker.js", import.meta.url));
      } catch (error) {
        fail(error.message);
        return;
      }
      this.deadline(
        120000,
        "Loading timed out. Try again when your connection is available.",
      );
      this.worker.onmessage = ({ data }) => {
        if (epoch !== this.epoch ||
            (this.projectOperation !== null && data.projectOperation !== this.projectOperation)) return;
        if (data.type === "phase") {
          this.currentPhase = data.phase;
          runnerPhase(
            {
              loading: "Starting",
              building: "Building",
              running: "Running",
              paused: "Paused",
            }[data.phase] || "Working",
          );
          if (data.phase === "building")
            this.deadline(
              15000,
              "Compilation and linking timed out. Simplify the edit and try again.",
            );
          if (data.phase === "running")
            this.deadline(
              35000,
              "Execution timed out. Check the loop or use Stop.",
            );
          if (data.phase === "paused") clearTimeout(this.timer);
        }
        if (data.type === "built") {
          if (data.retainProjectCapture) this.captureReady = true;
          this.deadline(120000, "Loading the CPU timed out. Try again.");
        }
        if (data.type === "project-ready" || (data.type === "done" && data.retainProjectCapture)) {
          // The worker has only an assembly capture left. Release the shared
          // runner owner without discarding that capture. The inactivity/free
          // event or explicit Stop still terminates it; relink must reacquire.
          this.currentPhase = "project-ready";
          this.captureReady = true;
          clearTimeout(this.timer);
          const resolveCurrent = this.resolve;
          this.resolve = this.reject = null;
          releaseRunner();
          this.onEvent(data);
          resolveCurrent?.();
          return;
        }
        const resolveCurrent = this.resolve, rejectCurrent = this.reject;
        this.onEvent(data);
        if (data.type === "done") {
          if (epoch === this.epoch) this.stop(false);
          resolveCurrent?.();
        } else if (data.type === "error") {
          if (epoch === this.epoch) this.stop(false);
          rejectCurrent?.(new Error(data.message));
        }
      };
      this.worker.onerror = (event) => {
        event.preventDefault();
        fail(event.message || "The execution worker stopped unexpectedly.");
      };
      this.worker.postMessage({ ...payload, prepared,
        ...(this.projectOperation !== null ? {projectOperation:this.projectOperation} : {}) });
    });
  }
  get hasProjectCapture() {
    return !!this.worker && this.captureReady &&
      ["project-ready","paused"].includes(this.currentPhase);
  }
  async relinkProject(payload) {
    if (!this.hasProjectCapture)
      throw new Error("Assemble the current project before relinking.");
    if (!payload?.project?.buildOptions || !["link","run"].includes(payload.projectMode ?? "run"))
      throw new Error("Select a link or run on the current explicit project.");
    const epoch = this.epoch, worker = this.worker;
    const needsAcquire = this.currentPhase === "project-ready";
    this.projectOperation = ++this.projectGeneration;
    this.captureReady = false;
    this.currentPhase = "relinking";
    clearTimeout(this.timer);
    // A relink explicitly replaces a paused machine, never resumes it.
    const resolvePrevious = this.resolve;
    this.resolve = this.reject = null;
    resolvePrevious?.();
    if (needsAcquire) {
      this.preparing = true;
      try {
        await acquireRunner({showIntro:false});
        if (epoch !== this.epoch || worker !== this.worker)
          throw new DOMException("Run cancelled", "AbortError");
      } catch(error) {
        if (epoch === this.epoch) {
          this.preparing = false;
          this.onEvent({type:error.name === "AbortError" ? "stopped" : "error",
            message:error.message,runtimeLoad:!!error.runtimeLoad,projectOperation:this.projectOperation});
          this.stop(false);
        }
        throw error;
      }
      this.preparing = false;
    }
    return new Promise((resolve,reject) => {
      this.resolve = resolve;
      this.reject = reject;
      this.deadline?.(15000,"Linking timed out. Simplify the edit and try again.");
      this.send({ ...payload, action:"project-relink" });
    });
  }
  send(message) {
    this.worker?.postMessage({...message,
      ...(this.projectOperation !== null ? {projectOperation:this.projectOperation} : {})});
  }
  setBreakpoints(selection) {
    this.send({ action: "breakpoints", selection });
  }
  setWatches(watches) {
    this.send({ action: "watches", watches });
  }
  inspect() {
    this.send({ action: "inspect" });
  }
  selectHart(hart) {
    this.send({ action: "select-hart", hart });
  }
  step() {
    this.send({ action: "step" });
  }
  continue() {
    this.send({ action: "continue" });
    this.deadline?.(35000, "Execution timed out.");
  }
  stop(notify = true, release = true) {
    const preparing = this.preparing;
    const releasedCapture = this.currentPhase === "project-ready";
    this.epoch++;
    this.preparing = false;
    const reject = this.reject;
    this.resolve = null;
    this.reject = null;
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.captureReady = false;
    this.currentPhase = "idle";
    this.projectOperation = null;
    if (release && !releasedCapture) {
      if (preparing) freeRunner().catch(() => {});
      else releaseRunner();
    }
    if (notify) {
      this.cancelled = true;
      reject?.(new Error("Stopped"));
      this.onEvent({ type: "stopped" });
    }
  }
}
