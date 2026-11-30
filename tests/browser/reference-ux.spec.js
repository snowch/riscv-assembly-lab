// Copyright © 2026 Christopher Snow
import { expect, test } from '@playwright/test';
import { fillSource } from './editor-helpers.js';
import { setTheme } from './theme-control.js';

const refs = [
  { route:'read-bits', action:'#run', result:'#number-observation' },
  { route:'hello-world', action:'#run', result:'.run-panel' },
  { route:'add-inside-processor', action:'#debug', result:'#add-state' },
  { route:'one-pattern-two-readings', action:'#step', result:'#number-observation' },
];
const hex=(page,reg)=>page.locator(`[data-number-register="${reg}"] [data-read="hex"]`);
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
  await page.locator(anchor).scrollIntoViewIfNeeded();
  await page.screenshot({path:`.artifacts/ux76-${ref.route}-${suffix}.png`});
}
async function resultMatrix(page,ref,suffix){
  for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]){
    await page.setViewportSize({width,height});
    for(const theme of ['light','dark']){
      await setTheme(page,theme);
      await viewportEvidence(page,ref,`${width}-${theme}-${suffix}`,'.build-toolbar');
    }
  }
  await page.setViewportSize({width:360,height:800});
  await setTheme(page,'light');
}
for(const ref of refs)test(`reference geometry and one primary action: ${ref.route}`,async({page},info)=>{
  test.skip(info.project.name!=='desktop','Explicit review viewport matrix');
  await page.goto(`/lessons/${ref.route}/`);
  await expect(page.locator(ref.action)).toBeEnabled();
  for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]){
    await page.setViewportSize({width,height});
    for(const theme of ['light','dark']){
      await setTheme(page,theme);
      await viewportEvidence(page,ref,`${width}-${theme}-initial`);
      if(ref.route==='read-bits'){
        await page.locator('#number-scratch').scrollIntoViewIfNeeded();
        await page.screenshot({path:`.artifacts/ux76-read-bits-${width}-${theme}-scratch.png`});
      }
    }
  }
});
test('2.1 visible Run to result builds current source, clears stale readings, and rejects missing checkpoint',async({page},info)=>{
  test.skip(info.project.name!=='desktop','Explicit phone viewport');
  test.setTimeout(180000);
  await page.setViewportSize({width:360,height:800});
  await page.goto('/lessons/read-bits/');
  const source=await page.locator('#source').inputValue();
  const run=page.getByRole('button',{name:'Run to result',exact:true});
  async function runResult(t0,t2,suffix){
    await run.click();
    await expect(page.locator('#number-observation-status')).toHaveText(/^Actual paused PC .*at inspect_result/,{timeout:45000});
    await expect(hex(page,'t0')).toHaveText(t0);
    await expect(hex(page,'t2')).toHaveText(t2);
    await expect(hex(page,'t2')).toBeInViewport();
    await page.screenshot({path:`.artifacts/ux76-read-bits-${suffix}.png`});
  }
  await runResult('0x000000000000002a','0x000000000000003a','starter-result');
  await resultMatrix(page,refs[0],'result');
  for(const literal of ['42','0b00101010']){
    await fillSource(page,source.replace('0x2a',literal));
    await runResult('0x000000000000002a','0x000000000000003a',`notation-${literal}`);
  }
  await fillSource(page,source.replace('0x2a','0x3b'));
  await expect(hex(page,'t2')).toHaveText('—');
  await page.screenshot({path:'.artifacts/ux76-read-bits-edited.png'});
  await runResult('0x000000000000003b','0x000000000000004b','edited-result');
  await page.locator('#continue').click();
  await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
  await expect(hex(page,'t2')).toHaveText('—');
  const earlyExit=source.replace('_start:','_start:\n    j early_exit').replace('    addi a0, x0, 0','    addi a0, x0, 0\nearly_exit:');
  await fillSource(page,earlyExit);
  await run.click();
  await expect(page.locator('#run-status')).toContainText('result checkpoint not reached',{timeout:45000});
  await expect(hex(page,'t2')).toHaveText('—');
  await fillSource(page,source.replace('inspect_result:','not_the_result:'));
  await run.click();
  await expect(page.locator('#run-status')).toContainText('No unique linked inspect_result',{timeout:45000});
  await expect(hex(page,'t2')).toHaveText('—');
  await page.screenshot({path:'.artifacts/ux76-read-bits-missing-label.png'});
  await fillSource(page,source.replace('0x2a','0xff'));
  await runResult('0x00000000000000ff','0x000000000000010f','recovery-result');
  await page.locator('#stop').click();
  await expect(hex(page,'t2')).toHaveText('—');
});

test('phone Hello World actual output and ADD/signed instruction loop use the adjacent action',async({page},info)=>{
  test.skip(info.project.name!=='desktop','Explicit review phone viewport');
  test.setTimeout(180000);
  await page.setViewportSize({width:360,height:800});
  await page.goto('/lessons/hello-world/');
  const starter=await page.locator('#source').inputValue();
  await fillSource(page,starter.replace('Hello, RISC-V!','Assembly works!'));
  await page.locator('#run').click();
  await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
  await expect(page.locator('#console')).toHaveJSProperty('textContent','Assembly works!\n');
  await expect(page.locator('#opening-check-status')).toContainText('Practical check complete');
  await expect(page.locator('#console')).toBeInViewport();
  await page.screenshot({path:'.artifacts/ux76-hello-world-phone-result.png'});
  await resultMatrix(page,refs[1],'result');
  await page.goto('/lessons/add-inside-processor/');
  await page.locator('.build-toolbar .primary').click();
  await expect(page.locator('#add-observation')).toContainText('Paused before ADD',{timeout:45000});
  await expect(page.locator('#add-before-t0')).toHaveText('7');
  await expect(page.locator('#add-before-t1')).toHaveText('5');
  await expect(page.locator('#step')).toHaveClass(/primary/);
  await page.screenshot({path:'.artifacts/ux76-add-inside-processor-phone-before.png'});
  await page.locator('#step').click();
  await expect(page.locator('#add-after-t2')).toHaveText('12',{timeout:45000});
  await expect(page.locator('#add-after-t2')).toBeInViewport();
  await expect(page.locator('#step')).toBeInViewport();
  await page.screenshot({path:'.artifacts/ux76-add-inside-processor-phone-after.png'});
  await resultMatrix(page,{...refs[2],action:'#step'},'result');
  await page.locator('#stop').click();
  await page.goto('/lessons/one-pattern-two-readings/');
  const signedSource=await page.locator('#source').inputValue();
  await page.locator('#focus-source').click();
  await expect(page.locator('#source')).toHaveValue(signedSource);
  await page.screenshot({path:'.artifacts/ux76-one-pattern-two-readings-phone-folded.png'});
  await page.locator('#focus-source').click();
  await expect(page.locator('#source')).toHaveValue(signedSource);
  await page.locator('.build-toolbar .primary').click();
  await expect(page.locator('#number-observation-status')).toHaveText(/^Actual paused PC/,{timeout:45000});
  for(const [reg,value] of [['t0','0x0000000000000005'],['t1','0xfffffffffffffffa'],['t2','0xfffffffffffffffb']]){
    await page.locator('#step').click();
    await expect(hex(page,reg)).toHaveText(value,{timeout:45000});
  }
  await expect(hex(page,'t2')).toBeInViewport();
  await expect(page.locator('#step')).toBeInViewport();
  await page.screenshot({path:'.artifacts/ux76-one-pattern-two-readings-phone-result.png'});
  await resultMatrix(page,refs[3],'result');
  await page.locator('#stop').click();
});
