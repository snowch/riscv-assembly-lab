// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile,mkdir} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
const profiles=[[360,800],[768,900],[1024,900],[1440,1000]],evidence=process.env.RV32_EVIDENCE;
const lesson=JSON.parse(await readFile(new URL("../../content/chapter-13/rv32-sum.json",import.meta.url),"utf8"));
const firmware=Object.fromEntries(await Promise.all(lesson.externalHostReference.firmwareFiles.map(async n=>[n,await readFile(new URL("../../content/chapter-13/rv32-sum/"+n,import.meta.url),"utf8")])));
const checker=Object.fromEntries(await Promise.all(lesson.externalHostReference.checkerFiles.map(async n=>[n,await readFile(new URL("../../tests/fixtures/chapter13/"+n,import.meta.url),"utf8")])));
const zipFiles=bytes=>{
 const out={};let i=0;
 while(bytes.readUInt32LE(i)===0x04034b50){
  expect(bytes.readUInt16LE(i+8)).toBe(0);
  const size=bytes.readUInt32LE(i+18),n=bytes.readUInt16LE(i+26),extra=bytes.readUInt16LE(i+28),base=i+30;
  const name=bytes.subarray(base,base+n).toString("utf8"),data=base+n+extra;
  out[name]=bytes.subarray(data,data+size).toString("utf8");i=data+size;
 }
 return out;
};
for(const [width,height] of profiles)for(const theme of ["light","dark"])test(`13.2 external host source and checker ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto("/lessons/rv32-sum/");await setTheme(page,theme);
 await expect(page.locator("main h1")).toHaveText("13.2 — RV32 sum");
 await expect(page.locator("#workbench,#run,#source-editor")).toHaveCount(0);
 await expect(page.getByText("NOT PERFORMED",{exact:true}).first()).toBeVisible();
 const geo=await page.evaluate(()=>{
  const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,y:scrollY,action:rect("#rv32-source-download"),evidence:rect(".rv32-recorded")};
 });
 console.log("HOST",width,theme,JSON.stringify(geo));
 expect(geo.w).toBe(width);expect(geo.h).toBe(height);expect(geo.scroll).toBe(width);expect(geo.y).toBe(0);
 for(const r of [geo.action,geo.evidence]){expect(r.t).toBeGreaterThanOrEqual(0);expect(r.b).toBeLessThanOrEqual(height);expect(r.l).toBeGreaterThanOrEqual(0);expect(r.r).toBeLessThanOrEqual(width);}
 if(evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/host-${width}-${theme}.png`});}
 const pending=page.waitForEvent("download");await page.locator("#rv32-source-download").press("Enter");const source=await pending;
 expect(zipFiles(await readFile(await source.path()))).toEqual(firmware);
 await page.getByText("CPU-only checker",{exact:true}).click();
 await expect(page.getByRole("heading",{name:"Check the current algorithm on the host — CPU only"})).toBeVisible();
 const pendingChecker=page.waitForEvent("download");await page.getByText("Download separate CPU-only checker (.zip)",{exact:true}).press("Enter");
 expect(zipFiles(await readFile(await(await pendingChecker).path()))).toEqual(checker);
 await expect(page.locator("details.rv32-file[open]")).toHaveCount(9);
 for(const [name,text] of Object.entries({...firmware,...checker})){
  expect(await page.locator('pre[data-source-file="'+name+'"] code').textContent()).toBe(text);
 }
 await expect(page.getByText("Recorded source/build and CPU-only evidence",{exact:true})).toBeVisible();
 await expect(page.locator("#rv32-host-heading")).toHaveText("Edit, build and export on your host");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
