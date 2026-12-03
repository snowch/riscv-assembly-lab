// Copyright © 2026 Christopher Snow
// Focused actual opt-in typed capture/options and active cancellation.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4671",browser=await chromium.launch({args:["--no-sandbox"]});
const source=await readFile(new URL("../content/chapter-10/atomic-add/lesson.s",import.meta.url),"utf8");
const c=await browser.newContext({viewport:{width:1440,height:1000},storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage(),errors=[];
p.on("pageerror",e=>errors.push(e.message));const id=n=>p.locator("#"+n),wait=text=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,text,{timeout:60000});
try{
 await p.goto(base+"/lessons/atomic-add/");
 if(!await id("project-assemble").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 await id("project-assemble").click();await wait("Assembled");assert.equal(await id("chapter-live-step").isHidden(),true);
 await id("project-link").click();await wait("Linked");assert.equal(await id("chapter-live-step").isHidden(),true);
 const capture=await id("project-build-summary").textContent();assert.match(capture,/actual assembled objects.*linked ELF/);
 // The typed hart setting is an ordinary valid build option change, never
 // a request to execute an unqualified profile.
 if(!await id("project-build-details").evaluate(e=>e.open))await id("project-build-details").locator("summary").click();
 await id("project-hart-count").selectOption("1");assert.equal(await id("run").isDisabled(),true);assert.equal(await id("chapter-live-step").isHidden(),true);
 await id("project-hart-count").selectOption("2");assert.equal(await id("run").isEnabled(),true);
 await p.locator(".cm-content").fill(source.replace(".equ COUNT,1",".equ COUNT,1000"));
 await id("run").click();await wait("Running");await id("stop").click();await wait("Stopped");assert.equal(await id("chapter-live-step").isHidden(),true);
 await id("restore").click();assert.equal(await id("source").inputValue(),source);
 await id("run").click();await wait("Paused");assert.equal(await p.locator('[data-live-step=destination]').textContent(),"Shared counter 2");await id("continue").click();await wait("Finished");
 console.log("ACTUAL_PAIR_LIFECYCLE",JSON.stringify({assembleAndLink:capture,typedHartChange:true,activeCancelled:true,restored:await id("source").inputValue()===source,freshResult:2,finished:true}));
 assert.deepEqual(errors,[]);
}finally{await c.close();await browser.close();}
