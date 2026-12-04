// Copyright © 2026 Christopher Snow
// Actual bare-metal artifact construction only. No multi-hart simulation.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assets,factories} from "../../tools/course-runner.js";
import {readElf} from "../../site/course/elf.js";
import {createHash} from "node:crypto";
export const source=(folder,name)=>readFile(new URL("../../content/chapter-10/"+folder+"/"+name,import.meta.url),"utf8");
export const hash=x=>createHash("sha256").update(x).digest("hex");
export async function artifact(s,script){
 const mode=s.match(/^\.equ MODE,(\d+)$/m),count=s.match(/^\.equ COUNT,(-?\d+)$/m);
 if(mode||count){assert.ok(mode&&count);const m=Number(mode[1]),n=Number(count[1]);if(![0,1,2].includes(m)||n<0||n>1000||(m===0&&n!==1))throw Error("Invalid bounded MODE/COUNT combination");}
 const log=[];const report=x=>log.push(x);
 const as=await factories.as({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.as});as.FS.writeFile("lesson.s",s);
 const asArgs=["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-g","lesson.s","-o","lesson.o"];
 assert.equal(as.callMain([...asArgs]),0,log.join("\n"));
 const object=as.FS.readFile("lesson.o").slice(),ld=await factories.ld({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.ld});
 ld.FS.writeFile("lesson.o",object);ld.FS.writeFile("lab.ld",script);
 const ldArgs=["--no-relax","-T","lab.ld","lesson.o","-o","lab.elf"];
 assert.equal(ld.callMain([...ldArgs]),0,log.join("\n"));
 const elf=ld.FS.readFile("lab.elf").slice(),parsed=readElf(elf);
 assert.equal(parsed.entry,0x80000000);assert.equal(parsed.symbols.get("_start").value,parsed.entry);assert.ok(parsed.symbols.get("inspect_result"));assert.equal(parsed.view.getUint32(48,true)&6,0);
 return {elf,object,asArgs,ldArgs,manifest:{source:hash(s),script:hash(script),object:hash(object),elf:hash(elf)},parsed};
}
