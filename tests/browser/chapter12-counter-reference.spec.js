// Copyright © 2026 Christopher Snow
// Ordinary scoped counter only; no unsupported execution or diagnostic source.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {packagedRelease} from "./packaged-release.js";
const folder=new URL("../../content/chapter-12/uart-timer-counter/",import.meta.url);
const starter=await readFile(new URL("lesson.s",folder),"utf8");
const source=(n,d)=>starter.replace("COUNT,3","COUNT,"+n).replace("DELTA,10000","DELTA,"+d);
const id=(p,n)=>p.locator("#"+n);
async function run(page,n,d){
 await fillSource(page,source(n,d));await expect(id(page,"typed-current-result")).toBeHidden();
 await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(id(page,"typed-current-result")).toContainText("Actual IRQ entries "+n+" · s0 "+n+" · s1 "+n+" · s2 "+n);
 await expect(id(page,"typed-current-rows").locator("li").filter({hasText:"Actual handler entry PC"})).toHaveCount(n);
 await expect(id(page,"typed-current-identity")).toContainText("Current ELF SHA-256");
 if(n===0)await expect(id(page,"typed-current-rows")).toContainText("COUNT0: compare readback/disarm not observed; no compare claim.");
 else await expect(id(page,"typed-current-rows")).toContainText("Actual result compare readback 0xffffffffffffffff");
}
async function finish(page,n){
 const output=Array.from({length:n},(_,i)=>i+1+"\n").join("");
 await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(id(page,"typed-current-result")).toContainText("Actual IRQ entries "+n+" · at result s0 "+n+" · s1 "+n+" · s2 "+n);
 await expect(id(page,"typed-current-uart")).toHaveJSProperty("textContent",output);
 await expect(id(page,"typed-current-result")).toContainText("Final actual UART: "+output.length+" bytes");
 await expect(id(page,"typed-current-rows")).toContainText("No additional handler entry observed during bounded 1000-cycle park interval; not physical timing.");
}
test("12.7 current ordinary counter and final UART; stale and Stop clear actual data",async({page,context})=>{
 test.setTimeout(120000);
 const release=await packagedRelease(context);
 try{
  await page.goto(release.base+"/lessons/uart-timer-counter/");
  await expect(id(page,"source")).toHaveValue(starter);
  await expect(id(page,"typed-counter-concept")).toContainText("Conceptual browser roles (not the current trace)");
  await run(page,1,1000);await finish(page,1);
  await run(page,0,100000);await finish(page,0);
  await run(page,5,10000);
  await fillSource(page,source(3,10000));
  await expect(id(page,"typed-current-details")).toBeHidden();
  await expect(id(page,"typed-current-rows")).toBeEmpty();
  await expect(id(page,"typed-counter-concept")).toBeVisible();
  await run(page,3,10000);await id(page,"stop").click();await expect(id(page,"state-badge")).toHaveText("Stopped");await expect(id(page,"typed-current-result")).toBeHidden();
 }finally{await release.close();}
});
