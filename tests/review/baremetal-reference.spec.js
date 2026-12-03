// Bounded #108 12.1 local reference; generated only by --review-baremetal.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { readSourceZip } from "../../site/course/zip.js";
import { fillSource } from "../browser/editor-helpers.js";
import { setTheme } from "../browser/theme-control.js";
const folder=new URL("../../content/chapter-12/boot-print/",import.meta.url);
const source=await readFile(new URL("lesson.s",folder),"utf8"), linker=await readFile(new URL("lab.ld",folder),"utf8");
const route="/lessons/boot-print/";
const dest=p=>p.locator("[data-live-step=destination]");
async function chose(p,name,value){
 await p.locator("#project-file-picker").selectOption(name);
 await expect(p.locator("#source-heading")).toHaveText(name);
 if(value!==undefined)await expect(p.locator("#source")).toHaveValue(value);
}
async function run(p,partial){
 await expect(p.locator("#run")).toHaveText("Run to result");
 await p.locator("#run").click(); await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
 await expect(dest(p)).toContainText(partial);
}
async function finish(p,full){
 await p.locator("#continue").click(); await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 await expect(p.locator("#project-uart")).toHaveText(full,{useInnerText:false});
}
test("actual 12.1 visible project file switching, Run, current UART/park, edit, ZIP, restore",async({page:p})=>{
 p.on("pageerror",e=>console.log("PAGEERROR",e.message));
 await p.goto(route);await expect(p.locator("#project-file-picker")).toBeVisible();
 await chose(p,"lesson.s",source);await chose(p,"lab.ld",linker);await chose(p,"lesson.s",source);
 await run(p,"Hello, UART!");await p.screenshot({path:"/tmp/c116-ux-desktop-result.png"});
 await finish(p,"Hello, UART!\n");
 const edit=source.replace("Hello, UART!","RV64");
 await fillSource(p,edit);await expect(p.locator("#chapter-live-step")).toBeHidden();
 await chose(p,"lab.ld",linker);
 const linkEdit=linker+"\n/* visible current linker */\n";await fillSource(p,linkEdit);
 await chose(p,"lesson.s",edit);
 await run(p,"RV64");
 expect(await p.locator("#project-linker-script").textContent()).toBe(linkEdit);
 await finish(p,"RV64\n");
 const elfDownload=p.waitForEvent("download");await p.locator("#download-elf").click();
 const savedElf=await elfDownload;expect(savedElf.suggestedFilename()).toBe("lab.elf");
 const elf=await readFile(await savedElf.path());expect(elf.readBigUInt64LE(24)).toBe(0x80000000n);expect(elf.readUInt32LE(48)&7).toBe(0);
 const d=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await d).path();
 const obj=await readSourceZip(new Blob([await readFile(archive)]));expect({...obj}).toEqual({"lesson.s":edit,"lab.ld":linkEdit});
 await chose(p,"lab.ld",linkEdit);await p.locator("#restore").click();await expect(p.locator("#source")).toHaveValue(linker);
 await p.locator("#restore").click();await expect(p.locator("#source")).toHaveValue(linkEdit);
 await p.locator("#restore").click();await expect(p.locator("#source")).toHaveValue(linker);
 await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#source")).toHaveValue(linkEdit);
 await chose(p,"lesson.s",edit);await p.reload();await expect(p.locator("#source")).toHaveValue(edit);
});

test("actual viewport and direct keyboard edits in both themes",async({page:p})=>{
 test.setTimeout(180000);
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height});await p.goto(route);await setTheme(p,theme);
  await chose(p,"lesson.s");await fillSource(p,source);
  const line=p.locator(".cm-line").filter({hasText:"Hello, UART!"});await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
  const geometry=await line.evaluate(el=>{const s=el.closest(".cm-scroller"),r=s.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const t=range.getBoundingClientRect();return {width:innerWidth,scrollLeft:s.scrollLeft,left:t.left,right:t.right,top:t.top,bottom:t.bottom,editorLeft:r.left,editorRight:r.right,editorTop:r.top,editorBottom:r.bottom,chromeHeight:document.querySelector(".editor-panel .panel-heading").getBoundingClientRect().height,visibleLines:Math.floor(s.clientHeight/parseFloat(getComputedStyle(el).lineHeight))};});
  expect(geometry.scrollLeft).toBe(0);expect(geometry.left).toBeGreaterThanOrEqual(geometry.editorLeft);expect(geometry.right).toBeLessThanOrEqual(Math.min(geometry.editorRight,geometry.width));
  expect(geometry.chromeHeight).toBeLessThanOrEqual(56);expect(geometry.visibleLines).toBeGreaterThanOrEqual(10);
  await p.screenshot({path:"/tmp/c116-ux-"+width+"-"+theme+"-edit.png"});
  await line.click();await p.keyboard.press("Home");await p.keyboard.press("Shift+End");await p.keyboard.insertText('msg: .ascii "RV64\\n"');
  await expect(p.locator("#source")).toHaveValue(source.replace("Hello, UART!","RV64"));
  if(width===360)await p.screenshot({path:"/tmp/c116-ux-"+width+"-"+theme+"-after-edit.png"});
  await run(p,"RV64");
  const result=await p.evaluate(()=>{const editor=document.querySelector("#source-editor").getBoundingClientRect(),toolbar=document.querySelector("#run").closest(".build-toolbar").getBoundingClientRect(),r=document.querySelector("[data-live-step=destination]").getBoundingClientRect();return {width:innerWidth,height:innerHeight,editorBottom:editor.bottom,toolbarTop:toolbar.top,toolbarBottom:toolbar.bottom,resultTop:r.top,resultBottom:r.bottom,pageWidth:document.documentElement.scrollWidth,runHeight:document.querySelector("#run").getBoundingClientRect().height,continueHeight:document.querySelector("#continue").getBoundingClientRect().height,stopHeight:document.querySelector("#stop").getBoundingClientRect().height};});
  expect(result.pageWidth).toBeLessThanOrEqual(width+1);
  expect(result.toolbarTop-result.editorBottom).toBeLessThanOrEqual(80);
  expect(result.resultBottom).toBeLessThanOrEqual(height+1);
  expect(result.resultTop).toBeGreaterThanOrEqual(0);
  expect(Math.min(result.runHeight,result.continueHeight,result.stopHeight)).toBeGreaterThanOrEqual(24);
  await p.screenshot({path:"/tmp/c116-ux-"+width+"-"+theme+"-result.png"});
  console.log("BAREMETAL_VIEWPORT "+JSON.stringify({width,height,theme,geometry,result,actual:await dest(p).textContent()}));
  await finish(p,"RV64\n");
  if(width===360)await p.screenshot({path:"/tmp/c116-ux-"+width+"-"+theme+"-success.png"});
  await chose(p,"lab.ld",linker);await chose(p,"lesson.s",source.replace("Hello, UART!","RV64"));
 }
});
test("actual debugging, Stop, stale draft and benign assembler recovery",async({page:p})=>{
 await p.goto(route);await chose(p,"lesson.s",source);
 await p.locator("#debug").click();await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
 await p.locator("#step").click();await expect(p.locator("#state-badge")).toHaveText("Paused");
 await expect(p.locator("#project-observation-status")).toContainText("actual linked instruction");
 await p.locator("#stop").click();await expect(p.locator("#state-badge")).toHaveText("Stopped");
 await expect(p.locator("#chapter-live-step")).toBeHidden();
 await run(p,"Hello, UART!");await fillSource(p,source.replace("Hello, UART!","A"));
 await expect(p.locator("#state-badge")).toHaveText("Stopped");await expect(p.locator("#baremetal-result")).toBeHidden();
 await expect(p.locator("#download-elf")).toBeDisabled();
 await fillSource(p,source.replace(".ascii",".not_an_assembler_directive"));
 await p.locator("#run").click();await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:45000});
 await expect(p.locator("#baremetal-result")).toBeHidden();
 await p.screenshot({path:"/tmp/c116-ux-error.png"});
 await p.locator("#restore").click();await expect(p.locator("#source")).toHaveValue(source);
 await run(p,"Hello, UART!");await finish(p,"Hello, UART!\n");
 await p.locator("#run").click();await expect(p.locator("#stop")).toBeEnabled();await p.locator("#stop").click();
 await expect(p.locator("#state-badge")).toHaveText("Stopped");await expect(p.locator("#baremetal-result")).toBeHidden();
});
test("saved immutable local release offline current project and actual UART",async({page:p,context})=>{
 test.setTimeout(180000);
 await p.goto(route);const edit=source.replace("Hello, UART!","A");await fillSource(p,edit);
 await chose(p,"lab.ld",linker);const linkEdit=linker+"\n/* offline visible linker */\n";await fillSource(p,linkEdit);
 await p.goto("/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();
 await expect(p.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
 await context.setOffline(true);try{
  await p.goto(route);await chose(p,"lesson.s",edit);await chose(p,"lab.ld",linkEdit);
  await run(p,"A");await finish(p,"A\n");
  await p.screenshot({path:"/tmp/c116-ux-offline.png"});console.log("BAREMETAL_OFFLINE actual A newline, retained exact visible files");
 }finally{await context.setOffline(false);}
});


test("12.1 corrected opening and actual CR LF supported observation on phone",async({page:p})=>{
 await p.setViewportSize({width:360,height:800});await p.goto(route);await setTheme(p,"light");
 const opening="An OS normally sets up a process and provides services. This program writes directly to a UART without an OS. Here the browser loads the ELF and starts at its entry; on the QEMU virt reference, a boot ROM transfers control to that entry. The entry is not the CPU’s reset address.";
 await expect(p.locator(".reference-introduction-copy")).toContainText(opening);
 await expect(p.locator(".reference-first-action")).toHaveText("Change the message on the msg line, choose Run to result, then Continue to see the final UART output.");
 await p.screenshot({path:"/tmp/c116-crlf-opening.png"});
 await chose(p,"lesson.s",source);
 const line=p.locator(".cm-line").filter({hasText:"Hello, UART!"});await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
 await line.click();await p.keyboard.press("Home");await p.keyboard.press("Shift+End");await p.keyboard.insertText("msg: .byte 0x41,0x0d,0x0a");
 const edited=source.replace('.ascii "Hello, UART!\\n"',".byte 0x41,0x0d,0x0a");
 await expect(p.locator("#source")).toHaveValue(edited);
 await run(p,"A\\r");
 const atResult=await p.locator("#project-uart").textContent();
 expect(["A\r","A\r\n"]).toContain(atResult);
 await p.locator("#continue").click();await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 await expect(dest(p)).toContainText('3 observed bytes · "A\\r\\n"');
 expect(await p.locator("#project-uart").textContent()).toBe("A\r\n");
 await expect(p.locator("#project-uart-scope")).toContainText("NUL is not reliably observable");
 await dest(p).scrollIntoViewIfNeeded();await p.screenshot({path:"/tmp/c116-crlf-result.png"});
 console.log("ACTUAL_CRLF_PHONE "+JSON.stringify({atResult,full:await p.locator("#project-uart").textContent(),summary:await dest(p).textContent()}));
 await fillSource(p,source);await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(p.locator("#baremetal-result")).toBeHidden();
 await run(p,"Hello, UART!");await p.locator("#stop").click();await expect(p.locator("#state-badge")).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
});
