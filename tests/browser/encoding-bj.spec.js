// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fillSource,openTools} from "./editor-helpers.js";
import {chooseChapterBreakpoint} from "./chapter2-actions.js";
import {setTheme} from "./theme-control.js";
import {starter,exercise,comparison,fresh,sourceFor} from "../fixtures/encoding-bj-cases.js";
const el=(p,id)=>p.locator("#"+id),reg=(p,r)=>p.locator('[data-encoding-register="'+r+'"] [data-hex]'),hex=n=>"0x"+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,"0");
const field=(p,id)=>p.locator('[data-encoding-field="'+id+'"]:visible');
const badge=p=>el(p,"state-badge");
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function debug(p){await el(p,"debug").press("Enter");await pause(p);}
async function step(p){const before=await el(p,"encoding-current").textContent();await el(p,"step").press("Enter");await pause(p);await expect(el(p,"encoding-current")).not.toHaveText(before);}
async function finishResult(p,n){await chooseChapterBreakpoint(p,"chapter-breakpoint");await el(p,"continue").press("Enter");await pause(p);await expect(reg(p,"t1")).toHaveText(hex(n));await expect(reg(p,"t0")).toHaveText(hex(0));}
async function finish(p){await el(p,"continue").press("Enter");await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(el(p,"encoding-word")).toHaveText("—");}
async function capture(p,moment,info){
  if(info.project.name!=="desktop")return;
  for(const width of [360,768,1024,1440]){await p.setViewportSize({width,height:1000});for(const theme of ["light","dark"]){
    await setTheme(p,theme);
    const geometry=await p.evaluate(()=>{
      const root=document.querySelector("#number-observation"),source=document.querySelector(".editor-panel"),toolbar=document.querySelector(".build-toolbar"),summary=document.querySelector("#chapter-live-step"),rect=n=>n.getBoundingClientRect();
      const fit=[...root.querySelectorAll("[data-encoding-field],[data-encoding-byte]")].filter(n=>rect(n).height>0).every(n=>rect(n).left>=0&&rect(n).right<=innerWidth&&n.scrollWidth<=n.clientWidth+1);
      const bits=[...root.querySelectorAll("[data-bits]")].filter(n=>rect(n).height>0).map(n=>rect(n).top);
      const noOverlap=[...root.querySelectorAll("[data-encoding-field]")].filter(n=>rect(n).height>0).every(n=>{const label=rect(n.querySelector("strong")),range=rect(n.querySelector(".encoding-range"));return label.bottom<=range.top+1||label.right<=range.left+1||range.right<=label.left+1;});
      return {fit,noOverlap,aligned:bits.length?Math.max(...bits)-Math.min(...bits)<2:true,overflow:document.documentElement.scrollWidth>innerWidth,right:rect(root).left>=rect(source).right-1,summaryGap:rect(summary).top-rect(toolbar).bottom};
    });
    expect(geometry.fit).toBe(true);expect(geometry.noOverlap).toBe(true);expect(geometry.overflow).toBe(false);if(width===1440){expect(geometry.right).toBe(true);if(!(await p.locator("[data-encoding-format=B]").isVisible()))expect(geometry.aligned).toBe(true);}if(width<1024)expect(geometry.summaryGap).toBeLessThan(100);
    console.log("B/J",moment,width,theme,JSON.stringify(geometry));
    await p.screenshot({path:".artifacts/chapter33-"+moment+"-"+width+"-"+theme+".png",fullPage:true});
  }}
}

test("actual B and J scattered words, next PCs, links and error recovery",async({page:p},info)=>{
  test.setTimeout(220000);await p.goto("/lessons/read-pc-relative-offsets/");await expect(el(p,"source")).toHaveValue(starter);await debug(p);
  await expect(el(p,"encoding-word")).toHaveText("0x00028863");await expect(p.locator("[data-encoding-byte] dd")).toHaveText(["63","88","02","00"]);
  const P=BigInt((await el(p,"encoding-current").textContent()).split(" · ")[0]);
  await field(p,"imm-12").press("Enter");await expect(p.locator("[data-encoding-format=B] [aria-pressed=true]")).toHaveCount(4);await expect(el(p,"encoding-immediate-signed")).toHaveText("16");await expect(el(p,"encoding-offset-bits")).toHaveText("000000001000");await expect(p.locator(".encoding-implicit-zero")).toHaveText("0");await capture(p,"branch",info);
  await step(p);await expect(el(p,"encoding-last-pc")).toHaveText("0x"+P.toString(16)+" → 0x"+(P+4n).toString(16));await expect(el(p,"encoding-last-destination")).toContainText("matches fall-through");
  await step(p);await step(p);await expect(el(p,"encoding-word")).toHaveText("0xff5ff06f");await field(p,"imm-20").click();await expect(p.locator("[data-encoding-format=J] [aria-pressed=true]")).toHaveCount(4);await expect(el(p,"encoding-immediate-signed")).toHaveText("-12");await capture(p,"backward-jal",info);
  await step(p);await expect(el(p,"encoding-last-pc")).toContainText("0x"+P.toString(16));await expect(reg(p,"zero")).toHaveText(hex(0));
  await step(p);await step(p);await step(p);await step(p);await expect(el(p,"encoding-word")).toHaveText("0x00028863");await step(p);await expect(el(p,"encoding-word")).toHaveText("0x008003ef");await expect(el(p,"encoding-last-destination")).toContainText("matches decoded target");await capture(p,"forward-jal",info);
  await step(p);await expect(reg(p,"t2")).toHaveText(hex(P+20n));await expect(reg(p,"t1")).toHaveText(hex(2));await expect(reg(p,"t3")).toHaveText(hex(77));await expect(el(p,"encoding-last-destination")).toContainText(hex(P+20n));await capture(p,"result",info);await finish(p);
  await p.locator('[data-chapter-draft="comparison"]').first().click();await expect(el(p,"source")).toHaveValue(comparison);await debug(p);await expect(el(p,"encoding-word")).toHaveText("0xfe029ce3");await field(p,"imm-11").click();await expect(el(p,"encoding-immediate-signed")).toHaveText("-8");await capture(p,"negative-b",info);await step(p);await expect(el(p,"encoding-last-destination")).toContainText("matches decoded target");await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});
  await p.locator('[data-chapter-draft="explore"]').first().click();await fillSource(p,starter.replace("beq t0,x0,done","beq t0,x0,following\nfollowing:").replace("jal x0,loop","jalr x0,t2,0"));await debug(p);await expect(el(p,"encoding-calculation")).toContainText("both candidates are identical");await step(p);await expect(el(p,"encoding-last-destination")).toContainText("both candidates identical");await step(p);await step(p);await expect(el(p,"encoding-applicable")).toContainText("not applicable");await expect(el(p,"encoding-current")).toContainText("jalr");await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});
  await fillSource(p,starter.replace("beq t0,x0,done","beq missing,x0,done"));await el(p,"debug").click();await expect(badge(p)).toHaveText("Error",{timeout:45000});await p.locator(".cm-content").press("Control+z");await expect(el(p,"source")).toHaveValue(starter.replace("beq t0,x0,done","beq t0,x0,following\nfollowing:").replace("jal x0,loop","jalr x0,t2,0"));await el(p,"restore").click();await expect(el(p,"source")).toHaveValue(starter);await debug(p);await fillSource(p,starter+"\n# edit");await expect(badge(p)).toHaveText("Stopped",{timeout:45000});await expect(el(p,"encoding-word")).toHaveText("—");await expect(el(p,"chapter-live-step")).toBeHidden();
});
test("independent draft exact export/import and same-source folding",async({page:p},info)=>{
  test.setTimeout(150000);await p.goto("/lessons/read-pc-relative-offsets/");await p.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(p,"source")).toHaveValue(exercise);
  const corrected=sourceFor(fresh[2],exercise);await fillSource(p,corrected);await debug(p);await expect(el(p,"encoding-word")).toHaveText("0x00028863");
  await el(p,"focus-source").click();await expect(el(p,"source")).toHaveValue(corrected);await el(p,"focus-source").click();
  await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});await chooseChapterBreakpoint(p,"chapter-breakpoint");await debug(p);await expect(reg(p,"t1")).toHaveText(hex(3));await expect(reg(p,"t2")).toHaveText(hex(99));await finish(p);
  const pending=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();const exported=await readFile(await (await pending).path());expect(exported.toString()).toBe(corrected);
  await p.locator('[data-chapter-draft="explore"]').first().click();await expect(el(p,"source")).toHaveValue(starter);await p.reload();await p.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(p,"source")).toHaveValue(corrected);
  if(info.project.name==="desktop"){
    const q=await p.context().newPage();await q.goto("/playground/");await openTools(q,"projects");const actions=q.locator(".project-actions");if(!(await actions.evaluate(n=>n.open)))await actions.locator(":scope > summary").click();
    const chooser=q.waitForEvent("filechooser");await q.locator("#import-file").click();await (await chooser).setFiles({name:"offsets.s",mimeType:"text/plain",buffer:exported});await expect(el(q,"import-project-kind")).toHaveValue("program");await q.getByRole("button",{name:"Open imported project"}).click();await expect(el(q,"source")).toHaveValue(corrected);
    const line=corrected.split("\n").findIndex(s=>s==="inspect_result:")+2;await q.locator('[data-breakpoint-line="'+line+'"]').click();await debug(q);await openTools(q,"registers");await el(q,"reading").selectOption("signed");await expect(el(q,"t1-decimal")).toHaveText("3");await expect(el(q,"t2-decimal")).toHaveText("99");await el(q,"continue").press("Enter");await expect(badge(q)).toHaveText("Finished",{timeout:45000});await q.close();
  }
});
test("saved packaged release genuinely executes branch and jump offline",async({page:p,context},info)=>{
  test.skip(info.project.name!=="desktop","One packaged release covers both layouts.");test.setTimeout(180000);
  const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,"http://local").pathname;const file=name.endsWith("/")?name+"index.html":name;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const base="http://127.0.0.1:"+server.address().port;
  try{
    await p.goto(base+"/");await el(p,"app-status-open").click();await el(p,"download-update").click();await expect(el(p,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
    await p.goto(base+"/lessons/read-pc-relative-offsets/");await el(p,"debug").click();await expect(el(p,"runner-intro")).toBeVisible();await el(p,"runner-intro").locator("[data-continue]").click();await pause(p);
    await expect(el(p,"encoding-word")).toHaveText("0x00028863");await step(p);await step(p);await step(p);await expect(el(p,"encoding-word")).toHaveText("0xff5ff06f");await field(p,"imm-11").click();await expect(el(p,"encoding-immediate-signed")).toHaveText("-12");await capture(p,"saved-offline",info);await step(p);await expect(reg(p,"zero")).toHaveText(hex(0));await finishResult(p,2);await finish(p);
  }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
