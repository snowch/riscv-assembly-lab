// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {contextCases,contextLabels} from "../../tools/fp-context-learner-cases.js";
import {packagedRelease} from "./packaged-release.js";
import {readProjectArchive} from "../../site/course/project-workspace.js";
const source=await readFile(new URL("../../content/chapter-8/fp-process-context.s",import.meta.url),"utf8");
const copy=async route=>JSON.parse(await readFile(new URL("../../content/chapter-8/"+route+".json",import.meta.url),"utf8"));
const contextParagraphs=authored=>[...authored.before,"The call lab is not a process-switch experiment. The two-role context activity is a separate complete visible program below.",...authored.contextActivity.explanation];
async function visibleCopy(page,paragraphs,explicit){
 const explanation=page.locator("main .lesson-explanation");
 for(const text of paragraphs){
  // Match actual visible learner markup, never the embedded lesson-data JSON.
  const rendered=page.locator("main").getByText(text,{exact:true});
  await expect(rendered).toHaveCount(1);await expect(rendered).toBeVisible();
  if(explicit)await expect(explanation.getByText(text,{exact:true})).toBeVisible();
 }
 await expect(explanation.locator("p")).toHaveCount(explicit?paragraphs.length:0);
}
const fixtures=contextCases(source),id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
async function open(p,base=""){
 await p.goto(base+"/lessons/hard-float-call/");
 await p.locator('[data-chapter-draft="context"]').filter({visible:true}).first().click();
 await expect(id(p,"source")).toHaveValue(source);
 await expect(id(p,"run")).toHaveText("Run to first checkpoint");
 await visibleCopy(p,contextParagraphs(await copy("hard-float-call")),true);
}
async function runAll(p,fixture){
 for(const [i,label] of contextLabels.entries()){
  await id(p,i?"continue":"run").click();
  await expect(id(p,"fp-status")).toHaveText("At actual "+label+", before the named instruction. "+(i===4
    ?"Continue to finish; then compare the five historical observations."
    :"Continue to the next checkpoint."),{timeout:60000});
  const expected=[0,1,4].includes(i)?fixture.parent:fixture.child;
  const fcsr=((expected[2]<<5)|expected[3]).toString(16).padStart(16,"0");
  await expect(id(p,"fp-result")).toHaveText("f0 0x"+expected[0]+" · f2 0x"+expected[1]+" · fcsr 0x"+fcsr);
  await expect(id(p,"fp-context-rows").locator("tr")).toHaveCount(i+1);
  await expect(live(p,"destination")).toContainText("Space "+(["A","B","B","B","A"][i]));
  if(i===1)await expect(live(p,"destination")).toContainText("PID not yet read");
  if(i===4)await expect(live(p,"destination")).toContainText(/child [1-9][0-9]* · status 0/);
  await expect(id(p,i?"continue":"run")).toBeInViewport({ratio:1});
  await expect(live(p,"inputs")).toBeInViewport({ratio:1});
  await expect(live(p,"last")).toBeInViewport({ratio:1});
  await expect(live(p,"destination")).toBeInViewport({ratio:1});
  expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
 }
 await id(p,"continue").click();await expect(id(p,"state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(id(p,"fp-result")).toBeHidden();
 await expect(id(p,"fp-status")).toHaveText("Run ended. Live readings cleared; recorded named observations are historical.");
 await expect(id(p,"fp-context-rows").locator("tr")).toHaveCount(5);
 await expect(id(p,"fp-context-history")).toHaveJSProperty("open",true);
 await expect(live(p,"current")).toHaveText("Run ended · no live reading");
}
test("Chapter VIII actual two-process named context checkpoints and historical rows",async({page})=>{
 test.setTimeout(120000);await open(page);await runAll(page,fixtures[0]);
});
test("Chapter VIII actual fresh role edits, cancellation and ordinary diagnostic clear the context history",async({page},info)=>{
 test.skip(info.project.name!=="desktop","Fresh cases and diagnostic exercised once; both native projects run the actual baseline.");
 test.setTimeout(180000);await open(page);
 for(const fixture of fixtures.slice(1)){
  await page.locator(".cm-content").fill(fixture.source);
  await expect(id(page,"fp-context-rows").locator("tr")).toHaveCount(0);
  await runAll(page,fixture);
 }
 await page.locator(".cm-content").fill(source);await id(page,"run").click();
 await expect(id(page,"fp-status")).toContainText("At actual parent_before_fork,",{timeout:60000});await id(page,"continue").click();
 await expect(id(page,"fp-status")).toContainText("At actual child_inherited,",{timeout:60000});await id(page,"stop").click();
 await expect(id(page,"fp-context-rows").locator("tr")).toHaveCount(0);await expect(id(page,"fp-result")).toBeHidden();
 await page.locator(".cm-content").fill(source.replace("fmv.d.x f0,t0","fmv.d.x f32,t0"));await id(page,"run").click();
 await expect(id(page,"state-badge")).toHaveText("Error",{timeout:60000});await expect(id(page,"fp-context-rows").locator("tr")).toHaveCount(0);
 await page.locator(".cm-content").fill(source);await runAll(page,fixtures[0]);
});
test("Chapter VIII canonical conceptual routes and genuine scalar/ABI/calibration result routes",async({page})=>{
 test.setTimeout(120000);
 for(const [route,bits] of [["read-binary32","32"],["precision-binary64-rounding","64"]]){
  await page.goto("/lessons/"+route+"/");await expect(id(page,"run")).toHaveCount(route==="read-binary32"?1:0);await expect(id(page,"source")).toHaveCount(route==="read-binary32"?1:0);
  await expect(page.locator('[data-float-bits="'+bits+'"]').locator("[data-float-hex]")).toBeVisible();
 }
 for(const [route,expected] of [["fp-load-store","ft0 0xffffffff3fc00000"],["fp-arithmetic-rounding","ft2 0xffffffff3f800000"],["hard-float-call","fa0 0x4014000000000000"],["numerical-calibration","ft3 0x0000000000000000"]]){
  await page.goto("/lessons/"+route+"/");
  const authored=await copy(route);
  const explicit=route==="hard-float-call"||route==="numerical-calibration";
  await visibleCopy(page,authored.contextActivity?contextParagraphs(authored):authored.before,explicit);
  await id(page,"run").click();await expect(id(page,"fp-result")).toContainText(expected,{timeout:60000});
  await expect(live(page,"destination")).toBeInViewport({ratio:1});
  await id(page,"stop").click();await expect(id(page,"fp-result")).toBeHidden();
 }
});

test("Chapter VIII exact immutable offline context and source archive",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","One exact immutable saved release covers the context route.");
 test.setTimeout(240000);const pack=await packagedRelease(context),base=pack.base;
 try{
  await page.goto(base+"/");await id(page,"app-status-open").click();await id(page,"download-update").click();
  await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
  await context.setOffline(true);await open(page,base);await runAll(page,fixtures[0]);
  const selected=await page.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.context);
  const pending=page.waitForEvent("download");await id(page,"download").click();const path=await(await pending).path();
  const parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
  expect(parsed.files["context.s"]).toBe(source);expect(parsed.files["user.ld"]).toBe(selected.files.find(f=>f.name==="user.ld").source);
  await id(page,"project-import-input").setInputFiles(path);await expect(id(page,"project-import-status")).toContainText("All project files imported");
  await expect(id(page,"source")).toHaveValue(source);await expect(id(page,"fp-context-rows").locator("tr")).toHaveCount(0);
 }finally{await pack.close();}
});
