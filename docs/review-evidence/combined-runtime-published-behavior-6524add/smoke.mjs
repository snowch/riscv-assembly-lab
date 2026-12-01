import {chromium,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {openTools} from '../../../tests/browser/editor-helpers.js';
const base='https://snowch.github.io/riscv-assembly-lab/';
const commit='6524addde99b0098876df803287ec0cf4dd1af27';
const dir=new URL('./',import.meta.url).pathname;
const hash=b=>createHash('sha256').update(b).digest('hex');
const fetchBytes=url=>execFileSync('curl',['-fsSL','--max-time','25',url],{maxBuffer:32*1024*1024});
const manifest=JSON.parse(fetchBytes(base+'release.json'));assert.equal(manifest.commit,commit);
assert.equal(manifest.id,'b4e7706ffd97799c9f5442bf48e24f6ac177d3e1325263df12da36fecbf67cf8');
const pins={};for(const path of ['vendor/runtime/riscv_emu_rust_wasm_bg.wasm','vendor/runtime/riscv_emu_rust_wasm.js','images/boot-checkpoint.json','images/boot-checkpoint.bin','images/kernel','images/fs.img','course/worker.js','vendor/binutils/as-new.wasm','vendor/binutils/ld-new.wasm','vendor/binutils/objdump.wasm']){
 const pin=manifest.files.find(f=>f.path===path);assert.ok(pin,path);const bytes=fetchBytes(base+'releases/'+manifest.id+'/'+path);assert.equal(bytes.length,pin.bytes);assert.equal(hash(bytes),pin.sha256);pins[path]=pin.sha256;console.log('IMMUTABLE_ASSET',path,pin.sha256);
}
assert.equal(pins['vendor/runtime/riscv_emu_rust_wasm_bg.wasm'],'cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976');
assert.equal(pins['images/boot-checkpoint.bin'],'c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,...(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
const result={commit,release:manifest.id,pins,chromium:browser.version(),observations:[],status:'INCOMPLETE'};
const el=(p,id)=>p.locator('#'+id);
const cases=[
 {file:'fp-add.s',regs:{t1:'0xffffffff40700000',t2:'0x0000000040700000',t3:'0x0000000000000000',t5:'0x0000000000000000'}},
 {file:'ld-offset4.s',regs:{t2:'0x0c0b0a0908070605',t3:'0x0000000000000004'}}];
async function exercise(page,c,mode){
 const source=await readFile(dir+c.file,'utf8');
 await page.goto(base+'playground/',{waitUntil:'domcontentloaded'});
 await expect(el(page,'run')).toBeEnabled({timeout:90000});
 const exact=await page.evaluate(async()=>fetch('../release.json').then(r=>r.json()));assert.equal(exact.id,manifest.id);assert.equal(exact.commit,commit);
 await openTools(page,'projects');
 const menu=page.locator('.project-actions');if(!(await menu.evaluate(e=>e.open)))await menu.locator(':scope > summary').click();
 const fc=page.waitForEvent('filechooser');await el(page,'import-file').click();await(await fc).setFiles({name:c.file,mimeType:'text/plain',buffer:Buffer.from(source)});
 await expect(el(page,'import-project-kind')).toHaveValue('program');
 await expect(el(page,'import-preview')).toHaveText(source);
 await el(page,'import-project-name').fill(c.file+' '+mode);
 await page.getByRole('button',{name:'Open imported project'}).click();
 await expect(el(page,'source')).toHaveValue(source);
 await expect(el(page,'complete-source')).toHaveText(source);
 const target=source.split('\n').findIndex(l=>l.trim()==='inspect_result:')+2;
 await page.locator(`[data-breakpoint-line="${target}"]`).click();
 await el(page,'debug').click();
 const intro=el(page,'runner-intro');await intro.waitFor({state:'visible',timeout:4000}).catch(()=>{});if(await intro.isVisible())await intro.locator('[data-continue]').click();
 await expect(el(page,'state-badge')).toHaveText('Paused',{timeout:90000});
 await expect(el(page,'step-location')).toContainText(`source line ${target}`);
 const pc=(await el(page,'step-location').textContent()).match(/PC (0x[0-9a-f]+)/i)?.[1];assert.ok(pc);
 await expect(page.locator('.cm-execution-line')).toContainText('li a0, 0');
 await openTools(page,'registers');const registers={};for(const [r,v] of Object.entries(c.regs)){await expect(el(page,r+'-hex')).toHaveText(v);registers[r]=await el(page,r+'-hex').textContent();}
 await page.screenshot({path:dir+`${mode}-${c.file}-paused.png`,fullPage:true});
 await openTools(page,'program');await el(page,'program-mode').selectOption('instructions');const current=page.locator('#machine-listing [aria-current=step]');await expect(current).toHaveCount(1);assert.equal(BigInt(await current.getAttribute('data-address')),BigInt(pc));
 const linked=await current.textContent();await expect(current.locator('.machine-source-line')).toContainText(String(target));
 await el(page,'continue').click();await expect(el(page,'state-badge')).toHaveText('Finished',{timeout:90000});
 await openTools(page,'output');await expect(el(page,'serial')).toContainText('init: starting sh');await expect(el(page,'serial')).not.toContainText('xv6 kernel is booting');await expect(el(page,'serial')).not.toContainText('usertrap()');
 const serial=await el(page,'serial').textContent();result.observations.push({mode,file:c.file,source,sourceSha256:hash(source),pc,target,linked,registers,serial,finish:'Finished'});await writeFile(dir+'observations.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',mode,c.file,pc,JSON.stringify(registers));
}
try{
 const page=await context.newPage();
 for(const c of cases)await exercise(page,c,'online');
 const home=await context.newPage();await home.goto(base,{waitUntil:'domcontentloaded'});await expect(el(home,'app-status-open')).toBeVisible({timeout:90000});await el(home,'app-status-open').click();await expect(el(home,'download-update')).toBeEnabled({timeout:90000});await el(home,'download-update').click();await expect(el(home,'version-status')).toContainText('Downloaded and ready',{timeout:240000});result.download=await el(home,'version-status').textContent();console.log('DOWNLOAD',result.download);
 await context.setOffline(true);const offline=await context.newPage();for(const c of cases)await exercise(offline,c,'offline');result.status='PASS';
}catch(e){result.status='FAIL';result.error=String(e.stack??e);console.error(e);process.exitCode=1;}
finally{await writeFile(dir+'observations.json',JSON.stringify(result,null,2)+'\n');await browser.close();}
