// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile,mkdir} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
import {loadChapter13HostContent} from "../../tools/chapter13-host-content.js";
import {hostProjectLesson} from "../../tools/chapter13-host-markup.js";
import {readProjectArchive} from "../../site/course/project-workspace.js";
import {readSourceZip} from "../../site/course/zip.js";
const profiles=[[360,800],[768,1024],[1024,900],[1440,1000]],evidence=process.env.RV32_EVIDENCE;
const unit=(await loadChapter13HostContent()).units[1],selected=hostProjectLesson(unit).projectDrafts.explore;
const files=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source]));
for(const [width,height] of profiles)for(const theme of ["light","dark"])test(`13.2 current host source and checker ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto("/lessons/rv32-sum/");await setTheme(page,theme);
 await page.waitForFunction(()=>Boolean(window.riscvWorkbench));
 await expect(page.locator("main h1")).toHaveText("13.2 — RV32 sum");
 await expect(page.locator("#run,#debug,#step,#project-link,#project-assemble")).toHaveCount(0);
 const geo=await page.evaluate(()=>{
  const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,y:scrollY,
   editor:rect("#source-editor"),primary:rect("#download"),secondary:rect("#host-instructions-toggle")};
 });
 console.log("HOST",width,theme,JSON.stringify(geo));
 expect(geo.w).toBe(width);expect(geo.h).toBe(height);expect(geo.scroll).toBe(width);expect(geo.y).toBe(0);
 for(const r of [geo.editor,geo.primary,geo.secondary]){expect(r.t).toBeGreaterThanOrEqual(0);expect(r.b).toBeLessThanOrEqual(height);expect(r.l).toBeGreaterThanOrEqual(0);expect(r.r).toBeLessThanOrEqual(width);}
 expect(geo.primary.t-geo.editor.b).toBeLessThanOrEqual(12);
 if(evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/host-${width}-${theme}.png`});}
 for(const f of selected.files){await page.locator("#project-file-picker").selectOption(f.name);await expect(page.locator("#source")).toHaveValue(f.source);}
 const pending=page.waitForEvent("download");await page.locator("#download").press("Enter");const source=await pending;
 expect({...((await readProjectArchive(new Blob([await readFile(await source.path())]),selected)).files)}).toEqual(files(selected));
 await page.locator("#host-instructions-toggle").click();await expect(page.locator("#host-build-instructions")).toContainText("Recorded original ELF SHA-256");
 await expect(page.getByText("Not tested on a physical board.",{exact:true})).toBeVisible();
 const pendingChecker=page.waitForEvent("download");await page.locator('[data-host-checker="sum"] a[download]').press("Enter");
 expect({...await readSourceZip(new Blob([await readFile(await(await pendingChecker).path())]),{hostManifest:unit.checker.files.map(f=>f.name)})}).toEqual(files(unit.checker));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
