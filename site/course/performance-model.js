// Copyright © 2026 Christopher Snow
// Pure conceptual models. Neither function reads, steps or measures the emulator.
export const stages = ["IF", "ID", "EX", "MEM", "WB"];
export const pipelineCounts = [0, 1, 2, 3, 4, 5, 8];
export function pipelineSnapshot(count, cycle) {
  if (!pipelineCounts.includes(count)) throw new RangeError("Unsupported instruction count");
  const total = count === 0 ? 0 : count + stages.length - 1;
  if (!Number.isInteger(cycle) || cycle < 0 || cycle > total) throw new RangeError("Invalid model cycle");
  return {
    count, cycle, total, completed: Math.min(count, Math.max(0, cycle - 4)),
    stages: Object.fromEntries(stages.map((stage, index) => {
      const instruction = cycle - index;
      return [stage, instruction >= 1 && instruction <= count ? instruction : null];
    })),
  };
}
export const cacheStreams = Object.freeze({
  worked: Object.freeze([0, 64, 0, 64, 32, 0, 64]),
  fresh: Object.freeze([0, 32, 64, 0, 32, 64]),
});
export function cacheSnapshot(addresses, configuration, step) {
  const ways = configuration === "direct" ? 1 : configuration === "two-way" ? 2 : null;
  if (!ways || !Number.isInteger(step) || step < 0 || step > addresses.length)
    throw new RangeError("Invalid model configuration or step");
  const setCount = 4 / ways;
  const sets = Array.from({ length: setCount }, () => []);
  let hits = 0, misses = 0;
  const events = [];
  for (const address of addresses.slice(0, step)) {
    if (!Number.isSafeInteger(address) || address < 0) throw new RangeError("Invalid model address");
    const block = Math.floor(address / 16), set = block % setCount, tag = Math.floor(block / setCount);
    const residents = sets[set];
    const index = residents.findIndex(entry => entry.tag === tag);
    const hit = index >= 0;
    let eviction = null;
    if (hit) {
      hits++;
      residents.splice(index, 1);
    } else {
      misses++;
      if (residents.length === ways) eviction = residents.shift();
    }
    residents.push({ block, tag });
    events.push({ address, block, set, tag, hit, eviction, tags: residents.map(entry => entry.tag) });
  }
  return { step, hits, misses, sets, events, current: events.at(-1) ?? null };
}
