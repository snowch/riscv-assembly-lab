// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

for (const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]) for (const theme of ["light","dark"]) {
  test(`actual Hello common shell ${width}x${height} ${theme}`, async ({page},info) => {
    test.skip(info.project.name !== "desktop", "Explicit review viewport matrix");
    test.setTimeout(120000);
    await page.setViewportSize({width,height});
    await page.goto("/lessons/hello-world/");
    await setTheme(page,theme);
    await expect(page.locator("#run")).toBeEnabled();
    const initial = await page.evaluate(()=>{
      const r=s=>document.querySelector(s).getBoundingClientRect();
      const editor=r('#source-editor'), action=r('.build-toolbar'), result=r('.reference-output-observation'), panel=r('.editor-panel');
      return {scroll:scrollY,lines:[...document.querySelectorAll('#source-editor .cm-line')].filter(el=>el.textContent.trim()&&el.getBoundingClientRect().bottom<=innerHeight).length,heading:r('.editor-panel .panel-heading').bottom,actionGap:action.top-editor.bottom,resultGap:innerWidth<=950?result.top-panel.bottom:result.left-panel.right,overflow:document.documentElement.scrollWidth-innerWidth,primary:[...document.querySelectorAll('.build-toolbar .primary')].filter(el=>el.getClientRects().length).map(el=>el.id)};
    });
    console.log('HELLO_INITIAL',width,theme,JSON.stringify(initial));
    expect(initial.scroll).toBe(0); expect(initial.lines).toBeGreaterThanOrEqual(width===360?1:3); expect(initial.heading).toBeLessThan(height); expect(Math.abs(initial.actionGap)).toBeLessThanOrEqual(16); expect(initial.resultGap).toBeGreaterThanOrEqual(-1); expect(initial.resultGap).toBeLessThanOrEqual(16); expect(initial.overflow).toBeLessThanOrEqual(0); expect(initial.primary).toEqual(['run']);
    await page.screenshot({path:`.artifacts/hello-common-${width}-${theme}-initial.png`});
    const starter=await page.locator('#source').inputValue();
    const edited=starter.replace('Hello, RISC-V!','Assembly works!');
    await fillSource(page,edited);
    await page.locator('#run').evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}));
    const before=await page.evaluate(()=>scrollY);
    await page.screenshot({path:`.artifacts/hello-common-${width}-${theme}-before.png`});
    await page.locator('#run').click();
    await expect(page.locator('#runner-intro')).toBeHidden();
    await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:60000});
    await expect(page.locator('#console')).toHaveJSProperty('textContent','Assembly works!\n');
    await expect(page.locator('#opening-check-status')).toContainText('Practical check complete');
    const measure=()=>page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(); const a=r('#run'),o=r('#console'),e=r('#source-editor'); return {action:a.top>=0&&a.bottom<=innerHeight,output:o.top>=0&&o.bottom<=innerHeight,sourcePixels:Math.max(0,Math.min(innerHeight,e.bottom)-Math.max(0,e.top)),scroll:scrollY};});
    await expect.poll(async()=>{const m=await measure();return m.action&&m.output&&m.sourcePixels>=48;}).toBe(true);
    const metrics=await measure(); console.log('HELLO_RESULT',width,theme,JSON.stringify({...metrics,feedbackScroll:metrics.scroll-before}));
    expect(Math.abs(metrics.scroll-before)).toBeLessThanOrEqual(400);
    await page.screenshot({path:`.artifacts/hello-common-${width}-${theme}-result.png`});
    await fillSource(page,'.invalid_directive\n'+edited);
    await page.locator('#run').click();
    await expect(page.locator('#state-badge')).toHaveText('Error',{timeout:60000});
    await expect(page.locator('#diagnostic-lines')).toContainText(/invalid_directive/i);
    await expect(page.locator('#console')).not.toHaveJSProperty('textContent','Assembly works!\n');
    await page.screenshot({path:`.artifacts/hello-common-${width}-${theme}-error.png`});
  });
}
