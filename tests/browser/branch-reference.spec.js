// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect,test } from '@playwright/test';
import { fillSource } from './editor-helpers.js';
import { setTheme } from './theme-control.js';
const source=page=>page.locator('#source');
const el=(page,id)=>page.locator('#'+id);
const badge=page=>el(page,'state-badge');
const pause=page=>expect(badge(page)).toHaveText('Paused',{timeout:45000});
const debug=async page=>{await startChapterActivity(page);await pause(page);};
const step=async page=>{await el(page,'step').press('Enter');await pause(page);await expect(el(page,'step')).toBeFocused();};
const done=async page=>{await el(page,'continue').press('Enter');await pause(page);await expect(el(page,'branch-result')).toBeVisible();};
const finish=async page=>{await el(page,'continue').press('Enter');await expect(badge(page)).toHaveText('Finished',{timeout:45000});await expect(el(page,'branch-result')).toBeHidden();await expect(el(page,'branch-diagram')).toBeHidden();await expect(el(page,'branch-next-pc')).toHaveText('—');};
const inputs=(code,a,b)=>code.replace(/addi t0, x0, [^\n]+/,'addi t0, x0, '+a).replace(/addi t1, x0, [^\n]+/,'addi t1, x0, '+b);
async function before(page,a,b){await expect(el(page,'branch-diagram')).toBeVisible();await expect(el(page,'branch-left-signed')).toHaveText(String(a));await expect(el(page,'branch-right-signed')).toHaveText(String(b));await expect(el(page,'branch-next-pc')).toHaveText('—');await expect(page.locator('[data-live-step=inputs]')).toContainText('Actual branch operands');await expect(page.locator('[data-live-step=inputs]')).toContainText('Decoded');await expect(page.locator('[data-live-step=current]')).toContainText('Current PC');await expect(page.locator('[data-live-step=interpretation]')).toContainText('Neither candidate is observed yet');await expect(page.locator('.branch-path[data-observed]')).toHaveCount(0);const pc=await el(page,'branch-pc').textContent(),fall=await el(page,'branch-fall').textContent();expect(BigInt(fall)).toBe(BigInt(pc)+4n);}
async function path(page,expected){await expect(el(page,'branch-outcome')).toHaveText('Observed '+expected+' path.');await expect(page.locator('.branch-path[data-observed]')).toHaveCount(1);await expect(el(page,'branch-'+expected)).toHaveAttribute('data-observed','');const address=await el(page,expected==='taken'?'branch-target':'branch-fall').textContent();await expect(el(page,'branch-next-pc')).toHaveText(address);await expect(el(page,'branch-current-pc')).toHaveText(address);await expect(page.locator('[data-live-step=destination]')).toContainText('Actual next PC '+address);}
async function capture(page,name,info){
  if(info.project.name!=='desktop')return;
  for(const width of [360,768,1024,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){
    await setTheme(page,theme);const geometry=await page.evaluate(()=>{
      const root=document.querySelector('#number-observation'),obs=root.getBoundingClientRect(),editor=document.querySelector('.editor-panel').getBoundingClientRect(),svg=document.querySelector('.branch-arrows').getBoundingClientRect(),taken=document.querySelector('#branch-taken').getBoundingClientRect(),fall=document.querySelector('#branch-fall-through').getBoundingClientRect(),node=document.querySelector('.branch-node').getBoundingClientRect();
      const result=root.hasAttribute('data-at-result'),heading=document.querySelector('#branch-result-heading').getBoundingClientRect(),toolbar=document.querySelector('.build-toolbar').getBoundingClientRect();
      return {within:document.documentElement.scrollWidth<=innerWidth&&obs.left>=0&&obs.right<=innerWidth,side:obs.left>=editor.right-1&&Math.abs(obs.top-editor.top)<20,stacked:obs.top>=editor.bottom-1,result,resultGap:document.querySelector("#chapter-live-step").getBoundingClientRect().top-toolbar.bottom,diagram:!svg.height||node.bottom<=svg.top+1&&svg.bottom<=taken.top+1&&svg.bottom<=fall.top+1&&taken.right<=fall.left&&Math.abs(taken.top-fall.top)<1};
    });expect(geometry.within&&geometry.diagram).toBe(true);expect(width>=951?geometry.side:geometry.stacked).toBe(true);if(geometry.result)expect(Math.abs(geometry.resultGap)).toBeLessThanOrEqual(16);
    const live=await page.locator('#state-badge').textContent()==='Paused';
      const compact=page.locator('#chapter-live-step');
      if(live){
        await expect(compact).toBeVisible();
        const gap=await page.evaluate(()=>document.querySelector('#chapter-live-step').getBoundingClientRect().top-document.querySelector('.build-toolbar').getBoundingClientRect().bottom);
        expect(gap).toBeGreaterThanOrEqual(0);expect(gap).toBeLessThanOrEqual(16);
        console.log(`live summary ${width} ${theme} gap=${Math.round(gap)}`);
      }else await expect(compact).toBeHidden();
      await page.screenshot({path:`.artifacts/chapter2-branch-${name}-${width}-${theme}.png`,fullPage:true});
  }}
}
test('2.9 actual BLT candidate paths, observed fall-through/taken/equal, result and fold/undo',async({page},info)=>{
  test.setTimeout(180000);await page.goto('/lessons/branch-next-pc/');const starter=await source(page).inputValue();await expect(el(page,'focus-source')).toHaveAttribute('aria-pressed','false');await expect(el(page,'chapter-start-breakpoint')).toBeChecked();await debug(page);await before(page,7,5);await capture(page,'before',info);await step(page);await path(page,'fall-through');await capture(page,'fall-through',info);await done(page);await expect(el(page,'branch-result-signed')).toHaveText('5');await expect(el(page,'branch-path-detail')).toHaveJSProperty('open',false);await expect(el(page,'branch-result-path')).toContainText('fall-through');await capture(page,'result',info);await page.locator('#branch-path-detail > summary').press('Enter');await expect(el(page,'branch-outcome')).toBeVisible();await finish(page);
  await fillSource(page,inputs(starter,3,9));await debug(page);await before(page,3,9);await step(page);await path(page,'taken');await capture(page,'taken',info);await done(page);await expect(el(page,'branch-result-signed')).toHaveText('3');await finish(page);
  await fillSource(page,inputs(starter,5,5));await debug(page);await before(page,5,5);await step(page);await path(page,'fall-through');await done(page);await expect(el(page,'branch-result-signed')).toHaveText('5');await finish(page);
  await el(page,'restore').click();await expect(source(page)).toHaveValue(starter);await el(page,'focus-source').click();await expect(el(page,'focus-source')).toHaveAttribute('aria-pressed','true');await expect(source(page)).toHaveValue(starter);await debug(page);await before(page,7,5);await step(page);await path(page,'fall-through');await el(page,'stop').press('Enter');await expect(el(page,'branch-diagram')).toBeHidden();await expect(el(page,'branch-next-pc')).toHaveText('—');
  await fillSource(page,starter.replace('blt t0, t1, choose_first','addi t0, t0, 0'));await expect(el(page,'chapter-breakpoint-status')).toContainText('Source changed');await expect(el(page,'branch-diagram')).toBeHidden();await chooseChapterBreakpoint(page,"chapter-breakpoint");await debug(page);await expect(el(page,'branch-result')).toBeVisible();await expect(el(page,'branch-diagram')).toBeHidden();await finish(page);
});
test('2.9 companion signed/unsigned branches and independent BGE repair are separate complete drafts',async({page},info)=>{
  test.setTimeout(180000);await page.goto('/lessons/branch-next-pc/');const starter=await source(page).inputValue();await page.locator('[data-chapter-draft="comparison"]').first().press('Enter');const comparison=await source(page).inputValue();await expect(el(page,'chapter-start-breakpoint')).toBeChecked();await debug(page);await before(page,-1,1);await step(page);await path(page,'taken');await done(page);await finish(page);
  await fillSource(page,comparison.replace('blt t0','bltu t0'));await debug(page);await before(page,-1,1);await expect(el(page,'branch-left-unsigned')).toHaveText('18446744073709551615');await expect(page.locator('[data-live-step=inputs]')).toContainText('unsigned): t0 = 18446744073709551615');await step(page);await path(page,'fall-through');await capture(page,'unsigned',info);await done(page);await finish(page);
  await page.locator('[data-chapter-draft="exercise"]').first().press('Enter');const wrong=await source(page).inputValue();await debug(page);await before(page,7,5);await expect(el(page,'branch-condition')).toContainText('BGE');await step(page);await path(page,'taken');await done(page);await expect(el(page,'branch-result-signed')).toHaveText('7');await finish(page);
  const fixed=wrong.replace('addi t2, t1, 0','addi t2, t0, 0').replace('choose_first:\n    addi t2, t0, 0','choose_first:\n    addi t2, t1, 0');await fillSource(page,fixed);await debug(page);await before(page,7,5);await step(page);await path(page,'taken');await done(page);await expect(el(page,'branch-result-signed')).toHaveText('5');await finish(page);
  await page.locator('[data-chapter-draft="explore"]').first().press('Enter');await expect(source(page)).toHaveValue(starter);await page.reload();await expect(source(page)).toHaveValue(starter);await page.locator('[data-chapter-draft="exercise"]').first().press('Enter');await expect(source(page)).toHaveValue(fixed);
});

test('renamed done label never promises an unavailable checkpoint after an actual branch step',async({page})=>{
  await page.goto('/lessons/branch-next-pc/');const starter=await source(page).inputValue();
  const renamed=starter.replace('jal x0, done','jal x0, finish_point').replace('done:','finish_point:');
  await fillSource(page,renamed);await debug(page);await before(page,7,5);await step(page);await path(page,'fall-through');
  await expect(el(page,'branch-next-action')).toContainText('No linked done breakpoint is configured');
  await expect(el(page,'branch-next-action')).not.toContainText('Continue to pause at done');
  await expect(page.locator('[data-live-step=interpretation]')).toContainText('No linked done breakpoint is configured');
  await expect(el(page,'chapter-breakpoint-status')).toContainText('no linked done breakpoint configured');
  await el(page,'continue').press('Enter');await expect(badge(page)).toHaveText('Finished',{timeout:45000});
  await expect(el(page,'chapter-live-step')).toBeHidden();await expect(el(page,'branch-diagram')).toBeHidden();
});

test('coincident target and fall-through remain ambiguous after genuine single step',async({page})=>{
  await page.goto('/lessons/branch-next-pc/');const starter=await source(page).inputValue();
  await fillSource(page,starter.replace('blt t0, t1, choose_first','blt t0, t1, .+4'));
  await debug(page);await before(page,7,5);
  await expect(el(page,'branch-target')).toHaveText(await el(page,'branch-fall').textContent());
  await step(page);await expect(el(page,'branch-outcome')).toContainText('PC alone cannot distinguish');
  await expect(page.locator('.branch-path[data-observed]')).toHaveCount(0);
  await expect(page.locator('[data-live-step=destination]')).toContainText('PC alone cannot distinguish');
  await done(page);await expect(el(page,'branch-result-signed')).toHaveText('5');await finish(page);
});
