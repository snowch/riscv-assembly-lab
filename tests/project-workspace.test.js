import {test} from "node:test";
import assert from "node:assert/strict";
import {projectArchive,readProjectArchive,projectOptions,projectDiagnosticLocation} from "../site/course/project-workspace.js";
import {sourceZip,readSourceZip} from "../site/course/zip.js";
const p={entry:"start.s",files:[{name:"start.s",source:".text\n_start: nop\n"},{name:"helper.s",source:"ret\n"},{name:"user.ld",source:"ENTRY(_start)\n"}],buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:true,linkerRelax:false,linkerScript:"user.ld"}};
test("explicit source/linker/options archive round trip preserves every byte and typed setting",async()=>{
 const selected={...p,buildOptions:{...p.buildOptions,linkerRelax:true}};
 const result=await readProjectArchive(projectArchive(p),selected);
 assert.deepEqual({...result.files},Object.fromEntries(p.files.map(f=>[f.name,f.source])));
 assert.deepEqual(result.buildOptions,p.buildOptions);
 assert.notDeepEqual(result.buildOptions,selected.buildOptions);
});
test("fixed V archives retain exact original source-only contract",async()=>{
 const v={entry:"start.s",files:p.files.slice(0,2)};
 const archive=projectArchive(v);
 assert.deepEqual({...await readSourceZip(archive)},Object.fromEntries(v.files.map(f=>[f.name,f.source])));
 assert.deepEqual({...((await readProjectArchive(archive,v)).files)},Object.fromEntries(v.files.map(f=>[f.name,f.source])));
});
test("archive options must match visible project identity and exact supported profile",async()=>{
 const invalid={...p.buildOptions,linkerScript:"other.ld"};
 assert.throws(()=>projectOptions(invalid,p.files),/explicit .ld/);
 await assert.rejects(readProjectArchive(sourceZip({"start.s":"a","helper.s":"b","user.ld":"c"}),p),/project-options/);
 assert.throws(()=>projectOptions({...p.buildOptions,linkerRelax:"on"},p.files),/boolean/);
});

test("only real named tool file/line diagnostics provide editor focus",()=>{
 assert.deepEqual(projectDiagnosticLocation("Assembling helper.s: helper.s:1: Error: invalid instruction",p),{file:"helper.s",line:1,label:"Assembling helper.s: helper.s:1: Error: invalid instruction"});
 assert.equal(projectDiagnosticLocation("start.o:(.text+0x4): undefined reference",p),null);
 assert.equal(projectDiagnosticLocation("other.s:1: Error",p),null);
});
