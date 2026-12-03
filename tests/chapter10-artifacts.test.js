// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {artifact,source,hash} from "./fixtures/chapter10-project.js";
const ids=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","fence-i-local","shared-counter-repair"];
test("actual bare-metal GNU objects/ELF, exact explicit source/linker/ISA flags, no execution claims",async()=>{
 for(const id of ids){const s=await source(id,"lesson.s"),script=await source(id,"lab.ld"),b=await artifact(s,script);assert.equal(b.manifest.source,hash(s));assert.equal(b.manifest.script,hash(script));assert.match(s,/^\.option norvc/m);assert.equal(b.asArgs[0],"-march=rv64ima_zicsr_zifencei");assert.equal(b.asArgs[1],"-mabi=lp64");}
});
test("actual assembly of all bounded source-edit cases and explicit reservation/FENCE.I variants",async()=>{
 const cases=[[0,0],[1,0],[5,0],[17,0],[3,7],[1,-1]];
 for(const id of ["reservation-retry","atomic-add","lock-acquire-release"]){const s=await source(id,"lesson.s"),ld=await source(id,"lab.ld");for(const [n,v] of cases){const p=s.replace(".equ COUNT,1",".equ COUNT,"+n).replace("counter: .dword 0","counter: .dword "+v);await artifact(p,ld);}}
 const dir="two-harts-shared-word",s=await source(dir,"lesson.s"),ld=await source(dir,"lab.ld");for(const v of [7,-1])await artifact(s.replace("counter: .dword 0","counter: .dword "+v),ld);
 for(const n of [0,2,1001])await assert.rejects(artifact(s.replace(".equ COUNT,1",".equ COUNT,"+n),ld),/Invalid bounded/);
 for(const n of ["lesson-failure-diagnostic.s","lesson-single-hart.s"])await artifact(await source("reservation-retry",n),await source("reservation-retry","lab.ld"));
 const f=await source("fence-i-local","lesson.s"),fl=await source("fence-i-local","lab.ld");
 for(const immediate of [9,5,-1]){const s=f.replace("addi a0,x0,9","addi a0,x0,"+immediate),b=await artifact(s,fl),first=b.parsed.symbols.get("first").value,second=b.parsed.symbols.get("second").value;assert.equal(b.parsed.view.getUint32(b.parsed.offset(first),true),0x00700513);assert.equal(b.parsed.view.getUint32(b.parsed.offset(second),true)>>>20,immediate&0xfff);assert.equal(b.parsed.view.getUint32(b.parsed.offset(b.parsed.entry+8),true),0x0000100f);}
 for(const n of ["lesson-atomic-reference.s","lesson-lr-reference.s","lesson-scaffold.s"])await artifact(await source("shared-counter-repair",n),await source("shared-counter-repair","lab.ld"));
});
