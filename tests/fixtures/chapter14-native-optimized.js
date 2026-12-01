// Copyright © 2026 Christopher Snow
// Optional independent native optimization comparison. Exact visible sources,
// no browser/compiler/runtime changes. RV64 capability of locally pinned cross GCC.
import assert from "node:assert/strict";
import {readFile,mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {execute} from "../../tools/course-runner.js";
import {readElf} from "../../site/course/elf.js";
import {observedBytes} from "../../site/course/debugging.js";
const gcc=process.env.RISCV_GCC, prefix=process.env.RISCV_GNU_PREFIX;
if(!gcc||!prefix)throw Error("Set RISCV_GCC and RISCV_GNU_PREFIX to the verified toolchain paths.");
const run=(exe,args)=>execFileSync(exe,args,{encoding:"utf8",timeout:10000});
const root=new URL("../../",import.meta.url),content=new URL("content/chapter-14/",root);
const config=JSON.parse(await readFile(new URL("separate-caller.json",content),"utf8"));
const labels=["starter","empty","one","negative","positive","zeros","extrema","max-wrap","min-wrap","alternating","64-ones"];
const word=x=>Array.from({length:8},(_,i)=>Number((BigInt.asUintN(64,BigInt(x))>>BigInt(8*i))&255n));
console.log(run(gcc,["--version"]).split("\n")[0]);console.log(run(prefix+"as",["--version"]).split("\n")[0]);
const dir=await mkdtemp(join(tmpdir(),"chapter14-optimized-"));
try{
 for(const [index,label] of labels.entries()){
  const folder=label==="starter"?"separate-caller":"separate-caller-"+label;
  for(const name of ["start.s","caller.c","stats.s"])await writeFile(join(dir,name),await readFile(new URL(folder+"/"+name,content)));
  const flags=["-march=rv64g","-mabi=lp64d","-mno-relax"];
  run(gcc,[...flags,"-O2","-ffreestanding","-fno-pic","-fno-common","-nostdlib","-c",join(dir,"caller.c"),"-o",join(dir,"caller.o")]);
  for(const name of ["start","stats"])run(prefix+"as",[...flags,"-o",join(dir,name+".o"),join(dir,name+".s")]);
  await writeFile(join(dir,"user.ld"),await readFile(new URL("site/course/user.ld",root)));
  run(prefix+"ld",["--no-relax","--require-defined=_start","-T",join(dir,"user.ld"),...["start","caller","stats"].map(x=>join(dir,x+".o")),"-o",join(dir,"project.elf")]);
  const elf=await readFile(join(dir,"project.elf")),parsed=readElf(elf),obj=readElf(await readFile(join(dir,"caller.o")));
  assert.deepEqual([...obj.symbols].filter(([n,s])=>s.section===0&&(s.info>>4)===1).map(([n])=>n),["stats"]);
  const disassembly=run(prefix+"objdump",["-d","--disassemble=run_case",join(dir,"project.elf")]);
  assert.match(disassembly,/<stats>/);assert.match(disassembly,/\bld\b/);
  if(label==="starter")console.log(disassembly);
  const out=BigInt(parsed.symbols.get("observed").value),cp=BigInt(parsed.symbols.get("inspect_result").value);
  const result=execute(elf,{debugEntry:cp});assert.ok(result.paused);
  try{
   const {vm}=result;assert.equal(vm.read_pc(),cp);assert.equal(vm.read_register(10),0n);
   const expected=[0x1122334455667788n,...config.cases[index].slice(1).map(BigInt),0x7766554433221100n];
   assert.deepEqual(observedBytes(vm,out,40),expected.flatMap(word));
   let output=result.output;
   for(let n=0;n<1200&&!output.includes("\n__COURSE_DONE__");n++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}
   assert.match(output.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
   console.log(label,"optimized actual inspected",cp.toString(16),"result",expected.slice(1,4).map(String).join(","),"ELF",createHash("sha256").update(elf).digest("hex"));
  }finally{result.vm.free();}
 }
}finally{await rm(dir,{recursive:true,force:true});}
