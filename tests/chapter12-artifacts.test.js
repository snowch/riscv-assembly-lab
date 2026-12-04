// Copyright © 2026 Christopher Snow
// These are actual pinned assembler/linker and ELF checks, not CPU/MMIO execution.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {assets,factories} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";

const base=new URL("../content/chapter-12/",import.meta.url);
const load=n=>readFile(new URL(n,base),"utf8");
const source=(id,n="lesson.s")=>load(id+"/"+n);
const hash=x=>createHash("sha256").update(x).digest("hex");
const ids=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"];
const asArgs=["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-g","lesson.s","-o","lesson.o"];
const ldArgs=["--no-relax","-T","lab.ld","lesson.o","-o","lab.elf"];
const RAM=0x80000000,END=RAM+128*1024*1024;
const value=(p,n)=>{assert.ok(p.symbols.has(n),n);return p.symbols.get(n).value;};
function segments(parsed){
 const v=parsed.view,u=(o)=>Number(v.getBigUint64(o,true)),result=[];
 for(let i=0;i<v.getUint16(56,true);i++){
  const o=u(32)+i*v.getUint16(54,true);
  if(v.getUint32(o,true)===1)result.push({flags:v.getUint32(o+4,true),offset:u(o+8),vaddr:u(o+16),paddr:u(o+24),filesz:u(o+32),memsz:u(o+40)});
 }
 return result;
}
async function object(s){
 const log=[],report=x=>log.push(x);
 const as=await factories.as({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.as});
 as.FS.writeFile("lesson.s",s);assert.equal(as.callMain([...asArgs]),0,log.join("\n"));
 return as.FS.readFile("lesson.o").slice();
}
async function link(o,script,{fail=false}={}){
 const log=[],report=x=>log.push(x);
 const ld=await factories.ld({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.ld});
 ld.FS.writeFile("lesson.o",o);ld.FS.writeFile("lab.ld",script);
 const status=ld.callMain([...ldArgs]);if(fail){assert.notEqual(status,0);assert.match(log.join("\n"),/region|overflow|fit/i);return log.join("\n");}
 assert.equal(status,0,log.join("\n"));return ld.FS.readFile("lab.elf").slice();
}
async function artifact(s,script){
 const o=await object(s),elf=await link(o,script),p=readElf(elf);
 assert.equal(p.entry,RAM);assert.equal(value(p,"_start"),RAM);
 assert.equal(value(p,"inspect_result")%4,0);
 assert.equal(p.view.getUint32(48,true)&7,0,"RV64 LP64 no compressed flag");
 const seg=segments(p);assert.ok(seg.length);for(const g of seg){assert.ok(g.filesz<=g.memsz);assert.ok(g.offset+g.filesz<=elf.length);assert.ok(g.vaddr>=RAM&&g.vaddr+g.memsz<=END);assert.equal(g.paddr,g.vaddr);}
 assert.ok(seg.some(g=>(g.flags&1)&&g.vaddr<=p.entry&&p.entry<g.vaddr+g.memsz));
 const bottom=value(p,"stack_bottom"),top=value(p,"stack_top");
 assert.equal(top-bottom,4096);assert.equal(top%16,0);assert.ok(top<=END);
 assert.ok(seg.some(g=>g.vaddr<=bottom&&g.vaddr+g.memsz>=top&&(g.flags&2)));
 return {p,object:readElf(o),seg,hashes:{source:hash(s),linker:hash(script),object:hash(o),elf:hash(elf)}};
}
function serialBytes(p,addr,n){return n?Array.from(p.bytes.slice(p.offset(addr),p.offset(addr)+n)):[];}
function word(p,addr){return p.view.getBigUint64(p.offset(addr),true);}
const edit=(s,old,next)=>{assert.ok(s.includes(old),old);return s.replace(old,next);};

test("12.1–12.7 complete source/export manifest, real artifact entry, PT_LOAD and stack",async()=>{
 for(const id of ids){
  const c=JSON.parse(await load(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-12");assert.equal(c.kind,"program");
  // 12.1's already accepted preview retains its original authored contract;
  // 12.2–12.7 now declare the approved expanded ordinary-only project.
  assert.equal(c.foldSource,id==="boot-print");
  assert.match(c.integrationGate,/browser bare-metal target/);
  assert.deepEqual(Object.keys(c.projects),["starter"]);
  if(id==="uart-timer-counter")assert.match(c.integrationGate,/BLOCKED.*12.6/);
  const historical={"startup-storage":"lesson-diagnostic.s","trap-save-restore":"lesson-omit-restore.s","uart-timer-counter":"lesson-repair-exercise.s"}[id];
  // Preserve the old artifact-only qualification inventory separately from
  // the active learner manifest. This test assembles/links; never executes.
  const manifest=[...Object.values(c.projects),...(historical?[{entry:historical,files:[historical,"lab.ld"],exportFiles:[historical,"lab.ld"]}]:[])];
  for(const x of manifest){
   assert.deepEqual(x.files,x.exportFiles);assert.deepEqual(x.files,[x.entry,"lab.ld"]);
   const s=await source(id,x.entry),ld=await source(id,"lab.ld");
   assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.doesNotMatch(s,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);
   const a=await artifact(s,ld);assert.equal(a.hashes.source,hash(s));assert.equal(a.hashes.linker,hash(ld));
   if(id==="trap-save-restore"||id==="uart-timer-counter")assert.equal(value(a.p,"handler")%4,0);
   if(["boot-print","mmio-poll","uart-timer-counter"].includes(id))assert.ok(value(a.p,"putc")<END);
   console.log(id,x.entry,JSON.stringify(a.hashes),JSON.stringify(a.seg));
  }
 }
});

test("12.1 actual data image for fresh UART messages (not actual serial output)",async()=>{
 const id="boot-print",s=await source(id),ld=await source(id,"lab.ld"),old='msg: .ascii "Hello, UART!\\n"';
 for(const [literal,expected] of [['"Hello, UART!\\n"',"Hello, UART!\n"],['"A\\n"',"A\n"],['""',""],['"RV64\\n"',"RV64\n"],[null,"A\n"]]){
  const line=literal===null?"msg: .byte 0x41,0x0a":"msg: .ascii "+literal;
  const {p,object}=await artifact(edit(s,old,line),ld);
  // Empty input may produce a zero-sized section removed at link, including its local labels.
  if(expected===""){assert.equal(value(object,"msg"),value(object,"msg_end"));assert.ok(!p.sections.some(x=>x.name===".rodata"&&x.size>0));continue;}
  const a=value(p,"msg"),end=value(p,"msg_end");assert.equal(end-a,Buffer.byteLength(expected));assert.deepEqual(serialBytes(p,a,end-a),Array.from(Buffer.from(expected)));
 }
});

test("12.2/12.3 actual image bytes, BSS/stack NOLOAD and aligned symbol placement, real link error",async()=>{
 const id="startup-storage",s=await source(id),ld=await source(id,"lab.ld");
 for(const init of ["0x1122334455667788","0","-1","0x0102030405060708","0x8000000000000000"]){
  const {p}=await artifact(edit(s,"0x1122334455667788",init),ld);
  assert.equal(word(p,value(p,"init_image")),BigInt.asUintN(64,BigInt(init)));
  const b=p.sections.find(x=>x.name===".bss");assert.equal(b.type,8);assert.ok(b.address<=value(p,"run_data")&&value(p,"zero_data")+8<=b.address+b.size);
 }
 const diag=await source(id,"lesson-diagnostic.s");await artifact(edit(diag,"    sd zero,0(t3)\n",""),ld);
 const s3=await source("linker-placement");
 for(const alignment of [8,32,64,256]){
  const script=ld.replace(".data : {",".data : { . = ALIGN("+alignment+");").replace(".bss (NOLOAD) : {",".bss (NOLOAD) : { . = ALIGN("+alignment+");");
  for(const marker of ["0x123456789abcdef0","0","-1"]){
   const {p,seg}=await artifact(edit(s3,"0x123456789abcdef0",marker),script);
   const m=value(p,"marker"),b=value(p,"scratch");
   assert.equal(m%alignment,0);assert.equal(b%alignment,0);assert.ok(m+8<=b);
   assert.equal(word(p,m),BigInt.asUintN(64,BigInt(marker)));
   assert.ok(seg.some(x=>x.filesz<x.memsz));
  }
 }
 const diagnostic=await link(await object(s3),ld.replace("LENGTH = 128M","LENGTH = 16"),{fail:true});
 console.log("real linker diagnostic:",diagnostic);
});

test("12.4–12.7 actual assembled variants, bounded timer/count inputs (not IRQ observations)",async()=>{
 let id="mmio-poll",s=await source(id),ld=await source(id,"lab.ld");
 for(const v of [65,66,48,90,32])await artifact(edit(s,"li a0,65","li a0,"+v),ld);
 id="timer-compare";s=await source(id);ld=await source(id,"lab.ld");
 for(const d of [0,100,10000,100000])await artifact(edit(s,".equ DELTA,10000",".equ DELTA,"+d),ld);
 id="trap-save-restore";s=await source(id);ld=await source(id,"lab.ld");
 const faulty=await source(id,"lesson-omit-restore.s");assert.equal(faulty,s.replace("    ld t2,16(sp)\n",""));assert.match(faulty,/ld t0,0\(sp\)/);assert.match(faulty,/li t2,-1/);assert.doesNotMatch(faulty,/ld t2,16\(sp\)/);
 for(const [a,b] of [[7,9],[-1,0],["0x55","0xaa"]]){
  const sentinel=edit(edit(s,"li t0,0x1234","li t0,"+a),"li t1,0x5678","li t1,"+b);
  for(const d of [1000,10000,100000])await artifact(edit(sentinel,".equ DELTA,10000",".equ DELTA,"+d),ld);
 }
 id="uart-timer-counter";s=await source(id);ld=await source(id,"lab.ld");
 const bounded=(n,d)=>{if(!Number.isInteger(n)||n<0||n>9||!Number.isInteger(d)||d<=0||d>100000)throw Error("Unsupported exercise input");return edit(edit(s,".equ COUNT,3",".equ COUNT,"+n),".equ DELTA,10000",".equ DELTA,"+d);};
 for(const n of [0,1,3,5,9])await artifact(bounded(n,10000),ld);
 for(const d of [1,1000,100000])await artifact(bounded(3,d),ld);
 for(const [n,d] of [[10,10000],[-1,10000],[3,0],[3,100001]])assert.throws(()=>bounded(n,d),/Unsupported/);
});
