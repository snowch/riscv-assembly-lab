// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile,readdir} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {setTheme} from "./theme-control.js";
const basePath="/pico2/trip-archive.html";
const images=page=>page.locator(".pico-figure img");
const names=await readdir(new URL("../../site/pico2/diagrams/",import.meta.url));
function assertUf2(bytes){
  expect(bytes.readUInt32LE(512+28)).toBe(0xe48bff5a);
}
async function servedRelease(callback){
 const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".svg":"image/svg+xml",".wasm":"application/wasm"};
 const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,"http://local").pathname;const file=name.endsWith("/")?name+"index.html":name;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{await callback("http://127.0.0.1:"+server.address().port);}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
}
async function geometry(page){
  return page.evaluate(()=>{
    const bounds=e=>e.getBoundingClientRect(),fit=e=>bounds(e).left>=0&&bounds(e).right<=innerWidth&&e.scrollWidth<=e.clientWidth+1;
    const items=[...document.querySelectorAll(".pico-figure img")],cards=[...document.querySelectorAll(".pico-flow li")];
    const flowFit=cards.every((card,index)=>{
      const r=bounds(card);
      if(r.left<0||r.right>innerWidth)return false;
      if([...card.children].filter(child=>!child.classList.contains("pico-flow-arrow")).some(child=>!fit(child)||bounds(child).left<r.left||bounds(child).right>r.right))return false;
      const arrow=card.querySelector(".pico-flow-arrow");
      if(!arrow)return index===cards.length-1;
      const a=bounds(arrow),next=bounds(cards[index+1]);
      return Math.abs(r.top-next.top)<2 ? a.left>=r.right-2&&a.right<=next.left+2 : a.top>=r.bottom-2&&a.bottom<=next.top+2;
    });
    return {overflow:document.documentElement.scrollWidth>innerWidth,images:items.length,loaded:items.every(e=>e.complete&&e.naturalWidth>0&&e.alt.length>10),fit:items.every(fit),flowFit,schemes:[...new Set(items.map(e=>getComputedStyle(e).colorScheme))]};
  });
}
test("illustrated Pico guide is responsive, readable and accessible in both themes",async({page},info)=>{
  test.setTimeout(120000);
  await servedRelease(async base=>{
    await page.goto(base+basePath);
    await expect(page.getByRole("heading",{name:"What you need and how to connect"})).toBeVisible();
    await expect(images(page)).toHaveCount(11);
    await expect(page.getByRole("img",{name:/Pico 2 top view/})).toBeVisible();
    await expect(page.getByRole("heading",{name:"Test it from a phone"})).toBeVisible();
    await expect(page.locator(".pico-steps > li")).toHaveCount(3);
    await expect(page.locator(".pico-flow > li")).toHaveCount(6);
    for(const width of info.project.name==="desktop"?[360,768,1024,1440]:[390]){
      await page.setViewportSize({width,height:1000});
      for(const theme of ["light","dark"]){
        await setTheme(page,theme);
        await expect.poll(()=>geometry(page)).toEqual({overflow:false,images:11,loaded:true,fit:true,flowFit:true,schemes:[theme]});
        if(info.project.name==="desktop"){
          for(const id of ["setup","flash","phone","experiment"])
            await page.locator("#"+id).screenshot({path:`.artifacts/pico72-${id}-${width}-${theme}.png`});
        }
        console.log("Pico guide",width,theme,JSON.stringify(await geometry(page)));
      }
    }
    const link=page.getByRole("link",{name:"Mobile connection choices"});await link.focus();await link.press("Enter");await expect(page).toHaveURL(/#phone$/);
  });
});
test("all 15 local SVGs keep labels in bounds, nonoverlapping and readable against their surfaces",async({page},info)=>{
  test.skip(info.project.name!=="desktop","One vector file geometry check covers both projects.");
  test.setTimeout(90000);
  await servedRelease(async base=>{
    for(const theme of ["light","dark"]){
      await page.emulateMedia({colorScheme:theme});
      for(const name of names){
        await page.goto(base+"/pico2/diagrams/"+name);
        const result=await page.evaluate(()=>{
          const svg=document.documentElement,v=svg.viewBox.baseVal,labels=[...svg.querySelectorAll(":scope > text")],fail=[];
          const items=labels.map(e=>({text:e.textContent,box:e.getBBox(),fill:getComputedStyle(e).fill}));
          for(const a of items){const r=a.box;if(r.x<0||r.y<0||r.x+r.width>v.width||r.y+r.height>v.height)fail.push(["clip",a.text]);}
          for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
            const a=items[i],b=items[j],p=a.box,q=b.box;
            if(Math.min(p.x+p.width,q.x+q.width)>Math.max(p.x,q.x)+1&&Math.min(p.y+p.height,q.y+q.height)>Math.max(p.y,q.y)+1)fail.push(["overlap",a.text,b.text]);
          }
          const rgb=value=>value.match(/[\d.]+/g)?.map(Number).slice(0,3),lum=rgb=>rgb.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
          const backgrounds=["paper","panel","screen"].map(c=>lum(rgb(getComputedStyle(svg.querySelector("."+c)??svg.querySelector(".paper")).fill)));
          let min=Infinity;for(const item of items){const f=lum(rgb(item.fill));for(const b of backgrounds)min=Math.min(min,(Math.max(f,b)+.05)/(Math.min(f,b)+.05));}
          return {fail,count:items.length,min};
        });
        expect(result.fail,name).toEqual([]);expect(result.min,name).toBeGreaterThanOrEqual(4.5);console.log(name,theme,result.count,"labels, min text contrast",result.min);
      }
    }
  });
});
test("saved release includes every illustration and keeps UF2 download and edited build available offline",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One portable release covers the same assets.");
  test.setTimeout(180000);
  await servedRelease(async base=>{
    try{
      await page.goto(base+"/");await page.locator("#app-status-open").click();await page.locator("#download-update").click();
      await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:120000});
      await context.setOffline(true);await page.goto(base+basePath);
      await expect.poll(()=>geometry(page)).toMatchObject({overflow:false,images:11,loaded:true,fit:true,flowFit:true});
      const manifest=JSON.parse(await readFile(".build/site/release.json","utf8"));for(const name of names){
        const item=manifest.files.find(f=>f.path==="pico2/diagrams/"+name);expect(item).toBeTruthy();
        const result=await page.evaluate(async({name,id})=>{const url="../releases/"+id+"/pico2/diagrams/"+name;const response=await fetch(url);const b=await response.arrayBuffer();const sha=[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))].map(x=>x.toString(16).padStart(2,"0")).join("");return{ok:response.ok,length:b.byteLength,sha};},{name,id:manifest.id});
        expect(result).toEqual({ok:true,length:item.bytes,sha:item.sha256});
      }
      const download=page.waitForEvent("download");await page.getByRole("link",{name:"Download trip_computer.uf2"}).click();const original=await readFile(await(await download).path());expect(original).toEqual(await readFile("site/pico2/trip_computer.uf2"));assertUf2(original);
      const source=page.getByLabel("Trip computer assembly"),starter=await source.inputValue();await source.fill(starter.replace(".word 12, 7, 23",".word 19, 80, 1, 4"));await page.getByRole("button",{name:"Build UF2"}).click();
      const output=page.getByRole("link",{name:"Download your UF2"});await expect(output).toBeVisible({timeout:45000});const pending=page.waitForEvent("download");await output.click();const bytes=await readFile(await(await pending).path());assertUf2(bytes);
      const readings=Buffer.alloc(16);[19,80,1,4].forEach((value,i)=>readings.writeUInt32LE(value,i*4));const flash=Buffer.concat(Array.from({length:bytes.length/512-1},(_,i)=>bytes.subarray((i+1)*512+32,(i+1)*512+288)));expect(flash.includes(readings)).toBe(true);
      await page.locator("#setup").screenshot({path:".artifacts/pico72-offline-setup.png"});await page.locator("#experiment").screenshot({path:".artifacts/pico72-offline-build.png"});
    }finally{await context.setOffline(false);}
  });
});
