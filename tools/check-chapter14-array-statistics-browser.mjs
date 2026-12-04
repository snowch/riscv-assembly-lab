// Copyright © 2026 Christopher Snow
// Scoped ordinary 14.1 learner journey; no negative memory access or fault replay.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
const base=process.env.BASE_URL??'http://127.0.0.1:4714',route=base+'/lessons/array-statistics/',out=process.env.ARTIFACTS??'.build/chapter14-array-review';
await mkdir(out,{recursive:true});
const spec=JSON.parse(await readFile(new URL('../content/chapter-14/array-statistics.json',import.meta.url),'utf8'));
const ref=await readFile(new URL('../content/chapter-14/array-statistics-starter/lesson.s',import.meta.url),'utf8');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const err=[];
const id=(p,n)=>p.locator('#'+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
const draft=(p,k)=>p.locator('[data-chapter-draft="'+k+'"]').filter({visible:true}).first();
const wait=(p,state)=>p.waitForFunction(s=>document.querySelector('#state-badge').textContent===s,state,{timeout:60000});
const hash=s=>createHash('sha256').update(s).digest('hex');
const fresh=(values)=>'.option norvc\n'+spec.blankTaskContract.dataSpecification.source.replace('values: .dword -3,7,2,-5,4',values.length?'values: .dword '+values.join(','):'values:')+`
.text
.globl _start
_start:
`+(values.length?'    la a0,values\n    la t0,end_values\n    sub t0,t0,a0\n    srli a1,t0,3\n':'    li a0,0\n    li a1,0\n')+`    la a2,out
    call stats
    la t0,out
    ld s0,0(t0)
    ld s1,8(t0)
    ld s2,16(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
.globl stats
stats:
    li t2,0
    li t3,0
    li t4,0
    beqz a1,store
    ld t2,0(a0)
    mv t3,t2
    mv t4,t2
    addi a0,a0,8
    addi a1,a1,-1
    beqz a1,store
again:
    ld t0,0(a0)
    bge t0,t2,notmin
    mv t2,t0
notmin:
    ble t0,t3,notmax
    mv t3,t0
notmax:
    add t4,t4,t0
    addi a0,a0,8
    addi a1,a1,-1
    bnez a1,again
store:
    sd t2,0(a2)
    sd t3,8(a2)
    sd t4,16(a2)
    ret
`;
async function context(w,h,theme,visit=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:'riscv-assembly-lab:runner-intro:1',value:'1'},{name:'riscv-assembly-lab:theme',value:theme}]}]}}),p=await c.newPage();
 p.on('pageerror',e=>{err.push(e.message);console.log('PAGEERROR',e.message)});
 if(visit)await p.goto(route);return [p,c];
}
async function initial(p,tag){
 await p.waitForFunction(()=>!document.querySelector('#run').disabled);
 assert.equal(await id(p,'source').inputValue(),'');
 assert.equal(await draft(p,'reference').isDisabled(),true);
 assert.equal(await id(p,'stats-reference-explanation').isHidden(),true);
 assert.equal(await p.getByText(spec.before[4],{exact:true}).first().isVisible(),true);
 const data=p.getByText('Copyable data-only specification',{exact:true});await data.click();
 assert.equal(await p.locator('[aria-label="Copyable data declarations"]').textContent(),spec.blankTaskContract.dataSpecification.source);
 await p.screenshot({path:out+'/contract-'+tag+'.png'});
 await data.click();await id(p,'run').evaluate(el=>el.scrollIntoView({block:'center'}));
 const geom=await p.evaluate(()=>({w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:document.querySelector('#run').getBoundingClientRect().toJSON(),editor:document.querySelector('#source-editor').getBoundingClientRect().toJSON()}));
 console.log('INITIAL',tag,JSON.stringify(geom));assert.equal(geom.overflow,0);assert.ok(geom.run.bottom<=geom.h&&geom.editor.top>=0,JSON.stringify(geom));await p.screenshot({path:out+'/initial-'+tag+'.png'});
}
async function run(p,source,values,tag,edit=true){
 if(edit)await p.locator('.cm-content').fill(source);
 assert.equal(await id(p,'stats-detail').isHidden(),true);
 await id(p,'run').click();await wait(p,'Paused');
 await p.waitForFunction(v=>document.querySelector('[data-live-step="destination"]').textContent==='Actual out +0/+8/+16: '+v.join(' · '),values,{timeout:60000});
 const details=await id(p,'stats-output').textContent(),registers=await id(p,'stats-registers').textContent(),guard=await id(p,'stats-guards').textContent(),identity=await id(p,'stats-artifact').textContent();
 assert.ok(identity.includes(hash(source)),identity);
 assert.match(identity,/current ELF SHA-256 [0-9a-f]{64}/);
 const bytes=values.flatMap(v=>{let a=BigInt.asUintN(64,BigInt(v));return Array.from({length:8},(_,i)=>Number(a>>BigInt(i*8)&255n).toString(16).padStart(2,'0'))}).join(' ');
 assert.equal(await id(p,'stats-bytes').textContent(),'Actual out bytes (hex): '+bytes);
 assert.match(guard,/before 0x1122334455667788.*after 0x7766554433221100.*out_before 0x1122334455667788.*out_after 0x7766554433221100/);
 const g=await p.evaluate(()=>{const rect=e=>e.getBoundingClientRect().toJSON(),q=s=>document.querySelector(s);return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:rect(q('#run')),rows:['last','destination','interpretation'].flatMap(k=>{const r=document.createRange();r.selectNodeContents(q('[data-live-step="'+k+'"]'));return [...r.getClientRects()].map(x=>x.toJSON())})};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+' '+JSON.stringify(g));
 console.log('ACTUAL',tag,registers,details,bytes,guard,identity,JSON.stringify(g));await p.screenshot({path:out+'/result-'+tag+'.png'});
}
async function finish(p){await id(p,'continue').click();await wait(p,'Finished');assert.equal(await id(p,'stats-detail').isHidden(),true);}
try{
 for(const [theme,w,h] of [['light',360,800],['dark',360,800],['light',1440,1000],['dark',1440,1000]]){
  const [p,c]=await context(w,h,theme);await initial(p,w+'-'+theme);
  const own=fresh(['-3','7','2','-5','4']);await run(p,own,['-5','7','5'],w+'-'+theme);
  assert.equal(await draft(p,'reference').isDisabled(),false);await finish(p);
  if(w===360&&theme==='light'){
   await draft(p,'reference').click();assert.equal(await id(p,'source').inputValue(),ref);assert.equal(await id(p,'stats-reference-explanation').isVisible(),true);
   await run(p,ref,['-5','7','5'],'reference',false);
   await finish(p);await draft(p,'explore').click();assert.equal(await id(p,'source').inputValue(),own);assert.equal(await id(p,'stats-reference-explanation').isHidden(),true);
   await run(p,fresh(['-9','-4','-12']),['-12','-4','-25'],'negative');
   if(!await id(p,'download').isVisible())await p.getByRole('button',{name:'Tools',exact:true}).click();
   const sDownload=p.waitForEvent('download');await id(p,'download').click();assert.equal(await readFile(await (await sDownload).path(),'utf8'),fresh(['-9','-4','-12']));
   const eDownload=p.waitForEvent('download');await id(p,'download-elf').click();const elf=await readFile(await (await eDownload).path());assert.equal(elf.subarray(0,4).toString('hex'),'7f454c46');assert.ok((await id(p,'stats-artifact').textContent()).includes(hash(elf)));await finish(p);
   await run(p,fresh([]),['0','0','0'],'zero');await finish(p);
   await run(p,fresh(['9223372036854775807','1']),['1','9223372036854775807','-9223372036854775808'],'max-wrap');await finish(p);
   await run(p,fresh(['-9223372036854775808','-1']),['-9223372036854775808','-1','9223372036854775807'],'min-wrap');
   await id(p,'stop').click();await wait(p,'Stopped');assert.equal(await id(p,'stats-detail').isHidden(),true);
  }
  await c.close();
 }
 const [p,c]=await context(360,800,'dark',false);await p.goto(base+'/');await id(p,'app-status-open').click();await id(p,'download-update').click();await p.waitForFunction(()=>document.querySelector('#version-status').textContent.includes('Downloaded and ready'),null,{timeout:120000});
 await c.setOffline(true);await p.goto(route);await initial(p,'offline');await run(p,fresh(['6']),['6','6','6'],'offline');await finish(p);await c.close();
 assert.deepEqual(err,[]);console.log('ARRAY_STATS_REFERENCE_PASS');
 {
 const [p,c]=await context(360,800,"dark");
 const own=fresh(["6"]),edited=own.replace("ld s0,0(t0)","li s0,99");
 await p.locator(".cm-content").fill(edited);
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(()=>document.querySelector("#stats-registers").textContent.includes("Actual s0: 99"));
 assert.match(await id(p,"stats-output").textContent(),/\+0 6.*\+8 6.*\+16 6/);
 console.log("LITERAL",await id(p,"stats-registers").textContent(),await id(p,"stats-output").textContent());
 await p.screenshot({path:out+"/literal-register.png"});
 await p.locator(".cm-content").fill(own);
 assert.equal(await id(p,"stats-detail").isHidden(),true);assert.equal(await id(p,"download-elf").isDisabled(),true);
 const renamed=own.replace(/\bout\b/g,"my_result");
 await p.locator(".cm-content").fill(renamed);
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(()=>document.querySelector("#stats-status").textContent.includes("missing symbols: out"));
 assert.match(await id(p,"stats-output").textContent(),/unavailable/);assert.equal(await id(p,"stats-bytes").textContent(),"");
 assert.match(await id(p,"stats-registers").textContent(),/Actual s0: 6/);
 console.log("MISSING",await id(p,"stats-status").textContent(),await id(p,"stats-output").textContent(),await id(p,"stats-registers").textContent());
 await p.screenshot({path:out+"/missing-symbol.png"});
 await finish(p);await c.close();assert.deepEqual(err,[]);console.log("ARRAY_STATS_LITERAL_MISSING_STALE_PASS");

 }
}finally{await browser.close()}
