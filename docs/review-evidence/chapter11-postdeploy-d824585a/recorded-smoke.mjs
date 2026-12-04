import {chromium,expect} from "@playwright/test";
import {execFileSync} from "node:child_process";
const root=new URL(".",import.meta.url).pathname,base="https://snowch.github.io/riscv-assembly-lab/";
const commit=process.env.EXPECTED_COMMIT;
if(!/^[0-9a-f]{40}$/.test(commit??""))throw Error("Set exact merged main");
const manifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"release.json"],{encoding:"utf8"}));
expect(manifest.commit).toBe(commit);expect(manifest.id).toBe("0bf67a67103ceb6fda523f27ed20aa46a5c57ef0279f84b06133ba2adc8f9079");
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium",args:["--disable-dev-shm-usage"]});
const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(20000);
const errors=[];page.on("pageerror",e=>errors.push(e.message));
try{
 for(const [route,title] of [["elf-load-stack","Recorded historical mapped flags versus declared ELF flags"],["ecall-write","Recorded normal user write transition"],["timer-context-switch","Recorded positive CPU-bound example"]]){
  await page.goto(base+"lessons/"+route+"/");
  const block=page.locator(".xi-recorded");await block.locator(":scope > summary").press("Enter");
  await expect(block.getByText(title,{exact:true})).toBeVisible();
  await block.getByText("Exact recorded provenance",{exact:true}).press("Enter");
  const provenance={};
  for(const text of ["Exact recorded log","Original evidence tree","Original acceptance review"]){
   const link=block.getByText(text,{exact:true});await expect(link).toBeVisible();provenance[text]=await link.getAttribute("href");
  }
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  console.log("RECORDED_ONLY",JSON.stringify({route,title,provenance,currentResultHidden:true}));
  await block.scrollIntoViewIfNeeded();await page.screenshot({path:root+"published-recorded-"+route+".png"});
 }
 expect(errors).toEqual([]);console.log("PUBLIC_XI_RECORDED_PASS");
}finally{await browser.close()}
