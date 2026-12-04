import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
const {readProjectArchive}=await import(process.env.PROJECT_WORKSPACE);
const base="https://snowch.github.io/riscv-assembly-lab",root=new URL(".",import.meta.url).pathname;
const commit="739b67d866e2ab32ce0f36c3e4f51cb6276d0ec7",release="6e3728180a7243d200de35c6820c8aa4e6c8788a2bb2bc0dfc343708c04a8caf";
const manifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"/release.json"]));
assert.deepEqual([manifest.commit,manifest.id,manifest.files.length],[commit,release,511]);
const sha=x=>createHash("sha256").update(x).digest("hex"),read=(r,f="lesson.s")=>readFile(root+"expected-sources/"+r+"/"+f,"utf8");
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]}),errors=[];
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:process.env.OFFLINE?"dark":"light"}]}]}});
const p=await c.newPage(),id=n=>p.locator("#"+n),wait=s=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000}),screenshot=tag=>p.screenshot({path:root+"published-"+tag+".png"});
p.on("pageerror",e=>errors.push(e.message));
async function navigate(route){
 await p.goto(base+"/lessons/"+route+"/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 assert.equal(await id("source").inputValue(),await read(route));
 assert.match(await p.getByRole("navigation",{name:"Breadcrumb"}).textContent(),/Chapter 12/);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
 console.log("ROUTE",route,sha(await read(route)));
}
async function edit(src){await p.locator(".cm-content").fill(src);await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));}
async function identity(route,src,kind){
 const records=n=>id(n).textContent().then(x=>JSON.parse(x.split("Full records")[1].trim()));
 const obj=await records("project-assembly-records"),elf=await records("project-linked-records"),ld=await read(route,"lab.ld");
 assert.deepEqual(obj.files,[{name:"lesson.s",sha256:sha(src)},{name:"lab.ld",sha256:sha(ld)}]);
 assert.match(await id(kind).textContent(),new RegExp(elf.sha256));
 console.log("IDENTITY",route,JSON.stringify(obj.files),elf.sha256);
 return elf.sha256;
}
async function exportCurrent(route,src,elf,tag){
 if(await id("download").isHidden())await id("workspace-tools-toggle").click();
 const cfg=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 let pending=p.waitForEvent("download");await id("download").click();
 let archive=await readFile(await(await pending).path()),parsed=await readProjectArchive(new Blob([archive]),cfg);
 assert.equal(parsed.files["lesson.s"],src);assert.equal(parsed.files["lab.ld"],await read(route,"lab.ld"));assert.deepEqual(parsed.buildOptions,cfg.buildOptions);
 pending=p.waitForEvent("download");await id("download-elf").click();let bytes=await readFile(await(await pending).path());assert.equal(sha(bytes),elf);
 await writeFile(root+tag+".zip",archive);await writeFile(root+tag+".elf",bytes);
 console.log("DOWNLOAD",tag,sha(archive),sha(bytes),archive.length,bytes.length);
 if(await id("workspace-tools-dock").isVisible())await id("workspace-tools-toggle").click();
}
async function typed(route,transform,expected,detail,held=false){
 await navigate(route);const src=transform(await read(route));await edit(src);assert.equal(await id("typed-current-result").isHidden(),true);
 await id("run").click();await wait("Paused");await id("typed-current-result").waitFor({state:"visible"});
 const result=await id("typed-current-result").textContent(),rows=await id("typed-current-rows").textContent();assert.match(result,expected);assert.match(rows,detail);
 const elf=await identity(route,src,"typed-current-identity");console.log("ACTUAL",route,result,rows);await screenshot(route);
 if(route==="linker-placement")await exportCurrent(route,src,elf,route);
 if(held){await id("stop").click();await wait("Stopped");assert.equal(await id("typed-current-result").isHidden(),true);}
 else{await id("continue").click();await wait("Finished");await id("typed-current-result").waitFor({state:"visible"});const final=await id("typed-current-result").textContent();console.log("PARK",route,final,await id("typed-current-rows").textContent());if(route==="mmio-poll")assert.equal(await id("typed-current-uart").textContent(),"B\n");if(["timer-compare","trap-save-restore"].includes(route))assert.match(final,/compare readback 0xffffffffffffffff/);}
}
async function counter(n,d,tag){
 const route="uart-timer-counter";await navigate(route);
 const orig=await read(route),src=orig.replace("COUNT,3","COUNT,"+n).replace("DELTA,10000","DELTA,"+d),serial=Array.from({length:n},(_,i)=>i+1+"\n").join("");
 if(src!==orig)await edit(src);
 assert.equal(await id("typed-current-result").isHidden(),true);
 await id("run").click();await wait("Paused");await id("typed-current-result").waitFor({state:"visible"});
 const result=await id("typed-current-result").textContent(),rows=await id("typed-current-rows").locator("li").allTextContents(),observed=await id("typed-current-uart").textContent();
 assert.ok(result.includes("Actual IRQ entries "+n+" · s0 "+n+" · s1 "+n+" · s2 "+n));assert.ok(serial.startsWith(observed));assert.ok(rows.some(x=>x==="Selected COUNT "+n+" · DELTA "+d));assert.equal(rows.filter(x=>x.startsWith("Actual handler entry PC")).length,n);assert.ok(rows.some(x=>x.includes("Actual result compare readback 0xffffffffffffffff")));
 const elf=await identity(route,src,"typed-current-identity");console.log("ACTUAL",tag,result,JSON.stringify(rows));await screenshot(tag);
 await exportCurrent(route,src,elf,tag);
 await id("continue").click();await wait("Finished");const final=await id("typed-current-result").textContent(),park=await id("typed-current-rows").textContent();
 assert.equal(await id("typed-current-uart").textContent(),serial);assert.match(park,/No additional handler entry observed during bounded 1000-cycle park interval; not physical timing/);assert.match(park,/Actual park compare readback 0xffffffffffffffff/);console.log("PARK",tag,final,park);await screenshot(tag+"-park");
}
try{
 if(process.env.OFFLINE){
 await p.goto(base+"/");await id("app-status-open").click();
 for(let attempt=1;attempt<=4;attempt++){
  await id("download-update").click();await p.waitForFunction(()=>{const s=document.querySelector("#version-status")?.textContent??"";return s.includes("Downloaded and ready")||s.includes("Download paused");},null,{timeout:180000});
  const status=await id("version-status").innerText();console.log("OFFLINE_INSTALL_ATTEMPT",attempt,status);
  if(status.includes("Downloaded and ready"))break;if(attempt===4)throw Error("Offline installation remains paused");
 }
 await c.setOffline(true);
 await p.goto(base+"/lessons/ascii-uppercase/");
 for(const route of ["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"]){
  await p.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
  assert.ok(p.url().endsWith("/lessons/"+route+"/"),p.url());
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);
  assert.equal(await id("source").inputValue(),await read(route));
  assert.ok(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)));
  console.log("OFFLINE_CANONICAL_NEXT",route,sha(await read(route)));
 }
 await counter(1,100000,"offline-fresh-count1");assert.ok(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)));console.log("OFFLINE_FRESH_PASS");
 }else{
 const route="boot-print";await navigate(route);const src=await read(route),expected="Hello, UART!\n";
 await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#boot-registers").textContent.includes("sp mod 16 0")&&!document.querySelector("#boot-registers").hidden);
 assert.match(await id("boot-entry").textContent(),/Actual direct ELF entry 0x0000000080000000/);const regs=await id("boot-registers").textContent(),m=regs.match(/s0 (0x\w+) · s1 (0x\w+) · sp (0x\w+)/);assert.ok(m);assert.equal(m[1],m[2]);assert.equal(BigInt(m[3])%16n,0n);assert.ok(expected.startsWith(await id("project-uart").textContent()));await identity(route,src,"boot-identity");console.log("ACTUAL",route,regs,JSON.stringify(await id("project-uart").textContent()));await screenshot(route);
 await id("continue").click();await wait("Finished");await p.waitForFunction(()=>!document.querySelector("#boot-park").hidden);assert.equal(await id("project-uart").textContent(),expected);assert.match(await id("boot-park").textContent(),/Actual park .* bounded 1000 cycles, not physical timing or OS exit/);console.log("PARK",route,await id("boot-park").textContent());
 await typed("startup-storage",s=>s.replace("0x1122334455667788","-1"),/Actual run_data 0xffffffffffffffff.*zero_data 0x0000000000000000/,/run_data \.bss.*actual entry 0x0000000000000000.*→ result 0xffffffffffffffff/);
 await typed("linker-placement",s=>s.replace("0x123456789abcdef0","-1"),/Actual marker 0xffffffffffffffff.*scratch 0xffffffffffffffff/,/marker \.data.*scratch \.bss/,true);
 await typed("mmio-poll",s=>s.replace("li a0,65","li a0,66"),/Actual store bytes 66, 10.*UART so far: /,/actual loaded sample.*mask 0x20.*actual taken.*executed store byte 66/);
 await typed("timer-compare",s=>s.replace(".equ DELTA,10000",".equ DELTA,100"),/s0 \d+ · s1 \d+ · s2 \d+ · compare 0x/,/Actual s1−s0 100; selected DELTA 100; actual s2≥s1: true/);
 await typed("trap-save-restore",s=>s.replace("li t0,0x1234","li t0,7").replace("li t1,0x5678","li t1,9"),/Actual entries 1 · s1 0x8000000000000007.*t0 0x7 → 0x7 · t1 0x9 → 0x9/,/Actual t0 \(sp\+0\): incoming 0x7 · saved 0x7 → resumed 0x7.*Actual t1 \(sp\+8\): incoming 0x9 · saved 0x9 → resumed 0x9.*Actual t2 \(sp\+16\): incoming 0x8 · saved 0x8 → resumed 0x8.*resumed PC/);
 await counter(3,10000,"online-count3");console.log("ONLINE_XII_PASS");
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();}
