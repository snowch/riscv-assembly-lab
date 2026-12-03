import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const base='http://127.0.0.1:4691';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const out='/dev/shm/ch10-restack-proof'; await mkdir(out,{recursive:true});
function id(p,k){return p.locator('#'+k)}
function live(p,k){return p.locator('[data-live-step="'+k+'"]')}
async function opened(route,theme){
 const c=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'},{name:'riscv-assembly-lab:theme',value:theme}]}]}});
 const p=await c.newPage();p.on('pageerror',e=>{console.error(e);process.exitCode=1});await p.goto(base+'/lessons/'+route+'/');return [p,c];
}
async function actual(p,n,tag,lock=false){
 await id(p,'run').click();
 await p.waitForFunction(()=>document.querySelector('#state-badge').textContent==='Paused',null,{timeout:60000});
 await p.waitForFunction(t=>document.querySelector('[data-live-step="destination"]').textContent===t,'Shared counter '+n+(lock?' · Lock 0':''),{timeout:60000});
 const memory=await id(p,'pair-memory').textContent(), rows=await id(p,'pair-events').locator('li').allTextContents();assert.match(memory,/done words \(32 bits each\): H0 1 · H1 1/);
 const geo=await p.evaluate(()=>{const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right}); const rows=[...document.querySelectorAll('#chapter-live-step [data-live-step]:not([hidden])')].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(b)});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:b(document.querySelector('#run').getBoundingClientRect()),select:b(document.querySelector('#pair-hart-select').getBoundingClientRect()),rows};});
 assert.equal(geo.overflow,0);for(const r of [geo.run,geo.select,...geo.rows])assert.ok(r.top>=0&&r.bottom<=geo.h&&r.left>=0&&r.right<=geo.w,JSON.stringify(geo));
 console.log('ACTUAL',tag,JSON.stringify({memory,rows,geometry:geo}));
 await p.screenshot({path:out+'/'+tag+'.png'});return rows;
}
async function finish(p){await id(p,'continue').click();await p.waitForFunction(()=>document.querySelector('#state-badge').textContent==='Finished',null,{timeout:60000});assert.equal(await id(p,'chapter-live-step').isHidden(),true)}
try{
 for(const [route,n,check,theme] of [['two-harts-shared-word',1,/read.*read.*store.*store/,'light'],['reservation-retry',2,/SC.*status 0/,'dark'],['atomic-add',2,/amoadd/,'light'],['lock-acquire-release',2,/acquire.*release/,'dark'],['shared-counter-repair',1,/read.*read.*store.*store/,'light']]){
 const [p,c]=await opened(route,theme);
 assert.equal(await id(p,'source').inputValue(),await readFile('content/chapter-10/'+route+'/lesson.s','utf8'));
 const rows=await actual(p,n,route,route==='lock-acquire-release');assert.match(rows.join(' '),check);
 if(route==='two-harts-shared-word'){
   const model=id(p,'shared-counter-model');await model.locator(':scope > summary').click();
   for(const k of ['R0','R1','W0','W1'])await model.locator('[data-counter-event="'+k+'"]').press('Enter');
   assert.equal(await id(p,'shared-counter-value').textContent(),'1');
   await model.locator('#shared-counter-reset').press('Enter'); assert.equal(await id(p,'shared-counter-value').textContent(),'0');
   await model.locator(':scope > summary').click();assert.equal(await live(p,'destination').textContent(),'Shared counter 1');
 }
 await finish(p);
 if(route==='shared-counter-repair'){
   await p.locator('[data-chapter-draft="repair"]').filter({visible:true}).click();
   const source=await id(p,'source').inputValue();assert.equal(source,await readFile('content/chapter-10/'+route+'/lesson-scaffold.s','utf8'));
   await p.locator('.cm-content').fill(source.replace('        nop','        amoadd.d.aqrl t2,t6,(s1)'));assert.equal(await id(p,'chapter-live-step').isHidden(),true);
   const repaired=await actual(p,2,'repair-scaffold');assert.equal(repaired.filter(r=>r.includes(' amoadd at ')).length,2);
   await finish(p);
 }
 await c.close();
 }
 for(const [route,theme] of [['rvwmo-message-passing','dark'],['coherence-consistency','light']]){
 const [p,c]=await opened(route,theme);assert.equal(await id(p,'ordering-model').isVisible(),true);assert.equal(await id(p,'workbench').count(),0);
 if(route==='rvwmo-message-passing'){
   await id(p,'producer-fence').press('Space');await id(p,'consumer-fence').press('Space');assert.match(await id(p,'ordering-status').textContent(),/forbidden/);
 }else{
   await p.getByRole('button',{name:'Read X=1',exact:true}).press('Enter');await p.getByRole('button',{name:'Read Y=0',exact:true}).press('Enter');
   await id(p,'coherence-observer').selectOption('1');await p.getByRole('button',{name:'Read Y=1',exact:true}).press('Enter');await p.getByRole('button',{name:'Read X=0',exact:true}).press('Enter');
   assert.deepEqual(await id(p,'coherence-views').locator('tr').allTextContents(),['A10','B01']);
 }
 console.log('CONCEPTUAL',route,await id(p,'ordering-status').textContent());await p.screenshot({path:out+'/'+route+'.png'});await c.close();
 }
}finally{await browser.close()}
