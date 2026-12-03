import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {readSourceZip} from "../../site/course/zip.js";
const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const exactMain="dd52c59a933368532e3a2997340e33b4bb4d8770";
const releaseID=process.env.CHAPTER_SMOKE_RELEASE;
const expected=JSON.parse(await readFile("expected-catalogue.json","utf8"));
const file=(folder,name)=>readFile(new URL("../../content/chapter-5/"+folder+"/"+name,import.meta.url),"utf8");
const A=Object.fromEntries(await Promise.all(["start.s","calculate.c","add.s"].map(async n=>[n,await file("interop-c-calls-asm",n)])));
const B=Object.fromEntries(await Promise.all(["start.s","add.c"].map(async n=>[n,await file("interop-asm-calls-c",n)])));
const source=p=>p.locator("#source"),dest=p=>p.locator("[data-live-step=destination]"),badge=p=>p.locator("#state-badge"),picker=p=>p.locator("#project-file-picker");
async function choose(p,name,value){await picker(p).selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);await expect(source(p)).toHaveValue(value);}
async function run(p,value){
 await p.locator("#run").scrollIntoViewIfNeeded();await p.locator("#run").press("Enter");await expect(badge(p)).toHaveText("Paused",{timeout:60000});await expect(dest(p)).toContainText("Actual s1 = "+value);await expect(dest(p)).toContainText("sp matches actual entry");await expect(dest(p)).toBeInViewport({ratio:1});
 const geometry=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),e=r("#source-editor"),a=r(".build-toolbar"),d=r("[data-live-step=destination]");return{width:innerWidth,height:innerHeight,gap:a.top-e.bottom,overflow:document.documentElement.scrollWidth-innerWidth,resultTop:d.top,resultBottom:d.bottom};});
 expect(geometry.gap).toBe(0);expect(geometry.overflow).toBe(0);expect(geometry.resultTop).toBeGreaterThanOrEqual(0);expect(geometry.resultBottom).toBeLessThanOrEqual(geometry.height);
 return {geometry,result:await dest(p).textContent()};
}
async function finish(p){await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:60000});}
test("published canonical V actual both named project directions, edited source/archive reimport",async({page:p,request},info)=>{
 test.setTimeout(180000);
 if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 const manifest=await(await request.get(publicBase+"release.json",{headers:{"Cache-Control":"no-cache"}})).json();
 expect(manifest.commit).toBe(exactMain);expect(manifest.id).toBe(releaseID);expect(await(await request.get(publicBase+"course/catalog.json")).json()).toEqual(expected);
 await p.goto(publicBase+"lessons/c-assembly-interoperability/");expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(releaseID);
 await expect(picker(p).locator("option")).toHaveText(Object.keys(A));
 for(const [name,value] of Object.entries(A))await choose(p,name,value);
 const a=await run(p,24);await finish(p);
 await p.locator('#chapter-project-b [data-chapter-draft="project-b"]').click();await expect(picker(p).locator("option")).toHaveText(Object.keys(B));
 for(const [name,value] of Object.entries(B))await choose(p,name,value);
 const b=await run(p,24);await finish(p);
 await choose(p,"start.s",B["start.s"]);const edited=B["start.s"].replace("li a0,7","li a0,3").replace("li a1,5","li a1,8");await fillSource(p,edited);
 await choose(p,"add.c",B["add.c"]);const changed=B["add.c"]+"\n/* visible publication replay edit */\n";await fillSource(p,changed);
 const editedResult=await run(p,22);await p.screenshot({path:".artifacts/v-project-"+info.project.name+".png"});await finish(p);
 const pending=p.waitForEvent("download");await p.locator("#download").click();const archive=await(await pending).path();
 expect({...await readSourceZip(new Blob([await readFile(archive)]))}).toEqual({"start.s":edited,"add.c":changed});
 await choose(p,"start.s",edited);await fillSource(p,B["start.s"]);await p.locator("#project-import-input").setInputFiles(archive);
 await expect(p.locator("#project-import-status")).toContainText("All project files imported");
 await choose(p,"start.s",edited);await choose(p,"add.c",changed);
 const replay=await run(p,22);await finish(p);
 console.log("V_PUBLISHED_NORMAL",JSON.stringify({project:info.project.name,release:releaseID,a,b,edited:editedResult,replay,archive:["start.s","add.c"]}));
});
