// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {starter,sourceFor,repaired} from "../fixtures/fetch-next-pc-cases.js";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const route="/lessons/fetch-to-next-pc/";
const id=(p,n)=>p.locator("#"+n), current=p=>p.locator('[data-live-step="current"]'), destination=p=>p.locator('[data-live-step="destination"]');
const pause=async p=>expect(id(p,"state-badge")).toHaveText("Paused",{timeout:45000});
const pc=async p=>BigInt((await current(p).textContent()).match(/PC (0x[0-9a-f]+)/)[1]);
async function step(p){const old=await current(p).textContent();await id(p,"step").click();await pause(p);await expect(current(p)).not.toHaveText(old);}
async function start(p){await p.getByRole("button",{name:"Start debugging",exact:true}).click();await pause(p);}
const matrix=process.env.FETCH_VIEWPORT_MATRIX==="1";
const sizes=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const viewport of sizes)test("3.6 actual ADD and taken BEQ, conceptual stage sequence"+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page:p},info)=>{
 test.skip(matrix&&info.project.name!=="desktop","Explicit matrix");test.setTimeout(120000);
 if(viewport)await p.setViewportSize({width:viewport.width,height:viewport.height});
 await p.goto(publicURL(route));if(viewport)await setTheme(p,viewport.theme);
 const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
 const capture=n=>p.screenshot({path:".artifacts/ch36-"+suffix+"-"+n+".png"});
 await expect(id(p,"source")).toHaveValue(starter);await expect(id(p,"fetch-live")).toBeHidden();await expect(p.locator(".build-toolbar .primary:visible")).toHaveText("Start debugging");
 await capture("initial");await start(p);const P=await pc(p);
 await expect(current(p)).toContainText("0x006283b3");await expect(id(p,"fetch-operands")).toContainText("t0 = 7");
 const link=p.getByRole("link",{name:"Detailed actual observations",exact:true});await link.press("Enter");await expect(id(p,"number-observation")).toBeFocused();
 await expect(id(p,"fetch-stage-count")).toHaveText("Stage 1 of 4");await expect(id(p,"fetch-stage-content")).toContainText("b3 83 62 00");
 const actual=await id(p,"fetch-current").textContent(), regs=await id(p,"fetch-registers").textContent();
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Decode");await expect(id(p,"fetch-stage-content")).toContainText("t2 (x7)");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("7 + 5");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("Conceptual prediction: t2 = 12");
 await expect(id(p,"fetch-stage-content")).toContainText("0x"+(P+4n).toString(16));await expect(id(p,"fetch-current")).toHaveText(actual);await expect(id(p,"fetch-registers")).toHaveText(regs);await expect(id(p,"source")).toHaveValue(starter);
 await capture("prediction");await id(p,"fetch-prev").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Execute");await id(p,"fetch-reset").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");
 await step(p);expect(await pc(p)).toBe(P+4n);await expect(destination(p)).toContainText("Actual t2 = 12 (previous 99)");await expect(current(p)).toContainText("0x01c38663");await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");await capture("add");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("No integer destination");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("selects target");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("next PC 0x"+(P+16n).toString(16));
 await step(p);expect(await pc(p)).toBe(P+16n);await expect(destination(p)).toContainText("Branch has no integer destination");await expect(destination(p)).toContainText("No integer register changed");
 await expect(id(p,"fetch-model")).toBeHidden();await expect(id(p,"fetch-unavailable")).toContainText("ADD, BEQ and BNE only");await capture("branch");
 await step(p);expect(await pc(p)).toBe(P+20n);await expect(destination(p)).toContainText("Actual t4 = 1");
 await expect(destination(p)).not.toContainText("Actual changed registers: t4");await expect(id(p,"fetch-last")).toContainText("t4: 77 → 1");
 await expect.poll(()=>p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),r=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;})).toBe(true);
 const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});
 expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
 console.log("FETCH",JSON.stringify({viewport,geometry,result:await destination(p).textContent()}));await capture("result");
 await id(p,"continue").click();await expect(id(p,"state-badge")).toHaveText("Finished",{timeout:45000});await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");
});
test("3.6 actual edited fall-through and independent BNE repair",async({page:p},info)=>{
 test.setTimeout(150000);await p.goto(publicURL(route));const edited=starter.replace("addi t1,x0,5","addi t1,x0,4");await fillSource(p,edited);await start(p);
 const P=await pc(p);await step(p);await expect(destination(p)).toContainText("Actual t2 = 11");await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("fall-through");
 await step(p);expect(await pc(p)).toBe(P+8n);await expect(destination(p)).toContainText("No integer register changed");await p.screenshot({path:".artifacts/ch36-"+info.project.name+"-fallthrough.png"});await step(p);await expect(destination(p)).toContainText("t4: 77 → 0");await step(p);await expect(destination(p)).toContainText("Actual t4 = 0");
 await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
 await p.locator('[data-chapter-draft="exercise"]').first().click();const exercise=sourceFor(repaired[0]);await fillSource(p,exercise);await start(p);const E=await pc(p);await step(p);await expect(current(p)).toContainText("0x01c39663");await step(p);expect(await pc(p)).toBe(E+8n);await step(p);await step(p);await expect(destination(p)).toContainText("Actual t4 = 0");await p.screenshot({path:".artifacts/ch36-"+info.project.name+"-independent-repair.png"});
 const download=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();expect(await readFile(await (await download).path(),"utf8")).toBe(exercise);
 await fillSource(p,exercise.replace("add t2,t0,t1","sub t2,t0,t1"));await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");await expect(id(p,"chapter-live-step")).toBeHidden();
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(id(p,"source")).toHaveValue(edited);
});

test("3.6 packaged offline actual stage prediction and Step",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One packaged release");test.setTimeout(180000);
 const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
 const server=http.createServer(async(req,res)=>{try{const n=new URL(req.url,"http://local").pathname,file=n.endsWith("/")?n+"index.html":n;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const base="http://127.0.0.1:"+server.address().port;
 try{await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await expect(id(p,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
 await p.goto(base+route);await p.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(id(p,"runner-intro")).toBeVisible();await id(p,"runner-intro").locator("[data-continue]").click();await pause(p);
 const P=await pc(p);await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("7 + 5");await step(p);expect(await pc(p)).toBe(P+4n);await expect(destination(p)).toContainText("Actual t2 = 12");await id(p,"stop").click();
 }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test("3.6 same-source folding and actual invalid/ambiguous selection never present stale model",async({page:p})=>{
 test.setTimeout(120000);await p.goto(publicURL(route));await start(p);
 const text=await id(p,"fetch-current").textContent(), bp=await id(p,"chapter-start-breakpoint").isChecked(), location=await id(p,"step-location").textContent();
 await id(p,"fetch-next").press("Enter");await id(p,"fetch-reset").press("Enter");
 await expect(id(p,"fetch-current")).toHaveText(text);await expect(id(p,"step-location")).toHaveText(location);
 expect(await id(p,"chapter-start-breakpoint").isChecked()).toBe(bp);
 await id(p,"focus-source").click();await expect(id(p,"source")).toHaveValue(starter);await expect(id(p,"fetch-current")).toHaveText(text);await id(p,"focus-source").click();
 await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
 const ambiguous=starter.replace("    add t2,t0,t1","    add t2,t0,t1\n    add t2,t0,t1");await fillSource(p,ambiguous);await expect(id(p,"fetch-status")).toContainText("one uniquely identifiable ADD");
 await fillSource(p,starter.replace("add t2,t0,t1","add t2,t0,invalid_register"));
 await p.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(id(p,"state-badge")).toHaveText("Error",{timeout:45000});
 await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");await expect(id(p,"chapter-live-step")).toBeHidden();
 await p.locator(".cm-content").press("Control+z");await expect(id(p,"source")).toHaveValue(ambiguous);
 await fillSource(p,starter);await start(p);await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");await id(p,"stop").click();
});

// Read-only inspection of the actual execution worker for test evidence. This
// does not replace a worker message, source, program, register or PC.
async function actualWorkerState(p){
 const workers=p.workers().filter(w=>new URL(w.url()).pathname.endsWith("/course/worker.js"));
 expect(workers).toHaveLength(1);
 const w=workers[0];
 return {worker:w,raw:await w.evaluate(async()=>{
   const digest=await crypto.subtle.digest("SHA-256",built.elf);
   const elf=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
   return {elf,program:built.program,pc:vm.read_pc().toString(),registers:Array.from({length:32},(_,i)=>vm.read_register(i).toString()),pauseId,stepCount,token,mode,breakpoints:selectedBreakpoints.map(String)};
 })};
}

test("3.6 model navigation leaves actual worker ELF, run revision, PC, registers and breakpoints unchanged",async({page:p})=>{
 test.setTimeout(90000);await p.goto(publicURL(route));await start(p);
 const before=await actualWorkerState(p), reading=await p.evaluate(()=>window.riscvWorkbench.readingSnapshot());
 await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");
 await expect(id(p,"fetch-stage-content")).toContainText("Conceptual prediction: t2 = 12");
 await id(p,"fetch-prev").press("Enter");await id(p,"fetch-reset").press("Enter");
 const after=await actualWorkerState(p);
 expect(after.worker).toBe(before.worker);expect(after.raw).toEqual(before.raw);
 expect(await p.evaluate(()=>window.riscvWorkbench.readingSnapshot())).toEqual(reading);
 await expect(id(p,"source")).toHaveValue(starter);
 await step(p);const stepped=await actualWorkerState(p);
 expect(stepped.worker).toBe(before.worker);expect(stepped.raw.elf).toBe(before.raw.elf);
 expect(stepped.raw.pauseId).toBe(before.raw.pauseId+1);expect(stepped.raw.stepCount).toBe(before.raw.stepCount+1);
 expect(BigInt(stepped.raw.pc)).toBe(BigInt(before.raw.pc)+4n);
 expect(BigInt(stepped.raw.registers[7])).toBe(12n);
 console.log("FETCH_INVARIANCE",JSON.stringify({elf:before.raw.elf,pause:before.raw.pauseId,afterModel:after.raw.pauseId,afterStep:stepped.raw.pauseId,breakpoints:before.raw.breakpoints}));
 await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
});

test("3.6 all fresh independent BNE and unchanged BEQ variants execute actual register and PC paths",async({page:p})=>{
 test.setTimeout(240000);await p.goto(publicURL(route));await p.locator('[data-chapter-draft="exercise"]').first().click();
 for(const [branch,cases] of [["bne",repaired],["beq",repaired.filter(c=>!c.wrap)]]){
  for(const item of cases){
   const src=sourceFor(item,branch);await fillSource(p,src);await start(p);
   const initial=(await actualWorkerState(p)).raw,P=BigInt(initial.pc);
   expect(initial.program).toBe(src);
   const result=branch==="bne"?item.result:1-item.result;
   for(const [reg,n] of [[5,item.a],[6,item.b],[7,99],[28,item.compare],[29,77],[0,0]])
     expect(BigInt(initial.registers[reg])).toBe(BigInt.asUintN(64,BigInt(n)));
   await step(p);const added=(await actualWorkerState(p)).raw;
   expect(BigInt(added.pc)).toBe(P+4n);expect(BigInt(added.registers[7])).toBe(BigInt.asUintN(64,BigInt(item.sum)));
   expect(added.registers).toEqual(initial.registers.map((r,i)=>i===7?added.registers[7]:r));
   await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");
   await expect(id(p,"fetch-stage-content")).toContainText(result?"selects target":"selects fall-through");
   await step(p);const branched=(await actualWorkerState(p)).raw;
   expect(BigInt(branched.pc)).toBe(P+(result?16n:8n));expect(branched.registers).toEqual(added.registers);
   await expect(destination(p)).toContainText("No integer register changed");
   await step(p);if(!result)await step(p);
   const final=(await actualWorkerState(p)).raw;
   expect(BigInt(final.pc)).toBe(P+20n);expect(BigInt(final.registers[29])).toBe(BigInt(result));
   expect(final.registers).toEqual(added.registers.map((r,i)=>i===29?String(result):r));
   await expect(destination(p)).toContainText("Actual t4 = "+result);
   console.log("FETCH_FRESH",JSON.stringify({branch,input:[item.a,item.b,item.compare],sum:item.sum,t4:result,addPC:P.toString(16),branchPC:BigInt(branched.pc).toString(16),resultPC:BigInt(final.pc).toString(16),elf:initial.elf}));
   await id(p,"continue").click();await expect(id(p,"state-badge")).toHaveText("Finished",{timeout:45000});
   await expect(id(p,"fetch-live")).toBeHidden();
  }
 }
});

test.describe("3.6 fresh preparation cancellation",()=>{
 test.use({serviceWorkers:"block"});
 test("Stop retires actual preparation, preserves newest complete source and fresh restart",async({page:p})=>{
  test.setTimeout(120000);await p.addInitScript(()=>{window.SharedWorker=undefined;});
  const requested=Promise.withResolvers(),release=Promise.withResolvers();
  await p.route("**/as-new.wasm",async r=>{requested.resolve();await release.promise;await r.continue().catch(()=>{});});
  const executions=[];p.on("worker",w=>{if(new URL(w.url()).pathname.endsWith("/course/worker.js"))executions.push(w);});
  await p.goto(publicURL(route));await p.getByRole("button",{name:"Start debugging",exact:true}).click();
  try{
   await requested.promise;await id(p,"stop").click({timeout:15000});await expect(id(p,"state-badge")).toHaveText("Stopped");
   const edit=starter.replace("addi t1,x0,5","addi t1,x0,4");await fillSource(p,edit);await expect(id(p,"source")).toHaveValue(edit);
   await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"chapter-live-step")).toBeHidden();
  }finally{release.resolve();}
  expect(executions).toHaveLength(0);
  await start(p);await step(p);await expect(destination(p)).toContainText("Actual t2 = 11");expect(executions).toHaveLength(1);
  await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
 });
});

// The coordinate click below deliberately avoids Playwright locator auto-scroll.
// The prediction link must actually be in the learner's viewport and return
// focus to the one existing execution action without advancing the worker.
for(const [width,height,theme,keyboard] of [[360,800,"light",false],[360,800,"dark",true],[768,1024,"light",false],[768,1024,"dark",true]]) {
 test("3.6 direct model-to-Step round trip "+width+" "+theme,async({page:p},info)=>{
  test.skip(info.project.name!=="desktop","Explicit viewport/navigation evidence");
  test.setTimeout(120000);
  await p.setViewportSize({width,height});await p.goto(publicURL(route));await setTheme(p,theme);
  await expect(p.getByText("Choose Start debugging. Open Detailed actual observations to explore the four conceptual stages without moving the machine. Predict the result, then return to Step instruction to check it.",{exact:true})).toBeVisible();
  await start(p);const before=await actualWorkerState(p);
  const detail=p.getByRole("link",{name:"Detailed actual observations",exact:true});
  const modelReturn=p.getByRole("link",{name:"Return to Step instruction",exact:true});
  const capture=n=>p.screenshot({path:".artifacts/ch36-return-"+width+"-"+theme+"-"+n+".png"});
  await detail.press("Enter");await expect(id(p,"number-observation")).toBeFocused();
  await expect(modelReturn).toBeHidden();
  for(let i=0;i<3;i++)await id(p,"fetch-next").press("Enter");
  await expect(id(p,"fetch-stage-title")).toHaveText("Commit / next PC");
  await expect(modelReturn).toBeVisible();
  // The visible box is checked before any input that could scroll it.
  const visible=async locator=>locator.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth;
  });
  await expect.poll(()=>visible(modelReturn)).toBe(true);
  await capture("commit");
  if(keyboard){
   // Reset remains a genuine, visible stage control; Tab naturally reaches
   // the return link, which is next in DOM order.
   await expect.poll(()=>visible(id(p,"fetch-reset"))).toBe(true);
   await id(p,"fetch-reset").focus();await p.keyboard.press("Tab");
   await expect(modelReturn).toBeFocused();await p.keyboard.press("Enter");
  }else{
   const box=await modelReturn.boundingBox();
   await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  }
  const stepButton=p.getByRole("button",{name:"Step instruction",exact:true});
  await expect(stepButton).toHaveCount(1);await expect(stepButton).toBeFocused();
  await expect.poll(()=>visible(stepButton)).toBe(true);
  const afterReturn=await actualWorkerState(p);
  expect(afterReturn.worker).toBe(before.worker);expect(afterReturn.raw).toEqual(before.raw);
  await capture("returned");
  await p.keyboard.press("Enter");await pause(p);
  await expect(destination(p)).toContainText("Actual t2 = 12 (previous 99)");
  await expect(stepButton).toBeFocused();
  const stepped=(await actualWorkerState(p)).raw;
  expect(stepped.pauseId).toBe(before.raw.pauseId+1);expect(stepped.stepCount).toBe(before.raw.stepCount+1);
  expect(BigInt(stepped.pc)).toBe(BigInt(before.raw.pc)+4n);
  await expect.poll(()=>visible(stepButton)).toBe(true);
  await expect.poll(()=>visible(destination(p))).toBe(true);
  await capture("actual-result");
  const geometry=await p.evaluate(()=>{
   const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();
   return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
  // Real Detailed link returns to the new BEQ model, not the prior prediction.
  await expect.poll(()=>visible(detail)).toBe(true);
  if(keyboard){
   for(let i=0;i<12&&!await detail.evaluate(el=>el===document.activeElement);i++)await p.keyboard.press("Tab");
   await expect(detail).toBeFocused();await p.keyboard.press("Enter");
  }else{
   const box=await detail.boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  }
  await expect(id(p,"number-observation")).toBeFocused();
  await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");await expect(id(p,"fetch-operands")).toContainText("t2 = 12");
  await expect(modelReturn).toBeHidden();expect((await actualWorkerState(p)).raw).toEqual(stepped);
  await capture("next-model");
  console.log("FETCH_RETURN",JSON.stringify({width,height,theme,keyboard,geometry,pauseBefore:before.raw.pauseId,pauseReturned:afterReturn.raw.pauseId,pauseAfter:stepped.pauseId,pcAfter:stepped.pc}));
  await id(p,"stop").click();await expect(modelReturn).toBeHidden();
 });
}
