import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const base="http://127.0.0.1:4692",browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
const c=await browser.newContext({viewport:{width:360,height:800},storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage();
const id=n=>p.locator("#"+n),wait=n=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
try{
 await p.goto(base+"/lessons/ascii-uppercase/");await id("run").click();await wait("Paused");
 await p.waitForFunction(()=>document.querySelector("#ascii-output-count").textContent==="6",null,{timeout:60000});
 assert.equal(await id("ascii-output-bytes").textContent(),"00 00 00 00 00 00");await id("stop").click();await wait("Stopped");assert.equal(await id("ascii-output-detail").isHidden(),true);
 console.log("ASCII retained actual ordinary TODO count6 + six zero bytes and Stop");
 await p.goto(base+"/lessons/elf-load-stack/");await id("run").click();await wait("Paused");await p.waitForFunction(()=>!document.querySelector("#elf-stack-result").hidden);
 await id("stop").click();await wait("Stopped");assert.equal(await id("elf-stack-detail").isHidden(),true);
 const src=await readFile("content/chapter-11/elf-load-stack.s","utf8");
 await id("run").click();await wait("Paused");await p.waitForFunction(()=>!document.querySelector("#elf-stack-result").hidden);
 await p.locator(".cm-content").fill(src.replace("0x1122334455667788","0"));assert.equal(await id("elf-stack-detail").isHidden(),true);
 await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#elf-stack-bytes").textContent==="00 00 00 00 00 00 00 00");await id("continue").click();await wait("Finished");assert.equal(await id("elf-stack-detail").isHidden(),true);
 console.log("ELF actual Stop, paused edit clears stale, fresh marker0, Finish clears");
}finally{await browser.close()}
