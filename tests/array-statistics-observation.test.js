import test from "node:test";
import assert from "node:assert/strict";
import {linkedStatsOutput,sampleStatsOutput,currentStatsOutput} from "../site/course/array-statistics-observation.js";
const lesson={id:"array-statistics",statsReference:true,kind:"program",language:"asm"};
const program=(empty=false)=>{
 const start=0x1000;
 const names=[["before",0],["values",8],["end_values",empty?8:48],["after",empty?8:48],["out_before",empty?16:56],["out",empty?24:64],["out_after",empty?48:88]];
 return {elf:{tables:new Map([["symbols",[...names.map(([name,i])=>({name,value:start+i,section:0,info:0,size:0})),{name:"inspect_result",value:0x2000,section:1,info:0,size:0}]]]),sections:[{type:1,flags:3,address:start,size:empty?56:96},{type:1,flags:6,address:0x2000,size:32}]},segments:[{flags:2,address:start,fileSize:empty?56:96}]};
};
const identity={source:"source",elf:"elf"};
test("ordinary linked assessment observes only the explicit fixed-size result and guard windows",()=>{
 for(const empty of [false,true]){
  const {elf,segments}=program(empty),binding=linkedStatsOutput(lesson,elf,segments);
  assert.deepEqual(binding.missing,[]);
  assert.equal(binding.windows.out.length,24);
  assert.equal(binding.windows.after.length,8);
  const reads=[];
  const sample=sampleStatsOutput({lesson,binding,identity,pc:0x2000,runRevision:1,pauseId:1,observe:(address,n)=>{reads.push([Number(address),n]);return Array(n).fill(0);}});
  assert.deepEqual(reads,Object.values(binding.windows).map(v=>[v.address,v.length]));
  const view={source:"own",buildSource:"own",build:{statsOutputBinding:binding,statsIdentity:identity},state:{statsOutput:sample,registers:{s0:"0",s1:"0",s2:"0"}},paused:true,pc:"8192",runRevision:1,pauseId:1};
  assert.ok(currentStatsOutput(view).windows.out);
  assert.equal(currentStatsOutput({...view,stale:true}),null);
  assert.equal(currentStatsOutput({...view,source:"edited"}),null);
  assert.equal(currentStatsOutput({...view,pauseId:2}),null);
  assert.equal(currentStatsOutput({...view,build:{...view.build,statsIdentity:{...identity,elf:"different"}}}),null);
 }
});
test("a normal renamed data label exposes missing-symbol status, not inferred output",()=>{
 const {elf,segments}=program();
 elf.tables.get("symbols").find(s=>s.name==="out").name="my_result";
 const binding=linkedStatsOutput(lesson,elf,segments);
 assert.deepEqual(binding.missing,["out"]);assert.equal(binding.windows.out,undefined);
 assert.equal(linkedStatsOutput({...lesson,id:"hello-world"},elf,segments),null);
});
test("explicit project current observation binds actual assembly, linker, ELF and operation; selecting linker does not stale unchanged project",()=>{
 const {elf,segments}=program(),binding=linkedStatsOutput(lesson,elf,segments);
 const id={source:"entry",elf:"elf",linker:"ld",projectSHA256:"project",projectOperation:3};
 const sample=sampleStatsOutput({lesson,binding,identity:id,pc:0x2000,runRevision:1,pauseId:1,observe:(_addr,n)=>Array(n).fill(0)});
 const project={entry:"lesson.s",artifact:{files:[{name:"lesson.s",sha256:"entry"},{name:"user.ld",sha256:"ld"}],buildOptions:{linkerScript:"user.ld"},elf:{sha256:"elf"}}};
 const v={source:"linker selected",buildSource:"entry",build:{statsOutputBinding:binding,statsIdentity:id,project},state:{statsOutput:sample,registers:{s0:"0",s1:"0",s2:"0"}},paused:true,pc:"8192",runRevision:1,pauseId:1};
 assert.ok(currentStatsOutput(v));
 assert.equal(currentStatsOutput({...v,stale:true}),null);
 assert.equal(currentStatsOutput({...v,build:{...v.build,statsIdentity:{...id,projectOperation:4}}}),null);
 assert.equal(currentStatsOutput({...v,build:{...v.build,project:{...project,artifact:{...project.artifact,files:[{name:"lesson.s",sha256:"entry"},{name:"user.ld",sha256:"changed"}]}}}}),null);
});
test("ordinary C caller samples only its exact allocated observed struct; ABI uses own named output",()=>{
 const c={...lesson,id:"separate-caller"};
 const base=0x1000;
 const elf={tables:new Map([["symbols",[{name:"observed",value:base,size:40,section:0,info:1},{name:"inspect_result",value:0x2000,section:1,info:0,size:0}]]]),sections:[{type:1,flags:3,address:base,size:40},{type:1,flags:6,address:0x2000,size:32}]};
 const binding=linkedStatsOutput(c,elf,[{flags:2,address:base,fileSize:40}],["start.s","caller.c","stats.s","user.ld"]);
 assert.equal(binding.profile,"c-caller");assert.deepEqual(binding.missing,[]);
 assert.deepEqual(binding.windows,{observed:{address:base,length:40}});
 const calls=[],sample=sampleStatsOutput({lesson:c,binding,identity,pc:0x2000,runRevision:1,pauseId:1,observe:(a,n)=>{calls.push([Number(a),n]);return Array(n).fill(0);}});
 assert.deepEqual(calls,[[base,40]]);assert.equal(sample.windows.observed.bytes.length,40);
 const abi=program();const abiBinding=linkedStatsOutput(c,abi.elf,abi.segments,["start.s","stats.s","user.ld"]);
 assert.equal(abiBinding.profile,"abi-caller");assert.equal(abiBinding.windows.out.length,24);
 assert.equal(abiBinding.windows.observed,undefined);
});
test("current multi-file assessment identity verifies every actual artifact file",()=>{
 const {elf,segments}=program(),binding=linkedStatsOutput(lesson,elf,segments),files=[{name:"lesson.s",sha256:"entry"},{name:"caller.c",sha256:"caller"},{name:"user.ld",sha256:"ld"}];
 const id={source:"entry",elf:"elf",linker:"ld",files,projectSHA256:"project",projectOperation:3};
 const sample=sampleStatsOutput({lesson,binding,identity:id,pc:0x2000,runRevision:1,pauseId:1,observe:(_addr,n)=>Array(n).fill(0)});
 const project={entry:"lesson.s",artifact:{files,buildOptions:{linkerScript:"user.ld"},elf:{sha256:"elf"}}};
 const v={source:"caller selected",buildSource:"entry",build:{statsOutputBinding:binding,statsIdentity:id,project},state:{statsOutput:sample,registers:{s0:"0",s1:"0",s2:"0"}},paused:true,pc:"8192",runRevision:1,pauseId:1};
 assert.ok(currentStatsOutput(v));
 assert.equal(currentStatsOutput({...v,build:{...v.build,project:{...project,artifact:{...project.artifact,files:files.map(f=>f.name==="caller.c"?{...f,sha256:"edit"}:f)}}}}),null);
});
