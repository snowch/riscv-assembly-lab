// Copyright © 2026 Christopher Snow
// Manifest and conceptual policy checks only. SDK and actual separate RV32 execution
// evidence use the explicit opt-in tests/fixtures/chapter13 scripts.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const base=new URL("../content/chapter-13/",import.meta.url);
const load=(n)=>readFile(new URL(n,base),"utf8");
const ids=["board-led","rv32-sum","gpio-blink","button-polling","peripheral-call","timer-blink","button-irq","combined-events","multicore-counter"];
for(const id of ids)test(id+" complete optional projects and honest admission gate",async()=>{
 const c=JSON.parse(await load(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-13");assert.equal(c.optional,true);assert.equal(c.physicalEvidence,"NOT TESTED");assert.match(c.integrationGate,/No physical board observation/);
 assert.ok(c.before.length&&c.experiment.task);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 for(const p of Object.values(c.projects)){
  assert.deepEqual(p.files,p.exportFiles);
  for(const f of p.files){const s=await load(p.folder+"/"+f);assert.ok(s.trim());assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.incbin|\.include/);}
  assert.match(await load(p.folder+"/main.c"),/int main\(void\)/);
  const cm=await load(p.folder+"/CMakeLists.txt"),build=await load(p.folder+"/build.sh");
  assert.match(cm,/PICO_BOARD STREQUAL "pico2"/);assert.match(cm,/PICO_PLATFORM STREQUAL "rp2350-riscv"/);assert.match(cm,/PICO_SDK_VERSION_STRING STREQUAL "2.3.1"/);
  assert.match(build,/079c6f39023649b154152db30f1d781e884879bc/);assert.match(build,/16\.1\.0/);assert.match(build,/v2\.3\.1/);
  if(id!=="board-led"){assert.match(cm,/add_executable\(lab main.c lab.S\)/);assert.match(cm,/pico_enable_stdio_usb\(lab 1\)/);assert.match(await load(p.folder+"/lab.S"),/^\.option norvc/m);}
 }
});
test("13.1 preserves exact accepted source, build files and prior ELF/UF2 identity",async()=>{
 const root=new URL("../firmware/pico2-led/",import.meta.url);
 for(const f of ["main.c","build.sh","CMakeLists.txt","acquire.sh"])assert.equal(await load("board-led/"+f),await readFile(new URL(f,root),"utf8"));
 for(const [name,sha] of [["pico2_led.elf","f3c9328aec0820bc8e8643454b8c97ec7d724422b92fc03c262f03eacb4c1eab"],["pico2_led.uf2","dea02de3dd6c57d5b050aae4c104131240017db0e35a434205618c6f98bbe564"]]){
  const data=await readFile(new URL("artifacts/"+name,root));assert.equal(createHash("sha256").update(data).digest("hex"),sha);
 }
});
test("13.3/5 actual assembly mask source reused, complete explicit faulty draft differs only by RA restore",async()=>{
 const a=await load("gpio-blink/lab.S"),b=await load("peripheral-call/lab.S");
 assert.equal(a,b);assert.equal((a.match(/slli a0,a0,25/g)||[]).length,2);assert.equal((a.match(/call board_write_mask/g)||[]).length,2);assert.match(await load("gpio-blink/main.c"),/gpio_put_masked\(mask,value\)/);
 assert.equal(await load("peripheral-call-fault/lab.S"),b.replace("    lw ra,12(sp)\n",""));
});
test("13.8 explicitly conceptual accepted-event time policy, not IRQ/device observation",()=>{
 const model=(times,gate)=>{const accepted=[];let last;for(const time of times)if(last===undefined||time-last>=gate){last=time;accepted.push(time);}return {accepted,events:accepted.length,enabled:accepted.length%2};};
 const times=[0,10000,50000,51000,150000];assert.deepEqual(model(times,50000),{accepted:[0,50000,150000],events:3,enabled:1});
 assert.deepEqual(model(times,100000),{accepted:[0,150000],events:2,enabled:0});assert.deepEqual(model([],50000),{accepted:[],events:0,enabled:0});
});
test("13.2 optional decimal follow-up uses complete visible exact sum routine and separate CPU-only diagnostic",async()=>{
 const c=JSON.parse(await load("rv32-sum.json")),f=c.followUp;
 assert.equal(f.withinUnit,"13.2; no new route or controller");
 const sum=await load("rv32-sum/lab.S"),reference=await load("rv32-sum-decimal/lab.S");
 assert.ok(reference.startsWith(sum));
 assert.match(reference,/\.globl u32_decimal/);assert.match(reference,/remu t3,t0,t2\n    divu t0,t0,t2/);
 assert.match(reference,/sb zero,0\(t1\)/);assert.match(reference,/bnez t0,decimal_loop/);
 assert.doesNotMatch(reference,/beqz t0,decimal_finish/);
 const proposed=[["6","6",9],["0","0",9],["9","9",9],["10","10",8],["100","100",7],["2147483648","2147483648",0],["4294967295","4294967295",0]];
 assert.deepEqual(f.cases,proposed);
 for(const [i,p] of Object.values(f.projects).entries()){
  assert.deepEqual(p.files,p.exportFiles);assert.equal(p.physicalEvidence,"NOT TESTED");assert.equal(p.expectedSerial,"sum="+proposed[i][1]+"\n");
  assert.deepEqual(p.files,["main.c","lab.S","CMakeLists.txt","build.sh","acquire.sh"]);
  const main=await load(p.folder+"/main.c");
  assert.match(main,/char digits\[11\]/);assert.match(main,/char \*first=u32_decimal\(r,digits\)/);assert.match(main,/printf\("sum=%s\\n",first\)/);assert.doesNotMatch(main,/printf\("sum=.*%[duix]/);
  assert.equal(await load(p.folder+"/lab.S"),reference);
  for(const f of ["CMakeLists.txt","build.sh","acquire.sh"])assert.equal(await load(p.folder+"/"+f),await load("rv32-sum/"+f));
 }
 const fault=await readFile(new URL("./fixtures/chapter13/rv32-decimal-zero-fault.S",import.meta.url),"utf8");
 assert.equal(fault,reference.replace("    li t2,10\ndecimal_loop:","    li t2,10\n    beqz t0,decimal_finish\ndecimal_loop:").replace("    mv a0,t1\n    ret\n","decimal_finish:\n    mv a0,t1\n    ret\n"));
 assert.match(f.cpuDiagnostic.purpose,/never linked into or flashed/);
});
