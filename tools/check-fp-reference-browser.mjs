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
async function create(width,height,mobile=false,theme="light",font="default"){
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,acceptDownloads:true,
    storageState:{cookies:[],origins:[{origin:base,localStorage:[
      {name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme},
    ]}]}});
  if(font==="alternate")await context.addInitScript(()=>{
    const apply=()=>{const style=document.createElement("style");style.textContent=":root {font-family: Arial, sans-serif !important; --mono: 'Liberation Mono', monospace;}";document.head.append(style);};
    if(document.head)apply();else document.addEventListener("DOMContentLoaded",apply,{once:true});
  });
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
const liveRow=(p,key)=>p.locator('[data-live-step="'+key+'"]');
async function checkRows(p,transfer,{checkpoint=false,stored=null,flags=null,fp=null}={}){
  assert.match(await liveRow(p,"current").textContent(),checkpoint?/Actual inspect_result/:/Before .*current \(may be incoming\)/);
  const labels=transfer?["inputs","last","destination"]:["last","destination"];
  if(transfer){
    assert.match(await liveRow(p,"inputs").textContent(),/ft0 .*\nft1 /);
    assert.match(await liveRow(p,"last").textContent(),/^dst_s/);
    assert.match(await liveRow(p,"destination").textContent(),/^dst_d/);
    if(checkpoint||fp==="flw"||fp==="fld")assert.match(await liveRow(p,"inputs").textContent(),/ft0 0x3fc00000 \(boxed S\)/);
    if(checkpoint||fp==="fld")assert.match(await liveRow(p,"inputs").textContent(),/ft1 0xc004000000000000/);
    if(checkpoint||stored==="dst_s")assert.match(await liveRow(p,"last").textContent(),/00 00 c0 3f/);
    if(checkpoint||stored==="dst_d")assert.match(await liveRow(p,"destination").textContent(),/00 00 00 00 00 00 04 c0/);
    if(stored)assert.match(await liveRow(p,stored==="dst_s"?"last":"destination").textContent(),/\(stored\)/);
  }else{
    assert.match(await liveRow(p,"last").textContent(),/^RNE slot ft2 /);
    assert.match(await liveRow(p,"destination").textContent(),/^RUP slot ft3 /);
    if(checkpoint||fp==="fadd")assert.match(await liveRow(p,"last").textContent(),/0x3f800000 \(boxed S\)/);
    if(checkpoint){assert.match(await liveRow(p,"last").textContent(),/0x3f800000 \(boxed S\)/);assert.match(await liveRow(p,"destination").textContent(),/0x3f800001 \(boxed S\)/);}
  }
  if(flags!==null)assert.match(await liveRow(p,"current").textContent(),flags===1?/fflags 1 \(NX\)/:/fflags 0 \(none\)/);
  return ["current",...labels];
}
function geometry(p,keys=[],action="run"){
  return p.evaluate(({keys,action})=>{
    const rect=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width});
    const box=id=>rect(document.getElementById(id).getBoundingClientRect());
    const rows=Object.fromEntries(keys.map(k=>{
      const node=document.querySelector('[data-live-step="'+k+'"]'), range=document.createRange();range.selectNodeContents(node);
      return [k,[...range.getClientRects()].map(rect)];
    }));
    return {scroll:document.documentElement.scrollWidth,viewport:innerWidth,height:innerHeight,editor:box("source-editor"),action:box(action),live:box("chapter-live-step"),rows,font:getComputedStyle(document.documentElement).fontFamily};
  },{keys,action});
}
function visibleGeometry(g){
  assert.equal(g.scroll,g.viewport);
  assert.ok(g.action.top>=0&&g.action.bottom<=g.height,JSON.stringify(g));
  for(const rects of Object.values(g.rows)){
    assert.ok(rects.length);
    for(const row of rects)assert.ok(row.top>=0&&row.bottom<=g.height&&row.left>=0&&row.right<=g.viewport,JSON.stringify(g));
  }
}
async function observeStep(p,name,transfer,options,tag){
  await p.locator("#step").click();await next(p,name);
  const keys=await checkRows(p,transfer,options),g=await geometry(p,keys,"step");
  console.log("STEP",tag,name,JSON.stringify(g));visibleGeometry(g);await snapshot(p,tag+"-"+name.replaceAll(".","-"));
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
  assert.match(await liveRow(p,"last").textContent(),/dst_s: 00 00 00 bf/);
  assert.match(await liveRow(p,"destination").textContent(),/dst_d: 00 00 00 00 00 00 f8 3f/);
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
  assert.match(await content(p,"fp-integers"),/s0.*0x0000000000000001.*s1.*0x000000003f800000.*s2.*0x0000000000000001.*s3.*0x000000003f800001/);
  await snapshot(p,"rounding-desktop");
  await p.locator("#stop").click();
  await p.locator("[data-chapter-draft=double]").click();
  await run(p,"0x3ff0000000000001");
  assert.match(await content(p,"fp-flags"),/fflags 1 \(NX\)/);
  assert.match(await liveRow(p,"last").textContent(),/RNE slot ft2 0x3ff0000000000000/);
  assert.match(await liveRow(p,"destination").textContent(),/RUP slot ft3 0x3ff0000000000001/);
  await p.locator("#stop").click();await debug(p);await next(p,"fadd.d");
  await p.locator("#step").click();await visibleResult(p,"ft2 0x3ff0000000000000");
  assert.match(await content(p,"fp-flags"),/fflags 1 \(NX\)/);
  await c.close();
  for(const font of ["default","alternate"])for(const theme of ["light","dark"]){
    ({page:p,context:c}=await create(360,800,true,theme,font));
    for(const [i,route] of routes.entries()){
      const tag=route+"-"+theme+"-"+font;
      await go(p,route);const initial=await geometry(p);
      assert.equal(initial.viewport,360);assert.match(initial.font,font==="alternate"?/Arial/:/IBM Plex Sans/);assert.equal(initial.scroll,360);assert.ok(initial.action.bottom<=800,JSON.stringify(initial));
      await snapshot(p,tag+"-initial");
      await run(p,expected[i]);const keys=await checkRows(p,i===0,{checkpoint:true,flags:i});
      const live=await geometry(p,keys);
      console.log("360",tag,JSON.stringify({initial,live}));visibleGeometry(live);
      await snapshot(p,tag+"-result");await p.locator("#stop").click();await cleared(p);
      await debug(p);await next(p,i===0?"flw":"fadd.s");
      const incoming=await checkRows(p,i===0,{flags:0});
      const ig=await geometry(p,incoming,"step");console.log("INCOMING",tag,JSON.stringify(ig));visibleGeometry(ig);
      // Clicking the actual Step control places the adjacent observation in
      // context; never scroll to the detail table for geometry evidence.
      if(i===0){
        await observeStep(p,"fld",true,{flags:0,fp:"flw"},tag);
        await observeStep(p,"fsw",true,{flags:0,fp:"fld"},tag);
        await observeStep(p,"fsd",true,{stored:"dst_s",flags:0},tag);
        await observeStep(p,"fmv.x.d",true,{stored:"dst_d",flags:0},tag);
      }else await observeStep(p,"csrr",false,{flags:1,fp:"fadd"},tag);
      await p.locator("#stop").click();await cleared(p);
    }
    await c.close();
  }
  for(const width of [768,1024,1440]){
    ({page:p,context:c}=await create(width,1000));
    for(const [i,route] of routes.entries()){
      await go(p,route);await run(p,expected[i]);
      const keys=await checkRows(p,i===0,{checkpoint:true,flags:i}),g=await geometry(p,keys);
      console.log("WIDE",width,route,JSON.stringify(g));visibleGeometry(g);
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
