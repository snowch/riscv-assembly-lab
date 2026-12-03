// Copyright © 2026 Christopher Snow
// Shared typed build-only contract, no dual-hart runtime activation.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {assets,factories} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {assembleProject,inspectAssembledProject,linkProject,validateProject,validateProjectRequest} from "../site/course/project-builder.js";
import {projectArchive,readProjectArchive,projectAssemblyIdentity,projectEvidenceArchive} from "../site/course/project-workspace.js";
import {source,hash} from "./fixtures/chapter10-project.js";
const bare=(files,hartCount=2)=>({entry:"lesson.s",files,buildOptions:{target:"bare-metal",hartCount,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
const lesson={id:"atomic-add",kind:"program",language:"asm",target:"bare-metal"};
const xFiles=async()=>Promise.all(["lesson.s","lab.ld"].map(async name=>({name,source:await source("atomic-add",name)})));
test("exact Chapter X visible assembly/linker typed build, artifact and source ZIP",async()=>{
 const input=bare(await xFiles()),snapshot=validateProject(input);
 assert.deepEqual(snapshot,input);
 assert.deepEqual(validateProjectRequest(input,lesson,"assemble"),input);
 const capture=await assembleProject(input,assets,factories),actual=await inspectAssembledProject(capture);
 assert.deepEqual(actual.buildOptions,input.buildOptions);
 assert.deepEqual(actual.files,input.files.map(f=>({name:f.name,sha256:hash(f.source)})));
 assert.deepEqual(actual.commands,[{tool:"GNU as",args:["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-g","lesson.s","-o","lesson.o"]}]);
 assert.equal(actual.objects[0].type,"ET_REL");assert.equal(actual.objects[0].machine,243);
 const built=await linkProject(capture),elf=readElf(built.elf),artifact=built.project.artifact;
 assert.equal(elf.entry,0x80000000);assert.equal(elf.entry,elf.symbols.get("_start").value);assert.equal(elf.view.getUint32(48,true)&6,0);
 assert.deepEqual(built.project.commands.at(-1),{tool:"GNU ld",args:["--no-relax","--require-defined=_start","-T","lab.ld","lesson.o","-o","project.elf"]});
 assert.equal(built.project.linkerScript,input.files[1].source);
 assert.equal(artifact.elf.entry,String(elf.entry));assert.equal(artifact.elf.sha256,hash(built.elf));
 assert.ok(artifact.elf.segments.some(s=>s.type===1&&BigInt(s.vaddr)===BigInt(elf.entry)));
 assert.equal(built.project.target,"bare-metal");assert.equal(built.project.hartCount,2);
 const restored=await readProjectArchive(projectArchive(input),bare(await xFiles(),1));
 const replay={entry:input.entry,files:input.files.map(f=>({name:f.name,source:restored.files[f.name]})),buildOptions:restored.buildOptions};
 assert.deepEqual(replay,input);
 const second=await linkProject(await assembleProject(replay,assets,factories));
 assert.equal(second.project.artifact.elf.sha256,artifact.elf.sha256);
 assert.equal(second.project.artifact.objects[0].sha256,artifact.objects[0].sha256);
 assert.ok((await projectEvidenceArchive(input,structuredClone(built))).size>0);
 assert.throws(()=>projectEvidenceArchive({...input,buildOptions:{...input.buildOptions,hartCount:1}},structuredClone(built)),/no longer match/);
 assert.notEqual(projectAssemblyIdentity(input),projectAssemblyIdentity({...input,buildOptions:{...input.buildOptions,hartCount:1}}));
 assert.notEqual(projectAssemblyIdentity(input),projectAssemblyIdentity({...input,files:input.files.map((f,i)=>i===0?{...f,source:f.source+"\n"}:f)}));
 assert.notEqual(projectAssemblyIdentity(input),projectAssemblyIdentity({...input,files:input.files.map((f,i)=>i===1?{...f,source:f.source+"\n"}:f)}));
 assert.notEqual(projectAssemblyIdentity(input),projectAssemblyIdentity({...input,buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}));
 // Building a two-hart artifact does not select or start a two-hart machine.
 assert.throws(()=>validateProjectRequest(input,lesson,"run"),/Two-hart execution is not qualified/);
});
test("unsupported typed profile, target, missing script and C rejected before tools",async()=>{
 const input=bare(await xFiles());
 const change=options=>({...input,buildOptions:{...input.buildOptions,...options}});
 for(const opts of [{target:"other"},{target:null},{march:"rv64gc"},{mabi:"lp64d"},{hartCount:0},{hartCount:3},{hartCount:"2"},{hartCount:undefined},{linkerScript:"absent.ld"},{assemblerRelax:true},{linkerRelax:true},{assemblerRelax:"off"}])
  assert.throws(()=>validateProject(change(opts)));
 assert.throws(()=>validateProject({...input,files:[...input.files,{name:"helper.c",source:"int helper(void){return 1;}"}]}),/assembly/);
 assert.throws(()=>validateProject({...input,files:[...input.files,{name:"second.ld",source:"ENTRY(_start)"}]}),/explicit .ld/);
 assert.throws(()=>validateProjectRequest(input,{...lesson,target:"xv6"},"link"),/match/);
 assert.throws(()=>validateProjectRequest(bare(input.files,1),lesson,"run"),/not yet qualified/);
 const xv6={...input,buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}};
 assert.throws(()=>validateProjectRequest(xv6,lesson,"link"),/match/);
 await assert.rejects(readProjectArchive(projectArchive(input),xv6),/archive target/);
 let calls=0;const unused={as:()=>{calls++;throw Error("unexpected tool");}};
 await assert.rejects(assembleProject(change({hartCount:3}),assets,unused),/hart count/);
 assert.equal(calls,0);
});
test("selected positive one-hart UART source is accepted only for existing qualified reference",async()=>{
 const files=await Promise.all(["lesson.s","lab.ld"].map(async name=>({name,source:await readFile(new URL("../content/chapter-12/boot-print/"+name,import.meta.url),"utf8")})));
 const input=bare(files,1),boot={id:"boot-print",kind:"program",language:"asm",target:"bare-metal",baremetalReference:true};
 assert.deepEqual(validateProjectRequest(input,boot,"run"),input);
 const built=await linkProject(await assembleProject(input,assets,factories));
 assert.equal(built.park,readElf(built.elf).symbols.get("park").value);
 assert.equal(built.project.artifact.buildOptions.hartCount,1);
});

test("separate 10.2 one-hart authored normal-success project retains actual named extent and typed options",async()=>{
 const files=await Promise.all(["lesson-single-hart.s","lab.ld"].map(async name=>({name,source:await source("reservation-retry",name)})));
 const input={...bare(files,1),entry:"lesson-single-hart.s"};
 const reservation={id:"reservation-retry",kind:"program",language:"asm",target:"bare-metal",hartPairReference:true,singleReservationReference:true,projectDrafts:{single:{entry:input.entry}}};
 assert.deepEqual(validateProjectRequest(input,reservation,"run"),input);
 assert.throws(()=>validateProjectRequest({...input,buildOptions:{...input.buildOptions,hartCount:2}},reservation,"run"),/requires one hart/);
 const built=await linkProject(await assembleProject(input,assets,factories)),elf=readElf(built.elf);
 assert.deepEqual(built.project.singleCounter,{address:elf.symbols.get("counter").value,extent:8});
 assert.equal(built.project.hartCount,1);
 const replay=await readProjectArchive(projectArchive(input),input);
 assert.equal(replay.buildOptions.hartCount,1);assert.equal(replay.files[input.entry],files[0].source);assert.equal(replay.files["lab.ld"],files[1].source);
});
