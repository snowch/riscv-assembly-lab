// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
const publicBase=process.env.CHAPTER_SMOKE_BASE?.replace(/\/$/,"")+"/";
const exact="45484dc09a5756c35274136181a7acd2e7d28fe2";
const releaseID="8306503c7573b03eaa9debf59cffc7e5a099817de144154a446f16f356f11aba";
const expected=JSON.parse(await readFile(new URL("../../expected-catalogue.json",import.meta.url),"utf8"));
test.beforeEach(async({request})=>{
 const response=await request.get(publicBase+"release.json",{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe(exact);expect(manifest.id).toBe(releaseID);
 expect(await (await request.get(publicBase+"releases/"+releaseID+"/release.json")).json()).toEqual(manifest);
 expect(await (await request.get(publicBase+"course/catalog.json")).json()).toEqual(expected);
 console.log("119_PUBLISHED",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});
const dir=new URL("../../content/chapter-5/followup-objectives/",import.meta.url);
const read=name=>readFile(new URL(name,dir),"utf8");
const starter=await read("helper-stdout.s"),summary=p=>p.locator("#chapter-live-step");
const primary=await readFile(new URL("../../content/chapter-5/leaf-call.s",import.meta.url),"utf8");
const badge=p=>p.locator("#state-badge"),dest=p=>p.locator('[data-live-step="destination"]');
async function open(p,base=publicBase){
 await p.goto(base+"lessons/leaf-call/");
 await expect(p.locator("#run")).toHaveText("Run to result");
 expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(releaseID);
 await expect(p.locator("#source")).toHaveValue(primary);
 await p.locator('#chapter-helper-stdout [data-chapter-draft="helper-stdout"]').click();
 await expect(p.locator("#run")).toHaveText("Build & Run");
 await expect(p.locator("#source")).toHaveValue(starter);
 await expect(summary(p)).toBeHidden();
}
async function normal(p,text){
 await p.locator("#run").click();
 await expect(badge(p)).toHaveText("Finished",{timeout:45000});
 await expect(summary(p)).toBeVisible();
 await expect(dest(p)).toHaveText("Actual stdout: "+JSON.stringify(text)+" · "+Buffer.byteLength(text)+" UTF-8 bytes displayed"+(text?(text.endsWith("\n")?" · trailing LF":" · no trailing LF"):" · empty output"));
 await expect(p.locator("#callstack-detail")).toBeHidden();
 await expect(p.locator("#continue")).toBeHidden();
 if(text)expect(await p.locator("#console").textContent()).toBe(text);
}
test("V5.1 helper genuine normal stdout, empty completion, named draft and export",async({page:p},info)=>{
 test.setTimeout(180000);
 if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p);if(info.project.name==="phone")await setTheme(p,"dark");
 await normal(p,"Lab ready\n");
 const geometry=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),a=r("#source-editor"),b=r(".build-toolbar"),c=r('[data-live-step="destination"]');return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,gap:b.top-a.bottom,resultTop:c.top,resultBottom:c.bottom,actionTop:r("#run").top};});
 expect(geometry.gap).toBe(0);expect(geometry.overflow).toBe(0);expect(geometry.resultTop).toBeGreaterThanOrEqual(0);expect(geometry.resultBottom).toBeLessThanOrEqual(geometry.height);expect(geometry.actionTop).toBeGreaterThanOrEqual(0);
 await p.screenshot({path:".artifacts/helper-stdout-"+info.project.name+".png"});
 for(const [file,text] of [["helper-stdout-same-length.s","Code runs\n"],["helper-stdout-empty.s",""],["helper-stdout-one-byte.s","A"]]){
  const source=await read(file);await fillSource(p,source);await expect(summary(p)).toBeHidden();await normal(p,text);
 }
 const one=await read("helper-stdout-one-byte.s");
 const pending=p.waitForEvent("download");await p.locator("#download").click();expect(await readFile(await (await pending).path(),"utf8")).toBe(one);
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(p.locator("#source")).toHaveValue(primary);await expect(p.locator("#run")).toHaveText("Run to result");
 await p.locator('#chapter-helper-stdout [data-chapter-draft="helper-stdout"]').click();await expect(p.locator("#source")).toHaveValue(one);await expect(summary(p)).toBeHidden();
 console.log("HELPER_NORMAL",JSON.stringify({project:info.project.name,geometry,outputs:["Lab ready\n","Code runs\n","","A"],exactExport:one.length}));
});
test("V5.1 helper actual linked JAL and RET plus write return",async({page:p},info)=>{
 test.setTimeout(120000);
 if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p);await p.locator("#debug").click();await expect(badge(p)).toHaveText("Paused",{timeout:45000});
 const pc=async()=>BigInt((await p.locator("#callstack-pc").textContent()).match(/0x[0-9a-f]+/)[0]);
 const ra=async()=>BigInt((await p.locator("#callstack-registers").textContent()).match(/ra = (0x[0-9a-f]+)/)[1]);
 const call=await pc();
 await expect(p.locator("#callstack-pc")).toContainText("jal");
 async function step(){const prior=await pc();await p.locator("#step").click();await expect(badge(p)).toHaveText("Paused",{timeout:45000});await expect.poll(pc).not.toBe(prior);}
 await step();await expect(dest(p)).toContainText("announce");expect(await ra()).toBe(call+4n);
 const retLine=starter.split("\n").findIndex(line=>line.trim()==="ret")+1;
 await p.getByRole("button",{name:"Set breakpoint at source line "+retLine}).click();
 await p.locator("#continue").click();await expect(badge(p)).toHaveText("Paused",{timeout:45000});
 await expect(p.locator("#callstack-pc")).toContainText(/(?:ret|jalr)\b/);
 await expect(p.locator('[data-call-register="a0"]')).toHaveText("10");
 await step();expect(await pc()).toBe(call+4n);
 await expect(dest(p)).toContainText("Actual a0 = 10");
 await expect(dest(p)).toContainText("inspect_result");
 await expect(p.locator('[data-call-register="a0"]')).toHaveText("10");
 await p.screenshot({path:".artifacts/helper-return-"+info.project.name+".png"});
 await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});
 await expect(dest(p)).toContainText('Actual stdout: "Lab ready\\n"');
 await expect(p.locator("#callstack-detail")).toBeHidden();
 console.log("HELPER_RETURN",JSON.stringify({project:info.project.name,call:call.toString(16),returned:(call+4n).toString(16),actualCount:10}));
});

test("Published V5.1 helper current draft saved actual immutable release offline",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One saved immutable release suffices");test.setTimeout(240000);
 await open(p);
 const src=await read("helper-stdout-one-byte.s");await fillSource(p,src);
 await p.goto(publicBase);await p.locator("#app-status-open").click();await p.locator("#download-update").click();
 await expect(p.locator("#version-status")).toContainText("Downloaded and ready",{timeout:120000});
 await context.setOffline(true);
 try{
  await p.goto(publicBase+"lessons/leaf-call/");
  expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(releaseID);
  expect(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  await p.locator('#chapter-helper-stdout [data-chapter-draft="helper-stdout"]').click();
  await expect(p.locator("#source")).toHaveValue(src);
  await normal(p,"A");
  const download=p.waitForEvent("download");await p.locator("#download").click();
  expect(await readFile(await (await download).path(),"utf8")).toBe(src);
  await p.screenshot({path:".artifacts/helper-stdout-offline.png"});
  console.log("119_OFFLINE",JSON.stringify({bytes:Buffer.byteLength(src),actual:await dest(p).textContent(),networkOffline:true,release:releaseID,serviceWorker:true}));
 }finally{await context.setOffline(false);}
});
