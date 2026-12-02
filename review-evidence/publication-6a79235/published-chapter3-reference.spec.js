// Copyright © 2026 Christopher Snow
// Existing field-selection lessons, on the approved shared action shell.
// Evidence comes from each directly edited and stepped real program.
import { expect,test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const cases=[
 ["read-add-bits","addi t1, x0, 5","addi t1, x0, 9","0x006283b3","rs1","Actual t2 = 16"],
 ["read-immediate-offsets","addi t1,x0,-8","addi t1,x0,-4","0xffc00313","imm","Actual t1 = -4"],
 ["read-pc-relative-offsets","addi t0,x0,2","addi t0,x0,0","0x00028863","imm-12","matches decoded target"],
 ["read-upper-immediates","lui t0,0x12345","lui t0,0x12346","0x123462b7","imm-upper","Actual t0 = 305422336"]
];
const matrix=process.env.CHAPTER3_VIEWPORT_MATRIX==="1";
const viewports=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const [route,from,to,word,field,result] of cases)for(const viewport of viewports)test("Chapter III shared field reference: "+route+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page},info)=>{
 test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
 test.setTimeout(120000);
 if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
 await page.goto(publicURL("/lessons/"+route+"/"));
 if(viewport)await setTheme(page,viewport.theme);
 await page.evaluate(()=>scrollTo(0,0));
 const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
 const capture=moment=>page.screenshot({path:".artifacts/ch3-"+route+"-"+suffix+"-"+moment+".png"});
 const summary=page.locator("#chapter-live-step"),badge=page.locator("#state-badge"),source=page.locator("#source");
 const current=summary.locator('[data-live-step="current"]'),dest=summary.locator('[data-live-step="destination"]'),executed=summary.locator('[data-live-step="last"]');
 const starter=await source.inputValue(),edited=starter.replace(from,to);
 expect(edited).not.toBe(starter);
 await expect(page.locator(".build-toolbar button.primary:visible")).toHaveText("Start debugging");
 await expect(page.locator("#workspace-tools-dock")).toBeHidden();
 await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
 await expect(summary).toBeHidden();
 const initial=await page.evaluate(()=>{
  const header=document.querySelector(".editor-panel .panel-heading").getBoundingClientRect(),editor=document.querySelector("#source-editor").getBoundingClientRect(),action=document.querySelector(".build-toolbar").getBoundingClientRect();
  return {header:header.height,editor:editor.height,gap:action.top-editor.bottom,overflow:document.documentElement.scrollWidth-innerWidth,lines:[...document.querySelectorAll(".cm-line")].filter(n=>{const r=n.getBoundingClientRect();return n.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=editor.bottom}).length};
 });
 expect(initial.header).toBeLessThanOrEqual(56);expect(Math.abs(initial.gap)).toBeLessThanOrEqual(16);expect(initial.overflow).toBeLessThanOrEqual(0);expect(initial.lines).toBeGreaterThanOrEqual(3);
 await capture("initial");await fillSource(page,edited);await capture("edit");
 await page.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(badge).toHaveText("Paused",{timeout:45000});
 await expect(current).toContainText("word "+word);await expect(page.locator("#encoding-word")).toHaveText(word);
 await expect(page.locator(".build-toolbar button.primary:visible")).toHaveText("Step instruction");
 await capture("before");
 const selected=page.locator('[data-encoding-field="'+field+'"]:visible');
 await selected.press("Enter");await expect(selected).toHaveAttribute("aria-pressed","true");await expect(source).toHaveValue(edited);
 await expect(current).toContainText("word "+word);
 const pc=await current.textContent();
 await page.getByRole("button",{name:"Step instruction",exact:true}).click();
 await expect(badge).toHaveText("Paused",{timeout:45000});await expect(current).not.toHaveText(pc);await expect(dest).toContainText(result);
 await expect(current).toContainText("Next instruction at PC ");
 await expect(executed).toContainText("Executed: ");
 await expect(executed).toContainText("word "+word);
 if(route==="read-add-bits"){
  await expect(current).toContainText("word 0x00000513");
  await expect(page.locator("[data-encoding-byte] dd")).toHaveText(["b3","83","62","00"]);
 }
 if(route==="read-pc-relative-offsets"){
  await expect(current).toContainText("word 0x008003ef");
  await expect(executed).toContainText("word 0x00028863");
 }

 await expect(page.locator(".build-toolbar button.primary:visible")).toHaveText("Step instruction");
 await expect.poll(()=>page.evaluate(()=>{
  const a=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),e=document.querySelector("#source-editor").getBoundingClientRect(),r=document.querySelector('#chapter-live-step [data-live-step="destination"]').getBoundingClientRect();
  return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;
 })).toBe(true);
 const geometry=await page.evaluate(()=>{
  const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();
  return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth,scrollY};
 });
 expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
 console.log("CH3",JSON.stringify({route,viewport,initial,geometry,actual:await summary.innerText()}));
 await capture("result");await page.locator("#stop").click();await expect(summary).toBeHidden();await expect(page.locator("#encoding-word")).toHaveText("—");await expect(current).toHaveText("");await expect(executed).toHaveText("");
});

test("Editing current source clears both actual executed and next words",async({page},info)=>{
 test.skip(matrix&&info.project.name!=="desktop","One explicit matrix project");
 test.setTimeout(120000);
 await page.goto(publicURL("/lessons/read-add-bits/"));
 const source=await page.locator("#source").inputValue();
 const summary=page.locator("#chapter-live-step"),current=summary.locator('[data-live-step="current"]'),executed=summary.locator('[data-live-step="last"]');
 const badge=page.locator("#state-badge");
 await page.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(badge).toHaveText("Paused",{timeout:45000});
 await expect(current).toContainText("word 0x006283b3");
 await page.getByRole("button",{name:"Step instruction",exact:true}).click();
 await expect(badge).toHaveText("Paused",{timeout:45000});
 await expect(executed).toContainText("word 0x006283b3");await expect(current).toContainText("word 0x00000513");
 await fillSource(page,source.replace("addi t1, x0, 5","addi t1, x0, 9"));
 await expect(summary).toBeHidden();await expect(current).toHaveText("");await expect(executed).toHaveText("");await expect(page.locator("#encoding-word")).toHaveText("—");
});
