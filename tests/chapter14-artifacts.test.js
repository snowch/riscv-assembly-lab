import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {build} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
test("14.4 actual linked LD, ADD and branch words",async()=>{
 const s=await readFile(new URL("../content/chapter-14/decode-trace/lesson.s",import.meta.url),"utf8");
 const b=await build(s,{kind:"program",language:"asm"}),p=readElf(b.elf),a=p.symbols.get("loop").value;
 for(const [off,word] of [[0,0x0002be03],[4,0x01c383b3],[16,0xfe0318e3]])assert.equal(p.view.getUint32(p.offset(a+off),true),word);
});
test("14.4 actual data-only edits leave all linked instruction bytes unchanged",async()=>{
 const get=async id=>{
  const folder=id==="starter"?"decode-trace":"decode-trace-"+id;
  const s=await readFile(new URL("../content/chapter-14/"+folder+"/lesson.s",import.meta.url),"utf8");
  const b=await build(s,{kind:"program",language:"asm"}),p=readElf(b.elf);
  const t=p.sections.find(x=>x.name===".text");
  return {text:p.bytes.slice(t.offset,t.offset+t.size),loop:p.symbols.get("loop").value,entry:p.entry};
 };
 const starter=await get("starter");
 for(const id of ["zero","negative","positive"]){const fresh=await get(id);assert.deepEqual(fresh,starter);}
 const edited=await get("destination");assert.notDeepEqual(edited.text,starter.text);
});
