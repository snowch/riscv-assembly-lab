// Exact-head supplementary actual A three-source ZIP identity.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "../browser/editor-helpers.js";
import {readSourceZip} from "../../site/course/zip.js";
test("three explicit edited files export and import byte-exact",async({page:p})=>{
 test.setTimeout(120000);
 const names=["start.s","calculate.c","add.s"],expected={};
 await p.goto("/lessons/c-assembly-interoperability/");
 const picker=p.locator("#project-file-picker");await expect(picker).toBeVisible();
 for(const name of names){
  const src=await readFile(new URL("../../content/chapter-5/interop-c-calls-asm/"+name,import.meta.url),"utf8");
  expected[name]=src+(name.endsWith(".c")?"\n/* archive exact */\n":"\n# archive exact\n");
  await picker.selectOption(name);await expect(p.locator("#source")).toHaveValue(src);
  await expect(p.locator(".source-code-editor")).toHaveClass(new RegExp(name.endsWith(".c")?"language-c":"language-asm"));
  await fillSource(p,expected[name]);
 }
 const event=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await event).path();
 const unpacked=await readSourceZip(new Blob([await readFile(archive)]));expect({...unpacked}).toEqual(expected);
 for(const name of names){await picker.selectOption(name);await fillSource(p,name.endsWith(".c")?"/* draft */":"# draft");}
 await p.locator("#project-import-input").setInputFiles(archive);await expect(p.locator("#project-import-status")).toContainText("All project files imported");
 for(const name of names){await picker.selectOption(name);await expect(p.locator("#source")).toHaveValue(expected[name]);}
 await p.locator("#run").click();await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:45000});await expect(p.locator("[data-live-step=destination]")).toContainText("Actual s1 = 24");
 console.log("PROJECT_A_ARCHIVE",JSON.stringify({names,bytes:names.map(n=>Buffer.byteLength(expected[n])),actual:24}));
 await p.locator("#stop").click();
});
