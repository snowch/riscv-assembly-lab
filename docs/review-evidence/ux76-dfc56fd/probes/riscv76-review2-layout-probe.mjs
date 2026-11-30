import {chromium} from '/workspace/riscv-ux76/node_modules/playwright/index.mjs';
import {expect} from '/workspace/riscv-ux76/node_modules/@playwright/test/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
for(const route of ['hello-world','read-bits','add-inside-processor','one-pattern-two-readings'])for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]){
  const page=await b.newPage({viewport:{width,height}});
  await page.goto(`http://127.0.0.1:4260/lessons/${route}/`);await expect(page.locator('.cm-content')).toBeVisible();
  const m=await page.evaluate(()=>{
    const header=document.querySelector('.editor-panel .panel-heading'),heading=header.querySelector('h2'),style=getComputedStyle(heading),scroller=document.querySelector('.cm-scroller'),sr=scroller.getBoundingClientRect();
    const lines=[...scroller.querySelectorAll('.cm-line')].filter(l=>{const r=l.getBoundingClientRect();return r.top>=sr.top-1&&r.bottom<=sr.bottom+1;});
    return {header:header.getBoundingClientRect().height,fontSize:style.fontSize,lineHeight:style.lineHeight,sourceLines:document.querySelector('#source').value.split('\n').length,fullyVisibleSourceLines:lines.length,actionRows:document.querySelectorAll('.build-toolbar').length};
  }); console.log('LAYOUT',route,width,height,JSON.stringify(m));
  if(route==='read-bits'&&width===360){await page.locator('#chapter-draft-controls [data-chapter-draft="exercise"]').click();console.log('EXERCISE_ADJACENCY',await page.evaluate(()=>({caseToEditor:document.querySelector('#source-editor').getBoundingClientRect().top-document.querySelector('#chapter-active-cases').getBoundingClientRect().bottom,manualInDebugger:!!document.querySelector('#inspect-debugger #chapter-breakpoint'),manualVisible:!!document.querySelector('#chapter-breakpoint').getClientRects().length})));}
  await page.close();
}
await b.close();
