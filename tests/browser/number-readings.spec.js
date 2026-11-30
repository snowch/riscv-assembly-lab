// Copyright © 2026 Christopher Snow
import { expect,test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";
const field=(page,reg,kind)=>page.locator(`[data-number-register="${reg}"] [data-read="${kind}"]`);
const source=page=>page.locator("#source");
const debug=async page=>{
  await page.locator(page.url().includes("/read-bits/")?"#run":"#debug").click();
  await expect(page.locator("#number-observation-status")).toHaveText(/^Actual paused PC .*at inspect_result/, {timeout:45000});
};
const stop=async page=>{
  await page.locator("#stop").click();
  await expect(field(page,"t2","hex")).toHaveText("—");
};
async function evidence(page, name, info){
  if(info.project.name!=="desktop")return;
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      for(const selector of ["#number-scratch",".scratch-bits","#number-observation"]){
        expect(await page.locator(selector).first().evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;})).toBe(true);
      }
      const layout=await page.evaluate(()=>{
        const editor=document.querySelector(".editor-panel").getBoundingClientRect();
        const observations=document.querySelector("#number-observation").getBoundingClientRect();
        return {sideBySide:observations.left>=editor.right-1 && Math.abs(observations.top-editor.top)<20,
          stacked:observations.top>=editor.bottom-1};
      });
      expect(width>=951?layout.sideBySide:layout.stacked).toBe(true);
      await page.screenshot({path:`.artifacts/chapter2-${name}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
test("2.1 scratch notation toggles do not change the genuine program; separate exercise draft",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/lessons/read-bits/");
  await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 2 — Integer assembly");
  const starter=await source(page).inputValue();
  await expect(page.locator("#scratch-binary")).toHaveText("0b0010 1010");
  const bit=page.getByRole("button",{name:"Bit 7, weight 128, value 0"});
  await bit.focus();await bit.press("Space");
  await expect(page.locator("#scratch-hex")).toHaveText("0xAA");
  await expect(page.locator("#scratch-unsigned")).toHaveText("170");
  await expect(source(page)).toHaveValue(starter);
  await expect(field(page,"t0","hex")).toHaveText("—");
  await page.locator("#scratch-reset").click();
  await debug(page);
  await expect(field(page,"t0","hex")).toHaveText("0x000000000000002a");
  await expect(field(page,"t2","hex")).toHaveText("0x000000000000003a");
  await page.locator('[data-scratch-bit="7"]').click();
  await expect(field(page,"t2","hex")).toHaveText("0x000000000000003a");
  await evidence(page,"notation",info);
  await stop(page);
  await fillSource(page,starter.replace("0x2a","0xff"));
  await expect(field(page,"t2","hex")).toHaveText("—");
  await debug(page);
  await expect(field(page,"t2","hex")).toHaveText("0x000000000000010f");
  await page.locator('#chapter-draft-controls [data-chapter-draft="exercise"]').click();
  await expect(source(page)).toHaveValue(/addi t0, x0, 0x2f/);
  await expect(field(page,"t2","hex")).toHaveText("—");
  const exercise=await source(page).inputValue();
  await fillSource(page,exercise.replace("t0, 10","t0, 0x10"));
  await debug(page);
  await expect(field(page,"t2","hex")).toHaveText("0x000000000000003f");
  await page.locator('[data-chapter-draft="explore"]').click();
  await expect(source(page)).toHaveValue(starter.replace("0x2a","0xff"));
  await page.reload();
  await expect(source(page)).toHaveValue(starter.replace("0x2a","0xff"));
  await page.locator('#chapter-draft-controls [data-chapter-draft="exercise"]').click();
  await expect(source(page)).toHaveValue(exercise.replace("t0, 10","t0, 0x10"));
});
test("2.2 model stages, actual 64-bit signed readings, comparison and independent exercise",async({page},info)=>{
  test.setTimeout(140000);
  await page.goto("/lessons/one-pattern-two-readings/");
  const starter=await source(page).inputValue();
  await expect(page.locator("#scratch-hex")).toHaveText("0x05");
  await page.locator("#scratch-next").press("Enter");
  await expect(page.locator("#scratch-hex")).toHaveText("0xFA");
  await expect(page.locator("#scratch-signed")).toHaveText("-6");
  await page.locator("#scratch-next").click();
  await expect(page.locator("#scratch-unsigned")).toHaveText("251");
  await expect(page.locator("#scratch-signed")).toHaveText("-5");
  await expect(page.locator("#scratch-carry")).toContainText("Bit 0: 0 + 1");
  await expect(source(page)).toHaveValue(starter);
  await page.locator("#step").click();
  await expect(page.locator("#number-observation-status")).toContainText("Actual paused PC",{timeout:45000});
  for(const [reg,value] of [["t0","5"],["t1","-6"],["t2","-5"]]){
    await page.locator("#step").click();
    await expect(field(page,reg,"signed")).toHaveText(value);
  }
  await expect(field(page,"t2","hex")).toHaveText("0xfffffffffffffffb");
  await expect(field(page,"t2","unsigned")).toHaveText("18446744073709551611");
  await expect(page.locator("#number-disassembly")).toContainText(/xori\s+t1,t0,-1/);
  await evidence(page,"signed",info);
  await page.locator('#chapter-draft-controls [data-chapter-draft="comparison"]').click();
  const compare=await source(page).inputValue();
  await expect(compare).toContain("0xfb");
  await debug(page);
  await expect(field(page,"t2","signed")).toHaveText("251");
  await expect(field(page,"t2","hex")).toHaveText("0x00000000000000fb");
  await fillSource(page,compare.replace("0xfb","-5"));
  await debug(page);
  await expect(field(page,"t2","signed")).toHaveText("-5");
  await expect(field(page,"t2","low")).toHaveText("0xFB · 1111 1011");
  await page.locator('[data-chapter-draft="explore"]').click();
  await expect(source(page)).toHaveValue(starter);
  await expect(field(page,"t2","hex")).toHaveText("—");
  // Same-source folding, not a separate fragment.
  await page.locator("#focus-source").click();
  await expect(page.locator("#focus-source")).toHaveAttribute("aria-pressed","true");
  await expect(source(page)).toHaveValue(starter);
  await page.locator("#focus-source").click();
  await expect(page.locator("#focus-source")).toHaveAttribute("aria-pressed","false");
  await page.locator('#chapter-draft-controls [data-chapter-draft="exercise"]').click();
  const exercise=await source(page).inputValue();
  await debug(page);
  await expect(field(page,"t2","signed")).toHaveText("-6");
  await fillSource(page,exercise.replace("inspect_result:","    addi t2,t2,1\ninspect_result:"));
  await debug(page);
  await expect(field(page,"t0","signed")).toHaveText("5");
  await expect(field(page,"t2","signed")).toHaveText("-5");
  await page.locator('[data-chapter-draft="explore"]').click();
  await expect(source(page)).toHaveValue(starter);
});
