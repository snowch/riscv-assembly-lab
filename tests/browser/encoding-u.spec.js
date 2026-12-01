// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {starter,exercise,base,fresh,sourceFor,expected} from "../fixtures/encoding-u-cases.js";
const el=(p,id)=>p.locator("#"+id),reg=(p,r)=>p.locator('[data-encoding-register="'+r+'"] [data-hex]'),hex=n=>"0x"+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,"0");
const field=(p,id)=>p.locator('[data-encoding-field="'+id+'"]:visible');
const badge=p=>el(p,"state-badge");
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function debug(p){await el(p,"debug").press("Enter");await pause(p);}
async function step(p){const before=await el(p,"encoding-current").textContent();await el(p,"step").press("Enter");await pause(p);await expect(el(p,"encoding-current")).not.toHaveText(before);}
const pc=async p=>BigInt((await el(p,"encoding-current").textContent()).split(" · ")[0]);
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
    expect(geometry.fit).toBe(true);expect(geometry.noOverlap).toBe(true);expect(geometry.overflow).toBe(false);if(width===1440){expect(geometry.right).toBe(true);expect(geometry.aligned).toBe(true);}if(width<1024)expect(geometry.summaryGap).toBeLessThan(100);
    console.log("U",moment,width,theme,JSON.stringify(geometry));
    await p.screenshot({path:".artifacts/chapter34-"+moment+"-"+width+"-"+theme+".png",fullPage:true});
  }}
}


test("actual U fields, sign bit, each destination, shifted PC and diagnostic recovery",async({page:p},info)=>{
  test.setTimeout(240000);await p.goto("/lessons/read-upper-immediates/");await expect(el(p,"source")).toHaveValue(starter);await debug(p);
  await expect(el(p,"encoding-word")).toHaveText("0x123452b7");await expect(p.locator("[data-encoding-byte] dd")).toHaveText(["b7","52","34","12"]);const P=await pc(p);
  await field(p,"imm-upper").press("Enter");await expect(field(p,"imm-upper")).toHaveAttribute("aria-pressed","true");await expect(el(p,"encoding-u-encoded-sign")).toHaveText("0");await expect(el(p,"encoding-u-encoded-rest")).toHaveText("0010010001101000101");await expect(el(p,"encoding-u-shifted-hex")).toHaveText("0x12345000");await expect(p.locator(".encoding-appended-zero")).toHaveText("000000000000");await expect(el(p,"encoding-immediate-extended")).toHaveText("0x0000000012345000");await expect(el(p,"encoding-calculation")).not.toContainText(" + ");await capture(p,"lui",info);
  await step(p);await expect(el(p,"encoding-word")).toHaveText("0x00001317");await expect(reg(p,"t0")).toHaveText(hex(0x12345000));await expect(el(p,"encoding-calculation")).toContainText("0x"+(P+4n).toString(16)+" + (4096)");await capture(p,"auipc",info);
  await step(p);await expect(reg(p,"t1")).toHaveText(hex(P+4n+4096n));await expect(el(p,"encoding-word")).toHaveText("0x800003b7");await expect(el(p,"encoding-u-encoded-sign")).toHaveText("1");await expect(el(p,"encoding-u-shifted-sign")).toHaveText("1");await expect(el(p,"encoding-immediate-signed")).toHaveText("-2147483648");await expect(el(p,"encoding-immediate-extended")).toHaveText("0xffffffff80000000");await capture(p,"negative-lui",info);
  await step(p);await expect(reg(p,"t2")).toHaveText(hex(-2147483648));await expect(el(p,"encoding-word")).toHaveText("0xfffffe17");await expect(el(p,"encoding-immediate-signed")).toHaveText("-4096");await expect(el(p,"encoding-calculation")).toContainText("0x"+(P+12n).toString(16)+" + (-4096)");await capture(p,"negative-auipc",info);
  await step(p);await expect(reg(p,"t3")).toHaveText(hex(P+12n-4096n));await expect(el(p,"encoding-last-pc")).toHaveText("0x"+(P+12n).toString(16)+" → 0x"+(P+16n).toString(16));await capture(p,"result",info);await finish(p);
  const moved=sourceFor({...base,shift:true});await fillSource(p,moved);await debug(p);expect(await pc(p)).toBe(P+4n);await expect(el(p,"encoding-word")).toHaveText("0x123452b7");await step(p);await expect(reg(p,"t0")).toHaveText(hex(0x12345000));await expect(el(p,"encoding-word")).toHaveText("0x00001317");await step(p);await expect(reg(p,"t1")).toHaveText(hex(P+8n+4096n));await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});
  await fillSource(p,sourceFor({...base,rd:"x0"}));await debug(p);await expect(el(p,"encoding-word")).toHaveText("0x12345037");await expect(el(p,"encoding-calculation")).toContainText("discarded by x0");await step(p);await expect(reg(p,"t0")).toHaveText(hex(99));await expect(reg(p,"zero")).toHaveText(hex(0));await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});
  const unsupported=starter.replace("auipc t1,0x1","addi t1,x0,1");await fillSource(p,unsupported);await debug(p);await step(p);await expect(el(p,"encoding-current")).toContainText("addi");await expect(el(p,"encoding-detail-title")).toContainText("Last captured LUI");await step(p);await expect(el(p,"encoding-word")).toHaveText("0x800003b7");await expect(el(p,"encoding-step")).toBeHidden();await el(p,"stop").click();await expect(badge(p)).toHaveText("Stopped",{timeout:45000});
  await fillSource(p,starter.replace("lui t0,0x12345","lui t0,0x100000"));await el(p,"debug").click();await expect(badge(p)).toHaveText("Error",{timeout:45000});await expect(el(p,"diagnostic-lines")).toContainText(/immediate|0x100000|range/i);await p.locator(".cm-content").press("Control+z");await expect(el(p,"source")).toHaveValue(unsupported);await el(p,"restore").click();await expect(el(p,"source")).toHaveValue(starter);await debug(p);await fillSource(p,starter+"\n# edit");await expect(badge(p)).toHaveText("Stopped",{timeout:45000});await expect(el(p,"encoding-word")).toHaveText("—");await expect(el(p,"chapter-live-step")).toBeHidden();
});
test("fresh repair source, exact export/import and same-source folding",async({page:p},info)=>{
  test.setTimeout(150000);await p.goto("/lessons/read-upper-immediates/");await p.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(p,"source")).toHaveValue(exercise);
  const corrected=sourceFor(fresh[2],exercise);await fillSource(p,corrected);await debug(p);await expect(el(p,"encoding-word")).toHaveText("0xfffff2b7");const P=await pc(p);
  await el(p,"focus-source").click();await expect(el(p,"source")).toHaveValue(corrected);await el(p,"focus-source").click();
  for(let i=0;i<4;i++)await step(p);for(const [r,n] of Object.entries(expected(fresh[2],P)))await expect(reg(p,r)).toHaveText(hex(n));await finish(p);
  const pending=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();const exported=await readFile(await (await pending).path());expect(exported.toString()).toBe(corrected);
  await p.locator('[data-chapter-draft="explore"]').first().click();await expect(el(p,"source")).toHaveValue(starter);await p.reload();await p.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(p,"source")).toHaveValue(corrected);
  if(info.project.name==="desktop"){
    const q=await p.context().newPage();await q.goto("/playground/");await openTools(q,"projects");const actions=q.locator(".project-actions");if(!(await actions.evaluate(n=>n.open)))await actions.locator(":scope > summary").click();
    const chooser=q.waitForEvent("filechooser");await q.locator("#import-file").click();await (await chooser).setFiles({name:"upper.s",mimeType:"text/plain",buffer:exported});await expect(el(q,"import-project-kind")).toHaveValue("program");await q.getByRole("button",{name:"Open imported project"}).click();await expect(el(q,"source")).toHaveValue(corrected);
    const line=corrected.split("\n").findIndex(s=>s==="inspect_result:")+2;await q.locator('[data-breakpoint-line="'+line+'"]').click();await debug(q);await openTools(q,"registers");await el(q,"reading").selectOption("signed");await expect(el(q,"t0-decimal")).toHaveText("-4096");await expect(el(q,"t2-decimal")).toHaveText("-2147483648");await el(q,"continue").press("Enter");await expect(badge(q)).toHaveText("Finished",{timeout:45000});await q.close();
  }
});
test("saved packaged release observes U-format steps offline",async({page:p,context},info)=>{
  test.skip(info.project.name!=="desktop","One packaged release covers both layouts.");test.setTimeout(180000);
  const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,"http://local").pathname;const file=name.endsWith("/")?name+"index.html":name;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const baseUrl="http://127.0.0.1:"+server.address().port;
  try{
    await p.goto(baseUrl+"/");await el(p,"app-status-open").click();await el(p,"download-update").click();await expect(el(p,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
    await p.goto(baseUrl+"/lessons/read-upper-immediates/");await el(p,"debug").click();await expect(el(p,"runner-intro")).toBeVisible();await el(p,"runner-intro").locator("[data-continue]").click();await pause(p);
    const P=await pc(p);await expect(el(p,"encoding-word")).toHaveText("0x123452b7");await step(p);await step(p);await field(p,"imm-upper").click();await expect(el(p,"encoding-immediate-extended")).toHaveText("0xffffffff80000000");await capture(p,"saved-offline",info);await step(p);await step(p);for(const [r,n] of Object.entries(expected(base,P)))await expect(reg(p,r)).toHaveText(hex(n));await finish(p);
  }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
