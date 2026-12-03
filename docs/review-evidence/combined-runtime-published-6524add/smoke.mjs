// Published #98 runtime smoke: real GitHub Pages only, no local server.
import { chromium, expect } from '/workspace/riscv-assembly-lab/node_modules/@playwright/test/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const base='https://snowch.github.io/riscv-assembly-lab/';
const commit='6524addde99b0098876df803287ec0cf4dd1af27';
const dir=new URL('./',import.meta.url).pathname;
const manifest=JSON.parse(execFileSync('curl',['-fsSL','--max-time','30',base+'release.json'],{maxBuffer:2*1024*1024}));assert.equal(manifest.commit,commit);await writeFile(dir+'release.json',JSON.stringify(manifest,null,2));
const checkpoint=manifest.files.find(f=>f.path==='images/boot-checkpoint.bin');assert.ok(checkpoint);const checkpointBytes=execFileSync('curl',['-fsSL','--max-time','30',base+'releases/'+manifest.id+'/'+checkpoint.path],{maxBuffer:2*1024*1024});assert.equal(checkpointBytes.length,checkpoint.bytes);assert.equal(createHash('sha256').update(checkpointBytes).digest('hex'),checkpoint.sha256);
console.log('Published manifest',manifest.commit,manifest.id,'checkpoint',checkpoint.bytes,checkpoint.sha256);
for(const path of ['vendor/runtime/riscv_emu_rust_wasm_bg.wasm','vendor/runtime/riscv_emu_rust_wasm.js','images/boot-checkpoint.json','images/kernel','images/fs.img']){
 const pin=manifest.files.find(f=>f.path===path);assert.ok(pin,path);
 const bytes=execFileSync('curl',['-fsSL','--max-time','30',base+'releases/'+manifest.id+'/'+path],{maxBuffer:32*1024*1024});
 assert.equal(bytes.length,pin.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),pin.sha256);console.log('IMMUTABLE_ASSET',path,pin.sha256);
}

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,proxy:{server:process.env.HTTPS_PROXY}});
const contexts=[];const results={commit,release:manifest.id,checkpoint,observations:[]};
async function context(options={}){const c=await browser.newContext({viewport:{width:1440,height:1000},...options});contexts.push(c);return c;}
const el=(page,id)=>page.locator('#'+id);
const finish=page=>expect(el(page,'state-badge')).toHaveText('Finished',{timeout:90000});
async function initialAction(page,id){await el(page,id).click();const intro=el(page,'runner-intro');await intro.waitFor({state:'visible',timeout:7000}).catch(()=>{});if(await intro.isVisible()){console.log('Acknowledged actual runner introduction for',id);await intro.locator('[data-continue]').click();}}
async function edit(page,text){await page.locator('.cm-content').fill(text);await expect(el(page,'source')).toHaveValue(text);}
async function serialVisible(page){const item=page.locator('details').filter({has:el(page,'serial')}).first();if(await item.count()&&!(await item.evaluate(e=>e.open)))await item.locator(':scope > summary').click();}
async function capture(page,name,all=false){
 if(!all){await page.screenshot({path:dir+name+'.png',fullPage:true});return;}
 for(const width of [360,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){
   const action=el(page,'header-theme-toggle');await expect(action).toBeEnabled();if(await action.getAttribute('aria-label')!==`Switch to ${theme} theme`)await action.click();await expect(action).toHaveAttribute('aria-label',`Switch to ${theme} theme`);await action.click();await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await page.screenshot({path:dir+name+'-'+width+'-'+theme+'.png',fullPage:true});
 }}
}
try{
 const online=await context();const page=await online.newPage();
 await page.goto(base+'lessons/hello-world/',{waitUntil:'domcontentloaded'});await expect(el(page,'run')).toBeEnabled({timeout:90000});
 const exact=await page.evaluate(async()=>fetch('../../release.json').then(r=>r.json()));assert.equal(exact.commit,commit);assert.equal(exact.id,manifest.id);
 const original=await el(page,'source').inputValue();await initialAction(page,'run');await finish(page);await expect(el(page,'console')).toHaveText('Hello, RISC-V!');await expect(el(page,'serial')).toContainText('init: starting sh');await expect(el(page,'serial')).not.toContainText('xv6 kernel is booting');
 const edited=original.replace('Hello, RISC-V!','Published checkpoint works!');assert.notEqual(edited,original);await edit(page,edited);await el(page,'run').click();await finish(page);await expect(el(page,'console')).toHaveText('Published checkpoint works!');await expect(el(page,'serial')).toContainText('init: starting sh');await expect(el(page,'serial')).not.toContainText('xv6 kernel is booting');
 results.observations.push({case:'online restored edited',console:await el(page,'console').textContent(),serial:await el(page,'serial').textContent(),source:edited});await serialVisible(page);await capture(page,'online-edited');console.log('PASS actual published restored repeated build and edited stdout');
 await page.goto(base+'lessons/meet-the-machine/',{waitUntil:'domcontentloaded'});await expect(el(page,'step')).toBeEnabled({timeout:90000});await initialAction(page,'step');const pc=page.locator('[data-machine="pc"]');await expect(pc).toHaveText(/^0x[0-9a-f]+$/,{timeout:90000});const entry=BigInt(await pc.textContent());
 const snapshots=[];for(const [i,name,value] of [[1,'t0','3'],[2,'t1','4'],[3,'t2','7']]){await el(page,'step').click();await expect(page.locator(`[data-machine="${name}"]`)).toHaveText(value);await expect(pc).toHaveText('0x'+(entry+4n*BigInt(i)).toString(16).padStart(16,'0'));snapshots.push({pc:await pc.textContent(),register:name,value:await page.locator(`[data-machine="${name}"]`).textContent()});}
 await expect(el(page,'serial')).toContainText('init: starting sh');await expect(el(page,'serial')).not.toContainText('xv6 kernel is booting');results.observations.push({case:'online actual debugger',entry:'0x'+entry.toString(16),snapshots,serial:await el(page,'serial').textContent()});await capture(page,'online-debugger');await el(page,'continue').click();await expect(el(page,'machine-output')).toContainText('No console output',{timeout:90000});console.log('PASS actual published real debugger PC and t0/t1/t2; restored serial');await online.close();
 const cold=await context({serviceWorkers:'block'}),cp=await cold.newPage();await cp.addInitScript(()=>{globalThis.SharedWorker=undefined;});let blocked=0;await cold.route('**/images/boot-checkpoint.bin',route=>{blocked++;return route.abort();});
 await cp.goto(base+'lessons/hello-world/',{waitUntil:'domcontentloaded'});await expect(el(cp,'run')).toBeEnabled({timeout:90000});const coldSource=(await el(cp,'source').inputValue()).replace('Hello, RISC-V!','Cold fallback works!');await edit(cp,coldSource);await initialAction(cp,'run');await finish(cp);await expect(el(cp,'console')).toHaveText('Cold fallback works!');await expect(el(cp,'serial')).toContainText('xv6 kernel is booting');assert.ok(blocked>0,'actual checkpoint request was blocked');results.observations.push({case:'online forced missing checkpoint',blocked,console:await el(cp,'console').textContent(),serial:await el(cp,'serial').textContent(),source:coldSource});await serialVisible(cp);await capture(cp,'cold-fallback');console.log('PASS actual published cold fallback; blocked checkpoint request',blocked);await cold.close();
 const offline=await context(),home=await offline.newPage();await home.goto(base,{waitUntil:'domcontentloaded'});await expect(el(home,'app-status-open')).toBeVisible({timeout:90000});await el(home,'app-status-open').click();await expect(el(home,'download-update')).toBeEnabled({timeout:90000});await el(home,'download-update').click();await expect(el(home,'version-status')).toContainText('Downloaded and ready',{timeout:240000});const ready=await el(home,'version-status').textContent();await capture(home,'offline-ready');await el(home,'app-status-close').click();await offline.setOffline(true);
 const plane=await offline.newPage();await plane.goto(base+'lessons/hello-world/',{waitUntil:'domcontentloaded'});await expect(el(plane,'run')).toBeEnabled({timeout:90000});const offlineManifest=await plane.evaluate(async()=>fetch('../../release.json').then(r=>r.json()));assert.equal(offlineManifest.id,manifest.id);assert.equal(offlineManifest.commit,commit);
 const offlineSource=(await el(plane,'source').inputValue()).replace('Hello, RISC-V!','Offline checkpoint works!');await edit(plane,offlineSource);await initialAction(plane,'run');await finish(plane);await expect(el(plane,'console')).toHaveText('Offline checkpoint works!');await expect(el(plane,'serial')).toContainText('init: starting sh');await expect(el(plane,'serial')).not.toContainText('xv6 kernel is booting');results.observations.push({case:'clean downloaded release, new unvisited page offline',ready,release:offlineManifest.id,console:await el(plane,'console').textContent(),serial:await el(plane,'serial').textContent(),source:offlineSource});await serialVisible(plane);await capture(plane,'offline-restored');console.log('PASS actual downloaded published release, clean unvisited page offline restored edited stdout');await offline.setOffline(false);await offline.close();
 results.status='PASS';
}catch(error){results.status='FAIL';results.error=String(error.stack??error);console.error(error);process.exitCode=1;}
finally{await writeFile(dir+'observations.json',JSON.stringify(results,null,2));for(const c of contexts)await c.close().catch(()=>{});await browser.close();}
