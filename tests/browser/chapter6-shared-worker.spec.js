// Copyright © 2026 Christopher Snow
// Technical reference: production Session / worker on a real course page.
// No temporary lesson activation, simulated artifact or injected reporting.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const read=async(folder,names)=>({
 entry:"start.s",
 files:await Promise.all(names.map(async name=>({name,source:await readFile(new URL("../../content/chapter-6/"+folder+"/"+name,import.meta.url),"utf8")}))),
 buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,linkerScript:names.includes("layout.ld")?"layout.ld":"user.ld"},
});
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");

test("actual explicit browser worker assembly, link-only and same-session normal relinks",async({page})=>{
 test.setTimeout(180000);
 await page.goto("/");
 const project=await read("linker-relaxation",["start.s","increment.s"]);
 project.files.push({name:"user.ld",source:await readFile(new URL("../../site/course/user.ld",import.meta.url),"utf8")});
 const result=await page.evaluate(async project=>{
  // The page imports the deployed course assets. Use the same release when
  // packaged, otherwise the actual source site used by the local harness.
  const response=await fetch("/release.json");
  const release = response.ok ? await response.json() : null;
  const {Session}=await import(release?"/releases/"+release.id+"/course/session.js":"/course/session.js");
  const lesson={id:"project-reference",kind:"program",language:"asm",observe:["s1","sp","ra"]};
  let events=[],waiting=[];
  const session=new Session(event=>{
   events.push(event);
   waiting=waiting.filter(w=>{if(!w.match(event))return true;clearTimeout(w.timer);w.resolve(event);return false;});
  });
  const wait=match=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error("Timed out waiting for current worker event")),60000);
   waiting.push({match,resolve,timer});
  });
  const payload=(project,projectMode)=>({project,projectMode,lesson,source:project.files[0].source,
    debug:true,startAtBreakpoint:true,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
  const byType=(events,type)=>events.filter(e=>e.type===type);
  const capture=()=>({worker:session.worker,generation:session.projectOperation});
  const take=()=>{const value=events;events=[];return value;};
  const snapshot=async()=>{
   await wait(e=>e.type==="phase"&&e.phase==="paused");
   return byType(events,"snapshot").at(-1);
  };
  try{
   await session.start(payload(project,"assemble"),{showIntro:false});
   const assemblyEvents=take(),capture1=capture();
   const assembly=byType(assemblyEvents,"project-ready")[0];
   if(!session.hasProjectCapture)throw new Error("No current assembly capture.");
   await session.relinkProject(payload(project,"link"));
   const linkEvents=take(),capture2=capture();
   const linked=byType(linkEvents,"built")[0];
   const waitResult=snapshot();
   let firstRun=session.relinkProject(payload(project,"run"));
   firstRun.catch(()=>{});
   const first=await waitResult,firstEvents=take(),capture3=capture();
   const relaxed=structuredClone(project);relaxed.buildOptions.linkerRelax=true;
   const waitSecond=snapshot();
   // Replacing the paused run never continues the old machine.
   let secondRun=session.relinkProject(payload(relaxed,"run"));
   secondRun.catch(()=>{});
   const second=await waitSecond,secondEvents=take(),capture4=capture();
   const done=wait(e=>e.type==="done");
   session.continue();
   await done;await secondRun;await firstRun;
   const finishEvents=take();
   const readyAfterDone=session.hasProjectCapture;
   const sameWorker=[capture2,capture3,capture4].every(c=>c.worker===capture1.worker);
   const operations=[capture1,capture2,capture3,capture4].map(c=>c.generation);
   // A changed editor snapshot must not relink the old captured objects.
   // This is an ordinary stale-draft guard, not a target fault experiment.
   const edited=structuredClone(project);
   edited.files[0].source=edited.files[0].source.replace("li a0,7","li a0,11");
   let staleMessage;
   try{await session.relinkProject(payload(edited,"run"));}catch(error){staleMessage=error.message;}
   const staleEvents=take(),staleCapture=session.hasProjectCapture;
   // Normal new build after stale edit gets a new capture and actual result.
   const ready=snapshot();session.start(payload(edited,"run"),{showIntro:false}).catch(()=>{});
   const fresh=await ready,freshEvents=take(),freshWorker=session.worker!==capture1.worker;
   session.stop();
   const captureAfterStop=session.hasProjectCapture;
   return {assembly,assemblyTypes:assemblyEvents.map(e=>e.type),linked,linkTypes:linkEvents.map(e=>e.type),
    first,firstBuild:byType(firstEvents,"built")[0],second,secondBuild:byType(secondEvents,"built")[0],
    finishEvents:finishEvents.map(e=>e.type),readyAfterDone,sameWorker,operations,captureAfterStop,
    staleMessage,staleTypes:staleEvents.map(e=>e.type),staleCapture,
    fresh,freshBuild:byType(freshEvents,"built")[0],freshWorker};
  }finally{session.stop();for(const w of waiting)clearTimeout(w.timer);}
 },project);
 const {assembly,linked,firstBuild,secondBuild,freshBuild}=result;
 expect(assembly.stage).toBe("assembled");expect(result.assemblyTypes).not.toContain("built");
 expect(result.assemblyTypes).not.toContain("snapshot");expect(result.assemblyTypes).not.toContain("serial");
 expect(assembly.assembly.objects.map(o=>o.name)).toEqual(["start.o","increment.o"]);
 expect(assembly.assembly.objects[0].relocations.some(r=>r.section===".text"&&r.type===51)).toBeTruthy();
 expect(result.linkTypes).not.toContain("snapshot");expect(result.linkTypes).not.toContain("serial");
 for(const built of [linked,firstBuild,secondBuild,freshBuild]){
  const artifact=built.project.artifact;
  expect(artifact.elf.sha256).toBe(digest(Uint8Array.from(Object.values(built.elf))));
  expect(built.disassembly.every(row=>row.sourceFile===null&&row.sourceLine===null)).toBeTruthy();
 }
 const objectHashes=build=>build.project.artifact.objects.map(o=>o.sha256);
 expect(objectHashes(linked)).toEqual(assembly.assembly.objects.map(o=>o.sha256));
 expect(objectHashes(firstBuild)).toEqual(objectHashes(secondBuild));
 expect(firstBuild.project.artifact.elf.sha256).toBe(linked.project.artifact.elf.sha256);
 expect(firstBuild.project.artifact.elf.sha256).not.toBe(secondBuild.project.artifact.elf.sha256);
 const address=(build,name)=>BigInt(build.symbols.find(s=>s.name===name).address);
 expect(address(firstBuild,"return_here")-address(firstBuild,"call_site")).toBe(8n);
 expect(address(secondBuild,"return_here")-address(secondBuild,"call_site")).toBe(4n);
 for(const [event,build,expected] of [[result.first,firstBuild,8n],[result.second,secondBuild,8n],[result.fresh,freshBuild,12n]]){
  expect(BigInt(event.pc)).toBe(address(build,"inspect_result"));
  expect(BigInt(event.state.registers.s1)).toBe(expected);
  expect(event.state.initial.sp).toBe(event.state.registers.sp);
  expect(event.projectOperation).toBe(build.projectOperation);
 }
 expect(result.finishEvents).toContain("done");expect(result.readyAfterDone).toBeTruthy();
 expect(result.sameWorker).toBeTruthy();expect(new Set(result.operations).size).toBe(4);
 expect(result.staleMessage).toMatch(/files or assembly options changed/);
 expect(result.staleTypes).toContain("error");expect(result.staleTypes).not.toContain("built");
 expect(result.staleTypes).not.toContain("snapshot");expect(result.staleCapture).toBeFalsy();
 expect(result.captureAfterStop).toBeFalsy();expect(result.freshWorker).toBeTruthy();
 expect(objectHashes(freshBuild)[0]).not.toBe(objectHashes(firstBuild)[0]);
});
