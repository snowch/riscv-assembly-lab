import { chromium } from "playwright";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true});
const base=process.env.CALLSTACK_BASE_URL||"http://127.0.0.1:4331";
try {
 for(const id of ["leaf-call","argument-return-convention","stack-frame","nested-call-repair"])for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.addInitScript(theme=>localStorage.setItem("riscv-assembly-lab:theme",theme),theme);
  await page.goto(base+"/lessons/"+id+"/");await page.locator(".cm-content").waitFor();await page.evaluate(()=>scrollTo(0,0));
  const data=await page.evaluate(()=>{
   const r=id=>document.querySelector(id).getBoundingClientRect(),header=r(".editor-panel .panel-heading"),source=r("#source-editor"),action=r(".build-toolbar"),h1=r("h1");
   const lines=[...document.querySelectorAll(".cm-line")].filter(x=>{const b=x.getBoundingClientRect();return x.textContent.trim()&&b.top>=0&&b.bottom<=innerHeight&&b.bottom<=source.bottom}).length;
   return {headerHeight:header.height,editorHeight:source.height,editorTop:source.top,lines,sourceActionGap:action.top-source.bottom,h1Top:h1.top,h1Bottom:h1.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primary:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,foldPlaceholders:document.querySelectorAll(".source-fold-placeholder").length,scrollY};
  });
  console.log(JSON.stringify({id,width,height,theme,...data}));
  if(data.headerHeight>56||data.editorHeight>361||data.lines<(width===360?1:3)||Math.abs(data.sourceActionGap)>16||data.overflow!==0||data.primary!==1||data.foldPlaceholders!==0||data.scrollY!==0||data.h1Top<0||data.h1Bottom>height)throw Error("Initial geometry failure "+id);
  if(width===360)await page.screenshot({path:".artifacts/callstack-initial-"+id+"-"+theme+".png"});
  await page.close();
 }
} finally {await browser.close();}
