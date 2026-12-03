// Copyright © 2026 Christopher Snow
// Exact approved positive learner source; real guest kernel and direct user
// observations, no hidden reporter. Optional prepared disks for independent QEMU.
import assert from "node:assert/strict";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {build,execute,load} from "./course-runner.js";
import {createXv6} from "../site/xv6-checkpoint.mjs";
import * as runtime from "../site/vendor/runtime/riscv_emu_rust_wasm.js";
import {replaceGuestFile} from "../site/filesystem.js";
import {readElf} from "../site/course/elf.js";
import {contextCases,contextLabels} from "./fp-context-learner-cases.js";
const source=await readFile(new URL("../content/chapter-8/fp-process-context.s",import.meta.url),"utf8");
const kernel=await load("images/kernel"),disk=await load("images/fs.img");
const sha=v=>createHash("sha256").update(v).digest("hex");
const hex=n=>"0x"+BigInt.asUintN(64,n).toString(16).padStart(16,"0");
const syms=elf=>Object.fromEntries([...readElf(elf).symbols].map(([n,s])=>[n,Number(s.value)]));
assert.equal(sha(kernel),"9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4");
const ksym=syms(kernel),kernelNames=["swtch","fp_save","fp_restore","exit","sleep","wait"];
async function startRestored(elf,entry){
 const restored=await createXv6(runtime,{kernel,disk,runtimeBytes:await load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm"),checkpoint:{metadata:JSON.parse(await readFile(new URL("../site/images/boot-checkpoint.json",import.meta.url),"utf8")),bytes:await load("images/boot-checkpoint.bin")},runDisk:replaceGuestFile(disk,"workbench",elf)});
 assert.ok(restored.restored);const vm=restored.vm;
 let output="",sent=false;
 for(let i=0;i<1200;i++){
  if(sent&&vm.run_until_breakpoints(new BigUint64Array([BigInt(entry)]),100000))return {vm,output};
  if(!sent)vm.run_cycles(100000);
  for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
  if(!sent&&output.endsWith("$ ")){for(const byte of new TextEncoder().encode("workbench; echo __COURSE_DONE__\n"))vm.put_input(byte);sent=true;}
 }
 vm.free();throw new Error("Restored guest did not enter the linked learner program");
}
for(const fixture of contextCases(source)){
 const b=await build(fixture.source,{id:"source-to-machine",kind:"program",language:"asm"});assert.equal(b.program,fixture.source);
 const usym=syms(b.elf),runDisk=replaceGuestFile(disk,"workbench",b.elf);
 const identity={name:fixture.name,sourceSHA256:sha(fixture.source),elfSHA256:sha(b.elf),kernelSHA256:sha(kernel),originalDiskSHA256:sha(disk),runDiskSHA256:sha(runDisk),userSymbols:usym,kernelSymbols:Object.fromEntries(kernelNames.map(n=>[n,ksym[n]])),parent:fixture.parent,child:fixture.child};
 if(process.env.PREPARE_CONTEXT){
  const dir=join(process.env.PREPARE_CONTEXT,fixture.name);await mkdir(dir,{recursive:true});await writeFile(join(dir,"identity.json"),JSON.stringify(identity));await writeFile(join(dir,"fs.img"),runDisk);await writeFile(join(dir,"workbench.elf"),b.elf);
 }
 for(const mode of ["cold","restored"]){
  const r=mode==="cold"?execute(b.elf,{debugEntry:b.entry}):await startRestored(b.elf,b.entry);
  assert.ok(r.vm);const vm=r.vm;let output=r.output;
  try{
   const counts=Object.fromEntries(kernelNames.map(n=>[n,0])),spaces=[],rows=[],exits=[];
   const countsSince=[];
   const stops=target=>new BigUint64Array([BigInt(target),...kernelNames.map(n=>BigInt(ksym[n]))]);
   for(let i=0;i<contextLabels.length;i++){
    const label=contextLabels[i],pc=BigInt(usym[label]),before={...counts};
    let hit=false;
    for(let k=0;k<2000;k++){
      if(!vm.run_until_breakpoints(stops(pc),100000))continue;
      const actual=vm.read_pc();
      if(actual===pc){hit=true;break;}
      const name=kernelNames.find(n=>BigInt(ksym[n])===actual);assert.ok(name);counts[name]++;
      if(name==="exit")exits.push(Number(vm.read_register(10)));
    }
    assert.ok(hit,label);
    const raw=vm.read_user_fp_state();assert.equal(raw.length,35);assert.deepEqual(raw,vm.read_user_fp_state());
    const expected=i===0||i===1||i===4?fixture.parent:fixture.child;
    assert.equal(hex(raw[3]),"0x"+expected[0]);assert.equal(hex(raw[5]),"0x"+expected[1]);assert.equal(raw[1],BigInt((expected[2]<<5)|expected[3]));
    spaces.push(hex(raw[2]));
    const s0=Number(vm.read_register(8)),s1=Number(vm.read_register(9));
    let waitStatus=null;
    if(i===4){const error=new Uint8Array(1),word=vm.load_doubleword(BigInt(usym.child_status),error);assert.equal(error[0],0);waitStatus=Number(word&0xffffffffn);assert.equal(waitStatus,0);assert.equal(s1,rows[2].s0);}
    countsSince.push(Object.fromEntries(kernelNames.map(n=>[n,counts[n]-before[n]])));
    const row={fixture:fixture.name,mode,label,pc:hex(pc),addressSpace:spaces.at(-1),f0:hex(raw[3]),f2:hex(raw[5]),fcsr:hex(raw[1]),s0,s1,waitStatus,kernelHits:{...counts}};
    rows.push(row);console.log("ACTUAL",JSON.stringify(row));
   }
   assert.equal(spaces[0],spaces[4]);assert.equal(spaces[1],spaces[2]);assert.equal(spaces[2],spaces[3]);assert.notEqual(spaces[0],spaces[1]);
   assert.ok(rows[0].s0>0&&rows[2].s0>0);assert.equal(rows[1].s0,rows[0].s0);assert.notEqual(rows[2].s0,rows[0].s0);assert.equal(rows[3].s0,rows[2].s0);
   assert.ok(countsSince[1].wait&&countsSince[3].sleep&&countsSince[3].swtch&&countsSince[3].fp_save&&countsSince[3].fp_restore);
   assert.ok(countsSince[4].swtch&&countsSince[4].fp_save&&countsSince[4].fp_restore);
   assert.deepEqual(exits,[0]);
   let parentExit=false;for(let i=0;i<1200;i++){if(vm.run_until_breakpoints(new BigUint64Array([BigInt(ksym.exit)]),100000)){assert.equal(vm.read_register(10),0n);parentExit=true;break;}}
   assert.ok(parentExit);
   for(let i=0;i<1200&&!output.replaceAll("\r","").includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);}
   assert.match(output.replaceAll("\r",""),/\n__COURSE_DONE__\n/);console.log("SUMMARY",JSON.stringify({fixture:fixture.name,mode,identity,counts,countsSince,actualChildExit:0,actualParentExit:0,waitStatus:0}));
  }finally{vm.free();}
 }
}
