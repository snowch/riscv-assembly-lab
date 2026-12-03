// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "../browser/editor-helpers.js";
import {setTheme} from "../browser/theme-control.js";
const read=id=>readFile(new URL("../../content/chapter-5/"+id+".s",import.meta.url),"utf8");
const leaf=await read("leaf-call"),stack=await read("stack-frame"),fault=await read("nested-call-repair"),reference=await read("nested-call-repair-reference"),sentinel=await read("argument-return-convention-sentinel");
const route=id=>"/lessons/"+id+"/";
const summary=p=>p.locator("#chapter-live-step");
const hex=x=>"0x"+BigInt(x).toString(16).padStart(16,"0");
const bytes=x=>Array.from({length:8},(_,i)=>(Number(BigInt(x)>>BigInt(i*8)&255n)).toString(16).padStart(2,"0")).join(" ");
const PC=async p=>BigInt((await p.locator("#callstack-pc").innerText()).match(/0x[\da-f]+/)[0]);
const reg=async(p,name)=>BigInt((await p.locator("#callstack-registers").innerText()).match(new RegExp(name+" = (0x[0-9a-f]+)"))[1]);
const val=(p,name)=>p.locator('[data-call-register="'+name+'"]');
const sourceFor=(s,a,b)=>s.replace("addi a0, x0, 7","addi a0, x0, "+a).replace("addi a1, x0, 5","addi a1, x0, "+b);
async function pause(p){await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(p){
 await expect(p.locator("#step")).toBeHidden();
 await p.locator("#debug").click();await pause(p);
 await expect(summary(p)).toBeVisible();await expect(p.locator("#debug")).toBeHidden();
}
async function step(p,expected){
 const prior=await p.locator("#callstack-pc").textContent();
 await p.locator("#step").click();await pause(p);await expect(p.locator("#callstack-pc")).not.toHaveText(prior);
 if(expected)await expect(summary(p)).toContainText(expected);
}
async function geometry(p){
 return p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),editor=r("#source-editor"),header=r(".editor-panel .panel-heading"),toolbar=r(".build-toolbar"),result=r("#chapter-live-step"),primary=r(".build-toolbar .primary"),dest=r('[data-live-step="destination"]');
  const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const line=n.getBoundingClientRect();return n.textContent.trim()&&line.top>=0&&line.bottom<=innerHeight&&line.bottom<=editor.bottom;}).length;
  return {header:header.height,editorHeight:editor.height,editorTop:editor.top,lines,gap:toolbar.top-editor.bottom,feedback:result.top-toolbar.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryTop:primary.top,primaryBottom:primary.bottom,destTop:dest.top,destBottom:dest.bottom,visible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),view:innerHeight,scrollY,primaryCount:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,folds:document.querySelectorAll(".source-fold-placeholder").length};
 });
}
async function visible(p){
 const g=await geometry(p);expect(Math.abs(g.gap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedback)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);expect(g.primaryCount).toBe(1);expect(g.visible).toBeGreaterThanOrEqual(60);expect(g.primaryTop).toBeGreaterThanOrEqual(0);expect(g.primaryBottom).toBeLessThanOrEqual(g.view);expect(g.destTop).toBeGreaterThanOrEqual(0);expect(g.destBottom).toBeLessThanOrEqual(g.view);return g;
}
async function byteRow(p,id){return (await p.locator("#"+id+" > div code:last-child").allTextContents()).join(" ");}
async function expand(p,id){const d=p.locator("#"+id);if(!await d.evaluate(x=>x.open))await d.locator("summary").click();}
async function leafTrace(p,sum,label){
 await start(p);const C=await PC(p),S=await reg(p,"sp"),R=C+4n;
 if(label)await p.screenshot({path:".artifacts/callstack-"+label+"-before.png"});
 await step(p,"Last actual step: JAL call");expect(await reg(p,"ra")).toBe(R);expect(await reg(p,"sp")).toBe(S);const g=await visible(p);
 if(label)await p.screenshot({path:".artifacts/callstack-"+label+"-call.png"});
 await step(p,"Actual a0 = "+sum);await step(p,"Last actual step: JALR return");expect(await PC(p)).toBe(R);expect(await reg(p,"sp")).toBe(S);
 await step(p,"Actual t2 = "+sum);await expect(val(p,"t2")).toHaveText(String(sum));expect(await reg(p,"sp")).toBe(S);await visible(p);
 if(label)await p.screenshot({path:".artifacts/callstack-"+label+"-result.png"});return {C:String(C),R:String(R),S:String(S),geometry:g};
}
async function nestedTrace(p,sum,label){
 await start(p);const C=await PC(p),S=await reg(p,"sp"),R=C+4n;expect(S%16n).toBe(0n);
 await step(p,"Last actual step: JAL call");expect(await reg(p,"ra")).toBe(R);
 await step(p,"Reserve 16 bytes");expect(await reg(p,"sp")).toBe(S-16n);await expect(p.locator("#callstack-frame")).toContainText("Observed 16-byte reservation");
 await step(p,"Actual stored bytes: "+bytes(R));await expect(p.locator("#callstack-slot-address")).toHaveText("Actual address "+hex(S-8n));expect(await byteRow(p,"callstack-slot-bytes")).toBe(bytes(R));
 const g=await visible(p);if(label){
   await p.screenshot({path:".artifacts/callstack-"+label+"-save.png"});
   const pc=await PC(p);await expand(p,"callstack-slot-details");await expect(p.locator("#callstack-frame-padding")).toBeVisible();
   await p.locator("#callstack-slot-bytes").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/callstack-"+label+"-frame.png"});expect(await PC(p)).toBe(pc);
 }
 await step(p,"Last actual step: JAL call");const I=await reg(p,"ra");expect(I).not.toBe(R);expect(await byteRow(p,"callstack-slot-bytes")).toBe(bytes(R));
 if(label)await p.screenshot({path:".artifacts/callstack-"+label+"-inner.png"});
 await step(p,"Actual a0 = "+(sum/2));await step(p,"Last actual step: JALR return");expect(await PC(p)).toBe(I);
 await step(p,"Actual a0 = "+sum);await step(p,"Actual ra = "+hex(R));expect(await reg(p,"ra")).toBe(R);
 await step(p,"Release 16 bytes");expect(await reg(p,"sp")).toBe(S);await expect(p.locator("#callstack-frame")).toContainText("no active frame inferred");await expect(p.locator("#callstack-frame-padding")).toBeHidden();
 await expect(p.locator("#callstack-slot-address")).toHaveText("Actual address "+hex(S+8n));
 await expect(p.locator("#callstack-history-label")).toContainText(hex(S-8n));expect(await byteRow(p,"callstack-history-bytes")).toBe(bytes(R));
 const afterRelease=await PC(p);await expand(p,"callstack-history");expect(await PC(p)).toBe(afterRelease);expect(await reg(p,"sp")).toBe(S);
 if(label){await p.locator("#callstack-history").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/callstack-"+label+"-history.png"});}
 await step(p,"Last actual step: JALR return");expect(await PC(p)).toBe(R);
 await step(p,"Actual t2 = "+sum);await expect(val(p,"t2")).toHaveText(String(sum));expect(await reg(p,"sp")).toBe(S);if(label)await visible(p);
 if(label)await p.screenshot({path:".artifacts/callstack-"+label+"-result.png"});return {C:String(C),R:String(R),I:String(I),S:String(S),geometry:g};
}
for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"])for(const id of ["leaf-call","stack-frame"]){
 test("callstack "+id+" "+width+" "+theme,async({page},info)=>{
  test.skip(info.project.name!=="desktop","Explicit viewport/theme matrix");test.setTimeout(120000);
  await page.setViewportSize({width,height});await page.goto(route(id));await setTheme(page,theme);await page.evaluate(()=>scrollTo(0,0));
  const g=await geometry(page);expect(g.lines).toBeGreaterThanOrEqual(width===360?1:3);expect(g.header).toBeLessThanOrEqual(56);expect(g.editorHeight).toBeLessThanOrEqual(361);expect(g.overflow).toBe(0);expect(g.folds).toBe(0);expect(g.gap).toBe(0);
  const label=id+"-"+width+"-"+theme;await page.screenshot({path:".artifacts/callstack-"+label+"-initial.png"});
  const [a,b]=id==="leaf-call"?(width===360?[3,8]:width===768?[-4,2]:[7,5]):(width===360?[3,8]:width===768?[-4,2]:width===1024?[7,5]:[0,9]);
  const original=id==="leaf-call"?leaf:stack;
  let src=sourceFor(original,a,b);
  // Preserve the worked 7,5 case while making a real visible caller-site edit.
  if(src===original)src=src.replace("    jal ra, ","    nop\n    jal ra, ");
  expect(src).not.toBe(original);await fillSource(page,src);
  await page.screenshot({path:".artifacts/callstack-"+label+"-edited.png"});
  const actual=id==="leaf-call"?await leafTrace(page,a+b,label):await nestedTrace(page,2*(a+b),label);
  console.log("CALLSTACK_VIEW",JSON.stringify({id,width,height,theme,initial:g,actual}));
 });
}
test("callstack sentinel actual leaf and independent draft",async({page},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await page.setViewportSize({width:360,height:800});await page.goto(route("argument-return-convention"));if(info.project.name==="phone")await setTheme(page,"dark");
 await page.evaluate(()=>scrollTo(0,0));const initial=await geometry(page);expect(initial.lines).toBeGreaterThanOrEqual(1);expect(initial.overflow).toBe(0);
 const edited=sourceFor(leaf,3,8);await fillSource(page,edited);
 await page.locator('#chapter-sentinel button[data-chapter-draft="sentinel"]').click();
 const code=sourceFor(sentinel,-4,2);await fillSource(page,code);await leafTrace(page,-2);await step(page,"Actual t3 = 99");await expect(val(page,"s0")).toHaveText("99");
 await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 const download=page.waitForEvent("download");await page.locator("#download").click();expect(await readFile(await (await download).path(),"utf8")).toBe(code);
 await page.locator("#restore").click();await expect(page.locator("#source")).toHaveValue(sentinel);
 await page.locator("#restore").click();await expect(page.locator("#source")).toHaveValue(code);
 await page.locator('[data-chapter-draft="explore"]').first().click();await expect(page.locator("#source")).toHaveValue(edited);
 console.log("CALLSTACK_SENTINEL",info.project.name,code.length);
});
test("callstack missing save bounded and repaired distinct real callers",async({page},info)=>{
 test.setTimeout(180000);if(info.project.name==="phone")await page.setViewportSize({width:360,height:800});await page.goto(route("nested-call-repair"));if(info.project.name==="phone")await setTheme(page,"dark");await expect(page.locator("#source")).toHaveValue(fault);
 await page.evaluate(()=>scrollTo(0,0));const initial=await geometry(page);expect(initial.lines).toBeGreaterThanOrEqual(1);expect(initial.overflow).toBe(0);
 await start(page);const before=await PC(page),expectedReturn=await reg(page,"ra");
 // Step the real missing save, then the inner call/return. No invented saved slot.
 await step(page);expect(await PC(page)).toBe(before+4n);await expect(page.locator("#callstack-history")).toBeHidden();
 await step(page,"Last actual step: JAL call");await step(page,"Actual a0 = 12");await step(page,"Last actual step: JALR return");
 await step(page,"Actual a0 = 24");await step(page,"Actual ra = ");await step(page,"Release 16 bytes");
 // Attempt the real return once, then bound the investigation without
 // assuming a precise failure PC or trap. The actual caller must not be reached.
 const returnPC=await PC(page);await page.locator("#step").click();
 await expect.poll(()=>page.evaluate(prior=>{
  // Sample status and current PC atomically: the real observer clears while
  // the worker runs, so two separate reads could race with terminal error.
  const badge=document.querySelector("#state-badge").textContent;
  const pc=document.querySelector("#callstack-pc").textContent.match(/0x[0-9a-f]+/);
  if(["Error","Finished","No snapshot","Stopped"].includes(badge))return true;
  return badge==="Paused"&&!document.querySelector("#chapter-live-step").hidden&&pc!==null&&BigInt(pc[0])!==BigInt(prior);
 },String(returnPC)),{timeout:45000}).toBe(true);
 const outcome=await page.locator("#state-badge").textContent();
 if(outcome==="Paused"){expect(await PC(page)).not.toBe(expectedReturn);await page.locator("#stop").click();}
 await expect(summary(page)).toBeHidden();
 if(outcome==="Error"){await expect(page.locator("#workspace-tools-dock")).toBeVisible();await page.screenshot({path:".artifacts/callstack-"+info.project.name+"-missing-save-error.png"});}
 console.log("CALLSTACK_MISSING_SAVE",info.project.name,outcome,"expected caller",String(expectedReturn));
 const returns=new Set();let lastRepaired;
 for(const [index,a,b,wanted] of [[0,0,9,18],[1,-4,2,-4],[2,13,13,52]]){
  const repaired=sourceFor(fault.replace("    nop\n","    sd ra, 8(sp)\n"),a,b)
    .replace("_start:\n","_start:\n    li s0, 99\n"+"    nop\n".repeat(index))
    .replace("    addi t2, a0, 0\n","    addi t2, a0, 0\n    mv t3, s0\n");
  lastRepaired=repaired;await fillSource(page,repaired);
  if(await page.locator("#workspace-tools-dock").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
  const actual=await nestedTrace(page,wanted);
  returns.add(actual.R);await step(page,"Actual t3 = 99");await expect(val(page,"s0")).toHaveText("99");
  if(index===2)await page.screenshot({path:".artifacts/callstack-"+info.project.name+"-repaired.png"});
  await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 }
 expect(returns.size).toBe(3);
 const download=page.waitForEvent("download");await page.locator("#download").click();expect(await readFile(await (await download).path(),"utf8")).toBe(lastRepaired);
 await page.locator('#chapter-reference button[data-chapter-draft="reference"]').click();await expect(page.locator("#source")).toHaveValue(reference);
 await nestedTrace(page,24);await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 await page.locator('[data-chapter-draft="explore"]').first().click();await expect(page.locator("#source")).toHaveValue(lastRepaired);
 console.log("CALLSTACK_REPAIRED",info.project.name,[...returns]);
});
test("callstack edited save clears stale, real error/recovery and saved offline",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","One saved release suffices");test.setTimeout(180000);
 await page.goto("/");await page.locator("#app-status-open").click();await page.locator("#download-update").click();await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
 await context.setOffline(true);try{
  await page.goto(route("stack-frame"));const code=sourceFor(stack,0,9);await fillSource(page,code);await nestedTrace(page,18);
  await fillSource(page,code.replace("sd ra, 8(sp)","not_an_instruction ra,8(sp)"));
  await expect(summary(page)).toBeHidden();await expect(page.locator("#callstack-history")).toBeHidden();
  await page.locator("#debug").click();await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});await expect(summary(page)).toBeHidden();
  await fillSource(page,code);if(await page.locator("#workspace-tools-dock").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
  await nestedTrace(page,18);const download=page.waitForEvent("download");await page.locator("#download").click();expect(await readFile(await (await download).path(),"utf8")).toBe(code);
  await page.screenshot({path:".artifacts/callstack-offline.png"});console.log("CALLSTACK_OFFLINE",code.length);
 }finally{await context.setOffline(false);}
});

// Independent direct normal result action for every successful #45 activity;
// actual result checkpoint and worker entry SP, never a step-derived prediction.
const argumentLeaf=await read("argument-return-convention");
async function directResult(p,wanted,sentinelExpected=null){
 const run=p.locator("#run"),debug=p.locator("#debug");
 await expect(run).toBeVisible();await expect(run).toHaveText("Run to result");
 await expect(run).toHaveClass(/\bprimary\b/);await expect(debug).toBeVisible();
 await expect(p.locator(".build-toolbar .primary:visible")).toHaveCount(1);
 await run.scrollIntoViewIfNeeded();await run.press("Enter");await pause(p);
 await expect(p.locator("#callstack-status")).toContainText("Paused at inspect_result");
 await expect(val(p,"t2")).toHaveText(String(wanted));
 if(sentinelExpected!==null)await expect(val(p,"t3")).toHaveText(String(sentinelExpected));
 const label=(await p.locator("#chapter-breakpoint-status").textContent()).match(/Linked inspect_result at (0x[0-9a-f]+)/);
 expect(label).not.toBeNull();expect(await PC(p)).toBe(BigInt(label[1]));
 const entry=(await p.locator("#callstack-initial").textContent()).match(/Actual entry sp = (0x[0-9a-f]+) · current sp = (0x[0-9a-f]+) · same/);
 expect(entry).not.toBeNull();expect(BigInt(entry[1])).toBe(BigInt(entry[2]));expect(await reg(p,"sp")).toBe(BigInt(entry[1]));
 const result=p.locator('[data-live-step="destination"]');
 await expect(result).toContainText("Actual t2 = "+wanted);
 if(sentinelExpected!==null)await expect(result).toContainText("t3 = "+sentinelExpected);
 await expect(result).toContainText("sp matches actual entry");await expect(result).toBeInViewport({ratio:1});
 return {geometry:await visible(p),pc:label[1],entrySp:entry[1],currentSp:entry[2],result:await result.textContent()};
}
const repairedWithSentinel=src=>src.replace("_start:\n","_start:\n    li s0, 99\n").replace("    addi t2, a0, 0\n","    addi t2, a0, 0\n    mv t3, s0\n");
for(const [id,variant,original] of [
 ["leaf-call","leaf",leaf],["argument-return-convention","argument",argumentLeaf],
 ["argument-return-convention","sentinel",sentinel],["stack-frame","stack",stack],
 ["nested-call-repair","same-repair",fault],["nested-call-repair","reference",reference]
])test("direct normal result "+variant+" all viewport themes",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit viewport sizes");
 test.setTimeout(240000);
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height});await p.goto(route(id));await setTheme(p,theme);
  await expect(p.locator("#workspace-tools-toggle")).toBeVisible();
  if(variant==="sentinel")await p.locator('[data-chapter-draft="sentinel"]').click();
  if(variant==="reference"){
   // Actual bounded first pause, stop before executing the missing-save path.
   await p.locator("#debug").click();await pause(p);await p.locator("#stop").click();await expect(p.locator("#state-badge")).toHaveText("Stopped");
   await p.locator('[data-chapter-draft="reference"]').click();
  }
  await expect(p.locator("#source")).toHaveValue(original);
  const [a,b]=width===360?[-4,2]:width===768?[0,9]:width===1024?[13,13]:[3,8];
  let edited=sourceFor(original,a,b);
  if(variant==="same-repair")edited=repairedWithSentinel(edited.replace("    nop\n","    sd ra, 8(sp)\n"));
  if(variant==="reference")edited=repairedWithSentinel(edited);
  expect(edited).not.toBe(original);await fillSource(p,edited);
  const wanted=id==="stack-frame"||id==="nested-call-repair"?2*(a+b):a+b;
  const actual=await directResult(p,wanted,["sentinel","same-repair","reference"].includes(variant)?99:null);
  console.log("CALLSTACK_DIRECT",JSON.stringify({id,variant,width,height,theme,...actual}));
  await p.screenshot({path:`.artifacts/callstack-direct-${variant}-${width}-${theme}.png`});
  await p.locator("#continue").click();await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:45000});await expect(summary(p)).toBeHidden();
  await fillSource(p,original);await expect(p.locator("#source")).toHaveValue(original);
 }
});

test("normal call result missing or duplicate label clears current observations and recovers",async({page:p})=>{
 test.setTimeout(120000);await p.goto(route("leaf-call"));await expect(p.locator("#workspace-tools-toggle")).toBeVisible();
 const edited=sourceFor(leaf,3,8);
 await fillSource(p,edited);await directResult(p,11);
 await fillSource(p,edited.replace("inspect_result:","other_result:"));await expect(summary(p)).toBeHidden();
 await expect(p.locator("#run")).toBeEnabled({timeout:45000});await p.locator("#run").click();
 await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:45000});await expect(summary(p)).toBeHidden();
 await expect(p.locator("#callstack-detail")).toBeHidden();await expect(p.locator("#diagnostic-lines")).toContainText("No unique linked inspect_result");
 await fillSource(p,edited.replace("inspect_result:","inspect_result:\ninspect_result:"));await p.locator("#run").click();
 await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:45000});await expect(summary(p)).toBeHidden();
 await fillSource(p,edited);if(await p.locator("#workspace-tools-toggle").getAttribute("aria-expanded")==="true")await p.locator("#workspace-tools-toggle").click();
 await directResult(p,11);await p.locator("#stop").click();await expect(p.locator("#state-badge")).toHaveText("Stopped");await expect(summary(p)).toBeHidden();
 await directResult(p,11);await p.locator("#continue").click();await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
});
