// Copyright © 2026 Christopher Snow
// Opt-in positive Chapter VIII integration. Serve --review-fp immutable package.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4648",out=process.env.ARTIFACTS;
const b=await chromium.launch({args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const routes=["read-binary32","precision-binary64-rounding","fp-load-store","fp-arithmetic-rounding","hard-float-call","numerical-calibration"];
const pic=(p,n)=>out?p.screenshot({path:out+"/"+n+".png"}):Promise.resolve();
async function context(width=1440,height=1000,theme="light"){
  const c=await b.newContext({viewport:{width,height},isMobile:width===360,hasTouch:width===360,acceptDownloads:true,
    storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}});
  const p=await c.newPage();p.on("pageerror",e=>errors.push(e.message));return [p,c];
}
const go=(p,id)=>p.goto(base+"/lessons/"+id+"/");
const text=(p,id)=>p.locator("#"+id).textContent();
const starter=p=>p.locator("#source").inputValue();
async function edit(p,s){
 await p.locator(".cm-content").fill(s);
 await p.waitForFunction(()=>document.querySelector("#fp-result").hidden&&document.querySelector("#chapter-live-step").hidden);
 assert.equal(await starter(p),s);
}
async function open(p,key){
 const button=p.locator('[data-chapter-draft="'+key+'"]').filter({visible:true}).first();
 await button.click();
 await p.waitForFunction(key=>document.querySelector('[data-chapter-draft="'+key+'"]')?.disabled,key);
 await p.waitForFunction(()=>document.querySelector("#fp-result").hidden);
}
const raw=(p,reg)=>p.locator("#fp-registers tr").filter({has:p.locator("th",{hasText:new RegExp("^"+reg+"$")})}).locator("td").textContent();
const gpr=(p,reg)=>p.locator("#fp-integers tr").filter({has:p.locator("th",{hasText:new RegExp("^"+reg+"$")})}).locator("td").textContent();
const waitResult=p=>p.waitForFunction(()=>!document.querySelector("#fp-result").hidden&&document.querySelector("#fp-status").textContent.includes("inspect_result")||document.querySelector("#state-badge").textContent==="Error",null,{timeout:60000});
async function run(p,tag,checks={}){
 await p.locator("#run").click();await waitResult(p);
 assert.equal(await text(p,"state-badge"),"Paused",await text(p,"diagnostic-lines"));
 for(const [name,expected] of Object.entries(checks.fp??{}))assert.ok((await raw(p,name)).startsWith(expected),tag+" "+name+" "+await raw(p,name));
 for(const [name,expected] of Object.entries(checks.gpr??{}))assert.equal(BigInt(await gpr(p,name)),BigInt(expected),tag+" "+name);
 if(checks.flags!==undefined)assert.match(await text(p,"fp-flags"),new RegExp("fflags "+checks.flags+" \\("));
 for(const match of checks.summary??[])assert.match(await text(p,"chapter-live-step"),match);
 console.log("ACTUAL",tag,await text(p,"fp-result"),"·",await text(p,"fp-flags"),"·",await text(p,"fp-integers"));
}
async function stop(p){
 await p.locator("#stop").click();
 await p.waitForFunction(()=>document.querySelector("#fp-result").hidden&&document.querySelector("#chapter-live-step").hidden);
}
function measure(p,action="run"){
 return p.evaluate(action=>{
  const rect=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
  const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(node=>{const r=document.createRange();r.selectNodeContents(node);return [...r.getClientRects()].map(rect)});
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,action:rect(document.getElementById(action).getBoundingClientRect()),rows};
 },action);
}
function geometry(g,w){assert.equal(g.w,w,JSON.stringify(g));assert.equal(g.scroll,w,JSON.stringify(g));assert.ok(g.action.top>=0&&g.action.bottom<=g.h,JSON.stringify(g));assert.ok(g.rows.length>0);for(const r of g.rows)assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=w,JSON.stringify(g));}
const boxed=v=>"0xffffffff"+v, h=v=>"0x"+v;
const little=v=>v.match(/../g).reverse().join(" ");
const replaceOnce=(s,a,z)=>{assert.ok(s.includes(a));return s.replace(a,z);};
async function conceptual(p,id){
 await go(p,id);assert.equal(await p.locator("#run").count(),id==="read-binary32"?1:0);assert.equal(await p.locator("#source").count(),id==="read-binary32"?1:0);
 if(id==="read-binary32"){
  const root=p.locator('[data-float-bits="32"]'),hex=root.locator("[data-float-hex]");
  await hex.fill("bf000000");assert.match(await root.locator("[data-float-exact]").textContent(),/−2\^-1/);
  await root.locator('[data-float-field="exponent"]').press("ArrowUp");assert.equal(await hex.inputValue(),"bf800000");
  await hex.fill("zz");assert.equal(await hex.getAttribute("aria-invalid"),"true");
  await root.locator("[data-float-reset-button]").click();assert.equal(await hex.inputValue(),"3fc00000");
  await root.locator("[data-float-fresh]").selectOption("bf000000");await root.locator("[data-float-class-prediction]").selectOption("normal");await root.locator("[data-float-reveal]").click();assert.match(await root.locator("[data-float-fresh-result]").textContent(),/Correct class/);
 }else{
  const root=p.locator("[data-float-rounding]"),mode=root.locator("[data-round-mode]");
  await mode.selectOption("RUP");await root.locator("[data-round-predict]").selectOption("upper");await root.locator("[data-round-compare]").click();assert.match(await root.locator("[data-round-result]").textContent(),/Correct prediction/);
  const decoder=p.locator('[data-float-bits="64"]');
  await decoder.locator("[data-float-hex]").fill("3ff0000000000001");assert.match(await decoder.locator("[data-float-exact]").textContent(),/4503599627370497/);
 }
}
async function transfer(p){
 await go(p,routes[2]);await open(p,"exercise");
 const repaired=replaceOnce(await starter(p),"fsw ft0,20(t0)","fsw ft0,16(t0)");
 for(const [s,d] of [["80000000","0000000000000001"],["7fc00000","7ff0000000000000"],["00000001","8000000000000000"],["bf000000","3ff8000000000000"]]){
  const source=repaired.replace("0x3fc00000","0x"+s).replace("0xc004000000000000","0x"+d);
  await edit(p,source);await run(p,"transfer "+s+"/"+d,{fp:{ft0:boxed(s),ft1:h(d)},flags:0});
  const mem=await text(p,"fp-memory");
  assert.match(mem,new RegExp("dst_s \\(4 B\\).*"+little(s)));assert.match(mem,new RegExp("dst_d \\(8 B\\).*"+little(d)));
  assert.match(await text(p,"chapter-live-step"),new RegExp(little(s)));assert.match(await text(p,"chapter-live-step"),new RegExp(little(d)));await stop(p);
 }
}
async function rounding(p){
 await go(p,routes[3]);
 await open(p,"double");const doubleSource=await starter(p);
 await run(p,"double halfway",{fp:{ft2:"0x3ff0000000000000",ft3:"0x3ff0000000000001"},gpr:{s0:1,s2:1},flags:1,summary:[/RNE slot ft2/,/RUP slot ft3/]});await stop(p);
 await edit(p,replaceOnce(doubleSource,"fadd.d ft2,ft0,ft1,rne","fadd.d ft2,ft0,ft1,rup"));
 await run(p,"edited double operand",{fp:{ft2:"0x3ff0000000000001",ft3:"0x3ff0000000000001"},flags:1,summary:[/RNE slot ft2 0x3ff0000000000001/]});await stop(p);
 await open(p,"negative");await run(p,"negative",{fp:{ft2:boxed("bf800001"),ft3:boxed("bf800000")},flags:1,summary:[/RDN slot ft2/,/RUP slot ft3/]});await stop(p);
 for(const [key,a,z,one,three,quot] of [["divisionS","3f800000","40400000","3f800000","40400000","3eaaaaab"],["divisionD","3ff0000000000000","4008000000000000","3ff0000000000000","4008000000000000","3fd5555555555555"]]){
  await open(p,key);const src=await starter(p),isS=key==="divisionS",zero=isS?"00000000":"0000000000000000",negZero=isS?"80000000":"8000000000000000",inf=isS?"7f800000":"7ff0000000000000",negInf=isS?"ff800000":"fff0000000000000",nan=isS?"7fc00000":"7ff8000000000000";
  for(const [lhs,rhs,result,flag] of [[one,three,quot,1],[one,zero,inf,8],[one,negZero,negInf,8],[zero,zero,nan,16]]){
   // Existing visible immediates only; no generated hidden reporter.
   const next=src.replace("0x"+a,"0x"+lhs).replace("0x"+z,"0x"+rhs);
   await edit(p,next);await run(p,key+" "+lhs+"/"+rhs,{fp:{ft2:isS?boxed(result):h(result)},flags:flag,summary:[/Quotient slot ft2/]});await stop(p);
  }
 }
 await open(p,"fused");await run(p,"fused S",{fp:{ft3:boxed("00000000"),ft4:boxed("a8800000")},gpr:{s0:1,s1:0},flags:0,summary:[/Separate slot ft3/,/Fused slot ft4/]});await stop(p);
 await open(p,"conversion");const conv=await starter(p);
 await run(p,"conversion +2.5",{gpr:{s1:2,s3:3,s0:1,s2:1},flags:1,summary:[/RNE slot s1 2/,/RMM slot s3 3/]});await stop(p);
 await edit(p,conv.replace("0x4004000000000000","0xc004000000000000"));await run(p,"conversion -2.5",{gpr:{s1:"0xfffffffffffffffe",s3:"0xfffffffffffffffd",s0:1,s2:1},flags:1,summary:[/RNE slot s1 -2/,/RMM slot s3 -3/]});await stop(p);
 await open(p,"compare");await run(p,"compare/class",{gpr:{s0:1,s1:0,s2:0,s3:0,s4:0,s5:16,s6:8,s7:32,s8:512},flags:16,summary:[/Class s6\/s7\/s8: 8\/32\/512/]});await stop(p);
 await open(p,"sticky");await run(p,"sticky",{gpr:{s0:8,s1:9,s2:0},flags:0,summary:[/8 → 9 → 0/]});await stop(p);
}
async function abi(p){
 await go(p,routes[4]);const src=await starter(p);
 for(const [a,b,expected] of [["3ff8000000000000","4000000000000000","4014000000000000"],["4000000000000000","4008000000000000","4022000000000000"],["c000000000000000","3fe0000000000000","bfe0000000000000"],["0000000000000000","4010000000000000","4010000000000000"]]){
  await edit(p,src.replace(/li t0,0x[0-9a-f]+\n    fmv.d.x fa0,t0/,"li t0,0x"+a+"\n    fmv.d.x fa0,t0").replace(/li t0,0x[0-9a-f]+\n    fmv.d.x fa1,t0/,"li t0,0x"+b+"\n    fmv.d.x fa1,t0"));await run(p,"ABI "+a+"/"+b,{fp:{fa0:h(expected),fs0:"0x401c000000000000"},summary:[/sp matches entry · aligned/]});await stop(p);
 }
 // Ordinary linked call entry, normal FSD save and actual return.
 await edit(p,src);await p.locator("#debug").click();
 await p.waitForFunction(()=>!document.querySelector("#fp-result").hidden&&document.querySelector("#state-badge").textContent==="Paused",null,{timeout:60000});
 assert.match(await text(p,"project-boundary-rows"),/mul_add entry/);
 const stepTo=async mnemonic=>{await p.locator("#step").click();await p.waitForFunction(m=>!document.querySelector("#fp-result").hidden&&document.querySelector("[data-live-step=current]").textContent.includes("Before "+m),mnemonic,{timeout:60000});};
 await stepTo("fsd");await stepTo("fmul.d");
 assert.match(await text(p,"fp-memory"),/Current sp\+8.*00 00 00 00 00 00 1c 40/);
 assert.match(await text(p,"chapter-live-step"),/sp differs from entry · aligned/);assert.match(await text(p,"chapter-live-step"),/Stored sp\+8: 00 00 00 00 00 00 1c 40/);
 await pic(p,"abi-current-save");
 await p.locator("#continue").click();
 await p.waitForFunction(()=>!document.querySelector("#fp-result").hidden&&document.querySelector("#project-boundary-rows").textContent.includes("mul_add actual return"),null,{timeout:60000});
 assert.ok((await raw(p,"fa0")).startsWith("0x4014000000000000"));assert.ok((await raw(p,"fs0")).startsWith("0x401c000000000000"));
 assert.match(await text(p,"chapter-live-step"),/sp matches entry · aligned/);
 await pic(p,"abi-actual-return");await stop(p);
 await open(p,"exercise");
 const repaired=replaceOnce(await starter(p),"# TODO: restore saved fs0","fld fs0,8(sp)");
 await edit(p,repaired);await run(p,"ABI repaired visible restore",{fp:{fa0:"0x4014000000000000",fs0:"0x401c000000000000"},summary:[/sp matches entry · aligned/]});await stop(p);
 await open(p,"bridge");
 assert.equal(await p.locator("#project-file-picker option").count(),3);
 await p.locator("#project-file-picker").selectOption("bridge.c");assert.match(await starter(p),/double c_bridge/);
 await p.locator("#project-file-picker").selectOption("caller.s");assert.match(await starter(p),/call c_bridge/);
 await run(p,"separate C/ASM bridge",{fp:{fa0:"0x401c000000000000",fs0:"0x401c000000000000"},summary:[/sp matches entry · aligned/]});
 assert.match(await text(p,"project-commands"),/TinyCC|tcc/i);
 assert.match(await text(p,"project-disassembly"),/asm_mul_add|fadd.d/);
 assert.match(await text(p,"project-linked-records"),/flags|Flags/);
 const abiFlags=await text(p,"fp-abi-build");
 assert.match(abiFlags,/caller\.o e_flags 0x[45] \(double-float ABI\)/);
 assert.match(abiFlags,/bridge\.o e_flags 0x[45] \(double-float ABI\)/);
 assert.match(abiFlags,/Linked ELF e_flags 0x[45] \(double-float ABI\)/);
 console.log("ACTUAL ABI ELF FLAGS",abiFlags);
 const dl=p.waitForEvent("download");await p.locator("#download").click();const download=await dl,path=await download.path(),zip=await readFile(path);assert.equal(zip.subarray(0,2).toString(),"PK");await stop(p);
 await p.locator("#project-import-input").setInputFiles(path);
 await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.toLowerCase().includes("import"),null,{timeout:20000});
 await run(p,"separate C/ASM reimport",{fp:{fa0:"0x401c000000000000",fs0:"0x401c000000000000"}});await stop(p);
}
async function calibrate(p){
 await go(p,routes[5]);const ref=p.locator('[data-chapter-draft="reference"]').filter({visible:true}).first();
 assert.equal(await ref.isEnabled(),false);await run(p,"calibration attempt",{fp:{ft3:"0x0000000000000000"},flags:0});
 assert.equal(await ref.isEnabled(),true);await stop(p);
 const attempt=await starter(p),corrected=replaceOnce(attempt,"fmv.d.x ft3,zero","fmadd.d ft3,ft0,ft1,ft2,rne");
 await edit(p,corrected);await run(p,"calibration own repaired attempt",{fp:{ft3:"0x401c000000000000"},gpr:{t1:0,t2:"0x401c000000000000"},flags:0});await stop(p);
 await p.locator("#restore").click();assert.equal(await starter(p),attempt);await open(p,"reference");
 const src=await starter(p);
 for(const [m,x,z,y,flag] of [["4000000000000000","4008000000000000","3ff0000000000000","401c000000000000",0],["3fe0000000000000","4020000000000000","bff0000000000000","4008000000000000",0],["c000000000000000","4008000000000000","3ff0000000000000","c014000000000000",0],["0000000000000000","4010000000000000","bff0000000000000","bff0000000000000",0],["7ff0000000000000","0000000000000000","3ff0000000000000","7ff8000000000000",16],["7ff8000000000000","4000000000000000","3ff0000000000000","7ff8000000000000",0],["3ff0000000000001","3feffffffffffffe","bff0000000000000","b970000000000000",0]]){
  const next=src.replace(/params: .dword .*/, "params: .dword 0x"+m+",0x"+x+",0x"+z);await edit(p,next);
  await run(p,"calibration "+m+"/"+x+"/"+z,{fp:{ft3:h(y)},gpr:{t1:flag,t2:h(y)},flags:flag});
  const mem=await text(p,"fp-memory");for(const v of [m,x,z])assert.match(mem,new RegExp(little(v)));await stop(p);
 }
 await open(p,"separate");const separate=(await starter(p)).replace(/params: .dword .*/,"params: .dword 0x3ff0000000000001,0x3feffffffffffffe,0xbff0000000000000");await edit(p,separate);
 await run(p,"separate D",{fp:{ft3:"0x0000000000000000"},gpr:{t1:1},flags:1});await stop(p);
}
try{
 let [p,c]=await context();
 await conceptual(p,routes[0]);await conceptual(p,routes[1]);await transfer(p);await rounding(p);await abi(p);await calibrate(p);await c.close();
 for(const [width,height] of [[360,800],[768,1000],[1024,1000],[1440,1000]])for(const theme of ["light","dark"]){
  [p,c]=await context(width,height,theme);
  for(const [i,id] of routes.entries()){
   if(i<2){await conceptual(p,id);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);await pic(p,id+"-"+width+"-"+theme);continue;}
   await go(p,id);
   assert.equal(await p.evaluate(()=>innerWidth),width);await run(p,"viewport "+id+" "+width+" "+theme);
   const g=await measure(p);console.log("GEOMETRY",id,width,theme,JSON.stringify(g));geometry(g,width);await pic(p,id+"-"+width+"-"+theme);await stop(p);
   if(width===360&&id==="fp-arithmetic-rounding"){
    for(const key of ["fused","compare","conversion","sticky"]){await open(p,key);await run(p,"viewport "+key+" "+theme);const v=await measure(p);console.log("VARIANT_GEOMETRY",key,theme,JSON.stringify(v));geometry(v,width);await pic(p,key+"-360-"+theme);await stop(p);}
   }
   if(width===360&&id==="hard-float-call"){await open(p,"bridge");await run(p,"viewport bridge "+theme);const v=await measure(p);console.log("VARIANT_GEOMETRY","bridge",theme,JSON.stringify(v));geometry(v,width);await pic(p,"bridge-360-"+theme);await stop(p);}
   if(width===360&&id==="numerical-calibration"){await open(p,"reference");await run(p,"viewport calibration reference "+theme);const v=await measure(p);console.log("VARIANT_GEOMETRY","calibration",theme,JSON.stringify(v));geometry(v,width);await pic(p,"calibration-reference-360-"+theme);await stop(p);}

  }
  await c.close();
 }
 [p,c]=await context(360,800,"dark");await p.goto(base+"/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();
 await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await c.setOffline(true);
 for(const [i,id] of routes.entries()){if(i<2)await conceptual(p,id);else{await go(p,id);await run(p,"OFFLINE "+id);await stop(p);}}
 await c.close();assert.deepEqual(errors,[]);
}finally{await b.close()}
