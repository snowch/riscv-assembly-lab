// Copyright © 2026 Christopher Snow
// Deterministic two-entry teaching model; no hardware TLB telemetry.
const capacity = 2;
const address = value => BigInt(value);
const sameKey = (entry, vpn, asid) => entry.vpn === vpn && entry.asid === asid;

function initialState(mappings) {
  return {
    mappings: mappings.map(({vpn, asid, ppn}) => ({vpn: address(vpn), asid, ppn: address(ppn)})),
    cache: [],
    hits: 0,
    misses: 0,
    lastAccess: null,
  };
}

function apply(state, action) {
  if (action.type === "edit") {
    const vpn = address(action.vpn);
    const asid = action.asid ?? 0;
    const ppn = address(action.ppn);
    const previous = state.mappings.findIndex(entry => sameKey(entry, vpn, asid));
    if (previous < 0) throw new RangeError("Edit a mapped page in the conceptual model.");
    const mappings = state.mappings.map((entry, index) => index === previous ? {...entry, ppn} : entry);
    return {...state, mappings, lastAccess: null};
  }
  if (action.type === "flush") {
    const vpn = action.vpn === undefined ? undefined : address(action.vpn);
    const asid = action.asid;
    const matches = entry => (vpn === undefined || entry.vpn === vpn)
      && (asid === undefined || entry.asid === asid);
    return {...state, cache: state.cache.filter(entry => !matches(entry)), lastAccess: null};
  }
  if (action.type !== "read") throw new RangeError("Unknown conceptual TLB action.");
  const va = address(action.va);
  const vpn = va >> 12n;
  const asid = action.asid ?? 0;
  const cache = [...state.cache]; // oldest first, most recently used last
  const cached = cache.findIndex(entry => sameKey(entry, vpn, asid));
  const hit = cached >= 0;
  const entry = hit ? cache.splice(cached, 1)[0]
    : state.mappings.find(candidate => sameKey(candidate, vpn, asid));
  if (!entry) throw new RangeError("Use a mapped page in the conceptual TLB model.");
  if (cache.length === capacity) cache.shift();
  cache.push({...entry});
  return {
    ...state,
    cache,
    hits: state.hits + Number(hit),
    misses: state.misses + Number(!hit),
    lastAccess: {
      va, asid, vpn, outcome: hit ? "hit" : "miss",
      pa: (entry.ppn << 12n) + (va & 4095n),
    },
  };
}

export function createTlbTimeline(mappings, actions) {
  const initial = structuredClone(mappings);
  const script = structuredClone(actions);
  let cursor = 0;
  let state = initialState(initial);
  const snapshot = () => ({cursor, ...structuredClone(state)});
  const rebuild = () => {
    state = script.slice(0, cursor).reduce(apply, initialState(initial));
    return snapshot();
  };
  return {
    snapshot,
    step() {
      if (cursor < script.length) {
        state = apply(state, script[cursor]);
        cursor++;
      }
      return snapshot();
    },
    back() {
      cursor = Math.max(0, cursor - 1);
      return rebuild();
    },
    reset() {
      cursor = 0;
      return rebuild();
    },
  };
}
