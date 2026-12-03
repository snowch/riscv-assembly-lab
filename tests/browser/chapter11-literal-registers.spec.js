// Copyright © 2026 Christopher Snow
// Current ordinary linked source edits: register values are not semantic proof.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {setTheme} from "./theme-control.js";
const read=name=>readFile(new URL("../../content/chapter-11/"+name,import.meta.url),"utf8");
const sha=s=>createHash("sha256").update(s).digest("hex");
test("Chapter XI current edited checkpoints label literal registers, not inferred service results",async({page},info)=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:360,height:800});
 const run=async(route,file,mutate)=>{
  await page.goto("/lessons/"+route+"/");await setTheme(page,info.project.name==="phone"?"dark":"light");
  const source=await read(file),edited=mutate(source);expect(edited).not.toBe(source);
  await expect(page.locator("#run")).toBeEnabled();await page.locator(".cm-content").fill(edited);
  await expect(page.locator("#source")).toHaveValue(edited);
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await page.locator("#run").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
  return edited;
 };
 const finish=async()=>{await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});await expect(page.locator("#chapter-live-step")).toBeHidden();};
 const literal=async(sel,text)=>expect(page.locator(sel)).toHaveText(text);
 const identity=async(prefix,s)=>{await literal("#"+prefix+"-source-hash",sha(s));await expect(page.locator("#"+prefix+"-elf-hash")).toHaveText(/^[0-9a-f]{64}$/);};
 const summary=page.locator("#chapter-live-step"),detail=page.locator("#number-observation");
 const geometry=async tag=>{
  const g=await page.evaluate(()=>{const box=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,values:[box(document.querySelector("#run").getBoundingClientRect()),...Array.from(document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")).flatMap(e=>{if(e.closest("[hidden]"))return [];const r=document.createRange();r.selectNodeContents(e);return Array.from(r.getClientRects(),box);})]};});
  expect(g.overflow).toBe(0);for(const b of g.values){expect(b.top).toBeGreaterThanOrEqual(0);expect(b.bottom).toBeLessThanOrEqual(g.h);expect(b.left).toBeGreaterThanOrEqual(0);expect(b.right).toBeLessThanOrEqual(g.w);}
  console.log("LITERAL_GEOMETRY",tag,JSON.stringify(g));
 };
 const ascii=await run("ascii-uppercase","ascii-uppercase-reference.s",s=>s.replace("mv s0,a0","li s0,99"));
 await literal("#ascii-output-count","99");await literal("#ascii-output-a0","6");await literal("#ascii-output-bytes","41 5a 30 39 21 0a");
 await expect(summary).toContainText("Actual s0 99 · a0 6");await expect(summary).not.toContainText(/write returned/i);await expect(detail).not.toContainText("Returned count (s0)");
 await literal("#ascii-terminal-text","AZ09!\n");await geometry("ascii");
 if(!await page.locator("#download").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
 const pending=page.waitForEvent("download");await page.locator("#download").click();expect(await readFile(await(await pending).path(),"utf8")).toBe(ascii);
 console.log("LITERAL_ASCII",await page.locator("#ascii-output-bytes").textContent(),await page.locator("#ascii-output-count").textContent(),await page.locator("#ascii-output-a0").textContent(),sha(ascii));await finish();
 const stack=await run("elf-load-stack","elf-load-stack.s",s=>s.replace("mv s0,sp","li s0,99").replace("andi s3,sp,15","li s3,7"));
 await literal("#elf-stack-saved","0x0000000000000063");await literal("#elf-stack-s3","7");await literal("#elf-stack-align","0");await expect(detail).toContainText("Actual s0");await expect(detail).not.toContainText(/Saved entry sp \(s0\)|s3 alignment/);await identity("elf-stack",stack);await geometry("stack");console.log("LITERAL_STACK",await page.locator("#elf-stack-saved").textContent(),await page.locator("#elf-stack-s3").textContent(),await page.locator("#elf-stack-align").textContent(),sha(stack));await finish();
 const proc=await run("timer-context-switch","timer-context-switch.s",s=>s.replace("mv s3,a0","mv s3,s2"));
 await expect(page.locator("#process-wait")).toHaveText(/^s2 (\d+) · s3 \1 · equal positive values$/);await expect(summary).not.toContainText(/Wait return matches fork|Matching positive wait/i);await expect(detail).toContainText("equal positive register values alone do not establish a matching wait");await identity("process",proc);await geometry("process");console.log("LITERAL_PROCESS",await page.locator("#process-wait").textContent(),await page.locator("#process-history").textContent(),sha(proc));await finish();
 const write=await run("ecall-write","ecall-write.s",s=>s.replace("mv s0,a0","li s0,99"));
 await literal("#ecall-write-saved","Actual s0 99");await literal("#ecall-write-return","Actual a0 3");await literal("#ecall-write-output","Hi\n");await expect(detail).not.toContainText("Actual saved result s0");await identity("ecall-write",write);await geometry("write");console.log("LITERAL_ECALL",await page.locator("#ecall-write-return").textContent(),await page.locator("#ecall-write-saved").textContent(),sha(write));await finish();
});
