import assert from "node:assert/strict";import {chromium} from "@playwright/test";
const base="http://127.0.0.1:4697",b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),c=await b.newContext({viewport:{width:360,height:800},storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage();
const id=n=>p.locator("#"+n),wait=n=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
try{
 await p.goto(base+"/");assert.match(await p.locator("main").textContent(),/saved fork\/wait results; timer and scheduler trace unavailable/);
 await p.goto(base+"/lessons/ecall-write/");await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#ecall-write-saved").textContent==="Actual saved result s0 3");assert.equal(await id("ecall-write-output").textContent(),"Hi\n");await id("continue").click();await wait("Finished");assert.equal(await id("ecall-write-detail").isHidden(),true);
 console.log("CURRENT_SCOPE_VISIBLE_AND_RETAINED_11_3_POSITIVE_PASS");
}finally{await b.close()}
