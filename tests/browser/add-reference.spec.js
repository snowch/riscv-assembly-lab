// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {setTheme} from "./theme-control.js";
const starter=await readFile(new URL("../../content/opening/add-inside-processor.s",import.meta.url),"utf8");
const field=(page,id)=>page.locator("#add-"+id);
async function editLine(page,n,replacement){
  const editor=page.locator(".cm-content");
  await editor.press("Control+Home");
  for(let i=1;i<n;i++)await editor.press("ArrowDown");
  await editor.press("End");
  const original=(await page.locator("#source").inputValue()).split("\n")[n-1];
  for(let i=0;i<original.length;i++)await editor.press("Shift+ArrowLeft");
  await page.keyboard.insertText(replacement);
}
async function before(page,a,b){
  await page.locator("#debug").click();
  await expect(field(page,"observation")).toContainText("Paused before ADD",{timeout:45000});
  await expect(field(page,"before-t0")).toHaveText(String(a));
  await expect(field(page,"before-t1")).toHaveText(String(b));
  await expect(field(page,"before-t2")).toHaveText(/^-?\d+$/);
  await expect(field(page,"before-pc")).toHaveText(await field(page,"address").textContent());
  await expect(field(page,"after-t2")).toHaveText("—");
  await expect(field(page,"machine-word")).toHaveText("0x006283b3");
  await expect(field(page,"machine-bytes")).toHaveText("b3 83 62 00");
}
async function after(page,a,b,sum){
  const pc=BigInt(await field(page,"before-pc").textContent());
  await page.locator("#step").click();
  await expect(field(page,"observation")).toHaveText("Observed one machine instruction after ADD.",{timeout:45000});
  await expect(field(page,"after-pc")).toHaveText("0x"+(pc+4n).toString(16));
  await expect(field(page,"after-t0")).toHaveText(String(a));
  await expect(field(page,"after-t1")).toHaveText(String(b));
  await expect(field(page,"after-t2")).toHaveText(String(sum));
}
test("complete ADD, real state and separately controlled conceptual model",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/lessons/add-inside-processor/");
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(field(page,"break-before")).toBeChecked();
  await before(page,7,5);
  const actualPC=await field(page,"current-pc").textContent();
  const oldT2=await field(page,"before-t2").textContent();
  await expect(field(page,"stage-label")).toHaveText("1 of 4 · Decode");
  await field(page,"model-next").press("Enter");
  await expect(field(page,"model-rs1")).toHaveText("7");
  await expect(field(page,"model-rs2")).toHaveText("5");
  await field(page,"model-next").press("Enter");
  await expect(field(page,"model-alu")).toHaveText("7 + 5 = 12");
  await field(page,"model-next").press("Enter");
  await expect(field(page,"model-rd")).toHaveText("12 (model)");
  await expect(field(page,"current-pc")).toHaveText(actualPC);
  await expect(field(page,"before-t2")).toHaveText(oldT2);
  await expect(field(page,"after-t2")).toHaveText("—");
  await field(page,"model-prev").press("Enter");
  await expect(field(page,"model-rd")).toHaveText("Not written in model");
  await field(page,"model-reset").press("Enter");
  await expect(field(page,"stage-label")).toHaveText("1 of 4 · Decode");
  await after(page,7,5,12);
  for(let i=0;i<3;i++)await field(page,"model-next").click();
  await expect(field(page,"model-rd")).toHaveText("12 (model)");
  if(info.project.name==="desktop"){
    for(const width of [360,768,1024,1440]){
      await page.setViewportSize({width,height:1000});
      for(const theme of ["light","dark"]){
        await setTheme(page,theme);
        // CodeMirror measures visible rows. Bring the editor back into view
        // after resizing while the separate illustration was in view.
        await page.locator(".cm-line").filter({hasText:"addi a0, x0, 0"}).scrollIntoViewIfNeeded();
        await expect.poll(() => page.evaluate(() => {
          const line = [...document.querySelectorAll(".cm-line")].find(el => el.textContent.trim() === "addi a0, x0, 0");
          const button = document.querySelector('[data-breakpoint-line="8"]');
          if (!line || !button) return false;
          const a = line.getBoundingClientRect(), b = button.getBoundingClientRect();
          return Math.abs((a.top+a.bottom)-(b.top+b.bottom)) < 4;
        }), {timeout:5000}).toBe(true);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        expect(await page.locator(".add-datapath").evaluate(el=>{
          const children=[...el.children];
          return children.slice(1).every((child,i)=>child.getBoundingClientRect().top>=children[i].getBoundingClientRect().bottom-.5);
        })).toBe(true);
        await page.screenshot({path:`.artifacts/add-reference-${width}-${theme}.png`,fullPage:true});
      }
    }
  }
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(field(page,"output")).toHaveText("No console output.");
  for(const [a,b,sum] of [[19,5,24],[9,6,15],[0,9,9],[12,0,12],[13,13,26]]){
    await editLine(page,5,`    addi t0, x0, ${a}`);
    await editLine(page,6,`    addi t1, x0, ${b}`);
    await expect(field(page,"after-t2")).toHaveText("—");
    await expect(field(page,"model")).toBeHidden();
    await before(page,a,b);
    await after(page,a,b,sum);
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  }
});
test("unsupported instructions, stale edits, undo, draft and cancellation",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/add-inside-processor/");
  await field(page,"break-before").press("Space");
  await expect(field(page,"break-before")).not.toBeChecked();
  await field(page,"break-before").press("Space");
  await before(page,7,5);
  await editLine(page,7,"    add t3, t0, t1");
  await expect(field(page,"observation")).toContainText("Source changed");
  await expect(field(page,"model")).toBeHidden();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(field(page,"observation")).toContainText("Explanation unavailable");
  await expect(field(page,"model")).toBeHidden();
  await editLine(page,7,"    invalid_instruction t2, t0, t1");
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(field(page,"model")).toBeHidden();
  await page.locator(".cm-content").press("Control+z");
  await expect(page.locator("#source")).toHaveValue(starter.replace("add t2","add t3"));
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(field(page,"break-before")).toBeChecked();
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter.replace("add t2","add t3"));
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(starter.replace("add t2","add t3"));
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await before(page,7,5);
  await page.locator("#stop").click();
  await expect(field(page,"model")).toBeHidden();
  await expect(field(page,"current-pc")).toHaveText("—");
  await page.locator("#lesson-complete").check();
  await page.reload();
  await expect(page.locator("#lesson-complete")).toBeChecked();
  await expect(page.locator("#source")).toHaveValue(starter);
});
