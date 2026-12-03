// Copyright © 2026 Christopher Snow
// Local 11.9 ordinary allocated ASCII/raw byte output only; no invalid length run.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4690",out=process.env.ARTIFACTS;
const read=name=>readFile(new URL("../content/chapter-11/"+name,import.meta.url),"utf8");
const authored=JSON.parse(await read("ascii-uppercase.json")),starter=await read("ascii-uppercase.s"),reference=await read("ascii-uppercase-reference.s"),wrong=await read("ascii-uppercase-wrong.s");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]'),draft=(p,k)=>p.locator('[data-chapter-draft="'+k+'"]').filter({visible:true}).first();
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);assert.equal(await id(p,"ascii-output-detail").isHidden(),true);};
const fmt=bytes=>bytes.length?bytes.map(b=>b.toString(16).padStart(2,"0")).join(" "):"(empty)";
const input=(s,value)=>s.replace('.ascii "aZ09!\\n"',value);
async function open(w=1440,h=1000,theme="light",route=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/ascii-uppercase/");return [p,c];
}
const wait=(p,state)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,state,{timeout:60000});
async function run(p,bytes,tag,geometry=false,terminal=null){
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(({hex,count})=>document.querySelector("#ascii-output-bytes").textContent===hex&&document.querySelector("#ascii-output-count").textContent===String(count),{hex:fmt(bytes),count:bytes.length},{timeout:60000});
 assert.equal(await id(p,"ascii-output-length").textContent(),String(bytes.length));
 assert.match(await live(p,"last").textContent(),/Output memory \(hex\)/);
 assert.equal(await live(p,"destination").textContent(),"Actual s0 "+bytes.length+" · a0 "+bytes.length);
 assert.equal(await id(p,"ascii-output-detail").isVisible(),true);
 if(terminal!==null)assert.equal(await id(p,"ascii-terminal-text").textContent(),terminal);
 else if(bytes.some(b=>b===0||b===255))assert.match(await id(p,"ascii-terminal-note").textContent(),/Raw terminal stream unverified/);
 const g=await p.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}};const q=s=>document.querySelector(s);
  const rows=["last","destination"].flatMap(k=>{const r=document.createRange();r.selectNodeContents(q('[data-live-step="'+k+'"]'));return [...r.getClientRects()].map(v=>({top:v.top,bottom:v.bottom,left:v.left,right:v.right}));});
  return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:rect(q("#run")),rows};
 });
 assert.equal(g.overflow,0);
 if(geometry)for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 console.log("ASCII_ACTUAL",tag,fmt(bytes),bytes.length,JSON.stringify(await id(p,"ascii-terminal-text").textContent()),await id(p,"ascii-terminal-note").textContent(),JSON.stringify(g));
 if(out&&geometry)await p.screenshot({path:out+"/"+tag+".png"});
}
async function stop(p){await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"ascii-output-detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true);}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");assert.equal(await id(p,"ascii-output-detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true);}
async function initial(p,tag){
 assert.equal(await id(p,"source").inputValue(),starter);
 const copy=p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true});assert.equal(await copy.count(),1);assert.equal(await copy.isVisible(),true);
 assert.equal(await draft(p,"reference").isDisabled(),true);await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 const g=await p.evaluate(()=>({scrollY,w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:document.querySelector("#run").getBoundingClientRect().toJSON(),source:document.querySelector("#source-editor").getBoundingClientRect().toJSON()}));
 assert.equal(g.scrollY,0);assert.equal(g.overflow,0);assert.ok(g.run.bottom<=g.h,JSON.stringify(g));assert.ok(g.source.top<g.run.top);
 console.log("ASCII_INITIAL",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/initial-"+tag+".png"});
}
try{
 for(const [w,h] of [[360,800],[768,900],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme);const tag=w+"-"+theme;await initial(p,tag);
  await run(p,[0,0,0,0,0,0],"todo-"+tag,true);assert.equal(await draft(p,"reference").isDisabled(),false);await stop(p);
  if(w===360){await edit(p,reference);await run(p,[65,90,48,57,33,10],"repaired-"+tag,true,"AZ09!\n");await finish(p);}
  await c.close();
 }
 const [p,c]=await open(1440,1000,"light");await run(p,Array(6).fill(0),"own-attempt");await stop(p);
 await edit(p,reference);await run(p,[65,90,48,57,33,10],"own-edit",false,"AZ09!\n");await finish(p);
 await draft(p,"wrong").click();assert.equal(await id(p,"source").inputValue(),wrong);
 await edit(p,input(wrong,'.ascii "z{a@"'));await run(p,[90,91,65,64],"wrong-bound",false,"Z[A@");await finish(p);
 const fixed=input(wrong,'.ascii "z{a@"').replace("li t6,123","li t6,122");await edit(p,fixed);await run(p,[90,123,65,64],"fixed-bound",false,"Z{A@");await finish(p);
 await draft(p,"reference").click();assert.equal(await id(p,"source").inputValue(),reference);
 for(const [text,bytes,terminal] of [['.ascii ""',[],""],['.ascii "abc"',[65,66,67],"ABC"],['.ascii "XYZ"',[88,89,90],"XYZ"],['.ascii "z{a@"',[90,123,65,64],"Z{A@"],['.byte 0,255',[0,255],null],['.ascii "'+"a".repeat(32)+'"',Array(32).fill(65),"A".repeat(32)]]){
  await edit(p,input(reference,text));await run(p,bytes,"fresh-"+bytes.length+"-"+fmt(bytes).slice(0,8),false,terminal);
  if(terminal===null)await stop(p);else await finish(p);
 }
 const edited=input(reference,'.ascii "abc"');await edit(p,edited);await run(p,[65,66,67],"export-source",false,"ABC");await finish(p);
 if(!await id(p,"download").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 const pending=p.waitForEvent("download");await id(p,"download").click();const download=await pending;
 assert.equal(await readFile(await download.path(),"utf8"),edited);
 await draft(p,"explore").click();assert.equal(await id(p,"source").inputValue(),reference);await draft(p,"blank").click();assert.equal(await id(p,"source").inputValue(),"");
 await draft(p,"wrong").click();assert.equal(await id(p,"source").inputValue(),fixed);await c.close();
 const [m,mc]=await open(360,800,"dark");await edit(m,input(reference,'.ascii "'+"z".repeat(32)+'"'));await run(m,Array(32).fill(90),"mobile-32",true,"Z".repeat(32));await finish(m);await mc.close();
 const [o,oc]=await open(360,800,"dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 if(process.env.OWN_SERVER_PID){process.kill(Number(process.env.OWN_SERVER_PID),"SIGTERM");await new Promise(r=>setTimeout(r,250));console.log("OFFLINE_SERVER_STOPPED");}
 await o.goto(base+"/lessons/ascii-uppercase/");await edit(o,input(reference,'.ascii "abc"'));await run(o,[65,66,67],"offline-repaired",true,"ABC");await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("ASCII_REFERENCE_POSITIVE_PASS");
}finally{await browser.close();}
