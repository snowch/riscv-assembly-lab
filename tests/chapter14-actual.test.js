// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import {readElf} from "../site/course/elf.js";
import {buildProject,compileProjects,linkObjects,files,hash,instruction,symbol} from "./fixtures/chapter14-project.js";
const file=(n)=>readFile(new URL("../content/chapter-14/"+n,import.meta.url),"utf8");
const r=(vm,n)=>vm.read_register(registerIndex(n));
const u=x=>BigInt.asUintN(64,BigInt(x));
const toBytes=x=>Array.from({length:8},(_,i)=>Number((u(x)>>BigInt(i*8))&255n));
const words=v=>v.flatMap(toBytes);
const mem=(vm,a,v)=>assert.deepEqual(observedBytes(vm,a,v.length),v);
const w=(vm,a)=>new DataView(Uint8Array.from(observedBytes(vm,a,8)).buffer).getBigUint64(0,true);
const left=0x1122334455667788n,right=0x7766554433221100n;
const cases=[["starter",[-3n,7n,2n,-5n,4n],[-5n,7n,5n]],["empty",[],[0n,0n,0n]],["one",[9n],[9n,9n,9n]],["negative",[-9n,-2n,-11n],[-11n,-2n,-22n]],["positive",[8n,3n,12n],[3n,12n,23n]],["zeros",[0n,0n,0n],[0n,0n,0n]],["extrema",[-(1n<<63n),(1n<<63n)-1n,1n],[-(1n<<63n),(1n<<63n)-1n,0n]],["max-wrap",[(1n<<63n)-1n,1n],[1n,(1n<<63n)-1n,-(1n<<63n)]],["min-wrap",[-(1n<<63n),-1n],[-(1n<<63n),-1n,(1n<<63n)-1n]],["alternating",[4n,-4n,4n,-4n],[-4n,4n,0n]],["64-ones",Array(64).fill(1n),[1n,1n,64n]]];
function done(result){
 let output=result.output; const vm=result.vm;
 for(let n=0;n<1200&&!output.includes("\n__COURSE_DONE__");n++){
  vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);
 }
 assert.match(output.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
 assert.doesNotMatch(output,/usertrap\(\)/);
}
function observe(b,name,fn,{finish=true}={}){
 const at=symbol(b,name),result=execute(b.elf,{debugEntry:at});assert.ok(result.paused);
 try{assert.equal(result.vm.read_pc(),at);const value=fn(result.vm);if(finish)done(result);return value;}finally{result.vm.free();}
}
function trace(vm,end,visitor,bound=2000){let n=0;while(vm.read_pc()!==end&&n++<bound){visitor(vm.read_pc());vm.run_cycles(1);}assert.equal(vm.read_pc(),end);}
function traceStats(vm,b,ptr,input,end){
 const addr=symbol(b,"loop"),first=symbol(b,"stats")+16n;
 // Actual exact starter uses one LD before loop plus one for each distinct element.
 const loads=[],entry=symbol(b,"stats");
 trace(vm,end,pc=>{if(pc===first||pc===addr){const p=r(vm,"a0");loads.push(p);assert.ok(input.length&&p>=ptr&&p+8n<=ptr+BigInt(input.length*8));}});
 const expected=input.length?[ptr,...input.map((_,i)=>ptr+8n*BigInt(i))]:[];
 assert.deepEqual(loads,expected);return loads;
}
test("14.2 actual separate objects, each C caller contract and exact result bytes",async()=>{
 for(const [label,input,expected] of cases){
  const p=await files(label==="starter"?"separate-caller":"separate-caller-"+label,["start.s","caller.c","stats.s"]);
  const b=await buildProject(p),o=readElf(b.objects["caller.o"]),stats=readElf(b.objects["stats.o"]),linked=readElf(b.elf);
  assert.equal(o.symbols.get("stats").section,0);assert.deepEqual([...o.symbols].filter(([name,s])=>s.section===0&&(s.info>>4)===1).map(([name])=>name),["stats"]);assert.ok(stats.symbols.get("stats").section);assert.equal(linked.symbols.get("stats").info>>4,1);
  assert.deepEqual(b.manifest.files,Object.fromEntries(Object.entries(p).map(([n,s])=>[n,hash(s)])));
  const target=symbol(b,"inspect_result"),out=symbol(b,"observed");let before;
  observe(b,"stats",vm=>{
   const ptr=r(vm,"a0"),n=r(vm,"a1"),result=r(vm,"a2"),savedSP=r(vm,"sp");
   assert.equal(n,BigInt(input.length));assert.equal(result,out+8n);assert.equal(savedSP%16n,0n);assert.equal(ptr%8n,0n);
   if(input.length){assert.notEqual(ptr,0n);before=label==="starter"?words(input):words([left,...input,right]);mem(vm,label==="starter"?ptr:ptr-8n,before);}else assert.equal(ptr,0n);
   mem(vm,out,words([left,0n,0n,0n,right]));
   const loads=traceStats(vm,b,ptr,input,target);
   assert.equal(r(vm,"a0"),0n);mem(vm,out,words([left,...expected,right]));
   if(input.length)mem(vm,label==="starter"?ptr:ptr-8n,before);
   console.log("14.2 C",label,"loads",loads.map(x=>x.toString(16)).join(","),"result",expected.map(String).join(","),"ELF",b.manifest.elf);
  });
 }
});
test("14.2 explicit ABI callers preserve all s registers, SP, RA and both guard regions",async()=>{
 for(const [label,input,expected] of cases){
  const f=await files("separate-caller-abi-"+label,["start.s","stats.s"]),b=await buildProject(f);
  observe(b,"call_stats",vm=>{
   const sp=r(vm,"sp"),p=r(vm,"a0"),out=symbol(b,"out"),target=symbol(b,"inspect_result");
   assert.equal(r(vm,"a1"),BigInt(input.length));assert.equal(r(vm,"a2"),out);assert.equal(w(vm,symbol(b,"sp_before")),sp);
   assert.equal(sp%16n,0n);for(let i=0;i<12;i++)assert.equal(r(vm,"s"+i),BigInt(16+i));
   assert.equal(p,input.length?symbol(b,"values"):0n);
   vm.run_cycles(1);assert.equal(vm.read_pc(),symbol(b,"stats"));assert.equal(r(vm,"ra"),target);
   const base=symbol(b,"before");mem(vm,base,words([left,...input,right]));
   const loads=traceStats(vm,b,p,input,target);
   assert.equal(r(vm,"ra"),target);assert.equal(r(vm,"sp"),sp);for(let i=0;i<12;i++)assert.equal(r(vm,"s"+i),BigInt(16+i));
   mem(vm,base,words([left,...input,right]));mem(vm,out-8n,words([left,...expected,right]));
   console.log("14.2 ABI",label,"count",input.length,"loads",loads.length,"sp",sp.toString(16),"ELF",b.manifest.elf);
  });
 }
});
test("14.2 actual unresolved/blank and unsigned wrong solution fail; repaired complete files pass",async()=>{
 for(const folder of ["separate-caller-scaffold","separate-caller-unresolved"]){
  const p=await files(folder,["start.s","caller.c","stats.s"]);
  const o=await compileProjects(p);assert.equal(readElf(o.objects["caller.o"]).symbols.get("stats").section,0);
  await assert.rejects(linkObjects(o.objects),/undefined reference.*stats/);
 }
 // Deliberate test-side wrong solution changing actual comparisons to unsigned.
 // A mixed signed input is essential, not all-negative (unsigned relative ordering then coincides).
 const q=await files("separate-caller-alternating",["start.s","caller.c","stats.s"]);
 const wrongFiles=await files("separate-caller-unsigned-diagnostic",["start.s","caller.c","stats.s"]);
 assert.equal(wrongFiles["stats.s"],q["stats.s"].replace("bge t0,t2","bgeu t0,t2").replace("ble t0,t3","bleu t0,t3"));
 const wrong=await buildProject(wrongFiles);
 observe(wrong,"inspect_result",vm=>assert.equal(r(vm,"a0"),1n));
 const fixed=await buildProject(q);observe(fixed,"inspect_result",vm=>{assert.equal(r(vm,"a0"),0n);mem(vm,symbol(fixed,"observed"),words([left,-4n,4n,0n,right]));});
});
function decodeWords(bits){
 const op=bits&127,rd=(bits>>>7)&31,fn=(bits>>>12)&7,rs1=(bits>>>15)&31,rs2=(bits>>>20)&31;
 if(op===3)return {op,rd,fn,rs1,imm:Number(BigInt.asIntN(12,BigInt(bits>>>20)))};
 if(op===0x33)return {op,rd,fn,rs1,rs2,funct7:bits>>>25};
 const imm=((bits>>>31)<<12)|(((bits>>>7)&1)<<11)|(((bits>>>25)&63)<<5)|(((bits>>>8)&15)<<1);
 return {op,fn,rs1,rs2,imm:Number(BigInt.asIntN(13,BigInt(imm)))};
}
function encodeR(d){return ((d.funct7<<25)|(d.rs2<<20)|(d.rs1<<15)|(d.fn<<12)|(d.rd<<7)|d.op)>>>0;}
function encodeI(d){return (((d.imm&4095)<<20)|(d.rs1<<15)|(d.fn<<12)|(d.rd<<7)|d.op)>>>0;}
function encodeB(d){const n=d.imm&8191;return (((n>>12)<<31)|(((n>>5)&63)<<25)|(d.rs2<<20)|(d.rs1<<15)|(d.fn<<12)|(((n>>1)&15)<<8)|(((n>>11)&1)<<7)|d.op)>>>0;}
test("14.4/5 real linked words, field arithmetic, exact per-iteration CPU states and fresh trace lengths",async()=>{
 const rows=[["starter",[7,-2,5]],["zero",[0,1,-1]],["negative",[-3,-4,-5]],["positive",[10,20,30]],["one",[-7]],["four",[-2,5,-3,4]],["destination",[7,-2,5]]];
 for(const [label,values] of rows){
  const s=await file((label==="starter"?"decode-trace":"decode-trace-"+label)+"/lesson.s"),b=await build(s,{kind:"program",language:"asm"}),p=readElf(b.elf);
  const L=symbol(b,"loop"),end=symbol(b,"inspect_result"),A=symbol(b,"values"),LD=instruction(b.elf,L),ADD=instruction(b.elf,L+4n),BNE=instruction(b.elf,L+16n),d=label==="destination"?29:7;
  assert.deepEqual(decodeWords(LD),{op:3,rd:28,fn:3,rs1:5,imm:0});
  assert.deepEqual(decodeWords(ADD),{op:0x33,rd:d,fn:0,rs1:7,rs2:28,funct7:0});
  assert.deepEqual(decodeWords(BNE),{op:0x63,fn:1,rs1:6,rs2:0,imm:-16});
  assert.equal(encodeI(decodeWords(LD)),0x0002be03);assert.equal(encodeR(decodeWords(ADD)),ADD);assert.equal(encodeB(decodeWords(BNE)),0xfe0318e3);
  assert.equal(ADD,label==="destination"?0x01c38eb3:0x01c383b3);
  observe(b,"loop",vm=>{
   const pcs=[],sum=[],remaining=[],addresses=[],branches=[];let total=0n;
   for(let i=0;i<values.length;i++){
    const step=(pc)=>{assert.equal(vm.read_pc(),pc);pcs.push(pc);vm.run_cycles(1);};
    assert.equal(r(vm,"t0"),A+BigInt(8*i));addresses.push(r(vm,"t0").toString(16));
    mem(vm,r(vm,"t0"),toBytes(values[i]));step(L);assert.equal(r(vm,"t3"),u(values[i]));
    step(L+4n);total=label==="destination"?0n:total+BigInt(values[i]);assert.equal(r(vm,"t2"),u(total));if(label==="destination")assert.equal(r(vm,"t4"),u(values[i]));sum.push(total.toString());
    step(L+8n);assert.equal(r(vm,"t0"),A+BigInt(8*(i+1)));
    step(L+12n);assert.equal(r(vm,"t1"),BigInt(values.length-i-1));remaining.push(Number(r(vm,"t1")));
    step(L+16n);assert.equal(vm.read_pc(),i===values.length-1?end:L);branches.push(vm.read_pc()===L?"T":"N");
   }
   assert.equal(pcs.length,5*values.length);assert.equal(vm.read_pc(),end);mem(vm,A,words(values));
   console.log("14.4/5 actual",label,"linked",L.toString(16),"A",A.toString(16),"count",pcs.length,"addresses",addresses.join(","),"sum",sum.join(","),"remaining",remaining.join(","),"branches",branches.join(""));
  });
 }
});
