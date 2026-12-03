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
  four: Object.freeze([0,16,32,48,0,16,32,48]),
  alternating: Object.freeze([0,64,0,64]),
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

// Chapter VII conceptual arithmetic only. Callers supply the visible teaching
// inputs (or an explicitly mapped current, real observation). These functions
// never acquire a worker, decode arbitrary edited source, or assign actual
// hardware timing, physical addresses or speculative architectural state.
const limit = 24;
const finitePositive = value => Number.isFinite(value) && value > 0;
const boundedPosition = (step, length) => Number.isInteger(step) && step >= 0 && step <= length;
const modelList = values => Array.isArray(values) && values.length <= limit;
const byteAddress = address => Number.isSafeInteger(address) && address >= 0;
const branchString = outcomes => typeof outcomes === "string" && /^[TN]{0,24}$/.test(outcomes);

export function clockEstimate(count, cpi, ghz) {
  if (!Number.isSafeInteger(count) || count < 0 || !finitePositive(cpi) || !finitePositive(ghz))
    throw new RangeError("Invalid instruction count, assumed CPI or clock");
  const cycles = count * cpi, ns = cycles / ghz;
  if (![cycles, ns, 1 / cpi, ghz / cpi].every(Number.isFinite))
    throw new RangeError("Model reading is outside the finite range");
  return {cycles, ns, ipc:count ? 1/cpi : null, gips:count ? ghz/cpi : null};
}

// 7.3: instruction descriptors are a checked, explicit mapping of the
// displayed dependency lesson. If the actual dependencies change, the trace
// adapter must invalidate that mapping rather than guess from this schedule.
// One buffered IF slot; ID reads on the same cycle as WB. Forwarding allows
// ALU after EX and load after MEM. A stalled ID holds the subsequent IF.
export function hazardSchedule(operations, forwarding) {
  if (!modelList(operations) || typeof forwarding !== "boolean" ||
      operations.some(op => !op || !["alu","ld"].includes(op.type) ||
        !Array.isArray(op.src) || !op.src.every(reg => typeof reg === "string") ||
        typeof op.dest !== "string"))
    throw new RangeError("Invalid conceptual dependency sequence");
  const rows = [], writers = new Map();
  let ifStart = 1, earliestDecode = 2;
  for (const [index, op] of operations.entries()) {
    const decoded = Math.max(ifStart + 1, earliestDecode);
    let ready = decoded;
    const dependencies = [];
    for (const register of op.src) {
      const producer = writers.get(register);
      if (!producer) continue;
      const usable = forwarding ? (producer.load ? producer.mem : producer.ex) : producer.wb;
      ready = Math.max(ready, usable);
      dependencies.push({register, from:producer.index, usable});
    }
    const row = {index, if:[ifStart,decoded-1], id:[decoded,ready],
      ex:ready+1, mem:ready+2, wb:ready+3, load:op.type==="ld", dependencies};
    rows.push(row); writers.set(op.dest,row);
    ifStart = Math.max(ifStart+1,decoded);
    earliestDecode = ready+1;
  }
  const total = rows.at(-1)?.wb ?? 0;
  return {rows, total, stalls:total ? total-(rows.length+4) : 0};
}

export function hazardCycle(operations, forwarding, cycle) {
  const schedule = hazardSchedule(operations,forwarding);
  if (!boundedPosition(cycle,schedule.total)) throw new RangeError("Invalid hazard cycle");
  const at = (row,stage) => {
    const time = row[stage.toLowerCase()];
    return Array.isArray(time) ? cycle>=time[0] && cycle<=time[1] : time===cycle;
  };
  const active = {};
  for (const stage of stages) {
    const row = schedule.rows.find(row => at(row,stage));
    active[stage] = row ? {
      instruction:row.index+1,
      held:stage==="IF" && cycle>row.if[0] || stage==="ID" && cycle<row.id[1],
      dependencies:stage==="ID" ? row.dependencies.filter(dep => dep.usable>cycle) : []
    } : null;
  }
  return {cycle,total:schedule.total,stalls:schedule.stalls,completed:schedule.rows.filter(row=>row.wb<=cycle).length,stages:active};
}

// 7.4: only the specified two-cycle static prediction penalty; actual branch
// outcomes belong to the separately captured source, not these wrong-path slots.
export function staticBranchEstimate(outcomes, prediction) {
  if (!branchString(outcomes) || !["T","N"].includes(prediction))
    throw new RangeError("Invalid static branch model");
  const misses = Array.from(outcomes, outcome => Number(outcome!==prediction)).reduce((a,b)=>a+b,0);
  return {branches:outcomes.length,misses,penalty:2*misses};
}

export function predictorSnapshot(outcomes, bits, step) {
  if (!branchString(outcomes) || ![1,2].includes(bits) || !boundedPosition(step,outcomes.length))
    throw new RangeError("Expected up to 24 T/N outcomes and one or two bits");
  const events = [];
  let state=0, misses=0;
  for (const actual of outcomes.slice(0,step)) {
    const before = state;
    const prediction = before >= (bits===1?1:2) ? "T" : "N";
    const hit = prediction === actual;
    if (!hit) misses++;
    if (bits===1) state = actual==="T" ? 1 : 0;
    else if (actual==="T" && state<3) state++;
    else if (actual==="N" && state>0) state--;
    events.push({before,prediction,actual,hit,state,misses});
  }
  return {step,state,misses,hits:step-misses,accuracy:step ? (step-misses)/step : null,
    events,current:events.at(-1)??null};
}

export function lineLocalitySnapshot(addresses, line, step) {
  if (!modelList(addresses) || !addresses.every(byteAddress) || ![8,16,32].includes(line) ||
      !boundedPosition(step,addresses.length)) throw new RangeError("Invalid illustrative line model");
  const blocks = new Set(), events = [];
  let misses=0;
  for (const address of addresses.slice(0,step)) {
    const start = address - address%line, hit = blocks.has(start);
    if (!hit) { misses++; blocks.add(start); }
    events.push({address,start,block:start/line,hit});
  }
  return {step,line,misses,hits:step-misses,residentStarts:[...blocks],events,current:events.at(-1)??null};
}

// 7.8: this is a cold four-set direct model with aligned eight-byte read/write
// accesses. Memory writes count transactions, not bytes; no implicit flush.
export function writePolicySnapshot(accesses, policy, step) {
  if (!modelList(accesses) || !accesses.every(access => Array.isArray(access) && access.length===2 &&
      ["R","W"].includes(access[0]) && byteAddress(access[1]) && access[1]%8===0) ||
      !["wb-wa","wt-wa","wt-nwa"].includes(policy) || !boundedPosition(step,accesses.length))
    throw new RangeError("Invalid write-policy model");
  const slots=Array(4).fill(null),events=[];
  let fills=0,writes=0,misses=0;
  for (const [kind,address] of accesses.slice(0,step)) {
    const block=Math.floor(address/16),set=block%4,tag=Math.floor(block/4);
    const resident=slots[set],hit=resident?.block===block;
    const store=kind==="W",bypassed=!hit && store && policy==="wt-nwa";
    const eviction=!hit && !bypassed && resident ? {...resident} : null;
    if (!hit) misses++;
    if (store && policy!=="wb-wa") writes++;
    if (!bypassed) {
      if (!hit) {
        if (eviction?.dirty) writes++;
        fills++;
        slots[set]={block,tag,dirty:false};
      }
      if (store && policy==="wb-wa") slots[set].dirty=true;
    }
    events.push({kind,address,block,set,tag,hit,bypassed,eviction,fills,writes,
      resident:slots[set]?{...slots[set]}:null});
  }
  return {step,fills,writes,misses,hits:step-misses,slots,events,current:events.at(-1)??null};
}

// 7.9/7.11 use only the explicitly captured normalized offsets from the
// approved four-load stride task. Do not synthesize a trace from the source
// text or from the model parameters. An incompatible observed shape is not
// silently accepted as the authored model.
function strideOffsets(offsets) {
  return Array.isArray(offsets) && offsets.length===4 && [8,16,32].includes(offsets[1]) &&
    offsets.every((value,index)=>value===index*offsets[1]);
}
function directLineMisses(offsets, line) {
  const slots=Array(4).fill(null),events=[];
  let misses=0;
  for (const address of offsets) {
    const block=Math.floor(address/line), set=block%4, hit=slots[set]===block;
    if (!hit) { misses++; slots[set]=block; }
    events.push({address,block,set,hit});
  }
  return {misses,hits:offsets.length-misses,events};
}
export function observedStrideModel(offsets, line) {
  if (!strideOffsets(offsets) || ![16,32].includes(line))
    throw new RangeError("Expected observed four-load offsets for stride 8, 16 or 32");
  return directLineMisses(offsets,line);
}

export function issueSchedule(operations, outOfOrder, width=1) {
  if (!modelList(operations) || typeof outOfOrder!=="boolean" || ![1,2].includes(width) ||
      operations.some((op,index)=>!op || !Number.isInteger(op.latency) || op.latency<1 || op.latency>24 ||
        !Array.isArray(op.deps) || !op.deps.every(dep=>Number.isInteger(dep) && dep>=0 && dep<index)))
    throw new RangeError("Invalid conceptual issue sequence");
  const rows=operations.map((op,index)=>({index,issue:null,complete:null}));
  let cycle=1;
  while (rows.some(row=>row.issue===null)) {
    let offered=0;
    for (const row of rows) {
      if (row.issue!==null) continue;
      const op=operations[row.index];
      const ready=op.deps.every(dep=>rows[dep].complete!==null && rows[dep].complete<cycle);
      if (!ready) {
        if (!outOfOrder) break;
        continue;
      }
      row.issue=cycle;
      row.complete=cycle+op.latency-1;
      if (++offered===width) break;
    }
    cycle++;
  }
  return {rows,complete:rows.length?Math.max(...rows.map(row=>row.complete)):0};
}

// Names here are teaching labels, not actual physical registers in the
// functional emulator. A destination receives a fresh model name only after
// its source operands have read the old mapping.
export function renameRegisters(operations) {
  const register = name => typeof name==="string" && /^[a-z][a-z0-9]*$/.test(name);
  if (!modelList(operations) || operations.some(op=>!op || !Array.isArray(op.src) ||
      !op.src.every(register) || (op.dest!==null && !register(op.dest))))
    throw new RangeError("Invalid conceptual register names");
  const map=new Map();
  let next=0;
  return operations.map(op=>{
    const sources=op.src.map(name=>{
      if (!map.has(name)) map.set(name,`Pold(${name})`);
      return map.get(name);
    });
    const destination=op.dest===null?null:`Pnew${++next}`;
    if (destination!==null) map.set(op.dest,destination);
    return {sources,destination,mapping:Object.fromEntries(map)};
  });
}

export function integratedEstimate(trace, forwarding, line) {
  if (!trace || trace.count!==20 || !strideOffsets(trace.offsets) || trace.branches!=="TTTN" ||
      typeof forwarding!=="boolean" || ![8,16].includes(line))
    throw new RangeError("Observed trace does not match the specified four-iteration lesson model");
  const base=trace.count+4,raw=trace.offsets.length*(forwarding?1:4);
  const branch=staticBranchEstimate(trace.branches,"N").penalty;
  const misses=directLineMisses(trace.offsets,line).misses,cache=misses*5;
  return {base,raw,branch,misses,cache,total:base+raw+branch+cache};
}
