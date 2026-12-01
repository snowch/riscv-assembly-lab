// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {starter,sourceFor,repaired} from "../fixtures/fetch-next-pc-cases.js";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
const route="/lessons/fetch-to-next-pc/";
const id=(p,n)=>p.locator("#"+n), current=p=>p.locator('[data-live-step="current"]'), destination=p=>p.locator('[data-live-step="destination"]');
const pause=async p=>expect(id(p,"state-badge")).toHaveText("Paused",{timeout:45000});
const pc=async p=>BigInt((await current(p).textContent()).match(/PC (0x[0-9a-f]+)/)[1]);
async function step(p){const old=await current(p).textContent();await id(p,"step").click();await pause(p);await expect(current(p)).not.toHaveText(old);}
async function start(p){await p.getByRole("button",{name:"Start debugging",exact:true}).click();await pause(p);}
const matrix=process.env.FETCH_VIEWPORT_MATRIX==="1";
const sizes=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const viewport of sizes)test("3.6 actual ADD and taken BEQ, conceptual stage sequence"+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page:p},info)=>{
 test.skip(matrix&&info.project.name!=="desktop","Explicit matrix");test.setTimeout(120000);
 if(viewport)await p.setViewportSize({width:viewport.width,height:viewport.height});
 await p.goto(route);if(viewport)await setTheme(p,viewport.theme);
 const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
 const capture=n=>p.screenshot({path:".artifacts/ch36-"+suffix+"-"+n+".png"});
 await expect(id(p,"source")).toHaveValue(starter);await expect(id(p,"fetch-live")).toBeHidden();await expect(p.locator(".build-toolbar .primary:visible")).toHaveText("Start debugging");
 await capture("initial");await start(p);const P=await pc(p);
 await expect(current(p)).toContainText("0x006283b3");await expect(id(p,"fetch-operands")).toContainText("t0 = 7");
 const link=p.getByRole("link",{name:"Detailed actual observations",exact:true});await link.press("Enter");await expect(id(p,"number-observation")).toBeFocused();
 await expect(id(p,"fetch-stage-count")).toHaveText("Stage 1 of 4");await expect(id(p,"fetch-stage-content")).toContainText("b3 83 62 00");
 const actual=await id(p,"fetch-current").textContent(), regs=await id(p,"fetch-registers").textContent();
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Decode");await expect(id(p,"fetch-stage-content")).toContainText("t2 (x7)");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("7 + 5");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("Conceptual prediction: t2 = 12");
 await expect(id(p,"fetch-stage-content")).toContainText("0x"+(P+4n).toString(16));await expect(id(p,"fetch-current")).toHaveText(actual);await expect(id(p,"fetch-registers")).toHaveText(regs);await expect(id(p,"source")).toHaveValue(starter);
 await capture("prediction");await id(p,"fetch-prev").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Execute");await id(p,"fetch-reset").press("Enter");await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");
 await step(p);expect(await pc(p)).toBe(P+4n);await expect(destination(p)).toContainText("Actual t2 = 12 (previous 99)");await expect(current(p)).toContainText("0x01c38663");await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");await capture("add");
 await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("No integer destination");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("selects target");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("next PC 0x"+(P+16n).toString(16));
 await step(p);expect(await pc(p)).toBe(P+16n);await expect(destination(p)).toContainText("Branch has no integer destination");await expect(destination(p)).toContainText("No integer register changed");
 await expect(id(p,"fetch-model")).toBeHidden();await expect(id(p,"fetch-unavailable")).toContainText("ADD, BEQ and BNE only");await capture("branch");
 await step(p);expect(await pc(p)).toBe(P+20n);await expect(destination(p)).toContainText("Actual t4 = 1");
 await expect.poll(()=>p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),r=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;})).toBe(true);
 const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();return {sourceActionGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});
 expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
 console.log("FETCH",JSON.stringify({viewport,geometry,result:await destination(p).textContent()}));await capture("result");
 await id(p,"continue").click();await expect(id(p,"state-badge")).toHaveText("Finished",{timeout:45000});await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");
});
test("3.6 actual edited fall-through and independent BNE repair",async({page:p})=>{
 test.setTimeout(150000);await p.goto(route);const edited=starter.replace("addi t1,x0,5","addi t1,x0,4");await fillSource(p,edited);await start(p);
 const P=await pc(p);await step(p);await expect(destination(p)).toContainText("Actual t2 = 11");await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("fall-through");
 await step(p);expect(await pc(p)).toBe(P+8n);await expect(destination(p)).toContainText("No integer register changed");await step(p);await expect(destination(p)).toContainText("t4: 77 → 0");await step(p);await expect(destination(p)).toContainText("Actual t4 = 0");
 await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
 await p.locator('[data-chapter-draft="exercise"]').first().click();const exercise=sourceFor(repaired[0]);await fillSource(p,exercise);await start(p);const E=await pc(p);await step(p);await expect(current(p)).toContainText("0x01c39663");await step(p);expect(await pc(p)).toBe(E+8n);await step(p);await step(p);await expect(destination(p)).toContainText("Actual t4 = 0");
 const download=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();expect(await readFile(await (await download).path(),"utf8")).toBe(exercise);
 await fillSource(p,exercise.replace("add t2,t0,t1","sub t2,t0,t1"));await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");await expect(id(p,"chapter-live-step")).toBeHidden();
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(id(p,"source")).toHaveValue(edited);
});

test("3.6 packaged offline actual stage prediction and Step",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One packaged release");test.setTimeout(180000);
 const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
 const server=http.createServer(async(req,res)=>{try{const n=new URL(req.url,"http://local").pathname,file=n.endsWith("/")?n+"index.html":n;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const base="http://127.0.0.1:"+server.address().port;
 try{await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await expect(id(p,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
 await p.goto(base+route);await p.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(id(p,"runner-intro")).toBeVisible();await id(p,"runner-intro").locator("[data-continue]").click();await pause(p);
 const P=await pc(p);await id(p,"fetch-next").press("Enter");await id(p,"fetch-next").press("Enter");await expect(id(p,"fetch-stage-content")).toContainText("7 + 5");await step(p);expect(await pc(p)).toBe(P+4n);await expect(destination(p)).toContainText("Actual t2 = 12");await id(p,"stop").click();
 }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test("3.6 same-source folding and actual invalid/ambiguous selection never present stale model",async({page:p})=>{
 test.setTimeout(120000);await p.goto(route);await start(p);
 const text=await id(p,"fetch-current").textContent(), bp=await id(p,"chapter-start-breakpoint").isChecked(), location=await id(p,"step-location").textContent();
 await id(p,"fetch-next").press("Enter");await id(p,"fetch-reset").press("Enter");
 await expect(id(p,"fetch-current")).toHaveText(text);await expect(id(p,"step-location")).toHaveText(location);
 expect(await id(p,"chapter-start-breakpoint").isChecked()).toBe(bp);
 await id(p,"focus-source").click();await expect(id(p,"source")).toHaveValue(starter);await expect(id(p,"fetch-current")).toHaveText(text);await id(p,"focus-source").click();
 await id(p,"stop").click();await expect(id(p,"fetch-live")).toBeHidden();
 const ambiguous=starter.replace("    add t2,t0,t1","    add t2,t0,t1\n    add t2,t0,t1");await fillSource(p,ambiguous);await expect(id(p,"fetch-status")).toContainText("one uniquely identifiable ADD");
 await fillSource(p,starter.replace("add t2,t0,t1","add t2,t0,invalid_register"));
 await p.getByRole("button",{name:"Start debugging",exact:true}).click();await expect(id(p,"state-badge")).toHaveText("Error",{timeout:45000});
 await expect(id(p,"fetch-live")).toBeHidden();await expect(id(p,"fetch-last")).toHaveText("");await expect(id(p,"chapter-live-step")).toBeHidden();
 await p.locator(".cm-content").press("Control+z");await expect(id(p,"source")).toHaveValue(ambiguous);
 await fillSource(p,starter);await start(p);await expect(id(p,"fetch-stage-title")).toHaveText("Fetch");await id(p,"stop").click();
});
