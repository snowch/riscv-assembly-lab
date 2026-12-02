import {expect,test} from "@playwright/test";
const base=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const ids=["leaf-call","argument-return-convention","stack-frame","nested-call-repair","stack-arguments-recursion","c-assembly-interoperability","aggregate-layout-abi","stats-library"];
test("published eight ordered Chapter V routes and genuine complete source",async({page,request})=>{
 const release=await (await request.get(base+"release.json")).json();
 expect(release.commit).toBe("77915ffc8386e1ce5e24f1df84a3935e378e5079");expect(release.files).toHaveLength(376);
 const catalog=await (await request.get(base+"course/catalog.json")).json();
 expect(catalog.filter(x=>x.module==="chapter-5").map(x=>x.id)).toEqual(ids);
 expect(catalog.filter(x=>!x.legacy)).toHaveLength(48);expect(catalog.filter(x=>x.legacy)).toHaveLength(41);
 await page.goto(base+"lessons/"+ids[0]+"/");
 for(let i=0;i<ids.length;i++){
  await expect(page).toHaveURL(base+"lessons/"+ids[i]+"/");
  await expect(page.locator("#source")).not.toHaveValue("");
  await expect(page.locator(".source-code-editor")).toBeVisible();
  const nav=page.getByRole("navigation",{name:"Lesson navigation"});
  if(i>0)await expect(nav.getByRole("link",{name:/Previous lesson/})).toHaveAttribute("href","../"+ids[i-1]+"/");
  if(i<ids.length-1){const link=nav.getByRole("link",{name:/Next lesson/});await expect(link).toHaveAttribute("href","../"+ids[i+1]+"/");await link.click();}
 }
 console.log("V_PUBLISHED_JOURNEY",JSON.stringify(ids));
});
