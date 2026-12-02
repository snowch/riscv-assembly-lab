// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect,test } from '@playwright/test';
import { fillSource } from './editor-helpers.js';
import { setTheme } from './theme-control.js';
const source=page=>page.locator('#source');
const field=(page,reg,type='hex')=>page.locator(`[data-number-register="${reg}"] [data-read="${type}"]`);
const summary=(page,reg,type='hex')=>page.locator(`[data-result-register="${reg}"] [data-read="${type}"]`);
const hex=value=>'0x'+BigInt.asUintN(64,BigInt(value)).toString(16).padStart(16,'0');
const badge=page=>page.locator('#state-badge');
const pause=async page=>expect(badge(page)).toHaveText('Paused',{timeout:45000});
const debug=async page=>{await startChapterActivity(page);await pause(page);};
const step=async page=>{await page.locator('#step').press('Enter');await pause(page);await expect(page.locator('#step')).toBeFocused();};
const finish=async page=>{await page.locator('#continue').press('Enter');await expect(badge(page)).toHaveText('Finished',{timeout:45000});await expect(page.locator('#arithmetic-result')).toBeHidden();await expect(field(page,'t2')).toHaveText('—');};
const result=async page=>{await expect(page.locator('#number-observation-status')).toContainText('at inspect_result');await expect(page.locator('#arithmetic-result')).toBeVisible();};
const selectResult=page=>chooseChapterBreakpoint(page,"chapter-breakpoint");
const inputs=(code,a,b)=>code.replace(/li t0, [^\n]+/,'li t0, '+a).replace(/li t1, [^\n]+/,b===undefined?'li t1, 0':'li t1, '+b);
const bits=page=>page.locator('#arithmetic-bit-evidence');
async function capture(page,name,info){
  if(info.project.name!=='desktop')return;
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ['light','dark']){
      await setTheme(page,theme);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const geometry=await page.evaluate(()=>{
        const obs=document.querySelector('#number-observation'), panel=obs.getBoundingClientRect(),editor=document.querySelector('.editor-panel').getBoundingClientRect();
        const result=obs.hasAttribute('data-at-result'),heading=document.querySelector('#arithmetic-result-heading').getBoundingClientRect(),toolbar=document.querySelector('.build-toolbar').getBoundingClientRect();
        const diagrams=[...obs.querySelectorAll('.bit-evidence-table')].filter(t=>t.getBoundingClientRect().height).map(t=>t.getBoundingClientRect());
        return {result,within:panel.left>=0&&panel.right<=innerWidth,side:panel.left>=editor.right-1&&Math.abs(editor.top-panel.top)<20,stacked:panel.top>=editor.bottom-1,diagram:diagrams.every(t=>t.left>=0&&t.right<=innerWidth),resultGap:document.querySelector("#chapter-live-step").getBoundingClientRect().top-toolbar.bottom,toolbarY:document.querySelector('.build-toolbar .primary').getBoundingClientRect().top+scrollY};
      });
      expect(geometry.within&&geometry.diagram).toBe(true);expect(width>=951?geometry.side:geometry.stacked).toBe(true);
      if(geometry.result)expect(Math.abs(geometry.resultGap)).toBeLessThanOrEqual(16);
      if(width===360)console.log(`${name} ${width} ${theme} toolbar Y=${Math.round(geometry.toolbarY)}, result gap=${geometry.result?Math.round(geometry.resultGap):'n/a'}`);
      const live=await page.locator('#state-badge').textContent()==='Paused';
      const compact=page.locator('#chapter-live-step');
      if(live){
        await expect(compact).toBeVisible();
        const gap=await page.evaluate(()=>document.querySelector('#chapter-live-step').getBoundingClientRect().top-document.querySelector('.build-toolbar').getBoundingClientRect().bottom);
        expect(gap).toBeGreaterThanOrEqual(0);expect(gap).toBeLessThanOrEqual(16);
        console.log(`live summary ${width} ${theme} gap=${Math.round(gap)}`);
      }else await expect(compact).toBeHidden();
      await page.screenshot({path:`.artifacts/chapter2-prerequisite-${name}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
async function begin(page,id){await page.goto('/lessons/'+id+'/');const starter=await source(page).inputValue();await expect(page.locator('#chapter-start-breakpoint')).toBeChecked();await expect(page.locator('#focus-source')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#starting-state')).toBeHidden();await debug(page);return starter;}
async function practice(page,fix,expected,other=null){
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();const wrong=await source(page).inputValue();
  await debug(page);await result(page);await expect(summary(page,'t2')).not.toHaveText(hex(expected));
  if(other){await expect(summary(page,'t2')).toHaveText(hex(other.wrong2));await expect(summary(page,'t3')).toHaveText(hex(other.wrong3));}
  await fillSource(page,fix(wrong));await expect(page.locator('#arithmetic-result')).toBeHidden();await debug(page);await result(page);await expect(summary(page,'t2')).toHaveText(hex(expected));
  if(other){
    await expect(summary(page,'t3')).toHaveText(hex(other.correct3));
    await expect(field(page,'t0')).toHaveText(hex(other.input0));await expect(field(page,'t1')).toHaveText(hex(other.input1));await expect(field(page,'zero')).toHaveText(hex(0));
  }
  await finish(page);
  await page.locator('#chapter-draft-controls [data-chapter-draft="explore"]').click();return wrong;
}
test('2.5 live W operation, actual high/low word, full-width comparison and independent draft',async({page},info)=>{
  test.setTimeout(180000);const starter=await begin(page,'word-results');await expect(page.locator('#number-observation-status')).toContainText('addw');await expect(bits(page)).toContainText('Before actual instruction');await expect(page.locator('[data-live-step=current]')).toContainText('addw');await expect(page.locator('[data-live-step=inputs]')).toContainText('0x000000007fffffff');
  await capture(page,'word-before',info);await step(page);await expect(field(page,'t2')).toHaveText(hex('0xffffffff80000000'));await expect(bits(page)).toContainText('ffffffff');await expect(bits(page)).toContainText('80000000');await expect(page.locator('[data-live-step=destination]')).toContainText('Actual t2 = 0xffffffff80000000');await expect(page.locator('[data-live-step=interpretation]')).toContainText('high word ffffffff');
  await capture(page,'word-after',info);await step(page);await expect(field(page,'t3')).toHaveText(hex('0x80000000'));await step(page);await step(page);await result(page);await expect(summary(page,'t5')).toHaveText(hex('0x7fffffff'));await expect(summary(page,'t2','high')).toHaveText('ffffffff');await expect(summary(page,'t2','low')).toHaveText('80000000');await capture(page,'word-result',info);await finish(page);
  await fillSource(page,inputs(starter,'0x12345678ffffffff','1'));await selectResult(page);await debug(page);await result(page);await expect(summary(page,'t2')).toHaveText(hex(0));await expect(summary(page,'t3')).toHaveText(hex('0x1234567900000000'));await finish(page);
  await practice(page,code=>code.replace('add t2','addw t2'),'0xffffffff80000000');await expect(source(page)).toHaveValue(inputs(starter,'0x12345678ffffffff','1'));await page.reload();await expect(source(page)).toHaveValue(inputs(starter,'0x12345678ffffffff','1'));
  await chooseChapterBreakpoint(page,"chapter-start-breakpoint");await debug(page);await step(page);
  await expect(page.locator('[data-live-step=destination]')).toContainText('Actual t2 = 0x0000000000000000');
  await fillSource(page,inputs(starter,'0x80000000','1'));
  await expect(page.locator('#chapter-live-step')).toBeHidden();await expect(page.locator('[data-live-step=destination]')).toHaveText('');
});
test('2.6 actual mask source/operand/result bits, high bits and independent repair',async({page},info)=>{
  test.setTimeout(180000);const starter=await begin(page,'change-selected-bits');await expect(bits(page)).toContainText('Low eight bits only');await capture(page,'mask-before',info);
  await step(page);await expect(field(page,'t1')).toHaveText(hex('0x20'));await expect(bits(page)).toContainText('Observed result');await step(page);await expect(field(page,'t2')).toHaveText(hex('0xb5'));await step(page);await expect(field(page,'t3')).toHaveText(hex('0x95'));await expect(bits(page)).toContainText('0xffffffffffffffdf');await expect(page.locator('[data-live-step=last]')).toContainText('andi t3,t2,-33');await expect(page.locator('[data-live-step=destination]')).toContainText('Actual t3 = 0x0000000000000095');await expect(page.locator('[data-live-step=interpretation]')).toContainText('0xffffffffffffffdf');await capture(page,'mask-clear',info);await step(page);await step(page);await step(page);await result(page);await expect(summary(page,'t4')).toHaveText(hex('0x91'));await expect(summary(page,'t6')).toHaveText(hex('0x20'));await capture(page,'mask-result',info);await finish(page);
  await fillSource(page,inputs(starter,'0x12345678000000b4'));await selectResult(page);await debug(page);await result(page);await expect(summary(page,'t4')).toHaveText(hex('0x1234567800000091'));await finish(page);
  await practice(page,code=>code.replace('xori t2, t0, 1','ori t2, t0, 1').replace('andi t2, t2, 0xdf','andi t2, t2, -33').replace('ori t2, t2, 4','xori t2, t2, 4'),'0x91');
});
test('2.7 actual shift windows, effective count, real diagnostic and independent draft',async({page},info)=>{
  test.setTimeout(180000);const starter=await begin(page,'shift-and-sign');await expect(bits(page)).toContainText('effective low six bits: 2');await capture(page,'shift-before',info);await step(page);await expect(field(page,'t2')).toHaveText(hex(-32));await step(page);await expect(field(page,'t3')).toHaveText(hex('0x3ffffffffffffffe'));await expect(bits(page)).toContainText('Derived fill: 2 × 0');await step(page);await expect(field(page,'t4')).toHaveText(hex(-2));await expect(bits(page)).toContainText('Derived fill: 2 × 1');await expect(page.locator('[data-live-step=last]')).toContainText('sra t4');await expect(page.locator('[data-live-step=destination]')).toContainText('Actual t4 = 0xfffffffffffffffe');await expect(page.locator('[data-live-step=interpretation]')).toContainText('2 × 1');await capture(page,'shift-sign',info);await step(page);await step(page);await result(page);await capture(page,'shift-result',info);await finish(page);
  await fillSource(page,inputs(starter,'-8','65'));await selectResult(page);await debug(page);await result(page);await expect(summary(page,'t2')).toHaveText(hex(-16));await expect(summary(page,'t3')).toHaveText(hex('0x7ffffffffffffffc'));await finish(page);
  await page.locator('#restore').click();await expect(source(page)).toHaveValue(starter);await selectResult(page);await fillSource(page,starter.replace('sll t2, t0, t1','slli t2, t0, 64'));await startChapterActivity(page);await expect(badge(page)).toHaveText('Error',{timeout:45000});await expect(page.locator('#diagnostic-lines')).toContainText(/illegal operands|immediate|out of range|improper shift amount/i);await expect(bits(page)).toBeHidden();await page.locator('.cm-content').press('Control+z');await expect(source(page)).toHaveValue(starter);await debug(page);await result(page);await finish(page);
  await practice(page,code=>code.replace('sra t2','srl t2').replace('srl t3','sra t3'),'0x3ffffffffffffffd',{wrong2:-3,wrong3:'0x3ffffffffffffffd',correct3:-3,input0:-9,input1:2});
});
test('2.8 actual comparison reads, sign-extended immediate, equality and independent repair',async({page},info)=>{
  test.setTimeout(180000);const starter=await begin(page,'compare-same-bits');await expect(bits(page)).toContainText('Signed comparison');await expect(bits(page)).toContainText('18446744073709551615');await capture(page,'compare-before',info);await step(page);await expect(field(page,'t2')).toHaveText(hex(1));await step(page);await expect(field(page,'t3')).toHaveText(hex(0));await expect(bits(page)).toContainText('Unsigned comparison');await step(page);await step(page);await result(page);await expect(summary(page,'t5')).toHaveText(hex(0));await capture(page,'compare-result',info);
  await page.locator('#arithmetic-details > summary').press('Enter');await expect(bits(page)).toContainText('Sign-extended immediate');await expect(bits(page)).toContainText('18446744073709551615');await finish(page);
  await fillSource(page,inputs(starter,'5','5'));await selectResult(page);await debug(page);await result(page);await expect(summary(page,'t2')).toHaveText(hex(0));await expect(summary(page,'t3')).toHaveText(hex(0));await finish(page);await practice(page,code=>code.replace('sltu t2','slt t2').replace('slt t3','sltu t3'),1,{wrong2:0,wrong3:1,correct3:0,input0:-1,input1:1});
});

test('in-flight chapter step retains focus and rejects a duplicate command',async({page})=>{
  await begin(page,'word-results');
  const stepButton=page.locator('#step');await stepButton.focus();
  await page.evaluate(()=>{const button=document.querySelector('#step');button.click();button.click();});
  await pause(page);await expect(stepButton).toBeFocused();
  await expect(page.locator('[data-live-step=last]')).toContainText('addw');
  await expect(page.locator('[data-live-step=current]')).toContainText('add t3');
  await expect(field(page,'t2')).toHaveText(hex('0xffffffff80000000'));
  await step(page);await expect(field(page,'t3')).toHaveText(hex('0x80000000'));
  await page.locator('#stop').press('Enter');await expect(page.locator('#chapter-live-step')).toBeHidden();await expect(page.locator('[data-live-step=destination]')).toHaveText('');
});
