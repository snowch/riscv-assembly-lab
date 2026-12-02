import {expect,test} from "@playwright/test";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("8e2877d5c5b91df478caf90541fe6faf018663e1");
 expect(manifest.id).toBe("93c72dd1472b3f3d737fe86f66121232147b5eda9949ec899feba5deb134bd10");
 expect(manifest.files).toHaveLength(373);
 console.log("PUBLISHED_CHAPTER4_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const ids=["addresses-and-values", "load-store-eight-bytes", "memory-widths-and-endian", "alignment-and-target-behavior", "array-indexing", "pointer-reversal", "bounded-strings", "record-layout", "array-string-library"];
test("published ordered Chapter IV route journey",async({page,request})=>{
 const response=await request.get(publicURL("course/catalog.json"));expect(response.ok()).toBeTruthy();
 const catalogue=await response.json();expect(catalogue.filter(r=>r.module==="chapter-4").map(r=>r.id)).toEqual(ids);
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
 console.log("PUBLISHED_CHAPTER4_JOURNEY",JSON.stringify(ids));
});
