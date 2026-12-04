import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
const base="http://127.0.0.1:4694",b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),c=await b.newContext({viewport:{width:360,height:800},storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage();
const id=n=>p.locator("#"+n),wait=n=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
try{
 await p.goto(base+"/");assert.match(await p.locator("main").textContent(),/Observe actual user write arguments, returned count and stdout; intermediate kernel trace unavailable/);
 await p.goto(base+"/lessons/ecall-write/");assert.ok(!(await p.locator("main").textContent()).includes("fd=-1"));assert.match(await p.locator("main").textContent(),/Actual intermediate kernel PC, privilege and CSR trace are unavailable/);
 await p.goto(base+"/lessons/elf-load-stack/");await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#elf-stack-bytes").textContent==="88 77 66 55 44 33 22 11");await id("continue").click();await wait("Finished");assert.equal(await id("elf-stack-detail").isHidden(),true);
 await p.goto(base+"/lessons/ascii-uppercase/");await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#ascii-output-count").textContent==="6");assert.equal(await id("ascii-output-bytes").textContent(),"00 00 00 00 00 00");await id("stop").click();await wait("Stopped");assert.equal(await id("ascii-output-detail").isHidden(),true);
 console.log("CURRENT_SCOPE_VISIBLE_AND_RETAINED_11_2_11_9_POSITIVE_PASS");
}finally{await b.close()}
