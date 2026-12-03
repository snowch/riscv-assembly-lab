// Copyright © 2026 Christopher Snow
// Scoped #91 7.2/7.7 reference acceptance. Pure model output is not a CPU trace.
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource, openTools } from "../browser/editor-helpers.js";
import { setTheme } from "../browser/theme-control.js";

const id = (page, name) => page.locator("#" + name);
const modelNext = page => id(page, "model-next");
const modelPrevious = page => id(page, "model-prev");
const modelReset = page => id(page, "model-reset");
const stages = ["IF", "ID", "EX", "MEM", "WB"];
const pageErrors=new WeakMap();
test.beforeEach(({page})=>{
  const errors=[];pageErrors.set(page,errors);
  page.on("pageerror",error=>errors.push(error.message));
});
test.afterEach(({page})=>{expect(pageErrors.get(page)??[]).toEqual([]);});
const currentInteger = text => {
  const token = text.match(/0x[0-9a-f]+|\d+/i)?.[0];
  return token === undefined ? null : Number(token);
};
async function number(page, selector, value) {
  await expect.poll(async () => currentInteger(await id(page, selector).innerText())).toBe(value);
}
async function keyboard(button) {
  await expect(button).toBeEnabled();
  await button.press("Enter");
}
async function change(page, name, value) {
  await id(page, name).selectOption(String(value));
  await expect(id(page, name)).toHaveValue(String(value));
}
async function pipelineState(page, cycle, completed, assignments = {}) {
  await number(page, "pipeline-cycle", cycle);
  await number(page, "pipeline-completed", completed);
  // These are stage cells, not a whole-cycle summary or history table.
  for (const stage of stages) {
    const cell = page.locator(`[data-stage="${stage}" i]:visible`);
    await expect(cell).toHaveCount(1);
    if (assignments[stage]) await expect(cell).toContainText(assignments[stage]);
    else await expect(cell).not.toContainText(/\bI\d+\b/);
  }
}
async function pipelineAt(page, count, cycle) {
  // At cycle c instruction i (1-indexed) is at stage c-i, if in [0,4].
  const expected = {};
  for (let i = 1; i <= count; i++) {
    const stage = cycle - i;
    if (stage >= 0 && stage < stages.length) expected[stages[stage]] = "I" + i;
  }
  return pipelineState(page, cycle, Math.max(0, Math.min(count, cycle - 4)), expected);
}
async function sourceState(page) {
  return {
    source: await id(page, "source").inputValue(),
    state: await id(page, "state-badge").textContent(),
    reading: await page.evaluate(() => window.riscvWorkbench?.readingSnapshot?.() ?? null),
    workers: page.workers().map(w => w.url()),
  };
}
const matrix = process.env.CHAPTER7_VIEWPORT_MATRIX === "1";
const viewports = matrix
  ? [[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height]) =>
      ["light","dark"].map(theme => ({width,height,theme})))
  : [null];
async function viewport(page, choice) {
  if (!choice) return;
  await page.setViewportSize({ width:choice.width,height:choice.height });
}
async function theme(page, choice) {
  if (!choice) return;
  await setTheme(page, choice.theme);
}
async function geometry(page, selectors) {
  const g = await page.evaluate(ids => {
    const boxes = ids.map(name => {
      const r = document.getElementById(name).getBoundingClientRect();
      return { id:name,top:r.top,bottom:r.bottom,width:r.width };
    });
    return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,boxes};
  }, selectors);
  expect(g.overflow).toBeLessThanOrEqual(0);
  // At phone width, actually show action+current result together, not after a
  // test-side scroll. Wider screenshots are deliberately actual viewports too.
  if (g.width <= 390) for (const row of g.boxes) {
    expect(row.width, row.id).toBeGreaterThan(0);
    expect(row.top, row.id).toBeGreaterThanOrEqual(0);
    expect(row.bottom, row.id).toBeLessThanOrEqual(g.height);
  }
  return g;
}
async function actualGeometry(page) {
  return page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect(),editor=box("#source-editor"),header=box(".editor-panel .panel-heading"),toolbar=box(".build-toolbar"),actual=box("#number-observation"),primary=box("#run");
    const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const b=n.getBoundingClientRect();return n.textContent.trim()&&b.top>=0&&b.bottom<=innerHeight&&b.bottom<=editor.bottom;}).length;
    const cards=[...document.querySelectorAll("#number-observation [data-number-register]")].map(n=>{const b=n.getBoundingClientRect();return {name:n.dataset.numberRegister,top:b.top,bottom:b.bottom};});
    return {view:innerHeight,width:innerWidth,header:header.height,editorHeight:editor.height,lines,
      gap:toolbar.top-editor.bottom,feedback:innerWidth<=950?actual.top-toolbar.bottom:actual.left-editor.right,
      overflow:document.documentElement.scrollWidth-innerWidth,folds:document.querySelectorAll(".source-fold-placeholder").length,
      primaryTop:primary.top,primaryBottom:primary.bottom,cards,scrollY,
      primaryCount:[...document.querySelectorAll(".build-toolbar button.primary")].filter(el=>el.getClientRects().length).length};
  });
}
async function noAdvance(page, counter, expected) {
  const next = modelNext(page);
  if (await next.isEnabled()) await keyboard(next);
  await number(page, counter, expected);
}
for (const choice of viewports) {
  const name = choice ? `${choice.width}-${choice.theme}` : "standard";
  test(`7.2 ideal model stages, count reset, boundary and source nonmutation ${name}`, async ({page}, info) => {
    test.skip(matrix && info.project.name !== "desktop","Explicit viewport/theme matrix");
    test.setTimeout(120000);
    await viewport(page,choice);
    await page.goto("/lessons/five-stage-pipeline/");
    await theme(page,choice);
    await expect(id(page,"source")).toHaveValue(/addi t3,x0,6/);
    await page.evaluate(()=>scrollTo(0,0));
    const initial=await actualGeometry(page);
    expect(initial.lines).toBeGreaterThanOrEqual(10);
    expect(initial.header).toBeLessThanOrEqual(56);
    expect(initial.editorHeight).toBeLessThanOrEqual(361);
    expect(initial.gap).toBe(0);
    expect(initial.overflow).toBe(0);
    expect(initial.folds).toBe(0);
    if(initial.width<=390)expect(initial.primaryBottom).toBeLessThanOrEqual(initial.view);
    await page.screenshot({path:`.artifacts/performance-pipeline-${name}-initial.png`});
    console.log("PIPELINE_INITIAL",JSON.stringify({name,geometry:initial}));
    const before = await sourceState(page);
    await change(page,"pipeline-count",3);
    await pipelineAt(page,3,0);
    await keyboard(modelNext(page)); await pipelineAt(page,3,1);
    await keyboard(modelNext(page)); await pipelineAt(page,3,2);
    await keyboard(modelNext(page)); await pipelineAt(page,3,3);
    await keyboard(modelNext(page)); await pipelineAt(page,3,4);
    await keyboard(modelNext(page)); await pipelineAt(page,3,5);
    const g=await geometry(page,["model-next","pipeline-cycle","pipeline-completed"]);
    await page.screenshot({path:`.artifacts/performance-pipeline-${name}-model.png`});
    await keyboard(modelPrevious(page)); await pipelineAt(page,3,4);
    await keyboard(modelNext(page)); await pipelineAt(page,3,5);
    await keyboard(modelNext(page)); await pipelineAt(page,3,6);
    await keyboard(modelNext(page)); await pipelineAt(page,3,7);
    await noAdvance(page,"pipeline-cycle",7);

    // The existing source already contains four instructions. Changing model
    // N resets the conceptual state, not the actual CPU/source.
    await change(page,"pipeline-count",4);
    await pipelineAt(page,4,0);
    for(let c=1;c<=8;c++){await keyboard(modelNext(page));await pipelineAt(page,4,c);}
    await keyboard(modelPrevious(page)); await pipelineAt(page,4,7);
    await keyboard(modelReset(page)); await pipelineAt(page,4,0);
    for(const count of [0,1,2,5,8]){
      await change(page,"pipeline-count",count);await pipelineAt(page,count,0);
      const cycles=count?count+4:0;
      for(let c=1;c<=cycles;c++){await keyboard(modelNext(page));await pipelineAt(page,count,c);}
      await noAdvance(page,"pipeline-cycle",cycles);
    }
    await expect(id(page,"source")).toHaveValue(before.source);
    expect(await sourceState(page)).toEqual(before);
    await expect(page.getByText(/not measured CPU timing/i).first()).toBeVisible();
    console.log("PIPELINE_MODEL",JSON.stringify({name,geometry:g,sourceUnchanged:true,counts:[0,1,2,3,4,5,8]}));
  });

  test(`7.7 shared stream, exact LRU/tag/block, back/reset and no fake runner ${name}`, async ({page},info)=>{
    test.skip(matrix && info.project.name !== "desktop","Explicit viewport/theme matrix");
    test.setTimeout(120000);
    await viewport(page,choice);
    await page.goto("/lessons/cache-mapping-lru/");
    await theme(page,choice);
    await expect(id(page,"cache-prerequisites")).toBeVisible();
    await expect(id(page,"cache-prerequisites")).toHaveText("16-byte blocks, four total cache lines; direct: four sets, one line each; two-way: two sets, two lines each. Block = floor(address/16), set = block mod sets, tag = floor(block/sets).");
    await expect(id(page,"cache-next-label")).toHaveText("Next address:");
    await expect(id(page,"cache-address").locator("..").locator("dt")).toHaveText("Last access");
    await expect(page.getByText("LRU: least recently used · MRU: most recently used.",{exact:true})).toBeVisible();
    const prerequisites = await id(page,"cache-prerequisites").boundingBox(), next = await modelNext(page).boundingBox();
    expect(prerequisites.y + prerequisites.height).toBeLessThanOrEqual(next.y);
    await page.screenshot({path:`.artifacts/performance-cache-${name}-initial.png`});
    await expect(id(page,"source")).toHaveCount(0);
    await expect(id(page,"run")).toHaveCount(0);
    await expect(id(page,"workbench")).toHaveCount(0);
    await expect(page.getByRole("button",{name:/^(run|run to result|start debugging|step instruction)$/i})).toHaveCount(0);
    async function counters(step,hits,misses){
      await number(page,"cache-step",step);await number(page,"cache-hits",hits);await number(page,"cache-misses",misses);
    }
    async function residents(tags){
      const read=async()=>{
        const value=await id(page,"cache-residents").innerText();
        const labelled=[...value.matchAll(/\btag\s*[:=#]?\s*(\d+)/gi)].map(m=>Number(m[1]));
        if(labelled.length)return labelled;
        // Plain ordered tag list (e.g. [0, 2]); exclude a set label if present.
        const body=value.includes("[") ? value.slice(value.lastIndexOf("[")) : value.replace(/\bset\s*\d+/gi,"");
        return (body.match(/\d+/g)??[]).map(Number);
      };
      await expect.poll(read).toEqual(tags);
    }
    async function eviction(block,tag){
      const locator=id(page,"cache-eviction");
      if(block===null){
        await expect(locator).toHaveText("None");
      }else{
        await expect(locator).toContainText(new RegExp(`block\\s*[:=#]?\\s*${block}\\b`,"i"));
        await expect(locator).toContainText(new RegExp(`tag\\s*[:=#]?\\s*${tag}\\b`,"i"));
      }
    }
    async function reading(index,address,sets,hit,tags,evicted,hits,misses){
      const block=Math.floor(address/16),set=block%sets,tag=Math.floor(block/sets);
      await counters(index,hits,misses);
      await number(page,"cache-address",address);await number(page,"cache-block",block);
      await number(page,"cache-set",set);await number(page,"cache-tag",tag);
      await expect(id(page,"cache-outcome")).toContainText(hit?/\bhit\b/i:/\bmiss\b/i);
      await residents(tags);
      await eviction(evicted?.[0]??null,evicted?.[1]??null);
    }
    async function cold(){
      await counters(0,0,0);
      await expect(id(page,"cache-outcome")).toHaveText("—");
      for(const field of ["cache-address","cache-block","cache-set","cache-tag"])await expect(id(page,field)).toHaveText("—");
      await residents([]);await eviction(null,null);
    }
    await change(page,"cache-stream","worked");await change(page,"cache-config","two-way");await cold();
    const worked=[
      [0,false,[0],null,0,1],[64,false,[0,2],null,0,2],
      [0,true,[2,0],null,1,2],[64,true,[0,2],null,2,2],
      [32,false,[2,1],[0,0],2,3],[0,false,[1,0],[4,2],2,4],
      [64,false,[0,2],[2,1],2,5],
    ];
    for(let i=0;i<worked.length;i++){
      await keyboard(modelNext(page));const [addr,hit,tags,evicted,h,m]=worked[i];
      await reading(i+1,addr,2,hit,tags,evicted,h,m);
      if (i+1<worked.length) {
        await expect(id(page,"cache-next-label")).toHaveText("Next address:");
        await number(page,"cache-next-address",worked[i+1][0]);
      } else await expect(id(page,"cache-next-address")).toHaveText("Stream finished");
      if(i===4){
        await keyboard(modelPrevious(page));await reading(4,64,2,true,[0,2],null,2,2);
        await keyboard(modelNext(page));await reading(5,32,2,false,[2,1],[0,0],2,3);
        const evictionGeometry=await geometry(page,["model-next","cache-outcome","cache-residents","cache-eviction"]);
        console.log("CACHE_EVICTION_GEOMETRY",JSON.stringify({name,geometry:evictionGeometry}));
        await page.screenshot({path:`.artifacts/performance-cache-${name}-eviction.png`});
      }
    }
    const g=await geometry(page,["model-next","cache-outcome","cache-residents"]);
    await page.screenshot({path:`.artifacts/performance-cache-${name}-model.png`});
    await noAdvance(page,"cache-step",7);
    await keyboard(modelReset(page));await cold();
    // Replay identical stream; no cached stale state may survive Reset.
    for(let i=0;i<worked.length;i++){
      await keyboard(modelNext(page));const [addr,hit,tags,evicted,h,m]=worked[i];
      await reading(i+1,addr,2,hit,tags,evicted,h,m);
    }
    // Same stream in direct mapping, then exact fresh sequence both ways.
    async function outcomes(config,stream,addresses,expected){
      await change(page,"cache-config",config);await change(page,"cache-stream",stream);await cold();
      let h=0,m=0;
      for(const [i,address] of addresses.entries()){
        await keyboard(modelNext(page));const hit=expected[i]==="H";if(hit)h++;else m++;
        await counters(i+1,h,m);const block=Math.floor(address/16),sets=config==="direct"?4:2;
        await number(page,"cache-address",address);await number(page,"cache-block",block);
        await number(page,"cache-set",block%sets);await number(page,"cache-tag",Math.floor(block/sets));
        await expect(id(page,"cache-outcome")).toContainText(hit?/\bhit\b/i:/\bmiss\b/i);
      }
      await noAdvance(page,"cache-step",addresses.length);
    }
    await outcomes("direct","worked",worked.map(r=>r[0]),"MMMMMMM");
    await outcomes("direct","fresh",[0,32,64,0,32,64],"MMMMHM");
    await outcomes("two-way","fresh",[0,32,64,0,32,64],"MMMMMM");
    await keyboard(modelReset(page));await cold();
    console.log("CACHE_MODEL",JSON.stringify({name,geometry:g,workedTwoWay:"MMHHMMM",freshDirect:"MMMMHM",freshTwoWay:"MMMMMM"}));
  });
}

// One actual 7.2 execution, independent of the conceptual model. The UI may
// use the approved Run to result form, never a fake Run.
test("7.2 actual complete-source result and model controls leave the same worker state unchanged",async({page},info)=>{
  test.skip(info.project.name!=="desktop","One actual runtime qualification");
  test.setTimeout(120000);
  await page.goto("/lessons/five-stage-pipeline/");
  const source=await id(page,"source").inputValue();
  await expect(id(page,"source")).toHaveValue(/addi t0,x0,3[\s\S]*addi t1,x0,4[\s\S]*addi t2,x0,5[\s\S]*addi t3,x0,6/);
  await page.getByRole("button",{name:"Run to result",exact:true}).click();
  await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});
  for(const [r,v] of [["t0","3"],["t1","4"],["t2","5"],["t3","6"]])
    await expect(page.locator(`#number-observation [data-number-register="${r}"] [data-read="unsigned"]`)).toHaveText(v,{timeout:45000});
  const worker=page.workers().find(w=>w.url().includes("/course/worker.js"));
  expect(worker).toBeTruthy();
  const read=()=>worker.evaluate(async()=>{
    const digest=await crypto.subtle.digest("SHA-256",built.elf);
    return {elf:[...new Uint8Array(digest)],source:built.program,pc:vm.read_pc().toString(),
      registers:Array.from({length:32},(_,i)=>vm.read_register(i).toString()),pauseId,mode,token,
      breakpoints:selectedBreakpoints.map(String),stepCount};
  });
  const state=await read();
  expect([5,6,7,28].map(i=>state.registers[i])).toEqual(["3","4","5","6"]);
  expect(state.source).toBe(source);
  const saved=await sourceState(page);
  await change(page,"pipeline-count",3);
  for(let i=0;i<7;i++)await keyboard(modelNext(page));
  await change(page,"pipeline-count",4);await keyboard(modelNext(page));await keyboard(modelReset(page));
  expect(await read()).toEqual(state);
  expect(await sourceState(page)).toEqual(saved);
  console.log("PIPELINE_ACTUAL",JSON.stringify({pc:state.pc,registers:[5,6,7,28].map(i=>state.registers[i]),pauseId:state.pauseId,modelUnchanged:true}));
});

// Actual changed-input execution at each explicit viewport. The conceptual
// model state must remain unchanged by a real edit and resume, and vice versa.
for (const choice of viewports) {
  const name=choice?`${choice.width}-${choice.theme}`:"standard";
  test(`7.2 actual edited result and independent model ${name}`,async({page},info)=>{
    test.skip(matrix && info.project.name!=="desktop","Explicit viewport/theme matrix");
    test.setTimeout(120000);
    await viewport(page,choice);
    await page.goto("/lessons/five-stage-pipeline/");
    await theme(page,choice);
    const source=await id(page,"source").inputValue();
    const edited=source.replace("addi t0,x0,3","addi t0,x0,9");
    expect(edited).not.toBe(source);
    await fillSource(page,edited);
    await page.getByRole("button",{name:"Run to result",exact:true}).click();
    await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});
    for (const [r,v] of [["t0","9"],["t1","4"],["t2","5"],["t3","6"]])
      await expect(page.locator(`#number-observation [data-number-register="${r}"] [data-read="unsigned"]`)).toHaveText(v);
    const actual=await actualGeometry(page);
    expect(Math.abs(actual.gap)).toBeLessThanOrEqual(1);
    expect(Math.abs(actual.feedback)).toBeLessThanOrEqual(16);
    expect(actual.overflow).toBe(0);expect(actual.primaryCount).toBe(1);
    expect(actual.primaryTop).toBeGreaterThanOrEqual(0);expect(actual.primaryBottom).toBeLessThanOrEqual(actual.view);
    for (const card of actual.cards) {expect(card.top).toBeGreaterThanOrEqual(0);expect(card.bottom).toBeLessThanOrEqual(actual.view);}
    await page.screenshot({path:`.artifacts/performance-pipeline-${name}-actual9.png`});
    await pipelineAt(page,3,0);
    const saved=await sourceState(page);
    await change(page,"pipeline-count",4);
    await keyboard(modelNext(page));
    await pipelineAt(page,4,1);
    expect(await sourceState(page)).toEqual(saved);
    await page.getByRole("button",{name:"Continue",exact:true}).click();
    await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});
    await expect(page.locator('#number-observation [data-number-register="t0"] [data-read="unsigned"]')).toHaveText("—");
    await pipelineAt(page,4,1);
    await fillSource(page,source);
    await expect(id(page,"source")).toHaveValue(source);
    await pipelineAt(page,4,1);
    console.log("PIPELINE_EDITED",JSON.stringify({name,t0:9,otherRegisters:[4,5,6],modelIndependent:true,geometry:actual}));
  });
}

test("7.2 stale clear, exact source download, draft/restore/undo and imported actual replay",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One full source transfer");
  test.setTimeout(180000);
  await page.goto("/lessons/five-stage-pipeline/");
  const original=await id(page,"source").inputValue(), edited=original.replace("addi t0,x0,3","addi t0,x0,11");
  const run=async()=>{await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});};
  await run();
  await expect(page.locator('#number-observation [data-number-register="t0"] [data-read="unsigned"]')).toHaveText("3");
  await fillSource(page,edited);
  await expect(id(page,"number-observation-status")).toContainText(/Source changed|Stopped/);
  await expect(page.locator('#number-observation [data-number-register="t0"] [data-read="unsigned"]')).toHaveText("—");
  if(await id(page,"stop").isEnabled())await id(page,"stop").click();
  await expect(id(page,"state-badge")).toHaveText("Stopped",{timeout:45000});
  const download=page.waitForEvent("download");
  await id(page,"download").click();
  const payload=await readFile(await (await download).path());
  expect(payload.toString()).toBe(edited);
  await page.reload();await expect(id(page,"source")).toHaveValue(edited);
  await id(page,"restore").click();await expect(id(page,"source")).toHaveValue(original);
  await expect(id(page,"restore")).toHaveText("Undo restore");
  await id(page,"restore").click();await expect(id(page,"source")).toHaveValue(edited);
  const project=await context.newPage();await project.goto("/playground/");
  await openTools(project,"projects");
  const actions=project.locator(".project-actions");
  if(!(await actions.evaluate(el=>el.open)))await actions.locator(":scope > summary").click();
  const file=project.waitForEvent("filechooser");await id(project,"import-file").click();
  await (await file).setFiles({name:"pipeline.s",mimeType:"text/plain",buffer:payload});
  await expect(id(project,"import-project-kind")).toHaveValue("program");
  await project.getByRole("button",{name:"Open imported project"}).click();
  await expect(id(project,"source")).toHaveValue(edited);
  const line=edited.split("\n").findIndex(x=>x.trim()==="inspect_result:")+2;
  await project.locator(`[data-breakpoint-line="${line}"]`).click();
  await id(project,"debug").click();
  await expect(id(project,"state-badge")).toHaveText("Paused",{timeout:45000});
  await openTools(project,"registers");
  for (const [r,v] of [["t0","11"],["t1","4"],["t2","5"],["t3","6"]])
    await expect(id(project,r+"-decimal")).toHaveText(v);
  await id(project,"continue").click();await expect(id(project,"state-badge")).toHaveText("Finished",{timeout:45000});
  console.log("PIPELINE_TRANSFER",JSON.stringify({bytes:payload.length,t0:11,exactSource:true,staleCleared:true,undo:true}));
});
test("local saved release executes actual pipeline and cache model while disconnected",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One local preview release");
  test.setTimeout(180000);
  await page.goto("/");
  await id(page,"app-status-open").click();await id(page,"download-update").click();
  await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
  try {
    await context.setOffline(true);
    await page.goto("/lessons/cache-mapping-lru/");
    await change(page,"cache-config","two-way");
    for(let i=0;i<5;i++)await keyboard(modelNext(page));
    await expect(id(page,"cache-outcome")).toHaveText("Miss");
    await expect(id(page,"cache-residents")).toHaveText("[2, 1]");
    await page.goto("/lessons/five-stage-pipeline/");
    await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});
    await expect(page.locator('#number-observation [data-number-register="t3"] [data-read="unsigned"]')).toHaveText("6");
    await keyboard(modelNext(page));await pipelineAt(page,3,1);
    await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});
    console.log("PERFORMANCE_OFFLINE",JSON.stringify({cacheTags:[2,1],actualT3:6,modelIndependent:true}));
  } finally {await context.setOffline(false);}
});
