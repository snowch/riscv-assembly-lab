// Copyright © 2026 Christopher Snow
// Ordinary corrected current nested-call exercise only.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {withSavedRegisterSentinels} from "../tests/fixtures/chapter14-own-array.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4714",out=process.env.ARTIFACTS;
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),reg=async(p,k)=>BigInt(await id(p,k+"-hex").textContent());
const pc=async p=>BigInt((await id(p,"step-location").textContent()).match(/PC (0x[0-9a-f]+)/i)[1]);
const wait=(p,s)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000});
const paused=(p,addr)=>p.waitForFunction(addr=>document.querySelector("#state-badge").textContent==="Paused"&&BigInt(document.querySelector("#step-location").textContent.match(/PC (0x[0-9a-f]+)/i)[1])===BigInt(addr),addr,{timeout:60000});
const capture=async(p,t)=>{if(out)await p.screenshot({path:out+"/"+t+".png"})};
const tools=async(p,tab)=>{if(await id(p,"workspace-tools-dock").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"tab-"+tab).click()};
const step=async(p,address)=>{await id(p,"step").click();await paused(p,"0x"+address.toString(16))};
const next=async(p,address)=>{await id(p,"continue").click();await paused(p,"0x"+address.toString(16))};
async function run(tag,values){
 const cx=await browser.newContext({viewport:{width:1440,height:1000},storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"light"}]}]}}),p=await cx.newPage();
 p.on("pageerror",e=>errors.push(e.message));await p.goto(base+"/lessons/debug-statistics/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 const source=withSavedRegisterSentinels(await readFile(new URL("../content/chapter-14/debug-statistics-repaired-"+tag+"/lesson.s",import.meta.url),"utf8"));
 await p.locator(".cm-content").fill(source);if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"project-link").click();await wait(p,"Linked");
 await tools(p,"debugger");await id(p,"debug-disassembly").locator("summary").click();
 const rows=await p.locator("#debug-instructions button[data-address]").evaluateAll(rs=>rs.map(r=>({address:r.dataset.address,text:r.querySelector("code").textContent})));
 const pick=re=>{const found=rows.filter(r=>re.test(r.text));assert.equal(found.length,1,JSON.stringify(found));return BigInt(found[0].address)};
 const entry=pick(/addi\s+sp,sp,-16$/),init=pick(/ld\s+t2,0\(a0\)/),load=pick(/ld\s+t0,0\(a0\)/),branch=pick(/bne\s+a1,zero,/),call=pick(/jal\s+ra,.*<identity>/),restore=pick(/ld\s+ra,8\(sp\)/);
 for(const a of [entry,init,load,branch,call,restore]){
  const addr="0x"+a.toString(16).padStart(16,"0");await p.locator('#debug-instructions button[data-address="'+addr+'"]').click();
 }
 await id(p,"debug").click();await paused(p,"0x"+entry.toString(16));await tools(p,"registers");
 const incoming=await reg(p,"ra"),sp=await reg(p,"sp"),input=await reg(p,"a0"),count=await reg(p,"a1");
 assert.equal(count,BigInt(values.length));assert.equal(sp%16n,0n);
 const names=Array.from({length:12},(_,i)=>"s"+i);
 const captured=await Promise.all(names.map(n=>reg(p,n)));assert.deepEqual(captured,Array.from({length:12},(_,i)=>BigInt(16+i)));
 await step(p,entry+4n);assert.equal(await reg(p,"sp"),sp-16n);
 await step(p,entry+8n);await tools(p,"debugger");
 await id(p,"debug-memory-base").selectOption("sp");await id(p,"debug-memory-offset").fill("8");await id(p,"debug-memory-width").selectOption("8");await id(p,"debug-memory-add").click();
 // Actual visible debugger read of the known allocated own frame save slot.
 const saved=Array.from({length:8},(_,i)=>Number((incoming>>BigInt(8*i))&255n).toString(16).padStart(2,"0")).join(" ");
 await p.waitForFunction(saved=>document.querySelector("#debug-memory-watches").textContent.toLowerCase().includes(saved),saved,{timeout:60000});
 console.log("FRAME",tag,sp.toString(16),incoming.toString(16),await id(p,"debug-memory-watches").textContent());await capture(p,tag+"-frame");
 // Remove the slot watch before the epilogue; it would otherwise follow SP.
 const watch=id(p,"debug-memory-watches").getByRole("button",{name:/remove/i});if(await watch.count())await watch.first().click();
 const readings=[];
 if(values.length){
  await next(p,init);await tools(p,"registers");assert.equal(await reg(p,"a0"),input);await step(p,init+4n);assert.equal(await reg(p,"t2"),BigInt.asUintN(64,values[0]));
  for(let i=0;i<values.length;i++){
   await next(p,load);assert.equal(await reg(p,"a0"),input+BigInt(i*8));await step(p,load+4n);assert.equal(await reg(p,"t0"),BigInt.asUintN(64,values[i]));
   readings.push({address:(input+BigInt(i*8)).toString(16),actual:(await reg(p,"t0")).toString(16)});
   await next(p,branch);assert.equal(await reg(p,"a1"),BigInt(values.length-i-1));
   await step(p,i===values.length-1?call:load);
   if(i!==values.length-1){ // already paused at the next LD; Continue is unnecessary
     await step(p,load+4n);assert.equal(await reg(p,"t0"),BigInt.asUintN(64,values[i+1]));
     readings.push({address:(input+BigInt((i+1)*8)).toString(16),actual:(await reg(p,"t0")).toString(16)});i++;
     await next(p,branch);assert.equal(await reg(p,"a1"),BigInt(values.length-i-1));
     if(i===values.length-1){await step(p,call);break;}
     // Leave branch paused; next Continue reaches following selected LD.
   }
  }
 }else {await next(p,call);assert.equal(await reg(p,"a0"),0n);}
 await tools(p,"registers");assert.equal(await pc(p),call);
 await id(p,"step").click();await p.waitForFunction(addr=>document.querySelector("#state-badge").textContent==="Paused"&&!document.querySelector("#step-location").textContent.includes(addr),"0x"+call.toString(16).padStart(16,"0"),{timeout:60000});
 const helper=await pc(p);assert.notEqual(helper,call);assert.equal(await reg(p,"ra"),call+4n);
 await step(p,call+4n);await next(p,restore);await step(p,restore+4n);assert.equal(await reg(p,"ra"),incoming);
 await step(p,restore+8n);assert.equal(await reg(p,"sp"),sp);await step(p,incoming);
 assert.deepEqual(await Promise.all(names.map(n=>reg(p,n))),captured);
 console.log("RETURN",tag,"actual caller",incoming.toString(16),"helper",helper.toString(16),"SP",sp.toString(16),JSON.stringify(readings));await capture(p,tag+"-return");
 await id(p,"continue").click();await wait(p,"Paused");await id(p,"stats-detail").waitFor({state:"visible"});console.log("RESULT",tag,await id(p,"stats-output").textContent());await id(p,"continue").click();await wait(p,"Finished");await cx.close();
}
try{await run("starter",[-3n,7n,2n,-5n,4n]);await run("empty",[]);assert.deepEqual(errors,[]);console.log("NESTED_BROWSER_MANUAL_PASS");}finally{await browser.close()}
