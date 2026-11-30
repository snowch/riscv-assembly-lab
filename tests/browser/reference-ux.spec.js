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
  if(anchor) await page.locator(anchor).scrollIntoViewIfNeeded();
  await page.screenshot({path:`.artifacts/ux76-${ref.route}-${suffix}.png`});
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
  await page.goto('/lessons/add-inside-processor/');
  await page.locator('.build-toolbar .primary').click();
  await expect(page.locator('#add-observation')).toContainText('Paused before ADD',{timeout:45000});
  await expect(page.locator('#add-before-t0')).toHaveText('7');
  await expect(page.locator('#add-before-t1')).toHaveText('5');
  await expect(page.locator('#step')).toHaveClass(/primary/);
  await page.screenshot({path:'.artifacts/ux76-add-inside-processor-phone-before.png'});
  await page.locator('#step').click();
  await expect(page.locator('#add-after-t2')).toHaveText('12',{timeout:45000});
  await expect(page.locator('#add-immediate')).toHaveText('ADD: 7 + 5 → t2 = 12');
  await expect(page.locator('#add-immediate')).toBeInViewport();
  await expect(page.locator('#step')).toBeInViewport();
  await page.screenshot({path:'.artifacts/ux76-add-inside-processor-phone-after.png'});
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
  await expect(page.locator('#number-step-summary')).toHaveText('Changed: t2: signed -5 · 0xfffffffffffffffb');
  await expect(page.locator('#number-step-summary')).toBeInViewport();
  await expect(page.locator('#step')).toBeInViewport();
  await page.screenshot({path:'.artifacts/ux76-one-pattern-two-readings-phone-result.png'});
  await page.locator('#number-register-details summary').press('Enter');
  await expect(page.locator('[data-number-register="t2"] [data-read="unsigned"]')).toBeVisible();
  await expect(page.locator('[data-number-register="t2"] [data-read="unsigned"]')).toHaveText('18446744073709551611');
  await expect(page.locator('[data-number-register="t2"] [data-read="low"]')).toHaveText('0xFB · 1111 1011');
  await page.locator('#number-register-details summary').press('Enter');
  await page.locator('#stop').click();
});

// Every result crop comes from a fresh edit and actual execution at that exact
// viewport/theme. No post-result test-side scroll or resize is permitted.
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
  if(capture)await page.screenshot({path:`.artifacts/ux76-${route}-${suffix}-before-action.png`});
  await page.locator(action).click();
  return y;
}
for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ['light','dark']){
  test(`direct edited reference actions ${width}x${height} ${theme}`,async({page},info)=>{
    test.skip(info.project.name!=='desktop','Explicit viewport/theme matrix');
    test.setTimeout(180000);
    await page.setViewportSize({width,height});
    const suffix=`${width}-${theme}-direct`;
    for(const ref of refs){
      await page.goto(`/lessons/${ref.route}/`);
      await setTheme(page,theme);
      await expect(page.locator(ref.action)).toBeEnabled();
      const source=await page.locator('#source').inputValue();
      if(ref.route==='read-bits'){
        await fillSource(page,source.replace('0x2a','0x3b'));
        const y=await activate(page,'#run',ref.route,suffix);
        await expect(hex(page,'t0')).toHaveText('0x000000000000003b',{timeout:45000});
        await expect(hex(page,'t2')).toHaveText('0x000000000000004b');
        await directFeedback(page,ref,suffix,'#number-observation',y);
        await page.locator('#continue').click();
        await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
      }else if(ref.route==='hello-world'){
        await fillSource(page,source.replace('Hello, RISC-V!','Assembly works!'));
        const y=await activate(page,'#run',ref.route,suffix);
        await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
        await expect(page.locator('#console')).toHaveJSProperty('textContent','Assembly works!\n');
        await expect(page.locator('#opening-check-status')).toContainText('Practical check complete');
        await directFeedback(page,ref,suffix,'#console',y);
      }else if(ref.route==='add-inside-processor'){
        await fillSource(page,source.replace('x0, 7','x0, 0x7'));
        const y=await activate(page,'#debug',ref.route,suffix);
        await expect(page.locator('#add-immediate')).toHaveText('Actual inputs: t0 = 7 · t1 = 5',{timeout:45000});
        const stepRef={...ref,action:'#step'};
        await directFeedback(page,stepRef,`${suffix}-paused-before`,'#add-immediate',y);
        const stepY=await page.evaluate(()=>scrollY);
        await page.locator('#step').click(); // no test scroll between instruction steps
        await expect(page.locator('#add-immediate')).toHaveText('ADD: 7 + 5 → t2 = 12',{timeout:45000});
        await expect(page.locator('#add-after-t2')).toHaveText('12');
        await directFeedback(page,stepRef,suffix,'#add-immediate',stepY);
        await page.locator('#stop').click();
      }else{
        await fillSource(page,source.replace('x0, 5','x0, 0x5'));
        const y=await activate(page,'#step',ref.route,suffix);
        await expect(page.locator('#number-observation-status')).toContainText('Actual paused PC',{timeout:45000});
        await directFeedback(page,ref,`${suffix}-initial-pause`,'#number-step-summary',y);
        for(const [reg,value,signed] of [['t0','0x0000000000000005','5'],['t1','0xfffffffffffffffa','-6'],['t2','0xfffffffffffffffb','-5']]){
          const stepY=await page.evaluate(()=>scrollY);
          await page.locator('#step').click();
          await expect(hex(page,reg)).toHaveText(value,{timeout:45000});
          await expect(page.locator('#number-step-summary')).toContainText(`${reg}: signed ${signed} · ${value}`);
          await directFeedback(page,ref,`${suffix}-${reg}`,'#number-step-summary',stepY);
        }
        await page.locator('#stop').click();
        await expect(page.locator('#number-step-summary')).toBeHidden();
      }
    }
  });
}

test('2.1 exercise uses the same real action for wrong, repaired and fresh cases',async({page},info)=>{
  test.skip(info.project.name!=='desktop','Explicit phone review');
  test.setTimeout(180000);
  await page.setViewportSize({width:360,height:800});
  await page.goto('/lessons/read-bits/');
  const example=await page.locator('#source').inputValue();
  await expect(page.locator('#chapter-breakpoint')).toBeHidden();
  await page.locator('#workspace-tools-toggle').click();
  await page.locator('#tab-debugger').click();
  await expect(page.locator('#chapter-manual-breakpoint')).toContainText('Manual debugging only');
  await page.locator('#chapter-breakpoint').uncheck();
  await page.locator('#workspace-tools-toggle').click();
  await page.locator('#chapter-draft-controls [data-chapter-draft="exercise"]').click();
  const exercise=await page.locator('#source').inputValue();
  await expect(page.locator('#chapter-active-task')).toContainText('Add hexadecimal 0x10');
  await expect(page.locator('#chapter-active-cases')).toContainText('0xff → 0x10f');
  expect(await page.evaluate(()=>document.querySelector('#source-editor').getBoundingClientRect().top-document.querySelector('#chapter-active-cases').getBoundingClientRect().bottom)).toBeLessThanOrEqual(64);
  await expect(page.locator('#run')).toHaveText('Run to result');
  await page.locator('#chapter-draft-controls').scrollIntoViewIfNeeded();
  await page.screenshot({path:'.artifacts/ux76-read-bits-exercise-task.png'});
  const padded=n=>'0x'+BigInt(n).toString(16).padStart(16,'0');
  async function exerciseCase(input,expected,suffix){
    const y=await activate(page,'#run','read-bits',suffix);
    await expect(hex(page,'t0')).toHaveText(padded(input),{timeout:45000});
    await expect(hex(page,'t2')).toHaveText(padded(expected));
    await directFeedback(page,refs[0],suffix,'#number-observation',y);
    await page.locator('#continue').click();
    await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
    await expect(hex(page,'t2')).toHaveText('—');
  }
  await exerciseCase('0x2f','0x39','exercise-wrong-starter');
  for(const [input,expected] of [['0x2f','0x3f'],['0','0x10'],['0xff','0x10f'],['0x100','0x110']]){
    await fillSource(page,exercise.replace('0x2f',input).replace('t0, 10','t0, 0x10'));
    await exerciseCase(input,expected,`exercise-repaired-${input}`);
  }
  await page.locator('#chapter-draft-controls [data-chapter-draft="explore"]').click();
  await expect(page.locator('#source')).toHaveValue(example);
  await expect(hex(page,'t2')).toHaveText('—');
  await exerciseCase('0x2a','0x3a','exercise-return-example');
});


test('signed immediate result tracks actual edited steps and clears on stale or unchanged state',async({page},info)=>{
  test.skip(info.project.name!=='desktop','Explicit phone review');
  test.setTimeout(120000);
  await page.setViewportSize({width:360,height:800});
  await page.goto('/lessons/one-pattern-two-readings/');
  const source=await page.locator('#source').inputValue();
  const edited=source.replace('x0, 5','x0, 7');
  await fillSource(page,edited);
  await page.locator('#step').click();
  await expect(page.locator('#number-observation-status')).toContainText('Actual paused PC',{timeout:45000});
  for(const [reg,value] of [['t0','7'],['t1','-8'],['t2','-7']]){
    await page.locator('#step').click();
    await expect(page.locator('#number-step-summary')).toContainText(`${reg}: signed ${value}`,{timeout:45000});
  }
  await expect(hex(page,'t2')).toHaveText('0xfffffffffffffff9');
  await fillSource(page,edited.replace('not t1, t0','addi t1, t1, 0'));
  await expect(page.locator('#number-step-summary')).toBeHidden();
  await expect(hex(page,'t2')).toHaveText('—');
  await page.locator('#step').click();
  await expect(page.locator('#number-observation-status')).toContainText('Actual paused PC',{timeout:45000});
  await page.locator('#step').click();
  await expect(page.locator('#number-step-summary')).toContainText('t0: signed 7',{timeout:45000});
  await page.locator('#step').click();
  await expect(page.locator('#number-step-summary')).toHaveText('No displayed register changed in this step.',{timeout:45000});
  await page.locator('#continue').click();
  await expect(page.locator('#number-observation-status')).toHaveText(/^Actual paused PC .*at inspect_result/,{timeout:45000});
  await expect(page.locator('#number-step-summary')).toContainText('Actual pause:');
  await page.locator('#continue').click();
  await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:45000});
  await expect(page.locator('#number-step-summary')).toBeHidden();
});
