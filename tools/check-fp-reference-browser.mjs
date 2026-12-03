// Copyright © 2026 Christopher Snow
// Positive bounded #100 local review only. Serve the packaged --review-fp
// build on an isolated loopback port; this does not activate published routes.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4628", artifacts=process.env.ARTIFACTS;
const routes=["fp-load-store","fp-arithmetic-rounding"];
const expected=["0xffffffff3fc00000","0xffffffff3f800001"];
const browser=await chromium.launch({args:["--no-sandbox"]});
const errors=[];
if(artifacts)await mkdir(artifacts,{recursive:true});
const snapshot=(p,name)=>artifacts?p.screenshot({path:artifacts+"/"+name+".png"}):Promise.resolve();
async function create(width,height,mobile=false,theme="light"){
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,acceptDownloads:true,
    storageState:{cookies:[],origins:[{origin:base,localStorage:[
      {name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme},
    ]}]}});
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));return {context,page};
}
const go=(p,route)=>p.goto(base+"/lessons/"+route+"/");
const content=(p,id)=>p.locator("#"+id).textContent();
const visibleResult=(p,value)=>p.waitForFunction(value=>!document.querySelector("#fp-result").hidden&&document.querySelector("#fp-result").textContent.includes(value),value,{timeout:45000});
async function run(p,value){
  await p.locator("#run").click({timeout:20000});await visibleResult(p,value);
  assert.match(await content(p,"fp-status"),/inspect_result/);
  console.log("RESULT",await content(p,"fp-result"));
}
async function detail(p){
  if(!await p.locator("#fp-details").evaluate(e=>e.open))await p.locator("#fp-details summary").click();
}
async function cleared(p){
  await p.waitForFunction(()=>document.querySelector("#fp-result").hidden&&document.querySelector("#chapter-live-step").hidden);
  assert.equal(await content(p,"fp-registers"),"");
}
async function debug(p){
  if(await p.locator("#workspace-tools-toggle").getAttribute("aria-expanded")!=="true")await p.locator("#workspace-tools-toggle").click();
  await p.locator("#tab-debugger").click();
  await p.locator("#chapter-start-breakpoint").check();
  await p.locator("#debug").click();
}
const next=(p,name)=>p.waitForFunction(name=>document.querySelector("[data-live-step=current]")?.textContent.includes(name),name,{timeout:45000});
function geometry(p){
  return p.evaluate(()=>{const r=id=>{const box=document.getElementById(id).getBoundingClientRect();return {top:box.top,bottom:box.bottom,width:box.width}};return {scroll:document.documentElement.scrollWidth,viewport:innerWidth,editor:r("source-editor"),run:r("run"),live:r("chapter-live-step")};});
}
try{
  let {page:p,context:c}=await create(1440,1000);
  await go(p,routes[0]);
  const starter=await p.locator("#source").inputValue();
  await run(p,expected[0]);await detail(p);
  assert.match(await content(p,"fp-memory"),/dst_s \(4 B\).*00 00 c0 3f/);
  assert.match(await content(p,"fp-memory"),/dst_d \(8 B\).*00 00 00 00 00 00 04 c0/);
  assert.match(await content(p,"fp-memory"),/guard \(4 B\).*44 33 22 11/);
  await snapshot(p,"transfer-desktop");
  const edited=starter.replace("0x3fc00000","0xbf000000").replace("0xc004000000000000","0x3ff8000000000000");
  await p.locator(".cm-content").fill(edited);await cleared(p);
  await run(p,"0xffffffffbf000000");await detail(p);
  assert.match(await content(p,"fp-memory"),/dst_s \(4 B\).*00 00 00 bf/);
  assert.match(await content(p,"fp-memory"),/dst_d \(8 B\).*00 00 00 00 00 00 f8 3f/);
  await p.locator("#stop").click();await cleared(p);
  const download=p.waitForEvent("download");await p.locator("#download").click();
  assert.equal(await readFile(await (await download).path(),"utf8"),edited);
  await p.locator("#restore").click();
  await debug(p);await next(p,"flw");
  for(const name of ["fld","fsw","fsd","fmv.x.d"]){
    await p.locator("#step").click();await next(p,name);
    if(name==="fld")assert.match(await content(p,"fp-result"),/0xffffffff3fc00000/);
    if(name==="fsw")assert.match(await content(p,"fp-result"),/0xc004000000000000/);
    if(name==="fsd")assert.match(await content(p,"fp-memory"),/dst_s \(4 B\).*00 00 c0 3f/);
    if(name==="fmv.x.d")assert.match(await content(p,"fp-memory"),/dst_d \(8 B\).*00 00 00 00 00 00 04 c0/);
  }
  await p.locator("#stop").click();await cleared(p);
  await go(p,routes[1]);await run(p,expected[1]);await detail(p);
  assert.match(await content(p,"fp-flags"),/fflags 1 \(NX\)/);
  assert.match(await content(p,"fp-integers"),/s1.*0x000000003f800000.*s3.*0x000000003f800001/);
  await snapshot(p,"rounding-desktop");
  await p.locator("#stop").click();
  await p.locator("[data-chapter-draft=double]").click();
  await run(p,"0x3ff0000000000001");
  assert.match(await content(p,"fp-flags"),/fflags 1 \(NX\)/);
  await p.locator("#stop").click();await debug(p);await next(p,"fadd.d");
  await p.locator("#step").click();await visibleResult(p,"ft2 0x3ff0000000000000");
  assert.match(await content(p,"fp-flags"),/fflags 1 \(NX\)/);
  await c.close();
  for(const theme of ["light","dark"]){
    ({page:p,context:c}=await create(360,800,true,theme));
    for(const [i,route] of routes.entries()){
      await go(p,route);const initial=await geometry(p);
      assert.equal(initial.viewport,360);assert.equal(initial.scroll,360);assert.ok(initial.run.bottom<=800,JSON.stringify(initial));
      await snapshot(p,route+"-"+theme+"-initial");
      await run(p,expected[i]);const live=await geometry(p);
      console.log("360",route,theme,JSON.stringify({initial,live}));
      assert.equal(live.scroll,360);assert.ok(live.live.top<800,JSON.stringify(live));
      await snapshot(p,route+"-"+theme+"-result");
      await detail(p);await p.locator("#fp-details").scrollIntoViewIfNeeded();await snapshot(p,route+"-"+theme+"-details");
    }
    await c.close();
  }
  ({page:p,context:c}=await create(360,800,true,"dark"));
  await p.goto(base+"/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();
  await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),undefined,{timeout:120000});
  await c.setOffline(true);
  for(const [i,route] of routes.entries()){await go(p,route);await run(p,expected[i]);await snapshot(p,route+"-offline");}
  await c.close();assert.deepEqual(errors,[]);
}finally{await browser.close();}
