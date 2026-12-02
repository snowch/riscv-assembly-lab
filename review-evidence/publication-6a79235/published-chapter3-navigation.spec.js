import {expect,test} from "@playwright/test";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const ids=JSON.parse('["read-add-bits", "read-immediate-offsets", "read-pc-relative-offsets", "read-upper-immediates", "pseudo-instructions-and-linking", "fetch-to-next-pc", "single-cycle-datapath", "multi-cycle-execution", "independent-loop-decode"]');
test("published ordered Chapter III route journey",async({page,request})=>{
 const response=await request.get(publicURL("course/catalog.json"));expect(response.ok()).toBeTruthy();
 const catalogue=await response.json();expect(catalogue.filter(r=>r.module==="chapter-3").map(r=>r.id)).toEqual(ids);
 await page.goto(publicURL("lessons/"+ids[0]+"/"));
 for(let i=0;i<ids.length;i++){
  await expect(page).toHaveURL(publicURL("lessons/"+ids[i]+"/"));
  await expect(page.locator("#source")).not.toHaveValue("");
  await expect(page.locator("#source-editor")).toBeVisible();
  const nav=page.getByRole("navigation",{name:"Lesson navigation"});
  if(i>0)await expect(nav.getByRole("link",{name:/Previous lesson/})).toHaveAttribute("href","../"+ids[i-1]+"/");
  if(i<ids.length-1){
   await expect(nav.getByRole("link",{name:/Next lesson/})).toHaveAttribute("href","../"+ids[i+1]+"/");
   await nav.getByRole("link",{name:/Next lesson/}).click();
  }
 }
 console.log("PUBLISHED_CHAPTER3_JOURNEY",JSON.stringify(ids));
});
