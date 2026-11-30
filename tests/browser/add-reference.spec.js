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
  await expect(field(page,"immediate")).toHaveText(`Actual inputs: t0 = ${a} · t1 = ${b}`);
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
  await expect(field(page,"immediate")).toHaveText(`ADD: ${a} + ${b} → t2 = ${sum}`);
}
async function checkModelGeometry(page){
  const details=page.locator("#add-register-details");
  if (!(await details.evaluate(el=>el.open))) await details.locator("summary").click();
  expect(await page.evaluate(()=>{
    const group=document.querySelector(".add-model-controls").getBoundingClientRect();
    const desc=document.querySelector("#add-model-description").getBoundingClientRect();
    const diagram=document.querySelector(".add-datapath").getBoundingClientRect();
    const stage=document.querySelector("#add-stage-label").getBoundingClientRect();
    return group.bottom<=desc.top+1 && desc.bottom<=diagram.top+1 &&
      stage.bottom<=diagram.top+1 && group.width>0 &&
      document.querySelectorAll(".add-model-controls").length===1 &&
      [...document.querySelectorAll(".add-model-controls button")].every(button=>{
        const box=button.getBoundingClientRect();
        const label=document.createRange();
        label.selectNodeContents(button);
        const bounds=label.getBoundingClientRect();
        return label.getClientRects().length===1 && bounds.left>=box.left && bounds.right<=box.right &&
          box.left>=group.left && box.right<=group.right;
      }) &&
      document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll(".add-observed-table td code")].every(c=>c.getBoundingClientRect().width<=c.parentElement.getBoundingClientRect().width+1 && c.scrollWidth<=c.clientWidth+1);
  })).toBe(true);
  expect(await page.locator(".add-datapath").evaluate(el=>{
    const children=[...el.children];
    const horizontal=innerWidth>950;
    return children.slice(1).every((child,i)=>{
      const current=child.getBoundingClientRect(),previous=children[i].getBoundingClientRect();
      return horizontal ? current.left>=previous.right-.5 : current.top>=previous.bottom-.5;
    });
  })).toBe(true);
  expect(await page.evaluate(()=>{
    if(innerWidth<=950)return true;
    const editor=document.querySelector(".workspace > .editor-panel").getBoundingClientRect();
    const observed=document.querySelector("#add-state").getBoundingClientRect();
    const frame=document.querySelector("#add-model-frame").getBoundingClientRect();
    const workspace=document.querySelector(".workspace").getBoundingClientRect();
    const table=document.querySelector(".add-observed-table").getBoundingClientRect();
    return Math.abs(editor.top-observed.top)<3 &&
      observed.left>=editor.right &&
      frame.top>=Math.max(editor.bottom,observed.bottom)-1 &&
      frame.top<=Math.max(editor.bottom,observed.bottom)+24 &&
      frame.width>=workspace.width-24 &&
      frame.top-table.bottom<=320 &&
      Math.abs(observed.bottom-editor.bottom)<=300 &&
      frame.height<420;
  })).toBe(true);
  await expect(page.locator(".add-observed-table caption")).toContainText("actual debugger pauses");
  await expect(page.locator("#add-model-caption")).toContainText("not hardware timing");
  await expect(page.locator("#step")).toHaveText("Step instruction");
}
async function capture(page,moment){
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      await page.locator(".cm-execution-line").scrollIntoViewIfNeeded();
      await page.locator(".cm-scroller").evaluate(el=>{el.scrollLeft=0;});
      await expect.poll(()=>page.evaluate(()=>{
        const line=document.querySelector(".cm-execution-line");
        const number=document.querySelector("#step-location").textContent.match(/source line (\d+)/)?.[1];
        const button=document.querySelector(`[data-breakpoint-line="${number}"]`);
        if(!line||!button)return false;
        const a=line.getBoundingClientRect(),b=button.getBoundingClientRect();
        return Math.abs((a.top+a.bottom)-(b.top+b.bottom))<4;
      }),{timeout:5000}).toBe(true);
      await checkModelGeometry(page);
      await expect(page.locator("#complete-program")).toBeHidden();
      await expect(page.locator("#complete-program-guide")).toBeHidden();
      await expect(page.locator("#experiment")).toBeVisible();
      await expect(page.locator("#independent-task")).toBeVisible();
      await page.screenshot({path:`.artifacts/add-reference-${moment}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
async function advanceModelByKeyboard(page,width){
  await page.setViewportSize({width,height:1000});
  const next=field(page,"model-next");
  await next.scrollIntoViewIfNeeded();
  await next.focus();
  const y=await page.evaluate(()=>scrollY);
  for(const label of ["2 of 4 · Read operands","3 of 4 · ALU addition","4 of 4 · Write-back"]){
    await next.press("Enter");
    await expect(next).toBeFocused();
    await expect(field(page,"stage-label")).toHaveText(label);
    await expect(field(page,"model-description")).toBeInViewport();
    expect(Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThan(40);
    await checkModelGeometry(page);
  }
  await expect(next).toHaveAttribute("aria-disabled","true");
  await next.press("Enter");
  await expect(next).toBeFocused();
  await expect(field(page,"stage-label")).toHaveText("4 of 4 · Write-back");
  await field(page,"model-prev").press("Enter");
  await expect(field(page,"model-prev")).toBeFocused();
  await expect(field(page,"model-rd")).toHaveText("Not written in model");
  await field(page,"model-reset").press("Enter");
  await expect(field(page,"model-reset")).toBeFocused();
  await expect(field(page,"model-reset")).toHaveAttribute("aria-disabled","true");
  await expect(field(page,"stage-label")).toHaveText("1 of 4 · Decode");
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
  await expect(page.getByRole("region",{name:"Try it"})).toContainText("Predict the value t2 will contain after ADD. Step instruction once and compare your prediction with the observed ADD result. Open Full PC and before/after registers for the detailed table.");
  await expect(page.getByRole("region",{name:"Try it"})).toContainText("Choose Continue to finish before changing the source.");
  await expect(page.locator("#experiment")).toContainText("Compare the actual result with 24, then choose Continue to finish.");
  if(info.project.name==="desktop"){
    await capture(page,"before");
    for(const width of [360,768]) await advanceModelByKeyboard(page,width);
  }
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
  if(info.project.name==="desktop") await capture(page,"after");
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
  await expect(field(page,"immediate")).toBeHidden();
  await expect(field(page,"model")).toBeHidden();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(field(page,"observation")).toContainText("Explanation unavailable");
  await expect(field(page,"immediate")).toBeHidden();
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
  await expect(field(page,"immediate")).toBeHidden();
  await page.locator("#lesson-complete").check();
  await page.reload();
  await expect(page.locator("#lesson-complete")).toBeChecked();
  await expect(page.locator("#source")).toHaveValue(starter);
});

test("explicit prior destination is observed and overwritten, including long signed value",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/lessons/add-inside-processor/");
  const edited=starter.replace("    add t2, t0, t1","    addi t2, x0, 99\n    add t2, t0, t1");
  await editLine(page,7,"    addi t2, x0, 99\n    add t2, t0, t1");
  await expect(page.locator("#source")).toHaveValue(edited);
  await before(page,7,5);
  await expect(field(page,"before-t2")).toHaveText("99");
  await expect(field(page,"prior-hex")).toHaveText("0x0000000000000063");
  await expect(field(page,"before-t2").locator("..")).toContainText("Prior value");
  await after(page,7,5,12);
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await editLine(page,7,"    li t2, -9223372036854775808");
  await expect(page.locator("#source")).toHaveValue(edited.replace("addi t2, x0, 99","li t2, -9223372036854775808"));
  await before(page,7,5);
  await expect(field(page,"before-t2")).toHaveText("-9223372036854775808");
  await expect(field(page,"prior-hex")).toHaveText("0x8000000000000000");
  await page.setViewportSize({width:360,height:1000});
  const details=page.locator("#add-register-details");
  if (!(await details.evaluate(el=>el.open))) await details.locator("summary").click();
  await field(page,"before-t2").scrollIntoViewIfNeeded();
  await checkModelGeometry(page);
  await expect(field(page,"before-t2")).toBeVisible();
  await after(page,7,5,12);
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
});
