// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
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
  if(wrong)await expect(result).not.toContainText("t2 = "+hex(expected[0]));
  else for(const [i,r] of f.results.entries())if(expected[i]!=="unobserved")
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
  await fillSource(page,broken);await run(expected,inputs,true);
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
  await page.goto("/");
  await page.locator("#app-status-open").click();
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText("Downloaded and ready", {timeout: 90000});
  await context.setOffline(true);
  try {
    await page.goto("/lessons/divide-and-remainder/");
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
    await page.goto("/playground/");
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
  }
});
