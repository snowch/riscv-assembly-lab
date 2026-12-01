// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";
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
function tlb(actions){const cache=[];let leaf=0xabcn,hits=0,misses=0;const rows=[];
 for(const a of actions){if(a.type==="edit")leaf=a.ppn;else if(a.type==="flush"){for(let i=cache.length-1;i>=0;i--)if(a.vpn===undefined||(cache[i].vpn===a.vpn&&(a.asid===undefined||cache[i].asid===a.asid)))cache.splice(i,1);}else{const vpn=a.va>>12n,offset=a.va&4095n,asid=a.asid??0,idx=cache.findIndex(x=>x.vpn===vpn&&x.asid===asid);let item;if(idx>=0){hits++;item=cache.splice(idx,1)[0];}else{misses++;item={vpn,asid,ppn:a.ppn??leaf};if(cache.length===2)cache.shift();}cache.push(item);rows.push({pa:(item.ppn<<12n)+offset,hits,misses});}}
 return {rows,cache};}
test("11.8 conceptual TLB stale mapping, scoped invalidate, ASID and LRU",()=>{
 const read=(va,asid=0,ppn)=>({type:"read",va,asid,ppn}),seq=[read(0x41234567n),read(0x41234568n),{type:"edit",ppn:0xdefn},read(0x41234568n),{type:"flush",vpn:0x41234n,asid:0},read(0x41234568n)];
 const r=tlb(seq);assert.deepEqual(r.rows.map(x=>x.pa),[0xabc567n,0xabc568n,0xabc568n,0xdef568n]);assert.deepEqual([r.rows.at(-1).hits,r.rows.at(-1).misses],[2,2]);
 const t=tlb([read(0x41234000n,0),read(0x41234000n,1,0x123n),{type:"flush",vpn:0x41234n,asid:0},read(0x41234000n,1),{type:"flush"},read(0x41234000n,1,0x123n)]);assert.equal(t.rows[2].hits,1);assert.equal(t.rows[3].misses,3);
 assert.deepEqual(tlb(seq.slice(0,2)).rows,r.rows.slice(0,2));assert.deepEqual(tlb(seq),r);
});
