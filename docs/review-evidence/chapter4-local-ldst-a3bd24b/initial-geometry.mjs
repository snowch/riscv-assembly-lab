import { chromium } from "playwright";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true});
const base=process.env.LDST_BASE_URL||"http://127.0.0.1:4325";
try {
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.addInitScript(theme=>localStorage.setItem("riscv-assembly-lab:theme",theme),theme);
  await page.goto(base+"/lessons/load-store-eight-bytes/");
  await page.locator(".cm-content").waitFor();
  await page.evaluate(()=>scrollTo(0,0));
  const data=await page.evaluate(()=>{
   const rect=id=>document.querySelector(id).getBoundingClientRect();
   const header=rect(".editor-panel .panel-heading"),source=rect("#source-editor"),action=rect(".build-toolbar"),h1=rect("h1");
   const lines=[...document.querySelectorAll(".cm-line")].filter(x=>{const r=x.getBoundingClientRect();return x.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=source.bottom}).length;
   return {headerHeight:header.height,editorHeight:source.height,editorTop:source.top,lines,sourceActionGap:action.top-source.bottom,h1Top:h1.top,h1Bottom:h1.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primary:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,foldPlaceholders:document.querySelectorAll(".source-fold-placeholder").length,scrollY};
  });
  console.log(JSON.stringify({width,height,theme,...data}));
  if(data.headerHeight>56||data.editorHeight>361||data.lines<(width===360?1:3)||Math.abs(data.sourceActionGap)>16||data.overflow!==0||data.primary!==1||data.foldPlaceholders!==0||data.scrollY!==0||data.h1Top<0||data.h1Bottom>height)throw Error("Initial geometry failure");
  await page.close();
 }
} finally {await browser.close();}
