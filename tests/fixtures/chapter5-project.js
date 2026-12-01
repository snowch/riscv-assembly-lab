// Copyright © 2026 Christopher Snow
// Isolated test-only qualification of the actual pinned browser tools. All project
// files are provided explicitly, independently assembled/compiled, then linked.
// Does not claim browser project editor or worker supports multiple objects yet.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assets,factories} from "../../tools/course-runner.js";
import {compileObject} from "../../site/course/compiler.js";
import {buildProgram} from "../../site/build.js";
import {readElf} from "../../site/course/elf.js";
export const projectSource=(folder,name)=>readFile(new URL("../../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8");
export async function assemble(source,filename){
 const logs=[];const report=l=>logs.push(l);
 const as=await factories.as({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.as});
 as.FS.writeFile(filename,source);
 const result=as.callMain(["-march=rv64gc","-mabi=lp64d","-mno-relax","-g",filename,"-o","object.o"]);
 assert.equal(result,0,logs.join("\n"));
 return as.FS.readFile("object.o").slice();
}
export async function objectProject(files){
 assert.ok(files["start.s"]);
 const objects={};
 for(const [name,source] of Object.entries(files)){
  if(name==="start.s")continue;
  objects[name.replace(/\.[cs]$/,".o")]=name.endsWith(".c")?(await compileObject(assets.compiler,source,name)).bytes:await assemble(source,name);
 }
 const start=await assemble(files["start.s"],"start.s");
 for(const object of [start,...Object.values(objects)]){
  const elf=readElf(object);assert.equal(elf.machine,243);assert.equal(elf.elfClass,2);
 }
 const built=await buildProgram(files["start.s"],{...assets,debug:true,objects},factories,"start.s");
 return {...built,objects:{"start.o":start,...objects},files};
}
