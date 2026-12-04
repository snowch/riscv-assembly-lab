// Copyright © 2026 Christopher Snow
// Genuine current source transfers and host-only editor. No firmware execution.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {loadChapter13HostContent} from "../../tools/chapter13-host-content.js";
import {hostProjectLesson} from "../../tools/chapter13-host-markup.js";
import {readProjectArchive,projectArchive} from "../../site/course/project-workspace.js";
import {readSourceZip} from "../../site/course/zip.js";
import {fillSource} from "./editor-helpers.js";
import {packagedRelease} from "./packaged-release.js";
const chapter=await loadChapter13HostContent(),sum=chapter.units[1],spec=hostProjectLesson(sum).projectDrafts,starter=spec.explore;
const id=(p,k)=>p.locator("#"+k),files=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source])),snapshot=p=>p.evaluate(()=>window.riscvWorkbench.snapshot().project);
const route=(p,base="")=>p.goto(base+"/lessons/rv32-sum/");
async function ready(p){
 await p.waitForFunction(()=>Boolean(window.riscvWorkbench));await expect(id(p,"download")).toBeEnabled();await expect(p.locator("#run,#debug,#step,#continue,#project-assemble,#project-link")).toHaveCount(0);
}
async function archive(p,selected){
 const d=p.waitForEvent("download");await id(p,"download").click();const download=await d;
 expect(download.suggestedFilename()).toBe(selected.hostProfile.id+"-source.zip");
 const bytes=await readFile(await download.path());return {bytes,files:{...(await readProjectArchive(new Blob([bytes]),selected)).files}};
}
async function source(p,name,expected){await id(p,"project-file-picker").selectOption(name);await expect(id(p,"source")).toHaveValue(expected);}
async function checker(p,key,c){
 const pending=p.waitForEvent("download");await p.locator('[data-host-checker="'+key+'"] a[download]').click();
 const d=await pending;expect(d.suggestedFilename()).toBe(key+"-checker.zip");
 expect({...await readSourceZip(new Blob([await readFile(await d.path())]),{hostManifest:c.files.map(f=>f.name)})}).toEqual(files(c));
}
test("canonical optional XIII journey: all nine genuine host source archives and no Run",async({page:p})=>{
 await p.goto("/");await p.locator("#course-contents > summary").click();await p.locator("#chapter-13 > summary").click();
 await p.locator('#chapter-13 a[href="./lessons/board-led/"]').click();
 for(const [i,u] of chapter.units.entries()){
  const selected=hostProjectLesson(u).projectDrafts.explore;
  await expect(p).toHaveURL(new RegExp("/lessons/"+u.id+"/$"));await ready(p);
  expect(await snapshot(p)).toEqual(selected);
  const g=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {overflow:document.documentElement.scrollWidth-innerWidth,
   gap:r("#download").top-r("#source-editor").bottom,primary:r("#download").bottom,secondary:r("#host-instructions-toggle").bottom,height:innerHeight};});
  expect(g.overflow).toBe(0);expect(g.gap).toBeGreaterThanOrEqual(0);expect(g.gap).toBeLessThanOrEqual(12);
  expect(g.primary).toBeLessThanOrEqual(g.height);expect(g.secondary).toBeLessThanOrEqual(g.height);
  for(const f of selected.files)await source(p,f.name,f.source);
  expect((await archive(p,selected)).files).toEqual(files(selected));
  if(i+1<chapter.units.length)await p.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 }
 await id(p,"lesson-complete").check();await p.locator(".brand").click();
 await expect(id(p,"course-progress")).toHaveText("131 lessons · 0 marked complete in this browser. Optional Chapter XIII: 9 lessons · 1 marked complete.");
});
test("host-only current edit, variant isolation, exact ZIP import/undo and separate checker",async({page:p})=>{
 await route(p);await ready(p);
 const edited=starter.files[0].source.replace("{-3,7,2}","{5,-2,9}");
 await fillSource(p,edited);await source(p,"lab.S",starter.files[1].source);
 const changed=starter.files[1].source+"\n# ordinary comment\n";await fillSource(p,changed);
 const current=await snapshot(p),saved=await archive(p,starter);expect(saved.files).toEqual(files(current));
 await id(p,"restore").click();await expect(id(p,"source")).toHaveValue(starter.files[1].source);
 await id(p,"restore").click();await expect(id(p,"source")).toHaveValue(changed);
 await checker(p,"sum",sum.checker);
 await id(p,"host-project-activity").selectOption("decimal-hundred");const decimal=spec["decimal-hundred"];expect(await snapshot(p)).toEqual(decimal);
 await checker(p,"decimal",sum.decimalFollowUp.checker);
 await id(p,"host-instructions-toggle").click();
 await expect(p.locator('[data-host-activity="decimal-hundred"]')).toContainText("These are not outputs of current edits.");
 const foreign=await archive(p,decimal);await id(p,"host-project-activity").selectOption("explore");expect(await snapshot(p)).toEqual(current);
 await source(p,"main.c",edited);await fillSource(p,edited+"\n/* ordinary edit */\n");const dirty=await snapshot(p);
 await id(p,"project-import-input").setInputFiles({name:"different.zip",mimeType:"application/zip",buffer:foreign.bytes});
 await expect(id(p,"project-import-status")).toContainText("selected host project");expect(await snapshot(p)).toEqual(dirty);
 await id(p,"project-import-input").setInputFiles({name:"invalid.zip",mimeType:"application/zip",buffer:Buffer.from("not a ZIP")});
 await expect(id(p,"project-import-status")).toContainText("at most 600 KB");expect(await snapshot(p)).toEqual(dirty);
 await id(p,"project-import-input").setInputFiles({name:"current.zip",mimeType:"application/zip",buffer:saved.bytes});
 await expect(id(p,"project-import-status")).toContainText("All project files imported");expect(await snapshot(p)).toEqual(current);
 await id(p,"restore").click();await expect(id(p,"source")).toHaveValue(dirty.files[0].source);
 await p.reload();await ready(p);await expect(id(p,"source")).toHaveValue(dirty.files[0].source);
});
test("downloaded release host edit/instructions/current archive offline",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","one disconnected exact release");test.setTimeout(120000);
 const pack=await packagedRelease(context);
 try{
  await p.goto(pack.base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();
  await expect(id(p,"version-status")).toContainText("Downloaded and ready",{timeout:90000});await context.setOffline(true);
  await route(p,pack.base);await ready(p);
  const edited=starter.files[0].source.replace("{-3,7,2}","{5,-2,9}");await fillSource(p,edited);
  await id(p,"host-instructions-toggle").click();await expect(id(p,"host-build-instructions")).toContainText("bash build.sh");
  expect((await archive(p,starter)).files["main.c"]).toBe(edited);
  await p.reload();await ready(p);await expect(id(p,"source")).toHaveValue(edited);
 }finally{await pack.close();}
});
