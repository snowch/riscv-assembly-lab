// Copyright © 2026 Christopher Snow
import { pipelineSnapshot, cacheSnapshot, cacheStreams, stages } from "./performance-model.js";
const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const nav = (atStart, atEnd) => {
  element("model-prev").disabled = atStart;
  element("model-next").disabled = atEnd;
};
function controls(render, max, resetInputs) {
  let position = 0;
  const update = () => { render(position); nav(position === 0, position === max()); };
  element("model-prev").addEventListener("click", () => { if (position > 0) position--; update(); });
  element("model-next").addEventListener("click", () => { if (position < max()) position++; update(); });
  const restart = () => { position = 0; update(); };
  element("model-reset").addEventListener("click", restart);
  for (const input of resetInputs) input.addEventListener("change", restart);
  update();
}
export function mountPerformanceReference() {
  if (element("pipeline-count")) {
    const count = element("pipeline-count");
    const state = cycle => pipelineSnapshot(Number(count.value), cycle);
    controls(cycle => {
      const snapshot = state(cycle);
      text("pipeline-cycle", cycle);
      text("pipeline-completed", snapshot.completed);
      for (const stage of stages) {
        const cell = document.querySelector(`[data-stage="${stage}"]`);
        cell.textContent = snapshot.stages[stage] == null ? "—" : "I" + snapshot.stages[stage];
        cell.closest(".performance-stage").dataset.active = String(snapshot.stages[stage] != null);
      }
      text("pipeline-total", snapshot.total);
      text("pipeline-serial", 5 * snapshot.count);
      text("model-announcement", `Cycle ${cycle}; ${snapshot.completed} of ${snapshot.count} completed. ` +
        stages.map(stage => `${stage}: ${snapshot.stages[stage] == null ? "empty" : "I" + snapshot.stages[stage]}`).join(", "));
    }, () => state(0).total, [count]);
  } else if (element("cache-config")) {
    const config = element("cache-config"), stream = element("cache-stream");
    const addresses = () => cacheStreams[stream.value];
    controls(step => {
      const snapshot = cacheSnapshot(addresses(), config.value, step), event = snapshot.current;
      text("cache-step", step);
      for (const key of ["address", "block", "set", "tag"]) text("cache-" + key, event?.[key] ?? "—");
      text("cache-outcome", event ? (event.hit ? "Hit" : "Miss") : "—");
      text("cache-residents", event ? `[${event.tags.join(", ")}]` : "[]");
      text("cache-eviction", event?.eviction ? `Block ${event.eviction.block} · tag ${event.eviction.tag}` : "None");
      text("cache-hits", snapshot.hits);
      text("cache-misses", snapshot.misses);
      const finished = step === addresses().length;
      text("cache-next-label", finished ? "" : "Next address: ");
      text("cache-next-address", finished ? "Stream finished" : addresses()[step]);
      text("cache-prediction-copy", finished ? ". Compare counts or reset." : ". Predict its set, tag and outcome; press Next to check.");
      text("cache-address-stream", addresses().join(", "));
      text("cache-all-sets", snapshot.sets.map((set, i) => `Set ${i}: [${set.map(entry => entry.tag).join(", ")}]`).join("\n"));
      text("cache-history", snapshot.events.map((row, i) => `${i+1}: address ${row.address}, set ${row.set}, tag ${row.tag} — ${row.hit ? "Hit" : "Miss"}`).join("\n") || "No accesses.");
      text("model-announcement", event ? `Access ${step}: address ${event.address}, set ${event.set}, tag ${event.tag}, ${event.hit ? "hit" : "miss"}.` : "Cache empty; no accesses.");
    }, () => addresses().length, [config, stream]);
  }
}
