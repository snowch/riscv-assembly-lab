// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
const root=new URL("../../content/chapter-2/followup-objectives/",import.meta.url);
const {followups}=JSON.parse(await readFile(new URL("manifest.json",root),"utf8"));
const route={"2.3":"add-subtract","2.7":"shift-and-sign","2.9":"branch-next-pc","2.11":"loop-sum","2.12":"multiply-halves","2.13":"divide-and-remainder"};
const hex=x=>"0x"+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,"0");
function edit(source,regs,values){for(let i=0;i<regs.length;i++)source=source.replace(new RegExp("^    li "+regs[i]+",[^\\n]+","m"),"    li "+regs[i]+","+values[i]);return source;}
for(const [index,f] of followups.entries())test("approved complete follow-up "+f.id,async({page},info)=>{
 test.setTimeout(150000);
 const narrow=info.project.name==="phone",width=narrow?360:768,height=narrow?800:1024,theme=index%2?"dark":"light";
 await page.setViewportSize({width,height});await page.goto("/lessons/"+route[f.unit]+"/");await setTheme(page,theme);
 const id=n=>page.locator("#"+n),source=id("source");
 const starter=await readFile(new URL(f.sourceFile,root),"utf8"),old=await source.inputValue();
 const editHints = f.faults.filter(fault => fault.editHint && !fault.technicalOnly);
 if (editHints.length) {
  const hint = page.locator(`#chapter-${f.id} details`);
  await hint.locator("summary").click();
  for (const fault of editHints) await expect(hint.locator("p")).toContainText(fault.editHint);
 }
 const open=page.locator('[data-chapter-draft="'+f.id+'"]');await expect(open).toHaveCount(1);
 await open.click();await expect(source).toHaveValue(starter);await expect(page.locator(".build-toolbar .primary:visible")).toHaveText("Run to result");
 await expect(id("objective-followup-readings")).toBeVisible();
 await expect(page.locator("#number-observation > h2")).toBeHidden();
 await expect(id("chapter-active-task")).toContainText(f.copy);
 await expect(page.locator(".reference-first-action")).toContainText("Choose Run to result");
 const captures=n=>page.screenshot({path:".artifacts/objective-"+f.id+"-"+width+"-"+theme+"-"+n+".png"});
 await captures("initial");
 async function run(expected,inputs,wrong=false){
  await page.getByRole("button",{name:"Run to result",exact:true}).click();
  await expect(id("state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(id("objective-followup-status")).toContainText("Paused at inspect_result");
  const result=page.locator('[data-live-step="destination"]');
  for(const [i,r] of f.results.entries())if(expected[i]!==undefined&&expected[i]!=="unobserved")
    await expect(result).toContainText(r+" = "+hex(expected[i]));
  if (!wrong && f.id === "guarded-scaling" && expected[1] === "unobserved") {
   await expect(result).not.toContainText("t3 =");
   const product = page.locator('[data-objective-register="t3"]');
   await expect(product.locator("code")).toHaveText("—");
   await expect(product).toContainText("No product was computed on this path.");
  }
  for(let i=0;i<f.inputs.length;i++)if(!f.results.includes(f.inputs[i]))await expect(page.locator('[data-objective-register="'+f.inputs[i]+'"]')).toContainText(hex(inputs[i]));
  const geometry=await page.evaluate(()=>{
   const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();
   return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
  const action=page.locator(".build-toolbar #continue");
  await expect(action).toBeInViewport();await expect(result).toBeInViewport();
  console.log("OBJECTIVE",JSON.stringify({id:f.id,width,theme,geometry,wrong,result:await result.textContent()}));
 }
 async function finish(){await id("continue").click();await expect(id("state-badge")).toHaveText("Finished",{timeout:45000});await expect(id("chapter-live-step")).toBeHidden();}
 let program;
 for (const [index, fault] of f.faults.entries()) {
  const chosen=f.cases.find(c=>fault.inputs.every((v,i)=>BigInt(v)===BigInt(c[i])));
  const n=f.inputs.length,inputs=chosen.slice(0,n),expected=chosen.slice(n);
  program=edit(starter,f.inputs,inputs);
  const suffix = index ? `-${index + 1}` : "";
  await fillSource(page,program);await run(expected,inputs);await captures("result"+suffix);await finish();
  const broken=edit(await readFile(new URL(fault.sourceFile,root),"utf8"),f.inputs,inputs);
  await fillSource(page,broken);await run(fault.wrongResults,inputs,true);
  if (fault.sourceFile === "guarded-scaling-wrong-zero-policy.s") {
   const result = page.locator('[data-live-step="destination"]');
   await expect(result).toContainText("t2 = 0xffffffffffffffff");
   await expect(result).toContainText("t3 = " + hex(1700));
   await expect(page.locator('[data-objective-register="t3"]')).not.toContainText("No product was computed");
  }
  await captures("wrong"+suffix);await finish();
  await fillSource(page,program);await run(expected,inputs);await captures("repaired"+suffix);await finish();
 }
 const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download code",exact:true}).click();
 expect(await readFile(await (await download).path(),"utf8")).toBe(program);
 await page.locator('[data-chapter-draft="explore"]').first().click();await expect(source).toHaveValue(old);
 await expect(id("objective-followup-readings")).toBeHidden();
 await open.click();await expect(source).toHaveValue(program);
 });

test("the saved release runs and transfers the edited guarded scaling source offline", async ({page, context}, info) => {
  test.skip(info.project.name !== "desktop", "The saved release and exact source import are shared by both layouts");
  test.setTimeout(180000);
  const starter = await readFile(new URL("guarded-scaling.s", root), "utf8");
  const program = edit(starter, ["t0", "t1"], ["17", "0"]);
  // Use the exact built package, not Playwright's default source-only site.
  const packageRoot=path.resolve(".build/site");
  const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,"http://local").pathname;
      const file=pathname.endsWith("/")?pathname+"index.html":pathname;
      res.setHeader("Content-Type",mime[path.extname(file)]??"application/octet-stream");
      res.end(await readFile(path.join(packageRoot,file)));
    }catch{res.statusCode=404;res.end();}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  await context.addInitScript(()=>localStorage.setItem("riscv-assembly-lab:runner-intro:1","1"));
  try {
    const expectedManifest=JSON.parse(await readFile(path.join(packageRoot,"release.json"),"utf8"));
    const manifest=await (await page.request.get(base+"/release.json")).json();
    expect(manifest).toEqual(expectedManifest);
    await page.goto(base+"/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready", {timeout: 90000});
    await context.setOffline(true);
    await page.goto(base+"/lessons/divide-and-remainder/");
    await page.locator('[data-chapter-draft="guarded-scaling"]').click();
    await fillSource(page, program);
    await page.getByRole("button", {name: "Run to result", exact: true}).click();
    await expect(page.locator("#state-badge")).toHaveText("Paused", {timeout: 45000});
    await expect(page.locator('[data-live-step="destination"]')).toHaveText("Actual t2 = 0x0000000000000000");
    await expect(page.locator('[data-objective-register="t3"]')).toContainText("No product was computed on this path.");
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 45000});
    const download = page.waitForEvent("download");
    await page.getByRole("button", {name: "Download code", exact: true}).click();
    const sourceBytes = await readFile(await (await download).path());
    expect(sourceBytes.toString()).toBe(program);
    await page.goto(base+"/playground/");
    await openTools(page, "projects");
    await page.locator(".project-actions > summary").click();
    const chooser = page.waitForEvent("filechooser");
    await page.locator("#import-file").click();
    await (await chooser).setFiles({name: "guarded-scaling.s", mimeType: "text/plain", buffer: sourceBytes});
    await expect(page.locator("#import-project-kind")).toHaveValue("program");
    await page.getByRole("button", {name: "Open imported project"}).click();
    await expect(page.locator("#source")).toHaveValue(program);
    const breakpoint = program.split("\n").indexOf("inspect_result:") + 2;
    await page.locator(`[data-breakpoint-line="${breakpoint}"]`).click();
    await page.getByRole("button", {name: "Start debugging", exact: true}).click();
    await expect(page.locator("#state-badge")).toHaveText("Paused", {timeout: 45000});
    await openTools(page, "registers");
    await expect(page.locator("#t2-decimal")).toHaveText("0");
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 45000});
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});


// Use the existing gutter, Debugger, Step and result checkpoint, not a
// predicted branch history based on the final t2 value.
for(const id of ["priority-conditions","unsigned-maximum"])test("optional actual linked branch inspection "+id,async({page},info)=>{
 test.setTimeout(150000);
 const f=followups.find(f=>f.id===id),starter=await readFile(new URL(f.sourceFile,root),"utf8");
 const cases=id==="priority-conditions"
  ? [["0","7",["taken"],"0"],["1","7",["fall-through","taken"],"1"],["7","7",["fall-through","fall-through"],"2"]]
  : [["7","9",["fall-through"],"9"],["9","7",["taken"],"9"],["0x8000000000000000","7",["taken"],"0x8000000000000000"],["0x8000000000000000","7",["fall-through"],"7",true]];
 await page.setViewportSize(info.project.name==="phone"?{width:360,height:800}:{width:768,height:1024});
 await page.goto("/lessons/branch-next-pc/");await setTheme(page,id==="priority-conditions"?"light":"dark");
 const badge=page.locator("#state-badge"),summary=page.locator("#chapter-live-step"),trace=page.locator("#objective-branch-trace");
 await page.locator('[data-chapter-draft="'+id+'"]').click();
 async function visibleObservation(){
  await expect.poll(()=>page.evaluate(()=>{
    const e=document.querySelector("#source-editor").getBoundingClientRect();
    const a=document.querySelector(".build-toolbar").getBoundingClientRect();
    const r=document.querySelector("#chapter-live-step").getBoundingClientRect();
    const d=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();
    const action=document.querySelector("#continue").getBoundingClientRect();
    return Math.abs(a.top-e.bottom)<=16&&Math.abs(r.top-a.bottom)<=16&&document.documentElement.scrollWidth<=innerWidth&&
      d.top>=0&&d.bottom<=innerHeight&&action.top>=0&&action.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=48;
  })).toBe(true);
  console.log("OBJECTIVE_BRANCH_GEOMETRY",JSON.stringify(await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const e=rect("#source-editor"),a=rect(".build-toolbar"),r=rect("#chapter-live-step"),d=rect('[data-live-step="destination"]'),action=rect("#continue");
    return {width:innerWidth,height:innerHeight,sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,
      overflow:document.documentElement.scrollWidth-innerWidth,editorVisiblePixels:Math.min(e.bottom,innerHeight)-Math.max(e.top,0),
      resultTop:d.top,resultBottom:d.bottom,actionTop:action.top,actionBottom:action.bottom};
  })));
 }
 for(const [index,[a,b,paths,result,signed]] of cases.entries()){
  const program=edit(signed?starter.replace("bgeu","bge"):starter,f.inputs,[a,b]);
  await fillSource(page,program);
  await expect(trace).toBeHidden();await expect(summary).toBeHidden();
  const line=program.split("\n").findIndex(s=>/^\s*(beqz|bgeu|bge)\s/.test(s))+1;
  const gutter=page.locator('[data-breakpoint-line="'+line+'"]');
  if(await gutter.getAttribute("aria-pressed")!=="true")await gutter.click();
  await openTools(page,"debugger");await page.getByRole("button",{name:"Start debugging",exact:true}).click();
  await expect(badge).toHaveText("Paused",{timeout:45000});
  if(await page.locator("#workspace-tools-toggle").getAttribute("aria-expanded")==="true")await page.locator("#workspace-tools-toggle").click();
  for(const [branchIndex,expectedPath] of paths.entries()){
   const pending=(await trace.textContent()).match(/Before (BEQ|BLTU|BGEU|BGE): Linked target (0x[0-9a-f]+) · fall-through (0x[0-9a-f]+)$/);
   expect(pending).not.toBeNull();
   await page.getByRole("button",{name:"Step instruction",exact:true}).click();
   await expect(badge).toHaveText("Paused",{timeout:45000});
   const actualPC=expectedPath==="taken"?pending[2]:pending[3];
   await expect(trace).toContainText("actual next PC "+actualPC+" · "+expectedPath);
   await expect(trace).toContainText("Linked target "+pending[2]+" · fall-through "+pending[3]);
   await expect(summary).toContainText(/actual next PC|Actual next PC/);
   await visibleObservation();
   console.log("OBJECTIVE_BRANCH",JSON.stringify({id,a,b,signed:Boolean(signed),branch:pending[1],target:pending[2],fall:pending[3],actualPC,path:expectedPath,project:info.project.name}));
   await page.screenshot({path:".artifacts/objective-branch-"+id+"-"+index+"-"+branchIndex+"-"+info.project.name+".png"});
  }
  if(!(await page.locator("#objective-followup-status").textContent()).includes("inspect_result")){
   await page.locator("#continue").click();await expect(badge).toHaveText("Paused",{timeout:45000});
  }
  await expect(page.locator("#objective-followup-status")).toContainText("inspect_result");
  await expect(summary.locator('[data-live-step="destination"]')).toContainText("Actual t2 = "+hex(result));
  await expect(trace).toContainText("actual next PC");
  await visibleObservation();
  await page.screenshot({path:".artifacts/objective-branch-"+id+"-"+index+"-result-"+info.project.name+".png"});
  if(index===0){
   await fillSource(page,program+"# edited after branch observation\n");
   await expect(trace).toBeHidden();await expect(summary).toBeHidden();
   await expect(page.locator("#objective-followup-status")).toContainText("Source changed");
   await fillSource(page,".invalid_directive\n"+program);
   await page.getByRole("button",{name:"Run to result",exact:true}).click();
   await expect(badge).toHaveText("Error",{timeout:45000});await expect(trace).toBeHidden();await expect(summary).toBeHidden();
   await fillSource(page,program);
   if(await page.locator("#workspace-tools-toggle").getAttribute("aria-expanded")==="true")await page.locator("#workspace-tools-toggle").click();
   await page.getByRole("button",{name:"Run to result",exact:true}).click();
   await expect(badge).toHaveText("Paused",{timeout:45000});
   await expect(summary.locator('[data-live-step="destination"]')).toContainText("Actual t2 = "+hex(result));await expect(trace).toBeHidden();
  }
  await page.locator("#continue").click();await expect(badge).toHaveText("Finished",{timeout:45000});
  await expect(trace).toBeHidden();await expect(summary).toBeHidden();
 }
});
