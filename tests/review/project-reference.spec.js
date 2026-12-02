// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "../browser/editor-helpers.js";
import {setTheme} from "../browser/theme-control.js";
import {readSourceZip} from "../../site/course/zip.js";
const route="/lessons/c-assembly-interoperability/";
const file=(folder,name)=>readFile(new URL("../../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8");
const A=Object.fromEntries(await Promise.all(["start.s","calculate.c","add.s"].map(async n=>[n,await file("interop-c-calls-asm",n)])));
const B=Object.fromEntries(await Promise.all(["start.s","add.c"].map(async n=>[n,await file("interop-asm-calls-c",n)])));
const selected=(p,key)=>p.locator("#chapter-"+key+' [data-chapter-draft="'+key+'"]');
const picker=p=>p.locator("#project-file-picker");
const source=p=>p.locator("#source");
const badge=p=>p.locator("#state-badge");
const dest=p=>p.locator("[data-live-step=destination]");
async function open(p,key){await p.goto(route);await expect(picker(p)).toBeVisible();if(key)await selected(p,key).click();}
async function choose(p,name,expected){await picker(p).selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);if(expected!==undefined)await expect(source(p)).toHaveValue(expected);}
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function run(p,value){
 const button=p.locator("#run");await expect(button).toHaveText("Run to result");await expect(p.locator("#debug")).toBeVisible();
 await button.scrollIntoViewIfNeeded();await button.press("Enter");await pause(p);
 await expect(dest(p)).toContainText("Actual s1 = "+value);await expect(dest(p)).toContainText("sp matches actual entry");await expect(dest(p)).toBeInViewport({ratio:1});
 const g=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),editor=r("#source-editor"),bar=r(".build-toolbar"),live=r("#chapter-live-step"),out=r("[data-live-step=destination]");
  return {gap:bar.top-editor.bottom,feedback:live.top-bar.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryCount:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,visible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),destTop:out.top,destBottom:out.bottom,height:innerHeight,header:r(".editor-panel .panel-heading").height};
 });
 expect(g.gap).toBe(0);expect(g.feedback).toBe(0);expect(g.overflow).toBe(0);expect(g.primaryCount).toBe(1);expect(g.visible).toBeGreaterThanOrEqual(60);expect(g.destTop).toBeGreaterThanOrEqual(0);expect(g.destBottom).toBeLessThanOrEqual(g.height);
 return {geometry:g,result:await dest(p).textContent(),pc:await p.locator("[data-live-step=current]").textContent()};
}
async function finish(p){await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(p.locator("#chapter-live-step")).toBeHidden();}
async function details(p,id){const d=p.locator("#"+id);if(!await d.evaluate(x=>x.open))await d.locator("summary").click();}
test("local visible project smoke: editable named files, real linked result",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","single smoke");
 await open(p,null);await expect(picker(p).locator("option")).toHaveCount(3);await choose(p,"calculate.c",A["calculate.c"]);await choose(p,"add.s",A["add.s"]);await run(p,24);
 await details(p,"project-artifacts");await expect(p.locator("#project-objects")).toContainText("calculate.o");await expect(p.locator("#project-commands")).toContainText("start.o calculate.o add.o");await expect(p.locator("#project-disassembly")).toContainText("asm_add");await expect(p.locator("#project-linker-script")).toContainText("ENTRY(_start)");
 await choose(p,"start.s",A["start.s"]);await expect(dest(p)).toContainText("Actual s1 = 24");
 await finish(p);
});
const editInputs=(src,a,b)=>src.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
for(const [key,variant,files] of [[null,"c-to-asm",A],["project-b","asm-to-c",B]])
test("visible project direct "+variant+" all viewport themes",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit viewport matrix");test.setTimeout(240000);
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height});await open(p,key);await setTheme(p,theme);
  await expect(picker(p).locator("option")).toHaveText(Object.keys(files));
  await choose(p,"start.s",files["start.s"]);
  const [a,b]=width===360?[0,9]:width===768?[-4,2]:width===1024?[13,13]:[-100,-20];
  const entry=editInputs(files["start.s"],a,b);await fillSource(p,entry);
  const active=variant==="c-to-asm"?"add.s":"add.c";await choose(p,active,files[active]);
  // Real edit in a secondary file as well as the explicit caller.
  const changed=files[active]+(active.endsWith(".c")?"\n/* fresh edit */\n":"\n# fresh edit\n");await fillSource(p,changed);
  await choose(p,"start.s",entry);await choose(p,active,changed);
  const result=await run(p,2*(a+b));
  console.log("PROJECT_DIRECT",JSON.stringify({variant,width,height,theme,active,...result}));
  await p.screenshot({path:".artifacts/project-"+variant+"-"+width+"-"+theme+".png"});
  await finish(p);
  await fillSource(p,files[active]);await choose(p,"start.s",entry);await fillSource(p,files["start.s"]);
 }
});
test("both actual linked call directions: observed entries and actual returns",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one manual sequence");test.setTimeout(120000);
 for(const [key,expected] of [[null,[["c_calculate entry","a0 = 7","a1 = 5"],["asm_add entry","a0 = 7","a1 = 5"],["asm_add actual return","a0 = 12"],["c_calculate actual return","a0 = 24"]]],["project-b",[["c_add entry","a0 = 7","a1 = 5"],["c_add actual return","a0 = 12"]]]]){
  await open(p,key);await p.locator("#debug").click();await pause(p);
  for(let i=0;i<expected.length;i++){
   await details(p,"project-boundaries");
   const row=p.locator("#project-boundary-rows li").last();
   for(const text of expected[i])await expect(row).toContainText(text);
   if(i>0&&expected[i][0].includes("return"))await expect(row).toContainText("matches entry SP");
   const value=await row.textContent();console.log("PROJECT_BOUNDARY",JSON.stringify({key,i,value}));
   await row.scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/project-boundary-"+(key??"a")+"-"+i+".png"});
   const old=await p.locator("[data-live-step=current]").textContent();await p.locator("#continue").click();await pause(p);await expect(p.locator("[data-live-step=current]")).not.toHaveText(old);
  }
  await expect(dest(p)).toContainText("Actual s1 = 24");await finish(p);
 }
});
test("real project repair/link-error/stale/stop recovery, per-file draft undo and exact ZIP import/export",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one project lifecycle");test.setTimeout(180000);
 for(const [key,files,active,wrong] of [["repair-a",A,"add.s",await file("interop-c-calls-asm","add-exercise.s")],["repair-b",B,"add.c",await file("interop-asm-calls-c","add-exercise.c")]]){
  await open(p,key);await choose(p,active,wrong);await run(p,4);await finish(p);
  await fillSource(p,files[active]);await choose(p,"start.s",files["start.s"]);await choose(p,active,files[active]);
  await run(p,24);await fillSource(p,wrong);await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(badge(p)).toHaveText("Stopped");
  await fillSource(p,files[active]);await run(p,24);await finish(p);
 }
 await open(p,"project-b");await choose(p,"add.c",B["add.c"]);
 const edited=B["add.c"]+"\n/* independent file edit */\n";await fillSource(p,edited);
 await choose(p,"start.s",B["start.s"]);await choose(p,"add.c",edited);
 // The same editor instance retains file-specific undo history across selection.
 await p.locator(".source-code-editor .cm-content").press("Control+z");await expect(source(p)).toHaveValue(B["add.c"]);
 await fillSource(p,edited);await p.locator("#restore").click();await expect(source(p)).toHaveValue(B["add.c"]);await p.locator("#restore").click();await expect(source(p)).toHaveValue(edited);
 await choose(p,"start.s",B["start.s"]);const entry=editInputs(B["start.s"],3,8);await fillSource(p,entry);
 const download=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await download).path();
 const actual=await readSourceZip(new Blob([await readFile(archive)]));expect({...actual}).toEqual({"start.s":entry,"add.c":edited});
 await fillSource(p,B["start.s"].replace("call c_add","call c_missing"));
 await p.locator("#run").click();await expect(badge(p)).toHaveText("Error",{timeout:45000});await expect(p.locator("#diagnostic-lines")).toContainText("c_missing");await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(p.locator("#project-artifacts")).toBeHidden();
 await choose(p,"add.c",edited);await fillSource(p,B["add.c"].replace("a+b","a-b"));
 await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("All project files imported");
 await expect(source(p)).toHaveValue(edited);await choose(p,"start.s",entry);
 await run(p,22);await p.locator("#stop").click();await expect(badge(p)).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
 await p.reload();await selected(p,"project-b").click();await choose(p,"start.s",entry);await choose(p,"add.c",edited);
 await p.locator("#run").click();await expect(p.locator("#stop")).toBeEnabled();await p.locator("#stop").click();await expect(badge(p)).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
 await run(p,22);await finish(p);
 await open(p,null);await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("exact names");await choose(p,"start.s",A["start.s"]);await expect(picker(p).locator("option")).toHaveCount(3);
 console.log("PROJECT_ARCHIVE",JSON.stringify({files:Object.keys(actual),bytes:Object.values(actual).map(x=>Buffer.byteLength(x)),result:22}));
});
test("saved immutable release offline project file drafts and real execution",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","one exact offline release");test.setTimeout(180000);
 await open(p,"project-b");await choose(p,"start.s",B["start.s"]);const entry=editInputs(B["start.s"],-4,2);await fillSource(p,entry);
 await choose(p,"add.c",B["add.c"]);const edit=B["add.c"]+"\n/* offline draft */\n";await fillSource(p,edit);
 await p.goto("/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();await expect(p.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
 await context.setOffline(true);try{
  await open(p,"project-b");await choose(p,"start.s",entry);await choose(p,"add.c",edit);const result=await run(p,-4);
  console.log("PROJECT_OFFLINE",JSON.stringify(result));await p.screenshot({path:".artifacts/project-offline.png"});await finish(p);
 }finally{await context.setOffline(false);}
});

test("360px visible C repair target, direct keyboard and real result",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit phone sizes and themes");test.setTimeout(180000);
 const faulty=await file("interop-asm-calls-c","add-exercise.c");
 async function visibleReturn(text){
  const line=p.locator(".cm-line").filter({hasText:text});
  await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
  const g=await line.evaluate(el=>{
   const s=el.closest(".cm-scroller"),r=s.getBoundingClientRect();
   const range=document.createRange();range.selectNodeContents(el);const t=range.getBoundingClientRect();
   return {text:el.textContent,scrollLeft:s.scrollLeft,left:t.left,right:t.right,top:t.top,bottom:t.bottom,editorLeft:r.left,editorRight:r.right,editorTop:r.top,editorBottom:r.bottom,width:innerWidth};
  });
  expect(g.scrollLeft).toBe(0);expect(g.left).toBeGreaterThanOrEqual(g.editorLeft);expect(g.right).toBeLessThanOrEqual(Math.min(g.editorRight,g.width));
  expect(g.top).toBeGreaterThanOrEqual(Math.max(g.editorTop,0));expect(g.bottom).toBeLessThanOrEqual(g.editorBottom);
  return {line,g};
 }
 for(const theme of ["light","dark"]){
  await p.setViewportSize({width:360,height:800});await open(p,"repair-b");await setTheme(p,theme);
  await choose(p,"add.c",faulty);
  const before=await visibleReturn("return a-b;");
  await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-initial.png"});
  const bad=await run(p,4);await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-faulty.png"});await finish(p);
  const edit=await visibleReturn("return a-b;");
  await edit.line.click();await p.keyboard.press("End");await p.keyboard.press("ArrowLeft");await p.keyboard.press("ArrowLeft");await p.keyboard.press("Backspace");await p.keyboard.type("+");
  await expect(source(p)).toHaveValue(B["add.c"]);
  const after=await visibleReturn("return a+b;");
  await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-edited.png"});
  const good=await run(p,24);await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-corrected.png"});await finish(p);
  await choose(p,"start.s",B["start.s"]);await choose(p,"add.c",B["add.c"]);
  const download=p.waitForEvent("download");await p.locator("#download").click();
  const archive=await (await download).path();const actual=await readSourceZip(new Blob([await readFile(archive)]));
  expect({...actual}).toEqual(B);
  await fillSource(p,faulty);await p.locator("#project-import-input").setInputFiles(archive);
  await expect(p.locator("#project-import-status")).toContainText("All project files imported");await expect(source(p)).toHaveValue(B["add.c"]);
  await p.reload();await selected(p,"repair-b").click();await choose(p,"add.c",B["add.c"]);await choose(p,"start.s",B["start.s"]);
  console.log("PROJECT_C_REPAIR",JSON.stringify({theme,before:before.g,edited:after.g,bad,good,archiveBytes:Object.entries(actual).map(([name,text])=>[name,Buffer.byteLength(text)])}));
  // Restore the same repair draft for the next actual direct theme test.
  await choose(p,"add.c",B["add.c"]);await fillSource(p,faulty);
 }
});
