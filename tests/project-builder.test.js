// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assets,factories,execute} from "../tools/course-runner.js";
import {validateProject,buildProject} from "../site/course/project-builder.js";
const project = async (folder,names) => ({
  entry:"start.s",
  files:await Promise.all(names.map(async name=>({name,source:await readFile(new URL("../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8")}))),
});
test("project snapshot validation refuses absent entry, duplicate object names and unknown path",()=>{
 const sample={entry:"start.s",files:[{name:"start.s",source:"_start:"},{name:"add.c",source:"long f(){return 1;}"}]};
 const snapshot=validateProject(sample);sample.files[1].source="changed";assert.notEqual(snapshot.files[1].source,"changed");
 for(const invalid of [{...sample,entry:"missing.s"},{...sample,files:[...sample.files,{name:"add.s",source:"nop"}]},{...sample,files:[...sample.files,{name:"../extra.s",source:"nop"}]}])
  assert.throws(()=>validateProject(invalid));
});
for(const [folder,names,callee] of [
 ["interop-asm-calls-c",["start.s","add.c"],"c_add"],
 ["interop-c-calls-asm",["start.s","calculate.c","add.s"],"c_calculate"]
])test("actual explicit separate object build and linked result "+folder,async()=>{
 const p=await project(folder,names),b=await buildProject(p,assets,factories);
 assert.deepEqual(b.project.files,names);
 assert.deepEqual(b.project.objects.map(o=>o.name),names.map(n=>n.replace(/\.[cs]$/,".o")));
 const start=b.project.objects[0];assert.ok(start.symbols.some(s=>s.name===callee&&s.section===0));
 assert.ok(b.project.objects.slice(1).some(o=>o.symbols.some(s=>s.name===callee&&s.section!==0)));
 assert.deepEqual(b.project.commands.at(-1).args,["--no-relax","--require-defined=_start","-T","user.ld",...b.project.objects.map(o=>o.name),"-o","project.elf"]);
 assert.ok(b.disassembly.every(row=>row.sourceLine===null&&row.sourceFile===null));
 const checkpoint=b.symbols.find(s=>s.name==="inspect_result").address;
 assert.ok(b.disassembly.some(row=>row.address===checkpoint));
 const result=execute(b.elf,{debugEntry:checkpoint});assert.ok(result.paused);
 try {assert.equal(result.vm.read_pc(),BigInt(checkpoint));assert.equal(result.vm.read_register(9),24n);}finally{result.vm.free();}
});
test("explicit fresh C edit changes actual result, absent named symbol fails linking",async()=>{
 const p=await project("interop-asm-calls-c",["start.s","add.c"]);
 p.files[1].source=p.files[1].source.replace("a+b","a-b");
 const b=await buildProject(p,assets,factories);
 const result=execute(b.elf,{debugEntry:b.symbols.find(s=>s.name==="inspect_result").address});assert.ok(result.paused);
 try{assert.equal(result.vm.read_register(9),4n);}finally{result.vm.free();}
 p.files[0].source=p.files[0].source.replace("call c_add","call c_missing");
 await assert.rejects(buildProject(p,assets,factories),/undefined reference.*c_missing/);
});
test("exact source ZIP roundtrip and invalid archive rejection",async()=>{
 const {sourceZip,readSourceZip}=await import("../site/course/zip.js");
 const src={"start.s":"\ufeff_start:\n\tnop\n","add.c":"/* café */\n"};
 const zip=sourceZip(src);
 assert.deepEqual({...await readSourceZip(zip)},src);
 const bytes=new Uint8Array(await zip.arrayBuffer());bytes[38]^=1;
 await assert.rejects(readSourceZip(new Blob([bytes])),/checksum|filename/);
 await assert.rejects(readSourceZip(sourceZip({"../start.s":"nop","add.c":"x"})),/filename/);
});
