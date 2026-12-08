// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

test("one editor supplies the same current code to real browser execution and Pico 2 download", async ({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/hello-world/");
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  await expect(page.locator("#pico-companion-source")).toHaveCount(0);
  const starter=await page.locator("#source").inputValue();
  const edited=starter.replace("Hello, RISC-V!","One editor, two targets!");
  await fillSource(page,edited);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  await expect(page.locator("#console")).toHaveJSProperty("textContent","One editor, two targets!\n");
  const downloads = [];
  page.on("download", file => downloads.push(file));
  await page.getByRole("button", { name: "Compile for Pico 2" }).click();
  const link=page.locator("#pico-companion-download");
  await expect(link).toBeVisible({timeout:35000});

  expect(downloads).toHaveLength(0);
  const saved = page.waitForEvent("download");
  await link.click();
  const downloaded=await saved;
  expect(downloaded.suggestedFilename()).toBe("hello-world-pico2.uf2");
  const bytes=await readFile(await downloaded.path());
  expect(bytes.readUInt32LE(0)).toBe(0x0a324655);
  expect(bytes.readUInt32LE(512+28)).toBe(0xe48bff5a);
  const flash=Buffer.concat(Array.from({length:bytes.length/512-1},(_,i)=>bytes.subarray((i+1)*512+32,(i+1)*512+288)));
  expect(flash.includes(Buffer.from("One editor, two targets!\n"))).toBe(true);
  await expect(page.locator("#source")).toHaveValue(edited);
  await fillSource(page,"not_an_instruction");
  await expect(link).toBeHidden();
  await page.locator("#pico-companion-build").click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText(/unrecognized opcode/i,{timeout:35000});
  await expect(link).toBeHidden();
});

test("memory-report firmware builds from one editor and names the fixed ranges", async ({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/bounded-strings/");
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  await expect(page.locator(".run-actions #pico-companion-build")).toBeVisible();
  await expect(page.locator("#pico-support-code")).toHaveText("");
  const starter=await page.locator("#source").inputValue();
  await page.locator(".pico-target-details > summary").click();
  await page.locator("#pico-support-details > summary").click();
  await expect(page.locator("#pico-support-code")).toContainText(".Lboard_copy_0:");
  await expect(page.locator("#pico-support-code")).toContainText("The current editor source is inserted here, unchanged.");
  await expect(page.locator("#source")).toHaveValue(starter);
  await page.locator(".pico-target-details > summary").click();
  const edited=starter.replace("72,105,0","65,66,0");
  await fillSource(page,edited);
  await page.locator("#pico-companion-build").click();
  const link=page.locator("#pico-companion-download");
  await expect(link).toBeVisible({timeout:35000});
  await expect(page.locator("#pico-companion-status")).toContainText("the bytes at source, dest, guard at exit");
  const saved=page.waitForEvent("download");
  await link.click();
  const d=await saved;
  const bytes=await readFile(await d.path());
  expect(bytes.readUInt32LE(512+28)).toBe(0xe48bff5a);
  const flash=Buffer.concat(Array.from({length:bytes.length/512-1},(_,i)=>bytes.subarray((i+1)*512+32,(i+1)*512+288)));
  expect(flash.includes(Buffer.from([65,66,0,81,82,83,84,85]))).toBe(true);
  for (const label of ["source","dest","guard"]) expect(flash.includes(Buffer.from(label+": \0"))).toBe(true);
  await expect(page.locator("#source")).toHaveValue(edited);
  await fillSource(page,edited.replaceAll("guard","other_guard"));
  await expect(link).toBeHidden();
  await page.locator("#pico-companion-build").click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText(/undefined reference/i,{timeout:35000});
  await expect(link).toBeHidden();
});

test("Pico assembly project includes current non-entry file edits and rejects the wrong linker script",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/object-unresolved-symbols/");
  const picker=page.locator("#project-file-picker"), build=page.locator("#pico-companion-build");
  const uf2=page.locator("#pico-companion-download"), elf=page.locator("#pico-companion-elf");
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  await build.click();
  await expect(uf2).toBeVisible({timeout:35000});
  await expect(elf).toBeVisible();
  const saved=page.waitForEvent("download");await elf.click();const original=await readFile(await (await saved).path());
  expect(original.subarray(0,5)).toEqual(Buffer.from([0x7f,0x45,0x4c,0x46,1]));
  await picker.selectOption("double.s");
  const helper=await page.locator("#source").inputValue();
  await fillSource(page,helper.replace(".globl double_value",".globl wrong_name").replace("double_value:","wrong_name:"));
  await picker.selectOption("start.s");
  await expect(uf2).toBeHidden();await expect(elf).toBeHidden();
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText(/undefined reference/i,{timeout:35000});
  await picker.selectOption("double.s");
  await fillSource(page,helper.replace("add a0,a0,a0","addi a0,a0,9"));
  await picker.selectOption("start.s");
  await build.click();await expect(elf).toBeVisible({timeout:35000});
  const changedFile=page.waitForEvent("download");await elf.click();const changed=await readFile(await (await changedFile).path());
  expect(changed.equals(original)).toBe(false);
  await picker.selectOption("user.ld");
  await fillSource(page,(await page.locator("#source").inputValue())+"\n/* edited browser linker */\n");
  await expect(uf2).toBeHidden();await expect(elf).toBeHidden();
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText("Restore the browser script");
  await expect(uf2).toBeHidden();await expect(elf).toBeHidden();
});

test("known broken return is not offered as a successful firmware build",async({page})=>{
  await page.goto("/lessons/nested-call-repair/");
  const build=page.locator("#pico-companion-build");
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText("Repair both target branches");
  await expect(page.locator("#pico-companion-download")).toBeHidden();
  let code=await page.locator("#source").inputValue();
  code=code.replace(".ifndef LAB_PICO2\n    nop",".ifndef LAB_PICO2\n    sd ra, 8(sp)");
  await fillSource(page,code);
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText("Repair both target branches");
  await expect(page.locator("#pico-companion-download")).toBeHidden();
  code=code.replace(".else\n    nop\n.endif",".else\n    sw ra, 8(sp)\n.endif");
  await fillSource(page,code);
  await build.click();
  await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
});

test("reservation Pico build is explicitly single-hart and invalidates on draft switch",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/lessons/reservation-retry/");
  const build=page.locator("#pico-companion-build"), download=page.locator("#pico-companion-download");
  await expect(build).toBeHidden();
  await expect(page.locator("#pico-draft-unavailable")).toBeVisible();
  await page.locator('[data-chapter-draft="single"]').first().click();
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  expect(await page.locator("#source").inputValue()).toContain("lr.w.aq");
  await build.click();
  await expect(download).toBeVisible({timeout:35000});
  await expect(page.locator("#pico-companion-elf")).toBeVisible();
  await page.locator('[data-chapter-draft="explore"]').first().click();
  await expect(download).toBeHidden();
  await expect(build).toBeHidden();
});

test("Pico report scope follows the selected leaf-call draft",async({page})=>{
  await page.goto("/lessons/leaf-call/");
  const build=page.locator("#pico-companion-build");
  await expect(build).toBeEnabled();
  await expect(page.locator(".pico-scope").first()).toContainText("Run and inspect in the browser");
  await page.locator('[data-chapter-draft="helper-stdout"]').first().click();
  await expect(build).toBeHidden();
  await expect(page.locator("#pico-draft-unavailable")).toBeVisible();
});

test("external Zbb editor builds current board branch, not the old Linux-only source",async({page})=>{
  await page.goto("/lessons/zbb-bit-operations/");
  const build=page.locator("#pico-companion-build"), uf2=page.locator("#pico-companion-download");
  await expect(page.locator("#run")).toHaveCount(0);
  const code=await page.locator("#external-source").inputValue();
  await expect(build).toBeEnabled();
  await page.locator(".cm-content").fill(code.replace("0x80000001","0x10"));
  await build.click();
  await expect(uf2).toBeVisible({timeout:35000});
  await page.locator("#external-draft").selectOption("scalar");
  await expect(build).toBeHidden();await expect(uf2).toBeHidden();
  await page.locator("#external-draft").selectOption("explore");
  await page.locator(".cm-content").fill(code.replace(/\.ifndef LAB_PICO2\n([\s\S]*?)\n\.else\n[\s\S]*?\n\.endif/g,"$1"));
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText("lacks the visible Pico target");
  await expect(uf2).toBeHidden();
});

test("scalar/vector board build preserves the external exercise and bounded scalar allocation",async({page})=>{
  await page.goto("/lessons/scalar-vector-add/");
  const build=page.locator("#pico-companion-build"),uf2=page.locator("#pico-companion-download");
  await build.click();await expect(uf2).toBeVisible({timeout:35000});
  const code=await page.locator("#external-source").inputValue();
  await page.locator(".cm-content").fill(code.replaceAll("li a3,11","li a3,17"));
  await expect(uf2).toBeHidden();await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText("counts 0–11");
  await expect(uf2).toBeHidden();
});

test("binary32 field extraction keeps the conceptual model and runs one shared source",async({page})=>{
  await page.goto("/lessons/read-binary32/");
  await expect(page.locator('[data-float-bits="32"]')).toBeVisible();
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
  await page.locator("#pico-companion-build").click();
  await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
});

test("fixed-point calibration uses literal integer results without unlocking the floating reference",async({page})=>{
  await page.goto("/lessons/numerical-calibration/");
  const build=page.locator("#pico-companion-build");
  await expect(build).toBeHidden();
  await page.locator('[data-chapter-draft="fixed"]').first().click();
  await expect(build).toBeEnabled();
  await page.locator("#run").click();
  await expect(page.locator("#fp-result")).toContainText("t1 52 · t2 52 · a1 0 · a2 0",{timeout:60000});
  await expect(page.locator("#fp-heading")).toHaveText("Actual integer fixed-point observations");
  await build.click();await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
  await page.locator('[data-chapter-draft="explore"]').first().click();
  await expect(build).toBeHidden();
  await expect(page.locator("#fp-result")).toBeHidden();
});

test("multicore firmware builds the current visible peer entry and invalidates stale downloads",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/lessons/two-harts-shared-word/");
  const build=page.locator("#pico-companion-build"), download=page.locator("#pico-companion-download");
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  const starter=await page.locator("#source").inputValue();
  expect(starter).toContain("multicore_launch_core1");
  await build.click();
  await expect(download).toBeVisible({timeout:35000});
  await fillSource(page,starter.replaceAll("multicore_launch_core1","missing_peer_launch"));
  await expect(download).toBeHidden();
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText(/undefined reference/i,{timeout:35000});
});

test("timer callback firmware uses the current visible SDK alarm source",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/lessons/trap-save-restore/");
  const build=page.locator("#pico-companion-build"), download=page.locator("#pico-companion-download");
  await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
  const starter=await page.locator("#source").inputValue();
  expect(starter).toContain("hardware_alarm_set_callback");
  await build.click();
  await expect(download).toBeVisible({timeout:35000});
  await fillSource(page,starter.replaceAll("hardware_alarm_set_callback","missing_alarm_callback"));
  await expect(download).toBeHidden();
  await build.click();
  await expect(page.locator("#pico-companion-diagnostics")).toContainText(/undefined reference/i,{timeout:35000});
});

test("ordered message passing retains the conceptual model and uses a real two-hart shared source",async({page})=>{
 test.setTimeout(120000);
 await page.goto("/lessons/rvwmo-message-passing/");
 await expect(page.locator("#ordering-model")).toBeVisible();
 await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
 const source=await page.locator("#source").inputValue();
 await fillSource(page,source.replace("MESSAGE,42","MESSAGE,-7"));
 await page.locator("#run").click();
 await expect(page.locator("#pair-memory")).toContainText("Received value -7",{timeout:60000});
 await expect(page.locator("#pair-memory")).toContainText("H0 1 · H1 1");
 await page.locator("#pico-companion-build").click();
 const dl=page.locator("#pico-companion-download");
 await expect(dl).toBeVisible({timeout:35000});
 await fillSource(page,source.replace("MESSAGE,42","MESSAGE,99"));
 await expect(dl).toBeHidden();
});

test("mixed C project compiles the current non-entry C source with real RV32 GCC",async({page})=>{
 test.setTimeout(180000);
 await page.goto("/lessons/c-assembly-interoperability/");
 const picker=page.locator("#project-file-picker"), build=page.locator("#pico-companion-build"), uf2=page.locator("#pico-companion-download"), elf=page.locator("#pico-companion-elf");
 await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
 await build.click();await expect(elf).toBeVisible({timeout:100000});
 const save1=page.waitForEvent("download");await elf.click();const before=await readFile(await (await save1).path());
 await picker.selectOption("calculate.c");
 const c=await page.locator("#source").inputValue();
 await fillSource(page,c.replace("* 2","* 3"));
 await expect(uf2).toBeHidden();
 await build.click();await expect(elf).toBeVisible({timeout:100000});
 const save2=page.waitForEvent("download");await elf.click();const after=await readFile(await (await save2).path());
 expect(after[4]).toBe(1);expect(after.equals(before)).toBe(false);
 await fillSource(page,c.replaceAll("asm_add","undefined_asm_add"));await expect(uf2).toBeHidden();
 await build.click();await expect(page.locator("#pico-companion-diagnostics")).toContainText(/undefined reference/i,{timeout:100000});
 await expect(uf2).toBeHidden();
});

test("SDK project builds current C and assembly, rejects changed host configuration",async({page})=>{
 test.setTimeout(180000);
 await page.goto("/lessons/rv32-sum/");
 const picker=page.locator("#project-file-picker"), build=page.locator("#pico-companion-build"), uf2=page.locator("#pico-companion-download"), elf=page.locator("#pico-companion-elf");
 await expect(page.locator("#run")).toHaveCount(0);
 await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
 await build.click();await expect(elf).toBeVisible({timeout:100000});
 const first=page.waitForEvent("download");await elf.click();const before=await readFile(await (await first).path());
 const source=await page.locator("#source").inputValue();await fillSource(page,source.replace("{-3,7,2}","{5,-2,9}"));
 await expect(uf2).toBeHidden();await build.click();await expect(elf).toBeVisible({timeout:100000});
 const second=page.waitForEvent("download");await elf.click();const after=await readFile(await (await second).path());
 expect(after[4]).toBe(1);expect(after.equals(before)).toBe(false);
 await picker.selectOption("lab.S");
 const asm=await page.locator("#source").inputValue();
 await fillSource(page,"#define EXTRA 3\n"+asm.replace("add t0,t0,t1","add t0,t0,t1\n    addi t0,t0,EXTRA"));
 await expect(uf2).toBeHidden();await build.click();await expect(elf).toBeVisible({timeout:100000});
 const third=page.waitForEvent("download");await elf.click();const assembled=await readFile(await (await third).path());
 expect(assembled.equals(after)).toBe(false);
 await picker.selectOption("CMakeLists.txt");await fillSource(page,(await page.locator("#source").inputValue())+"\n# edited build configuration\n");
 await expect(uf2).toBeHidden();await build.click();await expect(page.locator("#pico-companion-diagnostics")).toContainText("Restore those files");
 await expect(uf2).toBeHidden();
});

test("linker placement starter compares the actual board addresses and rejects edited browser layout",async({page})=>{
 test.setTimeout(90000);await page.goto("/lessons/linker-scripts-placement/");
 const picker=page.locator("#project-file-picker"), build=page.locator("#pico-companion-build"), uf2=page.locator("#pico-companion-download");
 const starter=await page.locator("#source").inputValue();await fillSource(page,starter.replace(".dword 19",".dword -1"));
 await build.click();await expect(uf2).toBeVisible({timeout:35000});
 await expect(page.locator("#pico-companion-elf")).toBeVisible();
 await picker.selectOption("layout.ld");await fillSource(page,(await page.locator("#source").inputValue()).replace("0x12000","0x16000"));
 await expect(uf2).toBeHidden();await build.click();await expect(page.locator("#pico-companion-diagnostics")).toContainText("Restore the browser script");
 await page.locator('[data-chapter-draft="exercise"]').first().click();await expect(build).toBeHidden();
});

test("binary64 midpoint integer decision preserves the conceptual model and one editor",async({page})=>{
 test.setTimeout(90000);await page.goto("/lessons/precision-binary64-rounding/");
 await expect(page.locator('[data-float-bits="64"]')).toBeVisible();
 await expect(page.locator(".source-code-editor .cm-content")).toHaveCount(1);
 const starter=await page.locator("#source").inputValue();await fillSource(page,starter.replace("LOW,0","LOW,1"));
 await page.locator("#run").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(page.locator("#t4-decimal")).toHaveText("2");await expect(page.locator("#t3-decimal")).toHaveText("1");
 await page.locator("#pico-companion-build").click();await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
});

test("optional conceptual comparisons actually execute edited source and build the same source for Pico 2",async({page})=>{
  test.setTimeout(240000);
  const examples=[
    ["branch-prediction-model","1,1,1,0,1,1,1,0,1,1,1,0","0,0,0,0,0,0,0,0,0,0,0,0",{s2:0,s3:0}],
    ["memory-hierarchy-locality","li t2,4","li t2,3",{s1:4,s2:1}],
    ["cache-mapping-lru","0,64,0,64,32,0,64","0,0,0,0,0,0,0",{s2:1,s3:1}],
    ["cache-write-policies","li s0,0","li s0,2",{s3:2,s4:2}],
    ["coherence-consistency","li t0,0","li t0,1",{s0:1,s1:1,s2:1,s3:1}],
    ["sv39-page-walk","0x41234567","0x41234000",{s0:1,s1:9,s2:52,s3:11255808}],
    ["tlb-sfence","li t0,0","li t0,1",{s0:2748,s1:3567,s2:3567}]
  ];
  for(const [route,oldValue,newValue,expected] of examples){
    await page.goto("/lessons/"+route+"/");
    await expect(page.locator(".cm-content")).toHaveCount(1);
    const original=await page.locator("#source").inputValue(),edited=original.replace(oldValue,newValue);
    expect(edited).not.toBe(original);
    await fillSource(page,edited);
    await page.locator("#run").click();
    await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
    await page.locator("#tab-registers").click();
    for(const [register,value] of Object.entries(expected))await expect(page.locator("#"+register+"-decimal")).toHaveText(String(value));
    await page.locator("#pico-companion-build").click();
    await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
    await expect(page.locator("#source")).toHaveValue(edited);
  }
});

test("native floating and vector drafts stay available; optional integer and scalar choices build",async({page})=>{
  test.setTimeout(240000);
  for(const [route,result] of [["fp-load-store","t2 0x3fc00000"],["fp-arithmetic-rounding","s2 4"],["hard-float-call","s1 20"]]){
    await page.goto("/lessons/"+route+"/");
    await expect(page.locator("#pico-companion-build")).toBeHidden();
    await page.locator('[data-chapter-draft="integer"]').filter({visible:true}).first().click();
    await expect(page.locator(".cm-content")).toHaveCount(1);
    await page.locator("#run").click();
    await expect(page.locator("#fp-result")).toContainText(result,{timeout:60000});
    await page.locator("#pico-companion-build").click();
    await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
  }
  for(const route of ["vector-length","vector-load-add-store","vector-mask-strip-mining"]){
    await page.goto("/lessons/"+route+"/");
    await expect(page.locator("#pico-companion-build")).toBeHidden();
    await page.locator("#external-draft").selectOption("scalar");
    await expect(page.locator(".cm-content")).toHaveCount(1);
    await expect(page.locator("#external-build-command")).toContainText("-march=rv64gc ");
    await expect(page.locator("#external-debug-command")).toContainText("break inspect_result");
    await page.locator("#pico-companion-build").click();
    await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
  }
});

test("opening Pico appendix shows exact lesson support and preserves the current draft",async({page})=>{
  test.setTimeout(120000);
  const {picoTargetSupport}=await import("../../site/pico2/shared-source.js");
  const contracts=JSON.parse(await readFile(new URL("../../content/pico2/companions.json",import.meta.url),"utf8"));
  for(const id of ["hello-world"]){
    await page.goto("/lessons/"+id+"/");
    await expect(page.locator("#pico-companion-build")).toBeEnabled();
    const edited=await page.locator("#source").inputValue()+"\n# Appendix review draft\n";
    await fillSource(page,edited);
    await expect(page.locator("#source")).toHaveValue(edited);
    await expect(page.locator("#pico-support-code")).toHaveCount(0);
    const appendixLink=page.getByRole("link",{name:"Technical appendix: How code runs on Pico 2"});
    await expect(appendixLink).toHaveCount(1);
    await expect(appendixLink).toBeVisible();
    await appendixLink.click();
    await expect(page).toHaveURL(new RegExp("/pico2/how-code-runs.html#"+id+"$"));
    const section=page.locator("#"+id), disclosure=section.locator("details");
    await expect(disclosure).not.toHaveAttribute("open","");
    await disclosure.locator("summary").click();
    const {prefix,suffix}=picoTargetSupport(contracts[id].outputs,contracts[id].memory);
    await expect(section.locator("pre code")).toHaveJSProperty("textContent",prefix+"\n# The current editor source is inserted here, unchanged.\n"+suffix+"\n");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await disclosure.locator("summary").click();
    await section.getByRole("link",{name:"Return to lesson"}).click();
    await expect(page.locator("#source")).toHaveValue(edited);
    await page.locator("#pico-companion-build").click();
    await expect(page.locator("#pico-companion-download")).toBeVisible({timeout:35000});
    await expect(page.locator("#pico-companion-status")).toContainText("UF2 ready. After loading it on Pico 2");
  }
});

test("stepper Playground export carries current edits and the lesson register report", async ({page}) => {
  await page.goto("/lessons/meet-the-machine/");
  await expect(page.locator("#pico-companion-build")).toHaveCount(0);
  const starter = await page.locator("#source").inputValue();
  const edited = starter.replace("t1, x0, 4", "t1, x0, 9");
  expect(edited).not.toEqual(starter);
  await fillSource(page, edited);
  await page.getByRole("button", {name:/Open a copy in Playground/}).click();
  await expect(page).toHaveURL(/\/playground\/$/);
  await expect(page.locator("#source")).toHaveValue(edited);
  const download = page.locator("#pico-companion-download");
  await page.locator("#pico-companion-build").click();
  await expect(download).toBeVisible({timeout:35000});
  await expect(download).toHaveAttribute("download", "meet-the-machine-pico2.uf2");
  await expect(page.locator("#pico-companion-status")).toContainText("t0, t1 and t2");
  await fillSource(page, "invalid_instruction");
  await expect(download).toBeHidden();
});
