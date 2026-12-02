// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "./editor-helpers.js";
import {packagedRelease} from "./packaged-release.js";
import {setTheme} from "./theme-control.js";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("8e2877d5c5b91df478caf90541fe6faf018663e1");
 expect(manifest.id).toBe("93c72dd1472b3f3d737fe86f66121232147b5eda9949ec899feba5deb134bd10");
 expect(manifest.files).toHaveLength(373);
 console.log("PUBLISHED_CHAPTER4_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const starter=await readFile(new URL("../../content/chapter-4/load-store-eight-bytes.s",import.meta.url),"utf8");
const route=publicURL("lessons/load-store-eight-bytes/");
const pattern="0x1122334455667788";
const bytes=value=>Array.from({length:8},(_,i)=>((BigInt(value)>>BigInt(i*8))&255n).toString(16).padStart(2,"0"));
const actual=page=>page.locator("#chapter-live-step");
async function paused(page){await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(page){await page.locator("#debug").click();await paused(page);}
async function step(page,expected){await page.locator("#step").click();await paused(page);await expect(actual(page)).toContainText(expected);}
async function geometry(page){
  return page.evaluate(()=>{
    const editor=document.querySelector("#source-editor").getBoundingClientRect(),action=document.querySelector(".build-toolbar").getBoundingClientRect(),result=document.querySelector("#chapter-live-step").getBoundingClientRect();
    const lines=[...document.querySelectorAll(".cm-line")].filter(node=>{const r=node.getBoundingClientRect();return node.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=editor.bottom}).length;
    const primary=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),dest=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();
    return {editorTop:editor.top,lines,gap:action.top-editor.bottom,feedbackGap:result.top-action.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryTop:primary.top,primaryBottom:primary.bottom,destinationTop:dest.top,destinationBottom:dest.bottom,editorVisible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),view:innerHeight};
  });
}
async function inspectBytes(page,A,expected,offset=0){
  // The actual detailed model is populated from worker snapshots, not expected values.
  for(let i=0;i<expected.length;i++){
    const address="0x"+(A+BigInt(offset+i)).toString(16).padStart(16,"0");
    await expect(page.locator('[data-address="'+address+'"] .ldst-byte-value')).toHaveText(expected[i]);
  }
}
async function assertActionVisible(page){
  const g=await geometry(page);
  expect(g.primaryTop).toBeGreaterThanOrEqual(0);expect(g.primaryBottom).toBeLessThanOrEqual(g.view);
  expect(g.destinationTop).toBeGreaterThanOrEqual(0);expect(g.destinationBottom).toBeLessThanOrEqual(g.view);
  expect(g.editorVisible).toBeGreaterThanOrEqual(60);
  expect(Math.abs(g.gap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedbackGap)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);
  return g;
}
async function act(page,value=pattern,loadOffset=8,capture=null){
  await expect(page.locator("#step")).toBeHidden();
  await start(page);
  await expect(page.locator("#debug")).toBeHidden();
  await expect(page.locator(".build-toolbar .primary:visible")).toHaveCount(1);
  await expect(actual(page)).toContainText("LD address");
  const A=BigInt((await page.locator("#ldst-address").innerText()).split(": ").at(-1));
  await expect(page.locator("#ldst-calc")).toContainText("("+loadOffset+")");
  await expect(page.locator("#ldst-direction")).toContainText("Memory → register t1");
  if(capture){await page.screenshot({path:".artifacts/ldst-"+capture+"-before-LD.png"});console.log("LDST_BEFORE_ACTION",JSON.stringify({capture,geometry:await geometry(page)}));}
  await expect(page.locator('.ldst-byte[data-addressed="true"]')).toHaveCount(8);
  await inspectBytes(page,A,bytes(0x0102030405060708n));
  await inspectBytes(page,A,bytes(0),16);
  await inspectBytes(page,A,bytes(loadOffset===0?pattern:value),8);
  await step(page,"Actual t1 = "+"0x"+BigInt(value).toString(16).padStart(16,"0"));
  await expect(page.locator("#ldst-direction")).toContainText("t1 → memory");
  if(capture){const g=await assertActionVisible(page);await page.screenshot({path:".artifacts/ldst-"+capture+"-after-LD.png"});console.log("LDST_AFTER_LD",JSON.stringify({capture,geometry:g}));}
  await step(page,"Actual stored bytes: "+bytes(value).join(" "));
  await expect(page.locator('.ldst-byte[data-addressed="true"]')).toHaveCount(8);
  await expect(page.locator('.ldst-byte[data-changed="true"]')).toHaveCount(bytes(value).filter(x=>x!=="00").length);
  await expect(page.locator(".ldst-byte-delta")).toHaveCount(bytes(value).filter(x=>x!=="00").length);
  await inspectBytes(page,A,bytes(value),16);
  await inspectBytes(page,A,bytes(loadOffset===0?pattern:value),8);
  await inspectBytes(page,A,bytes(0x0102030405060708n));
  if(capture){const g=await assertActionVisible(page);await page.screenshot({path:".artifacts/ldst-"+capture+"-after-SD.png"});console.log("LDST_AFTER_SD",JSON.stringify({capture,geometry:g}));}
  return A;
}

test("4.2 actual edited eight-byte LD/SD",async({page})=>{
 test.setTimeout(120000);await page.goto(route);await expect(page.locator("#source")).toHaveValue(starter);
 const edited=starter.replace(pattern,"0x0101010101010101");await fillSource(page,edited);await act(page,"0x0101010101010101");
 await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 await page.screenshot({path:".artifacts/published86-4-2.png"});
});
