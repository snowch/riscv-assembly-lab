// Copyright © 2026 Christopher Snow
// Existing manual debugger only, for the exact test-only ordinary in-range
// 14.1 own source and explicit zero/null variant. No fault or arbitrary read.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {ownStatsSource,withSavedRegisterSentinels} from "../tests/fixtures/chapter14-own-array.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4714",out=process.env.ARTIFACTS;
const c=JSON.parse(await readFile(new URL("../content/chapter-14/array-statistics.json",import.meta.url),"utf8"));
const sha=x=>createHash("sha256").update(x).digest("hex");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),reg=async(p,n)=>BigInt(await id(p,n+"-hex").textContent());
const savedNames=Array.from({length:12},(_,i)=>"s"+i);
const state=async(p,names)=>Object.fromEntries(await Promise.all(names.map(async n=>[n,await id(p,n+"-hex").textContent()])));
const instruction=p=>id(p,"current-instruction").textContent();
const line=(src,txt)=>src.split("\n").findIndex(x=>x.trim()===txt)+1;
const both=async(p,name)=>{if(await id(p,"workspace-tools-dock").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"tab-"+name).click();};
const pausedAt=(p,address)=>p.waitForFunction(address=>document.querySelector("#state-badge").textContent==="Paused"&&BigInt(document.querySelector("#step-location").textContent.match(/PC (0x[0-9a-f]+)/i)[1])===BigInt(address),address,{timeout:60000});
const snapshot=async(p,tag)=>{if(out)await p.screenshot({path:out+"/"+tag+".png"});};
const pc=async p=>BigInt((await id(p,"step-location").textContent()).match(/PC (0x[0-9a-f]+)/i)[1]);
async function open(){
 const cx=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"light"}]}]}}),p=await cx.newPage();
 p.on("pageerror",e=>errors.push(e.message));await p.goto(base+"/lessons/array-statistics/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 assert.equal(await id(p,"source").inputValue(),"");assert.match(await id(p,"stats-cases").textContent(),/actual linked instruction-address breakpoints.*distinct in-range element addresses.*no input load executes/s);
 return [p,cx];
}
async function check(row,seeded,tag){
 const [p,cx]=await open();
 const own=ownStatsSource(row.input,c.blankTaskContract.dataSpecification.source),src=seeded?withSavedRegisterSentinels(own):own;
 await p.locator(".cm-content").fill(src);assert.equal(await id(p,"source").inputValue(),src);
 // Current explicit project uses actual linked addresses. Select real instructions,
 // compare actual entry and return spans instead of guessing source-line mappings.
 if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();
 await id(p,"project-link").click();
 await p.waitForFunction(()=>document.querySelector("#state-badge").textContent==="Linked",null,{timeout:60000});
 await both(p,"debugger");await id(p,"debug-disassembly").locator("summary").click();
 const instructions=await p.locator("#debug-instructions button[data-address]").evaluateAll(rows=>rows.map(r=>({address:r.dataset.address,text:r.querySelector("code").textContent})));
 console.log("LINKED_INSTRUCTIONS",tag,JSON.stringify(instructions));
 // The positive authored fixture contains distinct entry and LD instructions.
 const pick=regex=>{const rows=instructions.filter(r=>regex.test(r.text));assert.equal(rows.length,1,JSON.stringify(rows));return rows[0].address};
 const entry=pick(/\b(?:LI|ADDI)\s+t2(?:[:0-9a-f]+)?,\s*(?:zero,\s*)?0\b/i);
 const firstLoad=pick(/\bLD\s+t2(?:[:0-9a-f]+)?,\s*0\(a0(?:[:0-9a-f]+)?\)/i);
 const loopLoad=pick(/\bLD\s+t0(?:[:0-9a-f]+)?,\s*0\(a0(?:[:0-9a-f]+)?\)/i);
 const call=instructions.findIndex(r=>/\bJALR?\b.*(?:stats|ra)/i.test(r.text));
 const ret=instructions[call+1]?.address;
 assert.ok(ret&&call>=0,"actual call and successor must be present");
 const inspectLine=pick(/\b(?:LI|ADDI)\s+a7(?:[:0-9a-f]+)?,\s*(?:zero,\s*)?2\b/i);
 // inspect_result actual symbol is the instruction immediately before a7 setup.
 const inspect=instructions[instructions.findIndex(r=>r.address===inspectLine)-1].address;
 for(const address of [entry,firstLoad,loopLoad,ret])await p.locator('#debug-instructions button[data-address="'+address+'"]').click();
 await id(p,"debug").click();await pausedAt(p,entry);
 await both(p,"registers");
 const names=["a0","a1","a2","t0","sp","ra",...savedNames],entryRegs=await state(p,names),entryPc=await pc(p);
 assert.equal(BigInt(entryRegs.a1),BigInt(row.input.length));if(seeded)assert.deepEqual(savedNames.map(n=>BigInt(entryRegs[n])),Array.from({length:12},(_,i)=>BigInt(16+i)));
 const baseAddr=BigInt(entryRegs.a0),byteCount=BigInt(entryRegs.t0);
 if(row.input.length)assert.equal(byteCount,BigInt(row.input.length*8));else assert.equal(baseAddr,0n);
 console.log("MANUAL_ENTRY",tag,entryPc.toString(16),JSON.stringify(entryRegs));await snapshot(p,tag+"-entry");
 const loads=[];
 for(let i=0;i<row.input.length;i++){
  await id(p,"continue").click();await pausedAt(p,i===0?firstLoad:loopLoad);
  await both(p,"debugger");const linked=await instruction(p),beforePC=await pc(p),address=await reg(p,"a0");
  assert.match(linked,/LD\s+t[02](?::[0-9a-f]+)?,\s*0\(a0(?::[0-9a-f]+)?\)/i);
  assert.equal(address,baseAddr+8n*BigInt(i));
  const previousLocation=await id(p,"step-location").textContent();
  await id(p,"step").click();
  await p.waitForFunction(v=>document.querySelector("#state-badge").textContent==="Paused"&&document.querySelector("#step-location").textContent!==v,previousLocation,{timeout:60000});
  const afterPC=await pc(p),loaded=await reg(p,i===0?"t2":"t0");
  assert.equal(afterPC,beforePC+4n);assert.equal(loaded,BigInt.asUintN(64,BigInt(row.input[i])));
  const trace=await id(p,"trace-list").textContent();assert.match(trace,/ld/i);
  loads.push({address:"0x"+address.toString(16),beforePC:"0x"+beforePC.toString(16),afterPC:"0x"+afterPC.toString(16),linked,actualLoaded:"0x"+loaded.toString(16),trace});
  if(i===0)await snapshot(p,tag+"-load");
 }
 await id(p,"continue").click();await pausedAt(p,ret);
 await both(p,"registers");const returnRegs=await state(p,["sp","ra",...savedNames]),returnPC=await pc(p);
 assert.equal(returnPC,BigInt(entryRegs.ra));for(const n of ["sp","ra",...savedNames])assert.equal(returnRegs[n],entryRegs[n]);
 assert.equal(await id(p,"stats-detail").isHidden(),true);
 console.log("MANUAL_RETURN",tag,returnPC.toString(16),JSON.stringify(returnRegs),JSON.stringify(loads));await snapshot(p,tag+"-return");
 await id(p,"continue").click();await pausedAt(p,inspect);
 await id(p,"stats-detail").waitFor({state:"visible"});
 const actual=await id(p,"stats-registers").textContent(),artifact=await id(p,"stats-artifact").textContent();assert.ok(artifact.includes(sha(src)));
 assert.ok(row.expected.every((x,i)=>actual.includes("s"+i+": "+x+" ")));
 if(await id(p,"download-elf").isHidden())await both(p,"registers");
 const pending=p.waitForEvent("download");await id(p,"download-elf").click();const elf=await readFile(await(await pending).path());
 assert.ok(artifact.includes(sha(elf)));
 console.log("MANUAL_RESULT",tag,actual,artifact,await id(p,"stats-output").textContent(),await id(p,"stats-guards").textContent());
 await id(p,"continue").click();await p.waitForFunction(()=>document.querySelector("#state-badge").textContent==="Finished",{timeout:60000});
 assert.equal(await id(p,"stats-detail").isHidden(),true);await cx.close();
}
try{
 await check(c.caseTable.find(x=>x.id==="starter"),true,"seeded-starter");
 await check(c.caseTable.find(x=>x.id==="empty"),false,"zero");
 assert.deepEqual(errors,[]);console.log("14_1_MANUAL_ORDINARY_RUBRIC_PASS");
}finally{await browser.close();}
