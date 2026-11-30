// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { setTheme } from "./theme-control.js";

const routes = ["read-bits", "one-pattern-two-readings", "hello-world", "add-inside-processor"];
const sizes = [[360,800],[768,1024],[1024,900],[1440,1000]];
for (const [width,height] of sizes) for (const theme of ["light","dark"]) {
  test(`initial reference composition ${width}x${height} ${theme}`, async ({page},info) => {
    test.skip(info.project.name !== "desktop", "Explicit viewport matrix");
    await page.setViewportSize({width,height});
    for (const route of routes) {
      await page.goto(`/lessons/${route}/`);
      await expect(page.locator("#source")).toHaveValue(/_start:/);
      await setTheme(page,theme);
      await expect(page.locator(".cm-line").first()).toBeVisible();
      const geometry = await page.evaluate(() => {
        const rect = s => document.querySelector(s)?.getBoundingClientRect();
        const editor = rect("#source-editor"), heading = rect(".editor-panel .panel-heading");
        const model = rect("#number-scratch"), copy = rect(".reference-introduction-copy");
        const lines = [...document.querySelectorAll("#source-editor .cm-line")].filter(line => {
          const r = line.getBoundingClientRect();
          return line.textContent.trim() && r.height > 0 && r.top >= editor.top && r.bottom <= Math.min(editor.bottom,innerHeight);
        }).length;
        return { width:innerWidth,height:innerHeight,scroll:scrollY,header:rect("body>header").height,
          editorTop:editor.top,editorHeadingTop:heading.top,editorHeadingBottom:heading.bottom,lines,
          overflow:document.documentElement.scrollWidth-innerWidth, model:model?{width:model.width,left:model.left,top:model.top}:null,
          copy:copy?{right:copy.right,bottom:copy.bottom}:null };
      });
      console.log("COMPOSITION",route,`${width}-${theme}`,JSON.stringify(geometry));
      expect(geometry.scroll).toBe(0);
      expect(geometry.overflow).toBeLessThanOrEqual(0);
      expect(geometry.editorHeadingBottom).toBeLessThan(height);
      expect(geometry.lines).toBeGreaterThanOrEqual(width===360?1:3);
      if (geometry.model) {
        expect(geometry.model.width).toBeLessThanOrEqual(360);
        if(width>=768) expect(geometry.model.left).toBeGreaterThanOrEqual(geometry.copy.right);
        else expect(geometry.model.top).toBeGreaterThanOrEqual(geometry.copy.bottom);
      }
      await expect(page.locator("#code-runner-open")).toBeVisible();
      await expect(page.locator("#open-calculator")).toBeVisible();
      await expect(page.locator("#open-reference")).toBeVisible();
      await expect(page.locator("#course-toggle")).toBeVisible();
      await page.screenshot({path:`.artifacts/composition-${route}-${width}-${theme}-top.png`});
    }
  });
}
test("notation practice is after the first executable task and retains actual scratch answers",async({page})=>{
  await page.goto("/lessons/read-bits/");
  const before = await page.locator("#source").inputValue();
  const model=page.locator("#number-scratch");
  await expect(model.getByRole("button",{name:"Bit 7, weight 128, value 0"})).toBeVisible();
  await model.getByRole("button",{name:"Bit 7, weight 128, value 0"}).press("Space");
  await expect(model.locator("#scratch-hex")).toHaveText("0xAA");
  await model.locator("#scratch-reset").click();
  await expect(model.locator("#scratch-hex")).toHaveText("0x2A");
  const practice=page.locator("#number-scratch-practice");
  expect(await practice.evaluate(el=>!!(document.getElementById("workbench").compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await practice.getByText("Try reading more patterns",{exact:true}).click();
  await practice.locator("#scratch-answer-hex").fill("65");
  await practice.locator("#scratch-answer-decimal").fill("101");
  await practice.locator("#scratch-check-reading").click();
  await expect(practice.locator("#scratch-reading-feedback")).toContainText("Correct");
  await expect(page.locator("#source")).toHaveValue(before);
  await expect(page.locator('[data-chapter-draft="exercise"]')).toHaveCount(1);
  await expect(page.locator('#chapter-exercise [data-chapter-draft="exercise"]')).toBeVisible();
});

for (const [width,height] of sizes) for (const theme of ["light","dark"]) {
  test(`actual reference diagnostics ${width}x${height} ${theme}`,async({page},info)=>{
    test.skip(info.project.name !== "desktop", "Explicit viewport matrix");
    test.setTimeout(180000);
    await page.setViewportSize({width,height});
    for (const route of routes) {
      await page.goto(`/lessons/${route}/`);
      await expect(page.locator("#source")).toHaveValue(/_start:/);
      await setTheme(page,theme);
      const source=await page.locator("#source").inputValue();
      await page.locator(".source-code-editor .cm-content").fill(".invalid_directive\n"+source);
      await expect(page.locator("#source")).toHaveValue(".invalid_directive\n"+source);
      const action=route==="add-inside-processor"?"#debug":route==="one-pattern-two-readings"?"#step":"#run";
      await page.locator(action).click();
      await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:60000});
      await expect(page.locator("#diagnostic-lines")).toContainText(/invalid_directive/i);
      await expect(page.locator("#console")).not.toHaveJSProperty("textContent","Assembly works!\n");
      await page.screenshot({path:`.artifacts/composition-${route}-${width}-${theme}-error.png`});
    }
  });
}
