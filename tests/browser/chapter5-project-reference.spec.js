// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {packagedRelease} from "./packaged-release.js";
import {readSourceZip} from "../../site/course/zip.js";
const route="/lessons/c-assembly-interoperability/";
const file=(folder,name)=>readFile(new URL("../../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8");
const A=Object.fromEntries(await Promise.all(["start.s","calculate.c","add.s"].map(async n=>[n,await file("interop-c-calls-asm",n)])));
const B=Object.fromEntries(await Promise.all(["start.s","add.c"].map(async n=>[n,await file("interop-asm-calls-c",n)])));
const selected=(p,key)=>p.locator("#chapter-"+key+' [data-chapter-draft="'+key+'"]');
const picker=p=>p.locator("#project-file-picker");
const source=p=>p.locator("#source");
const badge=p=>p.locator("#state-badge");
const dest=p=>p.locator("[data-live-step=destination]");
async function open(p,key,base=""){await p.goto(base+route);await expect(picker(p)).toBeVisible();if(key)await selected(p,key).click();}
async function choose(p,name,expected){await picker(p).selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);if(expected!==undefined)await expect(source(p)).toHaveValue(expected);}
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function run(p,value){
 const button=p.locator("#run");await expect(button).toHaveText("Run to result");await expect(p.locator("#debug")).toBeVisible();
 await button.scrollIntoViewIfNeeded();await button.press("Enter");await pause(p);
 await expect(dest(p)).toContainText("Actual s1 = "+value);await expect(dest(p)).toContainText("sp matches actual entry");await expect(dest(p)).toBeInViewport({ratio:1});
 const g=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),editor=r("#source-editor"),bar=r(".build-toolbar"),live=r("#chapter-live-step"),out=r("[data-live-step=destination]");
  return {gap:bar.top-editor.bottom,feedback:live.top-bar.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryCount:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,visible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),destTop:out.top,destBottom:out.bottom,height:innerHeight,header:r(".editor-panel .panel-heading").height};
 });
 expect(g.gap).toBe(0);expect(g.feedback).toBe(0);expect(g.overflow).toBe(0);expect(g.primaryCount).toBe(1);expect(g.visible).toBeGreaterThanOrEqual(60);expect(g.destTop).toBeGreaterThanOrEqual(0);expect(g.destBottom).toBeLessThanOrEqual(g.height);
 return {geometry:g,result:await dest(p).textContent(),pc:await p.locator("[data-live-step=current]").textContent()};
}
async function finish(p){await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(p.locator("#chapter-live-step")).toBeHidden();}
async function details(p,id){const d=p.locator("#"+id);if(!await d.evaluate(x=>x.open))await d.locator("summary").click();}
test("local visible project smoke: editable named files, real linked result",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","single smoke");
 await open(p,null);await expect(picker(p).locator("option")).toHaveCount(3);await choose(p,"calculate.c",A["calculate.c"]);await choose(p,"add.s",A["add.s"]);await run(p,24);
 await details(p,"project-artifacts");await expect(p.locator("#project-objects")).toContainText("calculate.o");await expect(p.locator("#project-commands")).toContainText("start.o calculate.o add.o");await expect(p.locator("#project-disassembly")).toContainText("asm_add");await expect(p.locator("#project-linker-script")).toContainText("ENTRY(_start)");
 await choose(p,"start.s",A["start.s"]);await expect(dest(p)).toContainText("Actual s1 = 24");
 await finish(p);
});
const editInputs=(src,a,b)=>src.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
test("both actual linked call directions: observed entries and actual returns",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one manual sequence");test.setTimeout(120000);
 for(const [key,expected] of [[null,[["c_calculate entry","a0 = 7","a1 = 5"],["asm_add entry","a0 = 7","a1 = 5"],["asm_add actual return","a0 = 12"],["c_calculate actual return","a0 = 24"]]],["project-b",[["c_add entry","a0 = 7","a1 = 5"],["c_add actual return","a0 = 12"]]]]){
  await open(p,key);await p.locator("#debug").click();await pause(p);
  for(let i=0;i<expected.length;i++){
   await details(p,"project-boundaries");
   const row=p.locator("#project-boundary-rows li").last();
   for(const text of expected[i])await expect(row).toContainText(text);
   if(i>0&&expected[i][0].includes("return"))await expect(row).toContainText("matches entry SP");
   const value=await row.textContent();console.log("PROJECT_BOUNDARY",JSON.stringify({key,i,value}));
   await row.scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/project-boundary-"+(key??"a")+"-"+i+".png"});
   const old=await p.locator("[data-live-step=current]").textContent();await p.locator("#continue").click();await pause(p);await expect(p.locator("[data-live-step=current]")).not.toHaveText(old);
  }
  await expect(dest(p)).toContainText("Actual s1 = 24");await finish(p);
 }
});
test("real project repair/link-error/stale/stop recovery, per-file draft undo and exact ZIP import/export",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one project lifecycle");test.setTimeout(180000);
 for(const [key,files,active,wrong] of [["repair-a",A,"add.s",await file("interop-c-calls-asm","add-exercise.s")],["repair-b",B,"add.c",await file("interop-asm-calls-c","add-exercise.c")]]){
  await open(p,key);await choose(p,active,wrong);await run(p,4);await finish(p);
  await fillSource(p,files[active]);await choose(p,"start.s",files["start.s"]);await choose(p,active,files[active]);
  await run(p,24);await fillSource(p,wrong);await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(badge(p)).toHaveText("Stopped");
  await fillSource(p,files[active]);await run(p,24);await finish(p);
 }
 await open(p,"project-b");await choose(p,"add.c",B["add.c"]);
 const edited=B["add.c"]+"\n/* independent file edit */\n";await fillSource(p,edited);
 await choose(p,"start.s",B["start.s"]);await choose(p,"add.c",edited);
 // The same editor instance retains file-specific undo history across selection.
 await p.locator(".source-code-editor .cm-content").press("Control+z");await expect(source(p)).toHaveValue(B["add.c"]);
 await fillSource(p,edited);await p.locator("#restore").click();await expect(source(p)).toHaveValue(B["add.c"]);await p.locator("#restore").click();await expect(source(p)).toHaveValue(edited);
 await choose(p,"start.s",B["start.s"]);const entry=editInputs(B["start.s"],3,8);await fillSource(p,entry);
 const download=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await download).path();
 const actual=await readSourceZip(new Blob([await readFile(archive)]));expect({...actual}).toEqual({"start.s":entry,"add.c":edited});
 await fillSource(p,B["start.s"].replace("call c_add","call c_missing"));
 await p.locator("#run").click();await expect(badge(p)).toHaveText("Error",{timeout:45000});await expect(p.locator("#diagnostic-lines")).toContainText("c_missing");await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(p.locator("#project-artifacts")).toBeHidden();
 await choose(p,"add.c",edited);await fillSource(p,B["add.c"].replace("a+b","a-b"));
 await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("All project files imported");
 await expect(source(p)).toHaveValue(edited);await choose(p,"start.s",entry);
 await run(p,22);await p.locator("#stop").click();await expect(badge(p)).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
 await p.reload();await selected(p,"project-b").click();await choose(p,"start.s",entry);await choose(p,"add.c",edited);
 await p.locator("#run").click();await expect(p.locator("#stop")).toBeEnabled();await p.locator("#stop").click();await expect(badge(p)).toHaveText("Stopped");await expect(p.locator("#chapter-live-step")).toBeHidden();
 await run(p,22);await finish(p);
 await open(p,null);await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("exact names");await choose(p,"start.s",A["start.s"]);await expect(picker(p).locator("option")).toHaveCount(3);
 console.log("PROJECT_ARCHIVE",JSON.stringify({files:Object.keys(actual),bytes:Object.values(actual).map(x=>Buffer.byteLength(x)),result:22}));
});
test("saved immutable release offline project file drafts and real execution",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","one exact offline release");test.setTimeout(180000);
 const pack=await packagedRelease(context),base=pack.base;
 try{await open(p,"project-b",base);await choose(p,"start.s",B["start.s"]);const entry=editInputs(B["start.s"],-4,2);await fillSource(p,entry);
 await choose(p,"add.c",B["add.c"]);const edit=B["add.c"]+"\n/* offline draft */\n";await fillSource(p,edit);
 await p.goto(base+"/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();await expect(p.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
 await context.setOffline(true);
  await open(p,"project-b",base);await choose(p,"start.s",entry);await choose(p,"add.c",edit);const result=await run(p,-4);
  console.log("PROJECT_OFFLINE",JSON.stringify(result));await p.screenshot({path:".artifacts/project-offline.png"});await finish(p);
 }finally{await pack.close();}
});

test("360px visible C repair target, direct keyboard and real result",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit phone sizes and themes");test.setTimeout(180000);
 const faulty=await file("interop-asm-calls-c","add-exercise.c");
 async function visibleReturn(text){
  const line=p.locator(".cm-line").filter({hasText:text});
  await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
  const g=await line.evaluate(el=>{
   const s=el.closest(".cm-scroller"),r=s.getBoundingClientRect();
   const range=document.createRange();range.selectNodeContents(el);const t=range.getBoundingClientRect();
   return {text:el.textContent,scrollLeft:s.scrollLeft,left:t.left,right:t.right,top:t.top,bottom:t.bottom,editorLeft:r.left,editorRight:r.right,editorTop:r.top,editorBottom:r.bottom,width:innerWidth};
  });
  expect(g.scrollLeft).toBe(0);expect(g.left).toBeGreaterThanOrEqual(g.editorLeft);expect(g.right).toBeLessThanOrEqual(Math.min(g.editorRight,g.width));
  expect(g.top).toBeGreaterThanOrEqual(Math.max(g.editorTop,0));expect(g.bottom).toBeLessThanOrEqual(g.editorBottom);
  return {line,g};
 }
 for(const theme of ["light","dark"]){
  await p.setViewportSize({width:360,height:800});await open(p,"repair-b");await setTheme(p,theme);
  await choose(p,"add.c",faulty);
  const before=await visibleReturn("return a-b;");
  await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-initial.png"});
  const bad=await run(p,4);await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-faulty.png"});await finish(p);
  const edit=await visibleReturn("return a-b;");
  await edit.line.click();await p.keyboard.press("End");await p.keyboard.press("ArrowLeft");await p.keyboard.press("ArrowLeft");await p.keyboard.press("Backspace");await p.keyboard.type("+");
  await expect(source(p)).toHaveValue(B["add.c"]);
  const after=await visibleReturn("return a+b;");
  await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-edited.png"});
  const good=await run(p,24);await p.screenshot({path:".artifacts/project-c-repair-"+theme+"-corrected.png"});await finish(p);
  await choose(p,"start.s",B["start.s"]);await choose(p,"add.c",B["add.c"]);
  const download=p.waitForEvent("download");await p.locator("#download").click();
  const archive=await (await download).path();const actual=await readSourceZip(new Blob([await readFile(archive)]));
  expect({...actual}).toEqual(B);
  await fillSource(p,faulty);await p.locator("#project-import-input").setInputFiles(archive);
  await expect(p.locator("#project-import-status")).toContainText("All project files imported");await expect(source(p)).toHaveValue(B["add.c"]);
  await p.reload();await selected(p,"repair-b").click();await choose(p,"add.c",B["add.c"]);await choose(p,"start.s",B["start.s"]);
  console.log("PROJECT_C_REPAIR",JSON.stringify({theme,before:before.g,edited:after.g,bad,good,archiveBytes:Object.entries(actual).map(([name,text])=>[name,Buffer.byteLength(text)])}));
  // Restore the same repair draft for the next actual direct theme test.
  await choose(p,"add.c",B["add.c"]);await fillSource(p,faulty);
 }
});

const aggregate=Object.fromEntries(await Promise.all(["start.s","record.c","memset.s"].map(async n=>[n,await file("aggregate-layout",n)])));
const stats=Object.fromEntries(await Promise.all(["start.s","stats.s"].map(async n=>[n,await file("stats-library",n)])));
const statsReference=await file("stats-library","stats-reference.s");
async function openNew(p,id,key){await p.goto("/lessons/"+id+"/");await expect(picker(p)).toBeVisible();if(key)await selected(p,key).click();}
async function runRegisters(p,expected){
 const button=p.locator("#run");await button.scrollIntoViewIfNeeded();await button.press("Enter");await pause(p);
 for(const [name,value] of Object.entries(expected))await expect(dest(p)).toContainText(name+" = "+value);
 await expect(dest(p)).toContainText("sp matches actual entry");await expect(dest(p)).toBeInViewport({ratio:1});
 const g=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),e=r("#source-editor"),a=r(".build-toolbar"),o=r("[data-live-step=destination]"),live=r("#chapter-live-step");
  return {gap:a.top-e.bottom,feedback:live.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth,visible:Math.min(e.bottom,innerHeight)-Math.max(e.top,0),actionTop:a.top,actionBottom:a.bottom,destTop:o.top,destBottom:o.bottom,height:innerHeight};
 });
 expect(g.gap).toBe(0);expect(g.feedback).toBe(0);expect(g.overflow).toBe(0);expect(g.visible).toBeGreaterThanOrEqual(60);expect(g.actionTop).toBeGreaterThanOrEqual(0);expect(g.actionBottom).toBeLessThanOrEqual(g.height);expect(g.destBottom).toBeLessThanOrEqual(g.height);
 return g;
}
async function currentLabels(p){
 await details(p,"project-artifacts");const text=await p.locator("#project-objects").textContent();
 const block=text.split("Current linked data labels (addresses, not declared extent)\n")[1];
 expect(block).toBeTruthy();
 return Object.fromEntries(block.trim().split("\n").map(row=>{const [name,address]=row.split(" · ");return [name,BigInt(address)];}));
}
async function watch(p,labels,name,offset,width,expected){
 const {openTools}=await import("./editor-helpers.js");await openTools(p,"debugger");
 await p.locator("#debug-memory-base").selectOption("lesson_data");
 const actualOffset=Number(labels[name]-labels["Program memory base"])+offset;
 await p.locator("#debug-memory-offset").fill(String(actualOffset));await p.locator("#debug-memory-width").selectOption(String(width));
 const card=p.locator("#debug-memory-watches .debug-watch-card").filter({hasText:"Program memory base + "+actualOffset+" · "+width});
 if(!await card.count())await p.locator("#debug-memory-add").click();
 await expect(card).toContainText("signed "+expected,{timeout:10000});
 const text=await card.textContent();console.log("V_WATCH",JSON.stringify({name,offset,width,expected:String(expected),text}));
}
async function zipExact(p,expected){
 const pending=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await pending).path();
 expect({...await readSourceZip(new Blob([await readFile(archive)]))}).toEqual(expected);return archive;
}
// Read-only test observation of real production worker messages. The Paused
// badge alone can still name the preceding pause immediately after Continue.
// Correlate its rendered PC/history with a new worker pause identity instead.
async function observeAggregateWorker(p){
 await p.addInitScript(()=>{
   const Worker=window.Worker;
   window.aggregateWorkerTrace={generation:0};
   window.Worker=class extends Worker{
     constructor(...args){
       super(...args);
       const trace={generation:window.aggregateWorkerTrace.generation+1};
       window.aggregateWorkerTrace=trace;
       this.addEventListener("message",({data})=>{
         if(data.type==="built")trace.linked={entry:data.entry,symbols:Object.fromEntries(data.symbols.map(s=>[s.name,s.address]))};
         if(data.type==="snapshot")trace.snapshot={pc:data.pc,pauseId:data.pauseId,when:data.when,registers:data.state.registers,initial:data.state.initial};
         if(data.type==="phase")trace.phase=data.phase;
         if(data.type==="done"||data.type==="error")trace.phase=data.type;
       });
     }
   };
 });
}
async function aggregatePauseState(p){
 return p.evaluate(()=>({
   ...window.aggregateWorkerTrace,
   badge:document.querySelector("#state-badge").textContent,
   current:document.querySelector("[data-live-step=current]").textContent,
   destination:document.querySelector("[data-live-step=destination]").textContent,
   history:[...document.querySelectorAll("#project-boundary-rows li")].map(x=>x.textContent),
   live:!document.querySelector("#chapter-live-step").hidden
 }));
}
async function freshAggregatePause(p,generation,afterPauseId){
 let state;
 await expect.poll(async()=>{
   state=await aggregatePauseState(p);
   return state.generation===generation&&state.snapshot?.pauseId>afterPauseId&&
     state.phase==="paused"&&state.badge==="Paused"&&state.live&&state.current.includes(state.snapshot.pc);
 },{timeout:45000,message:"new actual worker pause and matching rendered PC"}).toBe(true);
 console.log("V_AGGREGATE_PAUSE",JSON.stringify(state));
 return state;
}
async function continueAggregate(p,previous){
 await p.locator("#continue").click();
 const immediate=await aggregatePauseState(p);
 console.log("V_AGGREGATE_CONTINUE",JSON.stringify({previousPause:previous.snapshot.pauseId,immediatePause:immediate.snapshot?.pauseId,badge:immediate.badge,phase:immediate.phase}));
 return freshAggregatePause(p,previous.generation,previous.snapshot.pauseId);
}
test("5.7 exact three-file project positive actual aggregate results, objects, call returns and record bytes",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one real ABI replay");test.setTimeout(180000);
 await observeAggregateWorker(p);
 await openNew(p,"aggregate-layout-abi");await expect(picker(p).locator("option")).toHaveText(Object.keys(aggregate));
 await choose(p,"record.c",aggregate["record.c"]);await choose(p,"memset.s",aggregate["memset.s"]);
 await runRegisters(p,{s1:95,s2:160408,s3:4,s4:8});
 await details(p,"project-artifacts");const artifact=p.locator("#project-objects");
 await expect(artifact).toContainText("record.o");await expect(artifact).toContainText("memset · undefined");await expect(artifact).toContainText("memset.o");await expect(artifact).toContainText("memset · defined");
 await expect(p.locator("#project-commands")).toContainText("start.o record.o memset.o");
 const labels=await currentLabels(p);
 for(const [offset,width,value] of [[0,1,7],[0,4,7],[4,4,-12],[8,8,100]])await watch(p,labels,"record",offset,width,value);
 await finish(p);await zipExact(p,aggregate);
 const generation=(await aggregatePauseState(p)).generation+1;
 await p.locator("#debug").click();
 let state=await freshAggregatePause(p,generation,0);
 // An explicitly observed initial program-entry pause is not a call boundary.
 // If present, advance via the visible Continue action and require all rows.
 if(BigInt(state.snapshot.pc)===BigInt(state.linked.entry)){
   expect(state.snapshot.when).toBe("Before the program entry instruction");
   expect(state.history).toEqual([]);
   state=await continueAggregate(p,state);
 }
 const expected=[
   ["record_score","entry",["a0 = "+labels.record]],
   ["record_score","return",["a0 = 95"]],
   ["record_layout","entry",[]],
   ["record_layout","return",["a0 = 160408"]],
   ["pair_shift","entry",["a0 = 3","a1 = 9"]],
   ["memset","entry",["a1 = 0","a2 = 16"]],
   ["memset","return",[]],
   ["pair_shift","return",["a0 = 4","a1 = 8"]]
 ];
 const observed=[],entries=new Map();
 for(const [name,kind,readings] of expected){
   const {snapshot,linked,history}=state;
   expect(history).toHaveLength(observed.length+1);
   expect(history.slice(0,-1)).toEqual(observed);
   const row=history.at(-1);
   if(kind==="entry"){
     expect(BigInt(snapshot.pc)).toBe(BigInt(linked.symbols[name]));
     expect(row).toContain(name+" entry at "+snapshot.pc);
     expect(row).toContain("ra = "+snapshot.registers.ra);
     entries.set(name,snapshot.registers);
   }else{
     const entry=entries.get(name);
     expect(snapshot.pc).toBe(entry.ra);
     expect(snapshot.registers.sp).toBe(entry.sp);
     expect(row).toContain(name+" actual return at "+snapshot.pc);
     expect(row).toContain("matches entry SP");
     expect(row).toContain("s0–s11 match entry");
     for(let i=0;i<12;i++)expect(snapshot.registers["s"+i]).toBe(entry["s"+i]);
     if(name==="memset"){
       expect(snapshot.registers.a0).toBe(entry.a0);
       expect(row).toContain("a0 = "+BigInt(entry.a0));
     }
   }
   for(const reading of readings)expect(row).toContain(reading);
   await details(p,"project-boundaries");
   await expect(p.locator("#project-boundary-rows li")).toHaveText(history);
   observed.push(row);
   state=await continueAggregate(p,state);
 }
 expect(BigInt(state.snapshot.pc)).toBe(BigInt(state.linked.symbols.inspect_result));
 expect(state.history).toEqual(observed);
 for(const [name,value] of Object.entries({s1:95,s2:160408,s3:4,s4:8})){
   expect(BigInt(state.snapshot.registers[name])).toBe(BigInt(value));
   await expect(dest(p)).toContainText(name+" = "+value);
 }
 expect(state.snapshot.registers.sp).toBe(state.snapshot.initial.sp);
 await expect(dest(p)).toContainText("sp matches actual entry");
 console.log("V_AGGREGATE_BOUNDARIES",JSON.stringify(observed));await finish(p);
});
test("5.7 separate repaired project actual fresh results and exact archive",async({page:p},info)=>{
 test.setTimeout(120000);await openNew(p,"aggregate-layout-abi","repair-a");
 const wrong=await file("aggregate-layout","record-exercise.c");await choose(p,"record.c",wrong);
 // Repair two arithmetic expressions in the visible C file; no hidden file.
 await fillSource(p,aggregate["record.c"]);await choose(p,"start.s",aggregate["start.s"]);
 const edited=aggregate["start.s"].replace(".byte 7",".byte 255").replace(".word -12",".word -2147483648").replace(".dword 100",".dword 10").replace("li a0,3","li a0,-4").replace("li a1,9","li a1,2");
 await fillSource(p,edited);await choose(p,"record.c",aggregate["record.c"]);await runRegisters(p,{s1:-2147483383,s2:160408,s3:-3,s4:1});
 await finish(p);const archive=await zipExact(p,{...aggregate,"start.s":edited});
 await choose(p,"start.s",edited);await fillSource(p,aggregate["start.s"]);await p.locator("#project-import-input").setInputFiles(archive);
 await expect(p.locator("#project-import-status")).toContainText("All project files imported");await expect(source(p)).toHaveValue(edited);
 await runRegisters(p,{s1:-2147483383,s2:160408,s3:-3,s4:1});await finish(p);
 console.log("V_AGGREGATE_FRESH",info.project.name);
});
test("5.8 actual attempt gates separate reference; real outputs and unchanged guards via current linked watches",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one full positive bounded watch proof");test.setTimeout(180000);
 await openNew(p,"stats-library");await expect(selected(p,"reference")).toBeDisabled();await choose(p,"stats.s",stats["stats.s"]);
 // Real TODO execution is an attempt, not success.
 await runRegisters(p,{s2:0,s3:0,s4:0,s1:99});await expect(selected(p,"reference")).toBeEnabled();await finish(p);
 await selected(p,"reference").click();await choose(p,"stats.s",statsReference);await runRegisters(p,{s2:16,s3:7,s4:0,s1:99});
 const labels=await currentLabels(p);
 for(const [name,offset,value] of [["out1",0,-3],["out1",8,12],["out1",16,1],["out2",0,7],["out2",8,7],["out2",16,1],["guard_left",0,0x1234],["guard_right",0,0x5678]])await watch(p,labels,name,offset,8,value);
 await finish(p);await zipExact(p,{"start.s":stats["start.s"],"stats.s":statsReference});
 const {openTools}=await import("./editor-helpers.js");await openTools(p,"debugger");
 await p.locator("#debug").click();await pause(p);const rows=[];
 for(let i=0;i<4;i++){
   await details(p,"project-boundaries");const row=await p.locator("#project-boundary-rows li").last().textContent();rows.push(row);
   if(i%2)expect(row).toContain("s0–s11 match entry");
   await p.locator("#continue").click();await pause(p);
 }
 expect(rows[0]).toContain("stats entry");expect(rows[0]).toContain("a1 = 4");expect(rows[2]).toContain("a1 = 1");
 expect(rows[1]).toContain("a0 = 16");expect(rows[3]).toContain("a0 = 7");
 expect(rows[1].match(/return at (0x[0-9a-f]+)/)[1]).not.toBe(rows[3].match(/return at (0x[0-9a-f]+)/)[1]);
 await finish(p);console.log("V_STATS_BOUNDARIES",JSON.stringify(rows));
 await p.locator('[data-chapter-draft="explore"]').first().click();await choose(p,"stats.s",stats["stats.s"]);
});
test("5.8 fresh actual zero and bounded positive count; retained separate draft and exact ZIP",async({page:p},info)=>{
 test.setTimeout(120000);await openNew(p,"stats-library");await runRegisters(p,{s2:0,s3:0,s4:0,s1:99});await finish(p);
 await selected(p,"reference").click();await choose(p,"start.s",stats["start.s"]);
 const edited=stats["start.s"].replace("array: .dword 7,-3,12,0","array: .dword 9,8,7,6").replace("li a1,4","li a1,0").replace("li a1,1","li a1,4");
 await fillSource(p,edited);await choose(p,"stats.s",statsReference);await runRegisters(p,{s2:0,s3:30,s4:0,s1:99});
 const labels=await currentLabels(p);
 for(const [name,offset,value] of [["out1",0,0],["out1",8,0],["out1",16,0],["out2",0,6],["out2",8,9],["out2",16,1],["guard_left",0,0x1234],["guard_right",0,0x5678]])await watch(p,labels,name,offset,8,value);
 await finish(p);await zipExact(p,{"start.s":edited,"stats.s":statsReference});
 console.log("V_STATS_FRESH",info.project.name);
});
test("5.7 360px aggregate C repair expressions fit and real keyboard edits recover",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit viewport themes");test.setTimeout(180000);
 const original=await file("aggregate-layout","record-exercise.c");
 async function changeLine(from,to,theme){
   const editor=p.locator(".source-code-editor .cm-content");await editor.focus();
   await p.keyboard.press(from.includes("reading")?"Control+Home":"Control+End");
   const line=p.locator(".cm-line").filter({hasText:from});await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
   const g=await line.evaluate(el=>{
     const scroller=el.closest(".cm-scroller"),editor=scroller.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const text=range.getBoundingClientRect();
     return {text:el.textContent,scrollLeft:scroller.scrollLeft,left:text.left,right:text.right,top:text.top,bottom:text.bottom,editorLeft:editor.left,editorRight:editor.right,editorTop:editor.top,editorBottom:editor.bottom,width:innerWidth};
   });
   expect(g.scrollLeft).toBe(0);expect(g.left).toBeGreaterThanOrEqual(g.editorLeft);expect(g.right).toBeLessThanOrEqual(Math.min(g.editorRight,g.width));expect(g.top).toBeGreaterThanOrEqual(Math.max(0,g.editorTop));expect(g.bottom).toBeLessThanOrEqual(g.editorBottom);
   console.log("V_AGGREGATE_C_RANGE",JSON.stringify({theme,...g}));
   await p.screenshot({path:".artifacts/aggregate-"+theme+"-"+(from.includes("reading")?"score":"pair")+".png"});
   await line.click();await p.keyboard.press("End");await p.keyboard.press("Home");await p.keyboard.press("Home");await p.keyboard.press("Shift+End");
   await p.keyboard.insertText(to);
 }
 for(const theme of ["light","dark"]){
   await p.setViewportSize({width:360,height:800});await openNew(p,"aggregate-layout-abi","repair-a");await setTheme(p,theme);
   await choose(p,"record.c",original);
   await runRegisters(p,{s1:119,s2:160408,s3:4,s4:10});await finish(p);
   await changeLine("- r->reading","        + r->reading",theme);
   await changeLine("p.y+1","        p.y-1",theme);
   await expect(source(p)).toHaveValue(aggregate["record.c"]);
   const g=await runRegisters(p,{s1:95,s2:160408,s3:4,s4:8});console.log("V_AGGREGATE_DIRECT",JSON.stringify({theme,geometry:g}));
   await p.screenshot({path:".artifacts/aggregate-"+theme+"-corrected.png"});await finish(p);
   await zipExact(p,aggregate);await fillSource(p,original);
 }
});
test("5.7 approved secondary weighted and narrowing exact complete files, actual unsigned values",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one scoped replay");test.setTimeout(180000);
 const secondary=async(id,name)=>file("followup-objectives/"+id,name);
 await openNew(p,"aggregate-layout-abi","weighted");
 const weighted={"start.s":await secondary("weighted","start.s"),"weighted.c":await secondary("weighted","weighted.c")};
 await choose(p,"weighted.c",weighted["weighted.c"]);await runRegisters(p,{s1:20});
 const labels=await currentLabels(p);for(const [i,v] of [2,3,4].entries())await watch(p,labels,"values",8*i,8,v);
 await finish(p);await zipExact(p,weighted);
 await selected(p,"weighted-repair").click();await choose(p,"weighted.c",await secondary("weighted","weighted-exercise.c"));
 await fillSource(p,weighted["weighted.c"]);await choose(p,"start.s",weighted["start.s"]);
 const edited=weighted["start.s"].replace(".dword 2",".dword 0").replace(".dword 3",".dword 0").replace(".dword 4",".dword 0x8000000000000000");
 await fillSource(p,edited);await runRegisters(p,{s1:"9223372036854775808"});await finish(p);await zipExact(p,{...weighted,"start.s":edited});
 await selected(p,"narrow").click();const narrow={"start.s":await secondary("narrow","start.s"),"narrow.c":await secondary("narrow","narrow.c")};
 await choose(p,"narrow.c",narrow["narrow.c"]);await runRegisters(p,{s1:0});await finish(p);
 await selected(p,"narrow-repair").click();await choose(p,"narrow.c",await secondary("narrow","narrow-exercise.c"));await fillSource(p,narrow["narrow.c"]);
 await choose(p,"start.s",narrow["start.s"]);const high=narrow["start.s"].replace("li a0,256","li a0,0xffffffffffffffff");await fillSource(p,high);
 await runRegisters(p,{s1:255});await finish(p);await zipExact(p,{...narrow,"start.s":high});
 console.log("V_WEIGHTED_NARROW","actual unsigned results and exact archives");
});

const semanticFiles=async name=>{
 const manifest=JSON.parse(await file("followup-objectives/"+name,"cases.json"));
 const read=async entries=>Object.fromEntries(await Promise.all(entries.map(async f=>[f.path,await file("followup-objectives/"+name,f.sourceFile)])));
 return {manifest,worked:await read(manifest.files),repair:await read(manifest.repairFiles)};
};
function semanticInputs(source,manifest,inputs){
 const edits=new Map(manifest.sourceEdits["start.s"].map((line,i)=>[line,line.slice(0,line.lastIndexOf(",")+1)+inputs[i]]));
 let found=0;
 const edited=source.split("\n").map(line=>{
  const value=edits.get(line.trim());
  if(value===undefined)return line;
  found++;return line.match(/^\s*/)[0]+value;
 }).join("\n");
 expect(found).toBe(edits.size);
 return edited;
}
const hex64=value=>"0x"+BigInt.asUintN(64,BigInt(value)).toString(16).padStart(16,"0");
async function openSemantic(p,key){
 await open(p,null);
 const optional=p.locator("#project-secondary-activities");
 await expect(optional).not.toHaveAttribute("open","");
 await expect(selected(p,key)).toBeHidden();
 await optional.locator(":scope > summary").press("Enter");
 await expect(selected(p,key)).toBeVisible();
 await selected(p,key).click();
}
async function checkSemanticResult(p,value,affine){
 const g=await runRegisters(p,{s1:value});
 if(affine)await expect(dest(p)).toContainText("s1 = "+value+" unsigned · "+hex64(value));
 return g;
}
for(const name of ["clamp","affine"])test("5.6 secondary "+name+" actual full boundary cases repair and exact archive",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one explicit positive full case suite");test.setTimeout(180000);
 const {manifest,worked,repair}=await semanticFiles(name),c=name+".c",affine=name==="affine";
 await openSemantic(p,name);
 await expect(picker(p).locator("option")).toHaveText(Object.keys(worked));
 await choose(p,c,worked[c]);await checkSemanticResult(p,manifest.worked.at(-1),affine);
 await details(p,"project-artifacts");await expect(p.locator("#project-commands")).toContainText("start.o "+name+".o");
 await expect(p.locator("#project-disassembly")).toContainText(name);
 await finish(p);await zipExact(p,worked);
 // This is a valid program computing an incorrectly chosen arithmetic value,
 // not a malformed memory access or simulated run.
 await selected(p,name+"-repair").click();await choose(p,c,repair[c]);
 const first=manifest.discriminatingRepairCases[0];
 await choose(p,"start.s",repair["start.s"]);await fillSource(p,semanticInputs(repair["start.s"],manifest,first.inputs));
 await checkSemanticResult(p,first.wrong[0],affine);await finish(p);
 await choose(p,c,repair[c]);await fillSource(p,worked[c]);
 // Distinct repaired file and all architect-approved fresh inputs, as exact
 // strings including the full 64-bit hexadecimal literals.
 for(const row of manifest.cases){
  const inputs=row.slice(0,-1),expected=row.at(-1);
  await choose(p,"start.s");const edited=semanticInputs(worked["start.s"],manifest,inputs);
  await fillSource(p,edited);await choose(p,c,worked[c]);const g=await checkSemanticResult(p,expected,affine);
  console.log("V56_CASE",JSON.stringify({name,inputs,expected,actual:await dest(p).textContent(),geometry:g}));await finish(p);
 }
 const last=manifest.cases.at(-1),lastSource=semanticInputs(worked["start.s"],manifest,last.slice(0,-1));
 const archive=await zipExact(p,{...worked,"start.s":lastSource});
 await choose(p,"start.s",lastSource);await fillSource(p,worked["start.s"]);
 await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("All project files imported");await expect(source(p)).toHaveValue(lastSource);
 await choose(p,c,worked[c]);await p.locator("#debug").click();await pause(p);
 await details(p,"project-boundaries");const entry=p.locator("#project-boundary-rows li").last();await expect(entry).toContainText(name+" entry");
 for(const [i,input] of last.slice(0,-1).entries())await expect(entry).toContainText("a"+i+" = "+(affine?BigInt.asUintN(64,BigInt(input)).toString():input));
 console.log("V56_ENTRY",name,await entry.textContent());
 await p.locator("#continue").click();await pause(p);const returned=p.locator("#project-boundary-rows li").last();
 await expect(returned).toContainText("a0 = "+last.at(-1));await expect(returned).toContainText("matches entry SP");await expect(returned).toContainText("s0–s11 match entry");
 if(affine)await expect(returned).toContainText(hex64(last.at(-1)));
 console.log("V56_RETURN",name,await returned.textContent());
 await p.locator("#continue").click();await pause(p);await expect(dest(p)).toContainText("s1 = "+last.at(-1));await finish(p);
 await selected(p,name).click();await choose(p,"start.s",worked["start.s"]);await choose(p,c,worked[c]);
});
test("5.6 secondary 360px repair targets visible; real keyboard arithmetic correction and unsigned hex",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit phone viewport and themes");test.setTimeout(180000);
 for(const theme of ["light","dark"])for(const name of ["clamp","affine"]){
  await p.setViewportSize({width:360,height:800});await openSemantic(p,name+"-repair");await setTheme(p,theme);
  const {manifest,worked,repair}=await semanticFiles(name),c=name+".c",affine=name==="affine";
  await choose(p,c,repair[c]);const target=affine?"+ 2UL;":"if (x < lo) return hi;";
  const corrected=affine?"        + 3UL;":"    if (x < lo) return lo;";
  const line=p.locator(".cm-line").filter({hasText:target});await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
  const g=await line.evaluate(el=>{const s=el.closest(".cm-scroller"),e=s.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const r=range.getBoundingClientRect();return {text:el.textContent,scrollLeft:s.scrollLeft,left:r.left,right:r.right,top:r.top,bottom:r.bottom,editorLeft:e.left,editorRight:e.right,editorTop:e.top,editorBottom:e.bottom,width:innerWidth};});
  expect(g.scrollLeft).toBe(0);expect(g.left).toBeGreaterThanOrEqual(g.editorLeft);expect(g.right).toBeLessThanOrEqual(Math.min(g.editorRight,g.width));expect(g.top).toBeGreaterThanOrEqual(Math.max(0,g.editorTop));expect(g.bottom).toBeLessThanOrEqual(g.editorBottom);
  await p.screenshot({path:".artifacts/project-"+name+"-"+theme+"-source.png"});
  await line.click();await p.keyboard.press("End");await p.keyboard.press("Home");await p.keyboard.press("Home");await p.keyboard.press("Shift+End");await p.keyboard.insertText(corrected);
  await expect(source(p)).toHaveValue(worked[c]);const geometry=await checkSemanticResult(p,manifest.worked.at(-1),affine);
  console.log("V56_DIRECT",JSON.stringify({name,theme,source:g,geometry,actual:await dest(p).textContent()}));
  await p.screenshot({path:".artifacts/project-"+name+"-"+theme+"-result.png"});await finish(p);await fillSource(p,repair[c]);
 }
});

test("5.8 direct 360px actual normal result and existing bounded watch disclosure",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit narrow viewport");test.setTimeout(120000);
 for(const theme of ["light","dark"]){
   await p.setViewportSize({width:360,height:800});await openNew(p,"stats-library");await setTheme(p,theme);
   await runRegisters(p,{s2:0,s3:0,s4:0,s1:99});await finish(p);
   await selected(p,"reference").click();await choose(p,"stats.s",statsReference);
   const geometry=await runRegisters(p,{s2:16,s3:7,s4:0,s1:99});
   await p.screenshot({path:".artifacts/stats-360-"+theme+"-result.png"});
   const labels=await currentLabels(p);
   for(const [name,offset,value] of [["out1",0,-3],["out1",8,12],["out1",16,1],["out2",0,7],["out2",8,7],["out2",16,1],["guard_left",0,0x1234],["guard_right",0,0x5678]])await watch(p,labels,name,offset,8,value);
   await p.locator("#debug-memory-watches").scrollIntoViewIfNeeded();
   expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
   await p.screenshot({path:".artifacts/stats-360-"+theme+"-watch.png"});
   console.log("V_STATS_DIRECT",JSON.stringify({theme,geometry}));await finish(p);
   await p.locator('[data-chapter-draft="explore"]').first().click();
 }
});

test("5.7 all approved fresh aggregate, weighted and narrow actual current-source results",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one complete fresh case sweep");test.setTimeout(240000);
 const aggregateSpec=JSON.parse(await readFile(new URL("../../content/chapter-5/aggregate-layout-abi.json",import.meta.url),"utf8"));
 await openNew(p,"aggregate-layout-abi");
 await choose(p,"start.s",aggregate["start.s"]);
 for(const [tag,reading,total,x,y,score,nx,ny] of aggregateSpec.projectCases.rows){
   const edited=aggregate["start.s"].replace(".byte 7",".byte "+tag).replace(".word -12",".word "+reading).replace(".dword 100",".dword "+total).replace("li a0,3","li a0,"+x).replace("li a1,9","li a1,"+y);
   await fillSource(p,edited);await runRegisters(p,{s1:score,s2:160408,s3:nx,s4:ny});await finish(p);
 }
 for(const name of ["weighted","narrow"]){
   await selected(p,name).click();const {manifest,worked}=await semanticFiles(name);
   await choose(p,"start.s",worked["start.s"]);
   for(const row of manifest.cases){
     const inputs=row.slice(0,manifest.inputs.length),result=row.at(-1);
     const edited=name==="weighted"?worked["start.s"].split("\n").map(line=>{
       const i=manifest.sourceEdits["start.s"].indexOf(line.trim());
       return i<0?line:line.match(/^\s*/)[0]+".dword "+inputs[i];
     }).join("\n"):semanticInputs(worked["start.s"],manifest,inputs);
     await fillSource(p,edited);await runRegisters(p,{s1:result});await finish(p);
   }
 }
 console.log("V_FRESH_AGGREGATE_WEIGHTED_NARROW",5+7+6);
});

test("5.8 all approved bounded fresh stats actual two result values",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one complete fresh case sweep");test.setTimeout(180000);
 const spec=JSON.parse(await readFile(new URL("../../content/chapter-5/stats-library.json",import.meta.url),"utf8"));
 await openNew(p,"stats-library");await runRegisters(p,{s2:0,s3:0,s4:0,s1:99});await finish(p);
 await selected(p,"reference").click();await choose(p,"start.s",stats["start.s"]);
 for(const [array,n1,n2,sum1,sum2] of spec.projectCases.rows){
   // Replace both count lines independently; the first replacement must not be touched by the second.
   const exact=stats["start.s"].split("\n").map(line=>line.trim()==="li a1,4"?line.replace("li a1,4","li a1,"+n1):line.trim()==="li a1,1"?line.replace("li a1,1","li a1,"+n2):line).join("\n").replace("array: .dword 7,-3,12,0","array: .dword "+array);
   await fillSource(p,exact);await runRegisters(p,{s2:sum1,s3:sum2,s4:0,s1:99});await finish(p);
 }
 console.log("V_FRESH_STATS",spec.projectCases.rows.length);
});
