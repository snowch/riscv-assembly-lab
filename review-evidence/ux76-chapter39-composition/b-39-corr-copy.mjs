import {chromium} from "/workspace/riscv-chapter-iii/node_modules/playwright/index.mjs";
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium"});
try {
 for(const [width,height] of [[360,800],[768,1024],[1440,1000]])for(const theme of ["light","dark"]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto("http://127.0.0.1:4307/lessons/independent-loop-decode/");
  await page.locator("#theme").selectOption(theme);
  const contract=page.locator('[aria-labelledby="explanation-heading"]');
  await contract.screenshot({path:"/workspace/riscv-chapter-iii/.artifacts/loop-correction-initial/contract-"+width+"-"+theme+".png"});
  await page.close();
 }
}finally{await browser.close();}
