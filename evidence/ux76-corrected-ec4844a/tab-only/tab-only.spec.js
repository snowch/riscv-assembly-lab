import {test,expect} from '@playwright/test';
import {fillSource} from '../../tests/browser/editor-helpers.js';
test('actual Hello completion remains tab-only if persistence fails, and becomes historical after edit',async({page})=>{
  await page.addInitScript(()=>{const save=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='riscv-assembly-lab:complete:v1')throw new DOMException('Storage denied','QuotaExceededError');return save.call(this,key,value);};});
  await page.goto('/lessons/hello-world/');await expect(page.locator('#run')).toBeEnabled();
  const starter=await page.locator('#source').inputValue();
  await fillSource(page,starter.replace('Hello, RISC-V!','Assembly works!'));
  await page.locator('#run').click();await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:60000});
  await expect(page.locator('#console')).toHaveJSProperty('textContent','Assembly works!\n');
  await expect(page.locator('#opening-check-status')).toHaveText('Practical check complete for this run · tab only');
  await fillSource(page,starter.replace('Hello, RISC-V!','Different'));
  await expect(page.locator('#opening-check-status')).toHaveText('Previously completed · tab only');
  await page.locator('#run').click();await expect(page.locator('#state-badge')).toHaveText('Finished',{timeout:60000});
  await expect(page.locator('#console')).toHaveJSProperty('textContent','Different\n');
  await expect(page.locator('#opening-check-status')).toHaveText('Previously completed · tab only');
  expect(await page.evaluate(()=>localStorage.getItem('riscv-assembly-lab:complete:v1'))).toBeNull();
  await page.screenshot({path:'.artifacts/ec4844a-tab-only/historical.png'});
});
