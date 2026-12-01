// Copyright © 2026 Christopher Snow
import { expect, test } from '@playwright/test';
import { fillSource } from './editor-helpers.js';
import { setTheme } from './theme-control.js';

const publishedBase = process.env.CHAPTER_SMOKE_BASE;
const mergedCommit = "fffc1c617f7de00968538db6e8e81111dfeb3fe3";
const releaseURL = new URL("release.json", publishedBase).href;
test.beforeEach(async ({request}) => {
  const response = await request.get(releaseURL, {headers: {"Cache-Control": "no-cache"}});
  expect(response.ok()).toBeTruthy();
  const release = await response.json();
  expect(release.commit).toBe(mergedCommit);
  console.log("CHAPTER_I_RELEASE", JSON.stringify({commit: release.commit, id: release.id, files: release.files.length}));
});

async function viewportEvidence(page, ref, suffix, anchor='#source-editor'){
  const metrics=await page.evaluate(({action,result})=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const source=rect('#source-editor'), row=rect('.build-toolbar'), panel=rect('.editor-panel'), observed=rect(result), header=rect('.editor-panel .panel-heading');
    const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
    const primaries=[...document.querySelectorAll('.build-toolbar button.primary')].filter(visible);
    const bits=[...document.querySelectorAll('[data-scratch-bit]')].map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}));
    return {width:innerWidth,height:innerHeight,editor:source.height,header:header.height,toolbar:row.height,actionGap:row.top-source.bottom,resultGap:innerWidth<=950?observed.top-panel.bottom:observed.left-panel.right,primary:primaries.map(e=>e.id),button:document.querySelector(action).getBoundingClientRect().height,bits,scratch:document.querySelector('#number-scratch')?.getBoundingClientRect().width??null,overflow:document.documentElement.scrollWidth-innerWidth};
  },ref);
  console.log('UX_GEOMETRY',ref.route,suffix,JSON.stringify(metrics));
  expect(Math.abs(metrics.actionGap)).toBeLessThanOrEqual(16);
  expect(metrics.resultGap).toBeGreaterThanOrEqual(-1);
  expect(metrics.resultGap).toBeLessThanOrEqual(16);
  expect(metrics.editor).toBeGreaterThanOrEqual(220);
  expect(metrics.header).toBeLessThanOrEqual(64);
  expect(metrics.overflow).toBeLessThanOrEqual(1);
  expect(metrics.primary).toEqual([ref.action.slice(1)]);
  if(metrics.scratch!==null){
    expect(metrics.scratch).toBeLessThanOrEqual(360);
    expect(metrics.bits).toHaveLength(8);
    for(const bit of metrics.bits){ expect(bit.width).toBeGreaterThanOrEqual(32); expect(bit.height).toBeGreaterThanOrEqual(40); }
  }
  if(anchor) await page.locator(anchor).scrollIntoViewIfNeeded();
  await page.screenshot({path:`.artifacts/published-hello-${ref.route}-${suffix}.png`});
}
async function directFeedback(page, ref, suffix, outcome, yBefore) {
  const measure = () => page.evaluate(({action,outcome})=>{
    const box = s=>document.querySelector(s).getBoundingClientRect();
    const a=box(action),r=box(outcome),source=box('#source-editor');
    const inView=b=>b.top>=-1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.right<=innerWidth+1&&b.height>0;
    const visibleSource=Math.max(0,Math.min(source.bottom,innerHeight)-Math.max(source.top,0));
    return {action:inView(a),outcome:inView(r),sourcePixels:visibleSource,scrollY,actionTop:a.top,actionBottom:a.bottom,outcomeTop:r.top,outcomeBottom:r.bottom};
  },{action:ref.action,outcome});
  await expect.poll(async()=>{const m=await measure();return m.action&&m.outcome&&m.sourcePixels>=48;}).toBe(true);
  const metrics=await measure();
  console.log('UX_DIRECT',ref.route,suffix,JSON.stringify({...metrics,feedbackScroll:metrics.scrollY-yBefore}));
  expect(Math.abs(metrics.scrollY-yBefore)).toBeLessThanOrEqual(400);
  await viewportEvidence(page,ref,suffix,null);
}
async function activate(page, action, route, suffix, capture=true) {
  const initial=await page.evaluate(()=>scrollY);
  await page.locator(action).evaluate(el=>el.scrollIntoView({block:"nearest",behavior:"instant"})); // minimal learner scroll BEFORE activating
  const y=await page.evaluate(()=>scrollY);
  console.log('UX_ACTION',route,suffix,JSON.stringify({beforeScroll:initial,actionScroll:y,learnerScroll:y-initial}));
  if(capture)await page.screenshot({path:`.artifacts/published-hello-${route}-${suffix}-before-action.png`});
  await page.locator(action).click();
  return y;
}
const hello = {route: "hello-world", action: "#run", result: ".run-panel"};
test.use({storageState: {cookies: [], origins: []}});

for (const [width, height] of [[360, 800], [768, 1024], [1024, 900], [1440, 1000]]) {
  for (const theme of ["light", "dark"]) {
    test(`published Hello editor, action and stdout at ${width}x${height} ${theme}`, async ({page}) => {
      await page.setViewportSize({width, height});
      await page.goto(new URL("lessons/hello-world/", publishedBase).href);
      await setTheme(page, theme);
      await expect(page.locator(hello.action)).toBeEnabled();
      const label = `${width}-${theme}`;
      await viewportEvidence(page, hello, `${label}-initial`);
      const starter = await page.locator("#source").inputValue();
      await expect(page.locator("#source")).toHaveValue(/Hello, RISC-V!/);
      await fillSource(page, starter.replace("Hello, RISC-V!", "Assembly works!"));
      const y = await activate(page, hello.action, hello.route, label);
      await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 60000});
      await expect(page.locator("#console")).toHaveJSProperty("textContent", "Assembly works!\n");
      await expect(page.locator("#opening-check-status")).toContainText("Practical check complete");
      await directFeedback(page, hello, `${label}-result`, "#console", y);
    });
  }
}
