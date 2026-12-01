// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import {test,expect} from '@playwright/test';
import {fillSource} from './editor-helpers.js';
import {setTheme} from './theme-control.js';
const el=(page,id)=>page.locator('#'+id),rows=page=>el(page,'arithmetic-step-rows').locator('tr');
const badge=page=>el(page,'state-badge');
const pause=page=>expect(badge(page)).toHaveText('Paused',{timeout:45000});
const debug=async page=>{await startChapterActivity(page);await pause(page);};
const step=async page=>{await el(page,'step').press('Enter');await pause(page);await expect(el(page,'step')).toBeFocused();};
const finish=async page=>{await el(page,'continue').press('Enter');await expect(badge(page)).toHaveText('Finished',{timeout:45000});await expect(rows(page)).toHaveCount(0);};
const reg=(page,r)=>page.locator('[data-number-register="'+r+'"] [data-read="signed"]');
const firstLinkCopy = "Before this JAL, the program had not assigned t0. Its old value is not an input to JAL.";
async function capture(page, name, info) {
  if (info.project.name !== "desktop") return;
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 1000});
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const layout = await page.evaluate(() => {
        const bounds = id => document.querySelector(id).getBoundingClientRect();
        const workspace = bounds(".workspace");
        const source = bounds(".editor-panel");
        const state = bounds("#number-observation");
        const history = bounds("#jump-history");
        const toolbar = bounds(".build-toolbar");
        const summary = bounds("#chapter-live-step");
        const note = bounds("#jump-first-link-note");
        const firstLink = bounds("#jump-active-values");
        const valuesFit = [...document.querySelectorAll("#jump-step-table td code")].every(code => {
          const value = code.getBoundingClientRect();
          const cell = code.closest("td").getBoundingClientRect();
          return code.getClientRects().length === 1 && value.left >= cell.left && value.right <= cell.right;
        });
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          historyWidth: history.width,
          workspaceWidth: workspace.width,
          historyGap: history.top - Math.max(source.bottom, state.bottom),
          desktopState: state.left >= source.right - 1 && Math.abs(state.top - source.top) < 16,
          valuesFit,
          liveGap: summary.height ? summary.top - toolbar.bottom : null,
          noteGap: note.height ? note.top - firstLink.bottom : null,
        };
      });
      expect(layout.overflow).toBe(false);
      expect(layout.valuesFit).toBe(true);
      expect(layout.historyWidth).toBeGreaterThan(layout.workspaceWidth - 30);
      expect(layout.historyGap).toBeGreaterThanOrEqual(0);
      expect(layout.historyGap).toBeLessThan(25);
      if (width >= 951) expect(layout.desktopState).toBe(true);
      if (width <= 768 && name !== "result") {
        expect(layout.liveGap).not.toBeNull();
        expect(layout.liveGap).toBeGreaterThanOrEqual(0);
        expect(layout.liveGap).toBeLessThanOrEqual(16);
      }
      if (name === "before" || name === "jal") {
        expect(layout.noteGap).not.toBeNull();
        expect(layout.noteGap).toBeLessThan(20);
        if (width <= 768) await expect(page.locator('[data-live-step="interpretation"]')).toHaveText(firstLinkCopy);
      }
      console.log(`jump ${name} ${width} ${theme} ${JSON.stringify(layout)}`);
      await page.screenshot({path:`.artifacts/chapter2-jump-refined-${name}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
test('actual JAL/JALR PC and link, odd base, edited constants, clearing and responsive evidence',async({page},info)=>{
  test.setTimeout(180000);await page.goto('/lessons/jump-next-pc/');const starter=await el(page,'source').inputValue();
  await expect(el(page,'focus-source')).toHaveAttribute('aria-pressed','false');await debug(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first().locator('td').nth(2)).toContainText('Not yet observed');
  await expect(el(page, 'jump-first-link-note')).toHaveText(firstLinkCopy);
  await expect(el(page, 'jump-first-link-note')).toBeVisible();
  const initial = await page.locator('[data-number-register="t0"] [data-read="hex"]').textContent();
  const oldValue = '0x' + BigInt(initial).toString(16);
  await expect(rows(page).first().locator('td').nth(3)).toContainText(oldValue + ' → Not yet observed');
  await expect(el(page, 'jump-active-label')).toHaveText('Current jump link');
  await capture(page,'before',info);
  await step(page);
  await expect(rows(page).first().locator('td').nth(2)).toContainText('0x10010');
  await expect(rows(page).first().locator('td').nth(3)).toContainText(oldValue + ' → 0x10008');
  await expect(el(page, 'jump-first-link-note')).toBeVisible();
  await expect(el(page, 'jump-active-label')).toHaveText('Last captured jump link');
  await capture(page,'jal',info);
  await step(page);await expect(reg(page,'t2')).toHaveText('7');await step(page);await expect(rows(page).nth(1).locator('td').nth(2)).toContainText('0x10008');await expect(rows(page).nth(1).locator('td').nth(3)).toContainText('x0: 0x0 → 0x0');await capture(page,'jalr',info);
  await step(page);await expect(reg(page,'t2')).toHaveText('10');await step(page);await expect(el(page,'arithmetic-result')).toBeVisible();await expect(rows(page)).toHaveCount(3);await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText('10');await capture(page,'result',info);await finish(page);
  await fillSource(page,starter.replace('addi t2,x0,7','addi t2,x0,-4').replace('addi t2,t2,3','addi t2,t2,2').replace('    jalr','    addi t0,t0,1\n    jalr'));await debug(page);
  await step(page);await step(page);await step(page);await expect(rows(page).last()).toContainText('t0 0x10009');await step(page);await expect(rows(page).last()).toContainText('0x10008');await expect(el(page, 'arithmetic-stage-teaching')).toContainText('sign-extended immediate');await capture(page,'odd-jalr',info);await step(page);await step(page);await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText('-2');await finish(page);
  await el(page,'restore').click();await debug(page);await step(page);await fillSource(page,starter+'\n# edited');await expect(rows(page)).toHaveCount(0);await expect(el(page,'chapter-live-step')).toBeHidden();await expect(badge(page)).toHaveText('Stopped',{timeout:45000});
  // Editing a paused complete program automatically stops the old machine.
  // Exercise explicit Stop separately on a fresh actual step.
  await debug(page);await step(page);await expect(rows(page)).toHaveCount(1);
  await el(page,'stop').click();await expect(badge(page)).toHaveText('Stopped',{timeout:45000});await expect(rows(page)).toHaveCount(0);await expect(el(page,'chapter-live-step')).toBeHidden();
  await chooseChapterBreakpoint(page,"chapter-breakpoint");await debug(page);await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText('10');await expect(rows(page)).toHaveCount(0);await finish(page);
});
test('actual broken and repaired link in separate complete exercise drafts',async({page})=>{
  await page.goto('/lessons/jump-next-pc/');const starter=await el(page,'source').inputValue();
  await page.locator('[data-chapter-draft="exercise"]').first().click();const broken=await el(page,'source').inputValue();await expect(el(page,'chapter-start-breakpoint')).toBeChecked();await debug(page);
  await step(page);await step(page);await step(page);await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText('7');await finish(page);
  await fillSource(page,broken.replace('jal x0,target','jal t0,target'));await debug(page);
  await expect(el(page, 'jump-first-link-note')).toBeHidden();
  const loadedLink = await page.locator('[data-number-register="t0"] [data-read="hex"]').textContent();
  await expect(rows(page).first().locator('td').nth(3)).toContainText('0x' + BigInt(loadedLink).toString(16));
  for(let i=0;i<5;i++)await step(page);
  await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText('10');await expect(page.locator('[data-result-register="zero"] [data-read="signed"]')).toHaveText('0');await finish(page);
  await page.locator('[data-chapter-draft="explore"]').first().click();await expect(el(page,'source')).toHaveValue(starter);
});
