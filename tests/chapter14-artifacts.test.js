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
