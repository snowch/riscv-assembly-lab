// Canonical external-only chapter. Browser never executes an extension.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {setTheme} from "./theme-control.js";
import {packagedRelease} from "./packaged-release.js";
const id=(page,name)=>page.locator("#"+name);
const route=id=>"/lessons/"+id+"/";
const errors=new WeakMap();
test.beforeEach(({page})=>{const seen=[];errors.set(page,seen);page.on("pageerror",error=>seen.push(error.message));});
test.afterEach(({page})=>expect(errors.get(page)??[]).toEqual([]));
for(const theme of ["light","dark"])test("9.3 vector length external reference "+theme,async({page},info)=>{
 test.setTimeout(60000);
 if(info.project.name==="phone")await page.setViewportSize({width:360,height:800});
 await page.goto(route("vector-length"));await setTheme(page,theme);
 await expect(page.locator(".cm-content")).toBeVisible();
 await expect(page.locator(".external-target")).toContainText("There is no browser Run");
 await expect(page.locator("#run,#debug,#step")).toHaveCount(0);
 await expect(id(page,"code-runner-open")).toBeHidden();
 await expect(page.locator(".lab-header-status-announcement")).toBeHidden();
 expect(page.workers()).toHaveLength(0);
 await expect(id(page,"external-build-command")).toContainText("-march=rv64gcv -mabi=lp64d -mno-relax");
 await expect(id(page,"external-debug-command")).toContainText("info registers t0 t1 t2 t3 t4");
 await expect(page.locator(".external-record")).toContainText("Previously executed, not live");
 const actual=page.locator(".external-csr-record li");
 await expect(actual.nth(0)).toContainText("128");await expect(actual.nth(0)).toContainText("0xd0");
 await expect(actual.nth(1)).toContainText("256");
 await expect(id(page,"external-task")).toHaveText("Predict vl for AVL 11 with 128-bit VLEN. Edit t0 or LMUL, download, then build and inspect t1 and t3 externally.");
 await expect(page.locator("#external-vector-model")).toContainText("not an observed active lane");
 const initial=await page.evaluate(()=>{
   const b=s=>{const x=document.querySelector(s).getBoundingClientRect();return {t:x.top,b:x.bottom,h:x.height};};
   const first=[...document.querySelectorAll(".cm-line")].find(x=>x.textContent.trim()==="li t0,11");
   const second=[...document.querySelectorAll(".cm-line")].find(x=>x.textContent.trim().startsWith("vsetvli t1"));
   const lineBounds=x=>{const r=x.getBoundingClientRect();return {t:r.top,b:r.bottom,h:r.height};};
   return {width:innerWidth,height:innerHeight,scrollY,overflow:document.documentElement.scrollWidth-innerWidth,editor:b(".external-source-frame"),action:b("#external-download"),first:lineBounds(first),second:lineBounds(second),pitch:second.getBoundingClientRect().top-first.getBoundingClientRect().top,font:parseFloat(getComputedStyle(first).fontSize),ordered:Boolean(document.querySelector("#external-vector-model").compareDocumentPosition(document.querySelector(".external-command-region"))&Node.DOCUMENT_POSITION_FOLLOWING)};
 });
 console.log("EXTERNAL_GEOMETRY",JSON.stringify(initial));expect(initial.overflow).toBe(0);expect(initial.action.b).toBeLessThanOrEqual(initial.height);
 expect(initial.scrollY).toBe(0);expect(initial.pitch).toBeGreaterThanOrEqual(22);expect(initial.pitch).toBeLessThanOrEqual(26);expect(initial.font).toBeGreaterThanOrEqual(14);
 expect(initial.first.t).toBeGreaterThanOrEqual(initial.editor.t);expect(initial.second.b).toBeLessThanOrEqual(initial.editor.b);expect(initial.second.b).toBeLessThanOrEqual(initial.height);expect(initial.ordered).toBe(true);
 await page.screenshot({path:`.artifacts/ix-external-${info.project.name}-${theme}-initial.png`});
 const source=await id(page,"external-source").inputValue(),edited=source.replace("li t0,11","li t0,3");
 await page.locator(".cm-content").fill(edited);
 const download=page.waitForEvent("download");
 if(info.project.name==="phone")await id(page,"external-download").tap();else {await id(page,"external-download").focus();await id(page,"external-download").press("Enter");}
 expect((await readFile(await (await download).path())).toString()).toBe(edited);
 await expect(actual.nth(0)).toContainText("AVL 11");
 if(info.project.name==="phone")await id(page,"external-restore").tap();else await id(page,"external-restore").click();
 await expect(id(page,"external-source")).toHaveValue(source);
 await expect(id(page,"model-range")).toContainText("VLMAX = 4; permitted vl = 4");
 await id(page,"model-vlen").selectOption("256");await expect(id(page,"model-range")).toContainText("VLMAX = 8; permitted vl = 6–8");
 await expect(page.locator("#model-slots .active")).toHaveCount(6);await expect(page.locator("#model-slots .permitted")).toHaveCount(2);
 await id(page,"model-lmul").selectOption("2");await expect(id(page,"model-range")).toContainText("VLMAX = 16; permitted vl = 11");
 await expect(page.locator("#model-slots .active")).toHaveCount(11);await expect(page.locator("#model-slots .inactive")).toHaveCount(5);
 await id(page,"model-avl").selectOption("0");await expect(id(page,"model-range")).toContainText("permitted vl = 0");
 await expect(page.locator("#model-slots .active")).toHaveCount(0);
 await id(page,"model-avl").selectOption("11");await id(page,"model-lmul").selectOption("1");
 await page.locator(".external-record").evaluate(el=>el.scrollIntoView({block:"start"}));
 await page.screenshot({path:`.artifacts/ix-external-${info.project.name}-${theme}-recorded.png`});
 await id(page,"external-vector-model").evaluate(el=>el.scrollIntoView({block:"start"}));
 const modelGeometry=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect();return {height:innerHeight,controls:b(".external-model-controls").bottom,range:b("#model-range").bottom,slots:b("#model-slots").bottom};});
 expect(modelGeometry.controls).toBeLessThanOrEqual(modelGeometry.height);expect(modelGeometry.range).toBeLessThanOrEqual(modelGeometry.height);expect(modelGeometry.slots).toBeLessThanOrEqual(modelGeometry.height);
 console.log("MODEL_GEOMETRY",JSON.stringify(modelGeometry));
 await page.screenshot({path:`.artifacts/ix-external-${info.project.name}-${theme}-model.png`});
 // Adjacent practice copy and expected specification table are learner-visible,
 // not embedded lesson data or previous native observations.
 const practice=page.getByRole("region",{name:"Edit and compare"});
 await expect(practice.getByText("In vsetvli, ta means tail agnostic and ma means mask agnostic. Inactive destination elements under these policies need not preserve their previous values; do not predict or grade their contents. Change the number in li t0,11 to change AVL. Change m1 to m2 to group two vector registers. Download and rebuild; compare t1 (returned vl), t3 (CSR vl) and t4 (raw vtype).",{exact:true})).toBeVisible();
 await expect(practice.getByText("The table is expected specification math for SEW32: each AVL column gives the permitted vl (t1 and t3). It is not recorded or live machine state.",{exact:true})).toBeVisible();
 const fresh=practice.getByRole("region",{name:"Expected fresh readings"});
 await expect(fresh.getByRole("table")).toBeVisible();
 expect(await fresh.locator("thead th").allTextContents()).toEqual(["VLEN (bits)","LMUL","AVL 0","AVL 1","AVL 3","AVL 16","Expected raw vtype"]);
 expect(await fresh.locator("tbody tr").evaluateAll(rows=>rows.map(row=>[...row.cells].map(cell=>cell.textContent)))).toEqual([
  ["128","m1","0","1","3","4","0xd0"],["128","m2","0","1","3","8","0xd1"],
  ["256","m1","0","1","3","8","0xd0"],["256","m2","0","1","3","16","0xd1"]]);
 await fresh.focus();await expect(fresh).toBeFocused();
 await id(page,"model-vlen").selectOption("256");await id(page,"model-lmul").selectOption("2");
 await id(page,"model-avl").focus();await id(page,"model-avl").press("End");
 await expect(id(page,"model-avl")).toHaveValue("16");await expect(id(page,"model-range")).toContainText("permitted vl = 16");
 await expect(actual.nth(0)).toContainText("AVL 11");
 expect(page.workers()).toHaveLength(0);
});
test("coherent external routes retain explicit commands and complete independent draft source",async({page},info)=>{
 test.skip(info.project.name!=="desktop");
 test.setTimeout(90000);
 for(const name of ["zbb-bit-operations","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"]){
  await page.goto(route(name));await expect(page.locator(".cm-content")).toBeVisible();
  await expect(page.locator("#run,#debug,#step")).toHaveCount(0);
  expect(page.workers()).toHaveLength(0);
  const original=await id(page,"external-source").inputValue();
  expect(original).toMatch(/li a7,93/);
  await expect(id(page,"external-build-command")).toContainText("qemu-riscv64");
  await expect(id(page,"external-debug-command")).toContainText("break inspect_result");
  await expect(page.locator(".external-record")).toContainText("Previously executed, not live");
  await expect(page.locator("#external-vector-model")).toHaveCount(0);
  if(name==="zbb-bit-operations"){
   await expect(page.locator(".external-bit-groups mark")).toHaveCount(2);
   await expect(page.locator(".external-record")).toContainText("8000 0000 0000 0001");
  }
  if(name==="vector-mask-strip-mining"){
   expect(await id(page,"external-draft").locator("option").evaluateAll(options=>options.map(o=>o.value))).toEqual(["explore","exercise","preservation","scalar"]);
   expect(original).toContain("advance:");
   await expect(id(page,"external-debug-command")).toContainText("break advance");
   await id(page,"external-draft").selectOption("exercise");
   const zero=await id(page,"external-source").inputValue();
   expect(zero).toContain("li t1,0");
   await expect(page.locator("[data-external-recording=exercise]")).toBeVisible();
   await page.locator("[data-external-recording=exercise]").evaluate(el=>el.scrollIntoView({block:"start"}));
   await page.screenshot({path:".artifacts/ix95-safe-repair-recorded.png"});
   const repaired=zero.replace("li t1,0","slli t1,t0,2");
   await page.locator(".cm-content").fill(repaired);
   await expect(id(page,"external-source")).toHaveValue(repaired);
   await expect(page.locator("[data-external-recording=exercise]")).toContainText("zero stride safely repeats");
   const pending=page.waitForEvent("download");await id(page,"external-download").click();
   expect((await readFile(await (await pending).path())).toString()).toBe(repaired);
   await id(page,"external-draft").selectOption("preservation");
   const actual=await id(page,"external-source").inputValue();
   expect(actual).toContain("out: .word -99,-99,-99,-99,-99,-99,-99,-99");
   await expect(id(page,"external-debug-command")).toContainText("x/8dw &out");
   await expect(id(page,"external-debug-command")).toContainText("info registers vl vtype");
   await expect(page.locator("[data-external-recording=preservation]")).toContainText("10, 10, 7, 7, -99, -99, -99, -99");
   await page.locator("[data-external-recording=preservation]").evaluate(el=>el.scrollIntoView({block:"start"}));
   await page.screenshot({path:".artifacts/ix95-preservation-recorded.png"});
   await id(page,"external-draft").selectOption("exercise");
   await expect(id(page,"external-source")).toHaveValue(repaired);
   await id(page,"external-restore").click();await expect(id(page,"external-source")).toHaveValue(zero);
   await id(page,"external-restore").click();await expect(id(page,"external-source")).toHaveValue(repaired);
   await page.reload();await id(page,"external-draft").selectOption("exercise");await expect(id(page,"external-source")).toHaveValue(repaired);
  }
  if(name==="scalar-vector-add"){
   await expect(id(page,"external-draft").locator("option[value=reference]")).toHaveAttribute("disabled","");
   await expect(id(page,"external-task")).toHaveText("With the original n=11, run the intentionally safe in-bounds subtraction mismatch externally. Compare the scalar and vector output buffers before repair. Replace vsub.vv with vadd.vv, then download and rebuild.");
   await expect(page.locator(".external-record")).toContainText("Recorded results use the repaired reference, not the unmodified subtraction attempt");
   const practice=page.getByRole("region",{name:"Edit and compare"});
   await expect(practice.getByText("Expected original n=11: scalar output is eleven 12s; the subtraction starter vector output is -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10. After repair both outputs are eleven 12s; both guards stay unchanged.",{exact:false})).toBeVisible();
   const procedure=id(page,"external-array-procedure");
   await expect(procedure).toBeVisible();
   await expect(procedure).toContainText("For n=0, 1, 5 and 11, keep the original eleven-word input arrays and both eleven-word output buffers");
   await expect(procedure).toContainText("Change both li a3,11 counts to n. After repair, the first n output words equal 12; the remaining words stay zero.");
   await expect(procedure).toContainText("For n=17, set a[i]=i and b[i]=-2*i for i=0..16.");
   await expect(procedure).toContainText("scalar_out: .zero 68");
   await expect(procedure).toContainText("vector_out: .zero 68");
   await expect(procedure).toContainText("set both li a3,17 counts");
   await expect(procedure).toContainText("x/17dw &scalar_out");
   await expect(procedure).toContainText("x/17dw &vector_out");
   await expect(procedure).toContainText("2147483647 and -1");
   await expect(procedure).toContainText("-2147483648 (raw 0x80000000) and 0");
   await expect(practice.getByText("Finish check:",{exact:false})).toContainText("both output buffers equal element-by-element");
   await expect(practice.getByText("Finish check:",{exact:false})).toContainText("0x13579bdf and 0x2468ace0");
   await expect(practice).toContainText("12 × n logical bytes");
   const expected=practice.getByRole("region",{name:"Expected fresh readings"});
   expect(await expected.locator("tbody tr").evaluateAll(rows=>rows.map(row=>[...row.cells].map(cell=>cell.textContent)))).toEqual([
    ["0","Original arrays; all 11 words zero"],["1","Original arrays; first word 12, remaining 10 zero"],
    ["5","Original arrays; first 5 words 12, remaining 6 zero"],["11","Original arrays; all 11 words 12"],
    ["17","a[i]=i, b[i]=-2*i for i=0..16; both 17-word outputs 0, -1, ..., -16"],
    ["2 (modulo boundary)","2147483647 + 1, -1 + 1; first two words -2147483648 (raw 0x80000000), 0; remaining 9 zero"]]);
   const repaired=original.replace("vsub.vv","vadd.vv");
   await page.locator(".cm-content").fill(repaired);
   await expect(id(page,"external-source")).toHaveValue(repaired);
   await expect(id(page,"external-draft").locator("option[value=reference]")).not.toHaveAttribute("disabled","");
   await expect(id(page,"external-debug-command")).toContainText("x/11dw &scalar_out");
   const extended=repaired.replace(/^a: \.word .*$/m,"a: .word "+Array.from({length:17},(_,i)=>i).join(","))
    .replace(/^b: \.word .*$/m,"b: .word "+Array.from({length:17},(_,i)=>-2*i).join(","))
    .replaceAll(".zero 44",".zero 68").replaceAll("li a3,11","li a3,17");
   await page.locator(".cm-content").fill(extended);
   await expect(id(page,"external-debug-command")).toContainText("x/17dw &scalar_out");
   await expect(id(page,"external-debug-command")).toContainText("x/17dw &vector_out");
   const currentDownload=page.waitForEvent("download");await id(page,"external-download").click();
   expect((await readFile(await (await currentDownload).path())).toString()).toBe(extended);
   await id(page,"external-draft").selectOption("reference");await expect(id(page,"external-source")).toHaveValue(repaired);
   await id(page,"external-draft").selectOption("blank");await expect(id(page,"external-source")).toHaveValue("");
   await id(page,"external-draft").selectOption("explore");await expect(id(page,"external-source")).toHaveValue(extended);
   expect(page.workers()).toHaveLength(0);
  }
 }
 await page.goto(route("zbb-bit-operations"));
 const original=await id(page,"external-source").inputValue();
 const edited=original.replace("0x8000000000000001","0x10");
 await page.locator(".cm-content").fill(edited);await expect(id(page,"external-source")).toHaveValue(edited);
 const pending=page.waitForEvent("download");await id(page,"external-download").click();
 const payload=await readFile(await (await pending).path());expect(payload.toString()).toBe(edited);
 await id(page,"external-draft").selectOption("scalar");await expect(id(page,"external-source")).not.toHaveValue(edited);
 await expect(id(page,"external-build-command")).toContainText("-march=rv64gc -mabi=lp64d");
 await id(page,"external-draft").selectOption("explore");await expect(id(page,"external-source")).toHaveValue(edited);
 await id(page,"external-restore").click();await expect(id(page,"external-source")).toHaveValue(original);
 await id(page,"external-restore").click();await expect(id(page,"external-source")).toHaveValue(edited);
 const dialog=page.waitForEvent("filechooser");await id(page,"external-import").click();
 await (await dialog).setFiles({name:"lesson.s",mimeType:"text/plain",buffer:payload});
 await expect(id(page,"external-source")).toHaveValue(edited);
 await expect(id(page,"external-save")).toContainText("nothing was executed");
 await page.reload();await expect(id(page,"external-source")).toHaveValue(edited);
});
test("saved external reference remains editable offline without running",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop");test.setTimeout(180000);
 const pack=await packagedRelease(context);
 try{
  await page.goto(pack.base+"/");await expect(id(page,"code-runner-open")).toBeVisible();await id(page,"app-status-open").click();await id(page,"download-update").click();
  await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
  await context.setOffline(true);await page.goto(pack.base+route("vector-length"));
  expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  await expect(page.locator(".cm-content")).toBeVisible();
  const source=await id(page,"external-source").inputValue();
  const edited=source.replace("li t0,11","li t0,3");
  await page.locator(".cm-content").fill(edited);await expect(id(page,"external-source")).toHaveValue(edited);
  await expect(page.locator(".external-record")).toContainText("Previously executed, not live");
  const pending=page.waitForEvent("download");await id(page,"external-download").click();
  expect((await readFile(await (await pending).path())).toString()).toBe(edited);
  expect(page.workers()).toHaveLength(0);
 }finally{await pack.close();}
});
