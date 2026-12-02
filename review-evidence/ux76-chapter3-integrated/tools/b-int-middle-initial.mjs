import { chromium } from "/workspace/riscv-chapter-iii/node_modules/playwright/index.mjs";
import {mkdir} from "node:fs/promises";
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium"});
const output="/workspace/riscv-chapter-iii/.artifacts/middle-units-initial";
await mkdir(output,{recursive:true});
try {
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  for(const route of ["pseudo-instructions-and-linking","fetch-to-next-pc","single-cycle-datapath"]){
   await page.goto("http://127.0.0.1:4307/lessons/"+route+"/");
   await page.locator("#theme").selectOption(theme);
   await page.locator(".cm-line").first().waitFor();
   await page.evaluate(()=>scrollTo(0,0));
   const metric=await page.evaluate(()=>{
    const heading=document.querySelector(".editor-panel .panel-heading").getBoundingClientRect();
    const editor=document.querySelector("#source-editor").getBoundingClientRect();
    const action=document.querySelector(".build-toolbar").getBoundingClientRect();
    const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const r=n.getBoundingClientRect();return n.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=editor.bottom}).length;
    return {header:heading.height,editor:editor.height,editorTop:editor.top,actionGap:action.top-editor.bottom,overflow:document.documentElement.scrollWidth-innerWidth,lines,scrollY,theme:document.documentElement.dataset.theme};
   });
   console.log(JSON.stringify({route,width,height,theme,metric}));
   await page.screenshot({path:output+"/"+route+"-"+width+"-"+theme+".png"});
  }
  await context.close();
 }
} finally {await browser.close();}
