// Copyright © 2026 Christopher Snow
// Actual ordinary static one-hart instruction-fetch lesson, no runtime memory modification.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
const starter=await readFile(new URL("../../content/chapter-10/fence-i-local/lesson.s",import.meta.url),"utf8");
const field=(p,k)=>p.locator("#static-fence-"+k),id=(p,k)=>p.locator("#"+k),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
test("10.7 actual static FENCE.I, fresh second function values and held result",async({page})=>{
 test.setTimeout(90000);await page.goto("/lessons/fence-i-local/");
 await expect(id(page,"source")).toHaveValue(starter);await expect(page.locator(".static-fence-concept")).toContainText("Conceptual, not a measured cache model");
 await expect(id(page,"project-hart-count")).toHaveValue("1");
 for(const v of [9,5,-1]){
  const source=starter.replace("addi a0,x0,9","addi a0,x0,"+v);if(v!==9)await page.locator(".cm-content").fill(source);
  await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:60000});
  await expect(live(page,"destination")).toHaveText("Actual s0 7 · s1 "+v);
  await expect(live(page,"last")).toHaveText("Linked FENCE.I (not a trace)");
  await expect(id(page,"continue")).toBeHidden();await expect(id(page,"step")).toBeDisabled();
  await page.getByRole("link",{name:"Actual linked instructions",exact:true}).click();
  await expect(field(page,"first")).toContainText(/addi.*7/);await expect(field(page,"second")).toContainText(new RegExp("addi.*"+v+"\\b"));await expect(field(page,"fence")).toContainText("fence.i");
  await id(page,"stop").click();await expect(id(page,"state-badge")).toHaveText("Stopped");await expect(field(page,"detail")).toBeHidden();
 }
 await id(page,"restore").click();await expect(id(page,"source")).toHaveValue(starter);
 await id(page,"debug").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:60000});
 for(let i=0;i<5;i++){await id(page,"step").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:60000});}
 await expect(live(page,"last")).toHaveText("Actual Step executed FENCE.I");
 await id(page,"continue").click();await expect(live(page,"destination")).toHaveText("Actual s0 7 · s1 9",{timeout:60000});
 await id(page,"stop").click();await expect(id(page,"state-badge")).toHaveText("Stopped");
});
