// Copyright © 2026 Christopher Snow
// Local technical reference only. This deliberately uses the production
// Session/worker without claiming a learner-facing project editor.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
const read=async(folder,names)=>({entry:"start.s",files:await Promise.all(names.map(async name=>({name,source:await readFile(new URL("../../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8")})))});
test("actual browser project Session: both explicit call directions, edit, link error and recovery",async({page},info)=>{
 test.skip(info.project.name!=="desktop","one technical worker path");
 test.setTimeout(180000);
 await page.goto("/lessons/addition/");
 const a=await read("interop-c-calls-asm",["start.s","calculate.c","add.s"]);
 const b=await read("interop-asm-calls-c",["start.s","add.c"]);
 const result=await page.evaluate(async({a,b})=>{
  const release=await (await fetch("/release.json")).json();
  const {Session}=await import("/releases/"+release.id+"/course/session.js");
  const lesson={id:"project-reference",kind:"program",language:"asm",observe:["a0","a1","s1","sp","ra"]};
  async function run(project,expected){
   return new Promise((resolve,reject)=>{
    let built=null,done=false;
    const timer=setTimeout(()=>{session.stop();reject(new Error("Project reference timed out"));},55000);
    const end=value=>{if(done)return;done=true;clearTimeout(timer);session.stop();resolve(value);};
    const session=new Session(event=>{
     if(event.type==="built")built=event;
     if(event.type==="error")end({error:event.message});
     if(event.type==="snapshot"&&built&&event.state.registers.s1!==undefined){
      const checkpoint=built.symbols.find(s=>s.name==="inspect_result");
      if(checkpoint&&BigInt(event.pc)===BigInt(checkpoint.address)){
       end({s1:Number(BigInt.asIntN(64,BigInt(event.state.registers.s1))),pc:event.pc,
        entrySp:event.state.initial.sp,currentSp:event.state.registers.sp,checkpoint:checkpoint.address,
        project:built.project,disassembly:built.disassembly,expected});
      }
     }
    });
    session.start({source:project.files[0].source,project,lesson,fixture:{},debug:true,startAtBreakpoint:true,requiredResult:true,
      breakpoints:{symbols:["inspect_result"]}},{showIntro:false}).catch(e=>{if(!done){clearTimeout(timer);reject(e)}});
   });
  }
  const original=await run(a,24),second=await run(b,24);
  const edited=structuredClone(b);edited.files[1].source=edited.files[1].source.replace("a+b","a-b");
  const changed=await run(edited,4);
  const absent=structuredClone(edited);absent.files[0].source=absent.files[0].source.replace("call c_add","call c_missing");
  const failure=await run(absent,null),recovered=await run(b,24);
  return {release:release.id,original,second,changed,failure,recovered};
 },{a,b});
 for(const r of [result.original,result.second,result.changed,result.recovered]){
  expect(r.s1).toBe(r.expected);expect(BigInt(r.pc)).toBe(BigInt(r.checkpoint));expect(r.entrySp).toBe(r.currentSp);
  expect(r.project.commands.at(-1).tool).toBe("GNU ld");expect(r.project.commands.at(-1).args[0]).toBe("--no-relax");expect(r.project.objects.length).toBe(r.project.files.length);
  expect(r.disassembly.every(i=>i.sourceLine===null&&i.sourceFile===null)).toBeTruthy();
  console.log("MULTIFILE_WORKER",JSON.stringify({release:result.release,result:r.s1,pc:r.pc,sp:r.entrySp,project:r.project}));
 }
 expect(result.failure.error).toMatch(/undefined reference.*c_missing/);
 console.log("MULTIFILE_LINK_DIAGNOSTIC",result.failure.error);
});
