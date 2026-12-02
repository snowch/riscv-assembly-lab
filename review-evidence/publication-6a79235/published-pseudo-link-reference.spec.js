// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {starter,sourceFor,fresh} from "../fixtures/pseudo-link-cases.js";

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

const route="/lessons/pseudo-instructions-and-linking/";
const id=(p,n)=>p.locator("#"+n),select=(p,k)=>p.locator('[data-pseudo-select="'+k+'"]');
const current=p=>p.locator('[data-live-step="current"]'),destination=p=>p.locator('[data-live-step="destination"]');
const badge=p=>id(p,"state-badge");
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function step(p){const prior=await current(p).textContent();await id(p,"step").click();await pause(p);await expect(current(p)).not.toHaveText(prior);}
async function debug(p){await p.getByRole("button",{name:"Start debugging",exact:true}).click();await pause(p);}
async function choose(p,k){await select(p,k).press("Enter");await expect(select(p,k)).toHaveAttribute("aria-pressed","true");}
const matrix=process.env.PSEUDO_VIEWPORT_MATRIX==="1";
const sizes=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const viewport of sizes)test("3.5 actual linked LI LA CALL and object selection"+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page:p},info)=>{
 test.skip(matrix&&info.project.name!=="desktop","Explicit matrix");
 test.setTimeout(150000);
 if(viewport)await p.setViewportSize({width:viewport.width,height:viewport.height});
 await p.goto(publicURL(route));if(viewport)await setTheme(p,viewport.theme);
 const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
 const capture=name=>p.screenshot({path:".artifacts/ch35-"+suffix+"-"+name+".png"});
 await expect(id(p,"source")).toHaveValue(starter);
 await expect(p.locator(".build-toolbar button.primary:visible")).toHaveText("Start debugging");
 await expect(id(p,"pseudo-live")).toBeHidden();await expect(p.locator(".source-fold-placeholder")).toHaveCount(0);
 await capture("initial");await debug(p);
 await expect(id(p,"pseudo-status")).toContainText("ELF64 object (ET_REL)");
 await expect(id(p,"pseudo-linked-rows").locator("tr")).toHaveCount(1);
 await expect(id(p,"pseudo-linked-rows")).toContainText("0x7ff00293");
 await expect(p.locator(".build-toolbar button.primary:visible")).toHaveText("Step instruction");
 const pc=await current(p).textContent();
 const link=p.getByRole("link",{name:"Detailed actual observations",exact:true});
 await expect(link).toHaveAttribute("href","#number-observation");
 await link.click();await expect(id(p,"number-observation")).toBeFocused();
 await link.press("Enter");await expect(id(p,"number-observation")).toBeFocused();
 await expect(id(p,"number-observation").getByRole("group",{name:"Select a source statement"})).toBeVisible();
 await choose(p,"second");await expect(id(p,"pseudo-linked-rows").locator("tr")).toHaveCount(2);
 await expect(id(p,"pseudo-linked-rows")).toContainText("0x00001337");await expect(id(p,"pseudo-linked-rows")).toContainText("0x8003031b");
 await id(p,"pseudo-object").locator(":scope > summary").click();
 await expect(id(p,"pseudo-object-rows")).toContainText("None");await expect(id(p,"pseudo-section")).toContainText("object size");
 await choose(p,"la");await expect(id(p,"pseudo-object-rows")).toContainText("R_RISCV_PCREL_HI20");await expect(id(p,"pseudo-object-rows")).toContainText("datum_a");await expect(id(p,"pseudo-object-rows")).toContainText("R_RISCV_PCREL_LO12_I");
 await expect(id(p,"pseudo-object-rows")).toContainText("0x00000397");await expect(id(p,"pseudo-calculation")).toContainText("Calculated address (not observed)");await expect(id(p,"pseudo-symbol")).toContainText("Actual linked symbol datum_a = 0x");await expect(id(p,"pseudo-symbol")).toContainText("matches calculated target");await expect(id(p,"pseudo-observed")).toContainText("Awaiting actual");
 await id(p,"pseudo-object-rows").scrollIntoViewIfNeeded();await capture("object");
 await choose(p,"call");await expect(id(p,"pseudo-object-rows")).toContainText("R_RISCV_CALL");await expect(id(p,"pseudo-object-rows")).toContainText("add_one");await expect(id(p,"pseudo-symbol")).toContainText("Actual linked symbol add_one = 0x");
 await expect(current(p)).toHaveText(pc);await expect(id(p,"source")).toHaveValue(starter);
 await id(p,"focus-source").click();await expect(id(p,"source")).toHaveValue(starter);await expect(id(p,"pseudo-object-rows")).toContainText("add_one");await id(p,"focus-source").click();
 await step(p);await expect(destination(p)).toContainText("Actual t0 = 2047");
 await step(p);await step(p);await expect(destination(p)).toContainText("Actual t1 = 2048");
 await choose(p,"la");await step(p);await step(p);await expect(id(p,"pseudo-observed")).toContainText("Actual t2 after pair = 0x");
 const laReading=await id(p,"pseudo-observed").textContent();
 expect(laReading).toMatch(/^Last observed after this statement · pause \d+ \/ PC 0x[0-9a-f]+/);
 await capture("la-result");
 await choose(p,"call");await step(p);await step(p);await expect(id(p,"pseudo-observed")).toContainText("Actual ra = 0x");await expect(id(p,"pseudo-observed")).toContainText("actual next PC");await expect(current(p)).toContainText("addi");
 await step(p);await step(p);await expect(destination(p)).toContainText("Actual t0 = 2048 · t1 = 2048");
 await expect.poll(()=>p.evaluate(()=>{const a=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),e=document.querySelector("#source-editor").getBoundingClientRect(),r=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;})).toBe(true);
 const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});
 expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
 console.log("PSEUDO",JSON.stringify({viewport,geometry,actual:await destination(p).textContent(),call:await id(p,"pseudo-observed").textContent()}));
 await capture("result");
 await choose(p,"la");await expect(id(p,"pseudo-observed")).toHaveText(laReading);
 const liveText=await id(p,"pseudo-current").textContent();
 expect(Number(liveText.match(/Actual paused state · pause (\d+)/)[1])).toBeGreaterThan(Number(laReading.match(/pause (\d+)/)[1]));
 await id(p,"pseudo-observed").scrollIntoViewIfNeeded();await capture("history");
 await id(p,"continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(id(p,"pseudo-live")).toBeHidden();await expect(id(p,"pseudo-linked-rows").locator("tr")).toHaveCount(0);
});
test("3.5 repeated linked LA PC records a new actual pause identity",async({page:p})=>{
 test.setTimeout(120000);await p.goto(publicURL(route));
 const edited=starter.replace("_start:\n","_start:\n    addi t3,x0,2\n")
  .replace("    la t2,datum_a","again:\n    la t2,datum_a")
  .replace("inspect_result:","    addi t3,t3,-1\n    bne t3,x0,again\ninspect_result:");
 await fillSource(p,edited);await debug(p);
 await step(p);await step(p);await step(p);await choose(p,"la");
 await step(p);await step(p);
 const reading=await id(p,"pseudo-observed").textContent();
 const first=reading.match(/pause (\d+) \/ PC (0x[0-9a-f]+)/);
 expect(first).toBeTruthy();
 for(let i=0;i<8;i++)await step(p);
 const secondReading=await id(p,"pseudo-observed").textContent();
 const second=secondReading.match(/pause (\d+) \/ PC (0x[0-9a-f]+)/);
 expect(second).toBeTruthy();expect(second[2]).toBe(first[2]);expect(Number(second[1])).toBeGreaterThan(Number(first[1]));
 await id(p,"stop").click();await expect(id(p,"pseudo-observed")).toHaveText("");
});
test("3.5 edited actual build, independent result, linker error and stale clearing",async({page:p})=>{
 test.setTimeout(150000);await p.goto(publicURL(route));
 const edited=sourceFor(fresh[0]),example=sourceFor({...fresh[0],second:2048});await fillSource(p,example);await debug(p);
 await expect(id(p,"pseudo-linked-rows").locator("tr")).toHaveCount(2);
 await choose(p,"la");await id(p,"pseudo-object").locator(":scope > summary").click();await expect(id(p,"pseudo-object-rows")).toContainText("datum_b");
 await choose(p,"call");await expect(id(p,"pseudo-object-rows")).toContainText("add_two");await id(p,"stop").click();await expect(id(p,"pseudo-live")).toBeHidden();
 await p.locator('[data-chapter-draft="exercise"]').first().click();await fillSource(p,edited);
 await expect(p.getByRole("button",{name:"Run to result",exact:true})).toBeVisible();await p.getByRole("button",{name:"Run to result",exact:true}).click();await pause(p);
 await expect(destination(p)).toContainText("Actual t0 = 2050 · t1 = -2049");
 const pending=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();expect(await readFile(await (await pending).path(),"utf8")).toBe(edited);
 await fillSource(p,edited.replace("datum_b\n    call","missing_datum\n    call"));
 await expect(id(p,"pseudo-live")).toBeHidden();await expect(id(p,"pseudo-object-rows").locator("tr")).toHaveCount(0);await expect(id(p,"chapter-live-step")).toBeHidden();
 await p.getByRole("button",{name:"Run to result",exact:true}).click();await expect(badge(p)).toHaveText("Error",{timeout:45000});await expect(id(p,"diagnostic-lines")).toContainText("missing_datum");
 await p.locator(".cm-content").press("Control+z");await expect(id(p,"source")).toHaveValue(edited);
 await p.getByRole("button",{name:"Run to result",exact:true}).click();await pause(p);await expect(destination(p)).toContainText("Actual t0 = 2050");
 await id(p,"stop").click();await expect(id(p,"pseudo-live")).toBeHidden();
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(id(p,"source")).toHaveValue(example);
 await p.locator('[data-chapter-draft="exercise"]').first().click();await expect(id(p,"source")).toHaveValue(edited);
});
test("3.5 unsupported source selection retains honest actual linked state",async({page:p})=>{
 test.setTimeout(90000);await p.goto(publicURL(route));const edited=starter.replace("li t0,2047","addi t0,x0,2047");await fillSource(p,edited);await debug(p);
 await expect(select(p,"first")).toBeDisabled();await expect(select(p,"first")).toContainText("not mapped");await expect(current(p)).toContainText("addi");await step(p);await expect(destination(p)).toContainText("Actual t0 = 2047");await id(p,"stop").click();await expect(id(p,"pseudo-live")).toBeHidden();
});
test("3.5 saved release inspects actual object and linked words offline",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One packaged release covers both layouts");test.setTimeout(180000);
 const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
 const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,"http://local").pathname,file=name.endsWith("/")?name+"index.html":name;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const base="http://127.0.0.1:"+server.address().port;
 try{
  await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await expect(id(p,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
  await p.goto(base+route);await p.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(id(p,"runner-intro")).toBeVisible();await id(p,"runner-intro").locator("[data-continue]").click();await pause(p);await choose(p,"la");await id(p,"pseudo-object").locator(":scope > summary").click();await expect(id(p,"pseudo-object-rows")).toContainText("R_RISCV_PCREL_HI20");await expect(id(p,"pseudo-symbol")).toContainText("datum_a");await step(p);await expect(destination(p)).toContainText("Actual t0 = 2047");await id(p,"stop").click();
 }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
