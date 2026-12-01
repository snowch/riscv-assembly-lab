// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";
import {readFile} from "node:fs/promises";
function fields(address){const v=BigInt(address),sign=(v>>38n)&1n,upper=v>>39n;if(upper!==(sign?((1n<<25n)-1n):0n))throw Error("noncanonical Sv39");return {vpn2:Number(v>>30n&511n),vpn1:Number(v>>21n&511n),vpn0:Number(v>>12n&511n),offset:Number(v&4095n)};}
function walk(address,leaf=0xabcn){const f=fields(address);if(f.vpn2!==1||f.vpn1!==9||f.vpn0!==52)return null;return {entries:[0x100000n+BigInt(f.vpn2)*8n,0x200000n+BigInt(f.vpn1)*8n,0x300000n+BigInt(f.vpn0)*8n],physical:(leaf<<12n)+BigInt(f.offset)};}
test("11.6 exact conceptual Sv39 indices, canonicality, addresses and unmapped case",()=>{
 assert.deepEqual(fields(0x41234567n),{vpn2:1,vpn1:9,vpn0:52,offset:0x567});
 assert.deepEqual(walk(0x41234567n),{entries:[0x100008n,0x200048n,0x3001a0n],physical:0xabc567n});
 assert.equal(walk(0x41234000n).physical,0xabc000n);assert.equal(walk(0x41234fffn).physical,0xabcfffn);assert.equal(walk(0x41235000n),null);assert.throws(()=>fields(0x8000000000n));assert.deepEqual(fields(0xffffffc000000000n),{vpn2:256,vpn1:0,vpn0:0,offset:0});
});
const access=(p,op)=>p.V&&p.U&&!(p.W&&!p.R)&&((op==="read"&&p.R)||(op==="write"&&p.W)||(op==="execute"&&p.X));
test("11.7 simplified conceptual U permissions with MXR=0 and set A/D",()=>{
 const base={V:true,U:true,R:true,W:true,X:false};assert.equal(access(base,"read"),true);assert.equal(access(base,"write"),true);assert.equal(access(base,"execute"),false);
 assert.equal(access({...base,R:false},"write"),false);assert.equal(access({...base,U:false},"read"),false);assert.equal(access({...base,V:false},"read"),false);assert.equal(access({...base,W:false},"write"),false);assert.equal(access({...base,R:false,W:false,X:true},"read"),false);assert.equal(access({...base,R:false,W:false,X:true},"execute"),true);
});
const content = new URL("../content/chapter-11/", import.meta.url);
const config = JSON.parse(await readFile(new URL("tlb-sfence.json", content), "utf8"));
const {createTlbTimeline} = await import(new URL(config.model.implementation, content));
const {mappings, actions} = config.model;
const read = (va, asid = 0) => ({type:"read", va, asid});
const flush = (selectors = {}) => ({type:"flush", ...selectors});
const keys = state => state.cache.map(({vpn, asid}) => [vpn, asid]);
const run = script => {
  const timeline = createTlbTimeline(mappings, script);
  return {timeline, states: script.map(() => timeline.step())};
};
const cachedVPN = 0x41234n;
const otherVPN = 0x41235n;
const A = read(0x41234000n, 0);
const B = read(0x41234000n, 1);
const C = read(0x41235000n, 0);

test("11.8 authored timeline has actual conceptual stale mapping, selected invalidation and Back/Reset", () => {
  const {timeline, states} = run(actions);
  const observations = states.flatMap(state => state.lastAccess ? [state.lastAccess] : []);
  assert.deepEqual(observations.map(value => value.pa), [0xabc567n, 0xabc568n, 0xabc568n, 0xdef568n]);
  assert.deepEqual(observations.map(value => value.outcome), ["miss", "hit", "hit", "miss"]);
  assert.deepEqual([timeline.snapshot().hits, timeline.snapshot().misses], [2, 2]);
  const selectedInvalidation = timeline.back();
  assert.equal(selectedInvalidation.cursor, 5);
  assert.equal(selectedInvalidation.cache.length, 0);
  const stale = timeline.back();
  assert.equal(stale.cache[0].ppn, 0xabcn);
  assert.equal(stale.mappings[0].ppn, 0xdefn);
  timeline.back();
  const beforeEdit = timeline.back();
  assert.equal(beforeEdit.cursor, 2);
  assert.equal(beforeEdit.mappings[0].ppn, 0xabcn);
  assert.equal(beforeEdit.lastAccess.outcome, "hit");
  const initial = timeline.reset();
  assert.deepEqual([initial.cursor, initial.hits, initial.misses], [0, 0, 0]);
  assert.deepEqual(initial.cache, []);
  assert.equal(initial.mappings[0].ppn, 0xabcn);
  assert.equal(timeline.step().lastAccess.outcome, "miss");
});

test("11.8 selector-only, combined and global flushes match every supplied selector", () => {
  const asid = run([A, B, flush({asid:0}), B, A]).states;
  assert.deepEqual(keys(asid[2]), [[cachedVPN, 1]]);
  assert.equal(asid[3].lastAccess.outcome, "hit");
  assert.equal(asid[3].lastAccess.pa, 0x123000n);
  assert.equal(asid[4].lastAccess.outcome, "miss");
  const sameVPN = run([A, B, flush({vpn:cachedVPN}), B, A]).states;
  assert.deepEqual(sameVPN[2].cache, []);
  assert.deepEqual(sameVPN.slice(3).map(state => state.lastAccess.outcome), ["miss", "miss"]);
  const otherPage = run([A, C, flush({vpn:cachedVPN}), C, A]).states;
  assert.deepEqual(keys(otherPage[2]), [[otherVPN, 0]]);
  assert.equal(otherPage[3].lastAccess.outcome, "hit");
  assert.equal(otherPage[3].lastAccess.pa, 0x456000n);
  assert.equal(otherPage[4].lastAccess.outcome, "miss");
  const combined = run([A, B, flush({vpn:cachedVPN,asid:0}), B, A, flush(), C]).states;
  assert.deepEqual(keys(combined[2]), [[cachedVPN, 1]]);
  assert.equal(combined[3].lastAccess.outcome, "hit");
  assert.equal(combined[4].lastAccess.outcome, "miss");
  assert.deepEqual(combined[5].cache, []);
  assert.equal(combined[6].lastAccess.outcome, "miss");
  // This model has capacity two, so a separate run tests that an unrelated VPN
  // survives a VPN-only flush even when both same-VPN ASIDs were tested above.
  console.log("TLB selectors", JSON.stringify({
    asidOnly: asid.slice(2).map(state => state.lastAccess?.outcome ?? "flush"),
    vpnBoth: sameVPN.slice(2).map(state => state.lastAccess?.outcome ?? "flush"),
    vpnOther: otherPage.slice(2).map(state => state.lastAccess?.outcome ?? "flush"),
    combinedGlobal: combined.slice(2).map(state => state.lastAccess?.outcome ?? "flush"),
  }));
});

test("11.8 two-entry LRU eviction, Back reconstructs pre-eviction order and Reset starts empty", () => {
  const {timeline, states} = run([A, B, A, C, B]);
  assert.deepEqual(keys(states[2]), [[cachedVPN, 1], [cachedVPN, 0]]);
  assert.deepEqual(keys(states[3]), [[cachedVPN, 0], [otherVPN, 0]]);
  assert.equal(states[4].lastAccess.outcome, "miss");
  assert.deepEqual(keys(states[4]), [[otherVPN, 0], [cachedVPN, 1]]);
  assert.deepEqual([states[4].hits, states[4].misses], [1, 4]);
  assert.deepEqual(timeline.back(), states[3]);
  const prior = timeline.back();
  assert.deepEqual(keys(prior), [[cachedVPN, 1], [cachedVPN, 0]]);
  assert.deepEqual([prior.hits, prior.misses, prior.cursor], [1, 2, 3]);
  assert.deepEqual(timeline.step(), states[3]);
  assert.deepEqual(timeline.reset().cache, []);
  assert.deepEqual([timeline.snapshot().cursor,timeline.snapshot().hits,timeline.snapshot().misses], [0,0,0]);
  assert.equal(timeline.step().lastAccess.outcome, "miss");
  assert.deepEqual(keys(timeline.snapshot()), [[cachedVPN, 0]]);
  console.log("TLB LRU", "hit refreshes ASID 0; third mapping evicts ASID 1; Back restores previous order and Reset empties state");
});
