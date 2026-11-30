import {chromium} from '/workspace/riscv-ux76/node_modules/playwright/index.mjs';
import {expect} from '/workspace/riscv-ux76/node_modules/@playwright/test/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ['light','dark']){
  const p=await b.newPage({viewport:{width,height}});
  await p.addInitScript(()=>localStorage.setItem('riscv-assembly-lab:runner-intro:1','1'));
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
  await p.goto('http://127.0.0.1:4261/lessons/read-add-bits/');
  await p.locator('#theme').selectOption(theme);
  await expect(p.locator('#debug')).toBeEnabled({timeout:20000});
  const source=await p.locator('#source').inputValue();
  const edited=source.replace('x0, 7','x0, 0x7');
  await p.locator('.source-code-editor .cm-content').fill(edited);
  await expect(p.locator('#source')).toHaveValue(edited);
  await p.locator('#debug').evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}));
  await p.locator('#debug').click();
  await expect(p.locator('#encoding-word')).toHaveText('0x006283b3',{timeout:45000});
  await expect(p.locator('[data-encoding-register="t2"] [data-signed]')).toHaveText('99');
  const before=await p.evaluate(()=>scrollY);
  await p.locator('#step').click();
  await expect(p.locator('[data-encoding-register="t2"] [data-signed]')).toHaveText('12',{timeout:45000});
  await expect.poll(()=>p.evaluate(()=>{
    const a=document.querySelector('#step').getBoundingClientRect(),r=document.querySelector('#chapter-live-step [data-live-step=destination]').getBoundingClientRect();
    return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&r.height>0;
  })).toBe(true);
  const metric=await p.evaluate(()=>{
    const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,visible:b.top>=0&&b.bottom<=innerHeight&&b.height>0}};
    return {scrollY,step:r('#step'),live:r('#chapter-live-step [data-live-step=destination]'),detail:r('#encoding-last-destination'),source:r('#source-editor'),word:document.querySelector('#encoding-word').textContent,destination:document.querySelector('#encoding-last-destination').textContent,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  console.log('DIRECT_31',width,height,theme,JSON.stringify({...metric,stepScroll:metric.scrollY-before}));
  await p.screenshot({path:`/tmp/riscv76-31-review2-${width}-${theme}-direct.png`});
  await p.close();
}
await b.close();
