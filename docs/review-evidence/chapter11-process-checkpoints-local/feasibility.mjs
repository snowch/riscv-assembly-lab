import {chromium} from "@playwright/test";import {readFile} from "node:fs/promises";import assert from "node:assert/strict";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),p=await browser.newPage({storageState:{cookies:[],origins:[{origin:"http://127.0.0.1:4696",localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}});
const source=await readFile("content/chapter-11/timer-context-switch.s","utf8"),lesson=JSON.parse(await readFile("content/chapter-11/timer-context-switch.json","utf8"));
try{
 await p.goto("http://127.0.0.1:4696/");
 const observed=await p.evaluate(async({source,lesson})=>{
 const {Session}=await import("/course/session.js");
 const events=[],symbols=["parent_before","child_after","parent_after","inspect_result"];
 let built;
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{session.stop();reject(Error("bounded normal process run timed out"));},45000);
  const session=new Session(m=>{
    if(m.type==="built")built=m;
    if(m.type==="snapshot"){
      const name=built.symbols.find(s=>symbols.includes(s.name)&&BigInt(s.address)===BigInt(m.pc))?.name;
      events.push({name,pc:m.pc,pause:m.pauseId,regs:Object.fromEntries(["s0","s1","s2","s3","a0"].map(k=>[k,BigInt.asIntN(64,BigInt(m.state.registers[k])).toString()]))});
      if(events.length>6){session.stop();clearTimeout(timeout);reject(Error("unexpected repeated pause"));return;}
      setTimeout(()=>session.continue(),0);
    }
    if(m.type==="error"||m.type==="stopped"){clearTimeout(timeout);reject(Error(m.message??m.type));}
    if(m.type==="done"){clearTimeout(timeout);resolve({events,sourceMatch:built.program===source});}
  });
  session.start({source,lesson,debug:true,startAtBreakpoint:true,breakpoints:{symbols}},{showIntro:false}).catch(reject);
 });
 },{source,lesson});
 console.log("ACTUAL_FEASIBILITY",JSON.stringify(observed));
 assert.equal(observed.sourceMatch,true);assert.deepEqual(observed.events.map(e=>e.name),["parent_before","child_after","parent_after","inspect_result"]);
 assert.equal(observed.events[0].regs.s0,"17");assert.equal(observed.events[1].regs.s0,"99");assert.equal(observed.events[2].regs.s0,"17");assert.equal(observed.events[2].regs.s2,observed.events[2].regs.s3);
}finally{await browser.close()}
