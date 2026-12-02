import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const base=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const exact="4a3161f8298bdfd2c11708f66b206f404c7e2923";
const removed=["register-reuse","instruction-order","zero-register","hexadecimal","signed-readings","building-constants","word-arithmetic"];
const seq=["hello-world","meet-the-machine","source-to-machine","program-structure","add-inside-processor","focus-on-instructions","write-your-own-program","take-program-outside"];
const expected=JSON.parse(await readFile(new URL("../../expected-catalogue.json",import.meta.url),"utf8"));
async function menu(page,id){
 const panel=page.locator("#course-navigation"),toggle=page.locator("#course-toggle");
 await expect(toggle).toBeVisible();await expect(toggle).toBeEnabled();await expect(panel).toBeHidden();
 await toggle.press("Enter");
 await expect(panel).toBeVisible();
 await expect(panel.locator("[data-completion]")).toHaveCount(82);
 await expect(panel.locator('a[aria-current="page"]')).toHaveAttribute("href","../"+id+"/");
 const paths=await panel.locator("a").evaluateAll(links=>links.map(a=>a.href));
 for(const id of removed)expect(paths.filter(p=>p.includes("/lessons/"+id+"/"))).toEqual([]);
 await page.locator("#course-toggle").press("Escape");
}
test("published exact seven-route retirement, canonical menu and offline execution",async({page,request,context})=>{
 test.setTimeout(300000);
 const root=await request.get(base+"release.json",{headers:{"Cache-Control":"no-cache"}});
 expect(root.ok()).toBeTruthy();const manifest=await root.json();
 expect(manifest.commit).toBe(exact);
 const immutable=await (await request.get(base+"releases/"+manifest.id+"/release.json")).json();expect(immutable).toEqual(manifest);
 const catalogue=await (await request.get(base+"course/catalog.json")).json();expect(catalogue).toEqual(expected);
 expect(catalogue).toHaveLength(82);expect(catalogue.filter(x=>!x.legacy)).toHaveLength(48);
 const reference=await (await request.get(base+"course/reference-data.js")).text();
 expect(createHash("sha256").update(reference).digest("hex")).toBe("b65bce78c211efac1084d41a8c6ef31cfba8c89450b322e96c63cd13909b2557");
 const home=await (await request.get(base)).text();
 for(const id of removed){
  expect(manifest.files.filter(f=>f.path.startsWith("lessons/"+id+"/"))).toEqual([]);
  expect(home).not.toContain("lessons/"+id+"/");expect(reference).not.toContain("lessons/"+id+"/");expect(reference).not.toContain(JSON.stringify(id)+":");
  for(const prefix of ["","releases/"+manifest.id+"/"]){
   const response=await request.get(base+prefix+"lessons/"+id+"/",{maxRedirects:0});
   expect(response.status()).toBe(404);
  }
 }
 console.log("131_PUBLISHED",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length,removed,canonical:48,total:82}));
 await page.goto(base);await page.locator("#app-status-open").click();await page.locator("#download-update").click();
 await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:120000});
 await context.setOffline(true);
 try{
  await page.goto(base);expect(await page.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(manifest.id);
  expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  const offlineCatalogue=await page.evaluate(()=>fetch("./course/catalog.json").then(r=>r.json()));expect(offlineCatalogue).toEqual(expected);
  await page.getByRole("link",{name:/Start the course/}).click();
  for(const id of seq){
   await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
   await menu(page,id);
   await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
  }
  await expect(page).toHaveURL(/\/lessons\/read-bits\/$/);await menu(page,"read-bits");
  await expect(page.locator("#scratch-hex")).toHaveText("0x2A");
  await page.locator("#run").click();
  if(await page.locator("#runner-intro").isVisible())await page.locator("#runner-intro [data-continue]").click();
  await expect(page.locator('[data-number-register="t2"] [data-read="hex"]')).toHaveText("0x000000000000003a",{timeout:60000});
  await page.screenshot({path:".artifacts/131-offline-read-bits.png"});
  await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  console.log("131_OFFLINE",JSON.stringify({journey:[...seq,"read-bits"],actualT2:"0x000000000000003a",networkOffline:true,release:manifest.id}));
 }finally{await context.setOffline(false);}
});
