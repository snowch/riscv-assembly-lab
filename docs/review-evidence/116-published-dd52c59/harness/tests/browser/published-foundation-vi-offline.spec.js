import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fillSource,openTools} from "../browser/editor-helpers.js";
import {readProjectArchive} from "../../site/course/project-workspace.js";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const exactMain="dd52c59a933368532e3a2997340e33b4bb4d8770";
const releaseID=process.env.CHAPTER_SMOKE_RELEASE;
const expectedCatalogue=JSON.parse(await readFile("expected-catalogue.json","utf8"));
test.beforeEach(async({request})=>{
 const response=await request.get(publicBase+"release.json",{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe(exactMain);expect(manifest.id).toBe(releaseID);
 expect(await (await request.get(publicBase+"releases/"+releaseID+"/release.json")).json()).toEqual(manifest);
 expect(await (await request.get(publicBase+"course/catalog.json")).json()).toEqual(expectedCatalogue);
 console.log("VI_PUBLISHED",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});
const route="lessons/directives-sections-symbols/";
const badge=p=>p.locator("#state-badge");
const src=p=>p.locator("#source");
async function choose(p,name){await p.locator("#project-file-picker").selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);}
async function opts(p){const d=p.locator("#project-build-details");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();}
async function archive(p,selected){
 const pending=p.waitForEvent("download");await p.locator("#download").click();
 const path=await (await pending).path();
 return {path,parsed:await readProjectArchive(new Blob([await readFile(path)]),selected)};
}
async function assemble(p){
 await p.locator("#project-assemble").click();await expect(badge(p)).toHaveText("Assembled",{timeout:60000});
 await expect(p.locator("#project-object-summary")).toContainText("double_value · undefined · global");
 await expect(p.locator("#project-object-summary")).toContainText("double_value · defined (.text) · global");
 await expect(p.locator("#project-linked-artifacts")).toBeHidden();await expect(p.locator("#chapter-live-step")).toBeHidden();
 const raw=JSON.parse((await p.locator("#project-assembly-records").textContent()).split("Full records\n\n")[1]);
 return raw.objects.map(o=>({name:o.name,sha256:o.sha256}));
}
async function link(p){
 await p.locator("#project-link").click();await expect(badge(p)).toHaveText("Linked",{timeout:60000});
 await expect(p.locator("#project-elf-summary")).toContainText("ET_EXEC (executable)");
 await expect(p.locator("#chapter-live-step")).toBeHidden();
 const objects=JSON.parse((await p.locator("#project-assembly-records").textContent()).split("Full records\n\n")[1]).objects.map(o=>({name:o.name,sha256:o.sha256}));
 const elf=JSON.parse((await p.locator("#project-linked-records").textContent()).split("Full records\n")[1]);
 return {objects,elf};
}
async function run(p){
 await p.locator("#run").click();await expect(badge(p)).toHaveText("Paused",{timeout:60000});
 await expect(p.locator("[data-live-step=destination]")).toContainText("Actual s1 = 14");
}
test("VI explicit project persists files/options, builds and runs from saved immutable release offline",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One exact immutable offline release; phone projects exercise all normal Chapter VI activity tests.");
 test.setTimeout(300000);
 const m=JSON.parse(await readFile("published-release.json","utf8"));
 expect(m.commit).toBe(exactMain);expect(m.id).toBe(releaseID);expect(m.files.some(f=>f.path==="lessons/directives-sections-symbols/index.html")).toBeTruthy();
 const base=publicBase;
 try{
  await p.goto(base+route);await expect(p.locator("#project-file-picker")).toBeVisible();
  const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
  const files=Object.fromEntries(selected.files.map(f=>[f.name,f.source]));
  files["start.s"]=files["start.s"].replace(".dword 21",".dword 7");
  files["double.s"]+="\n# offline editable helper\n";
  files["user.ld"]+="\n/* visible offline linker edit */\n";
  for(const [name,value] of Object.entries(files)){await choose(p,name);await fillSource(p,value);}
  await opts(p);await p.locator("#project-linker-relax").check();
  const saved=await archive(p,selected);
  expect({...saved.parsed.files}).toEqual(files);expect(saved.parsed.buildOptions.linkerRelax).toBe(true);
  await p.goto(base);await p.locator("#app-status-open").click();await p.locator("#download-update").click();
  await expect(p.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
  await context.setOffline(true);
  await p.goto(base+route);
  expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(m.id);
  expect(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  for(const [name,value] of Object.entries(files)){await choose(p,name);await expect(src(p)).toHaveValue(value);}
  await opts(p);await expect(p.locator("#project-linker-relax")).toBeChecked();
  const first=await assemble(p),linked=await link(p);expect(linked.objects).toEqual(first);
  await p.locator("#project-linker-relax").uncheck();await expect(p.locator("#project-elf-summary")).toBeHidden();
  await expect(p.locator("#project-link")).toHaveText("Relink captured objects");
  const relinked=await link(p);expect(relinked.objects).toEqual(first);
  await openTools(p,"program");const elfPending=p.waitForEvent("download");await p.locator("#download-elf").click();
  const elfPath=await (await elfPending).path();expect(createHash("sha256").update(await readFile(elfPath)).digest("hex")).toBe(relinked.elf.sha256);
  await choose(p,"start.s");await run(p);
  await p.screenshot({path:".artifacts/vi-published-offline-result.png"});
  await p.locator("#stop").click();await expect(badge(p)).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
  const offlineArchive=await archive(p,selected);expect({...offlineArchive.parsed.files}).toEqual(files);expect(offlineArchive.parsed.buildOptions.linkerRelax).toBe(false);
  await p.locator("#project-import-input").setInputFiles(saved.path);await expect(p.locator("#project-import-status")).toContainText("Build options imported");
  await opts(p);await expect(p.locator("#project-linker-relax")).toBeChecked();
  for(const [name,value] of Object.entries(files)){await choose(p,name);await expect(src(p)).toHaveValue(value);}
  await choose(p,"start.s");await run(p);
  console.log("VI_PUBLISHED_OFFLINE",JSON.stringify({commit:m.commit,release:m.id,files:m.files.length,sourceNames:Object.keys(files),capture:first,linked:linked.elf.sha256,relinked:relinked.elf.sha256,restoredOptions:saved.parsed.buildOptions,result:await p.locator("[data-live-step=destination]").textContent(),networkOffline:true,serviceWorker:true}));
  await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:60000});
 }finally{await context.setOffline(false);}
});
