// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { setTheme } from "./theme-control.js";
import { fillSource } from "./editor-helpers.js";
import { alternative } from "../fixtures/digit-counter-cases.js";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";

const routes = [
  "hello-world", "meet-the-machine", "source-to-machine", "program-structure",
  "add-inside-processor", "focus-on-instructions", "write-your-own-program",
  "take-program-outside", "add-subtract",
];

// Inspect the actual rendered CSS, including translucent backgrounds and
// foregrounds. Adjacent cards use flat theme surfaces, not background images.
async function installContrastProbe(page) {
  await page.evaluate(() => {
    function rgba(value) {
      const numbers=value.match(/[\d.]+/g)?.map(Number);
      if (!numbers || ![3,4].includes(numbers.length) || !value.startsWith("rgb"))
        throw new Error("Unexpected computed color: "+value);
      return [...numbers.slice(0,3),numbers[3]??1];
    }
    function over(top,bottom) {
      const a=top[3]+bottom[3]*(1-top[3]);
      if (!a) return [0,0,0,0];
      return [...top.slice(0,3).map((v,i)=>(v*top[3]+bottom[i]*bottom[3]*(1-top[3]))/a),a];
    }
    // CSS brightness() multiplies each sRGB channel of the painted group.
    // Only the actual flat opaque button's own pure brightness filter can
    // be evaluated this way. Unknown filters, ancestor filters, translucent
    // filtered backgrounds, opacity and images remain hard measurement errors.
    function ownButtonBrightness(element) {
      const style=getComputedStyle(element);
      if(style.filter==="none")return null;
      const match=/^brightness\((\d+(?:\.\d+)?)\)$/.exec(style.filter);
      if(element.tagName==="BUTTON" && match && Number(match[1])>0 &&
          Number(match[1])<=1 && rgba(style.backgroundColor)[3]===1)
        return Number(match[1]);
      return null;
    }
    function background(element, ownBrightness=null) {
      const ancestors=[];
      for(let e=element;e;e=e.parentElement)ancestors.unshift(e);
      return ancestors.reduce((base,e)=>{
        const style=getComputedStyle(e);
        if(style.backgroundImage!=="none" || Number(style.opacity)!==1 ||
           (style.filter!=="none" && !(e===element && ownBrightness!==null)))
          throw new Error("Cannot treat navigation ancestor as a flat opaque/composited surface: "+JSON.stringify({tag:e.tagName,id:e.id,label:e.textContent.trim().slice(0,100),backgroundImage:style.backgroundImage,opacity:style.opacity,filter:style.filter,hover:e.matches(":hover")}));
        return over(rgba(style.backgroundColor),base);
      },[255,255,255,1]);
    }
    const luminance=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);
    const ratio=(a,b)=>{
      const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);
      return (values[0]+0.05)/(values[1]+0.05);
    };
    function textContrast(element) {
      const brightness=ownButtonBrightness(element);
      const unfilteredBg=background(element,brightness);
      const unfilteredText=over(rgba(getComputedStyle(element).color),unfilteredBg);
      const paint=c=>c.map((channel,i)=>i===3?channel:Math.max(0,Math.min(255,channel*(brightness??1))));
      const bg=paint(unfilteredBg),color=paint(unfilteredText);
      return {ratio:ratio(color,bg),color,bg,brightness};
    }
    function sample(trigger) {
      const result={trigger,theme:document.documentElement.dataset.theme,systemDark:matchMedia("(prefers-color-scheme: dark)").matches,
        cards:[...document.querySelectorAll(".lesson-navigation a")].map(card=>{
          const style=getComputedStyle(card);
          const outline=rgba(style.outlineColor), cardBg=background(card);
          const outside=background(card.parentElement);
          return {title:card.textContent,link:textContrast(card),caption:textContrast(card.querySelector("span")),
            focusVisible:card.matches(":focus-visible"),outline:{style:style.outlineStyle,width:parseFloat(style.outlineWidth),
              againstCard:ratio(over(outline,cardBg),cardBg),againstOutside:ratio(over(outline,outside),outside)}};
        }),
        controls:[...document.querySelectorAll(".machine-lesson:has(#chapter-draft-controls) :is(#run,#debug,#step,#continue,#stop,#focus-source,#chapter-draft-controls button,.scratch-bits button,.scratch-actions button)")]
          .filter(button=>button.getClientRects().length&&!button.disabled&&button.getAttribute("aria-disabled")!=="true")
          .map(button=>({id:button.id,label:button.textContent.trim(),reading:textContrast(button)}))};
      window.navigationContrastMeasurements.push(result);
      return result;
    }
    window.navigationContrastSample=sample;
    window.navigationContrastMeasurements=[];
    window.navigationContrastChanges=[];
    // Sample synchronously after the real theme control has updated its
    // tokens, not after a delay which would hide a background transition.
    document.addEventListener("change",event=>{
      if(event.target.id==="theme")window.navigationContrastChanges.push(sample("theme-change"));
    });
    new MutationObserver(()=>window.navigationContrastChanges.push(sample("attribute-change")))
      .observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{
      window.navigationContrastChanges.push(sample("system-change"));
    });
  });
}
function assertContrast(sample, description) {
  expect(sample.cards,description).toHaveLength(2);
  for(const card of sample.cards){
    expect(card.link.ratio,`${description}: ${card.title} title ${JSON.stringify(card.link)}`).toBeGreaterThanOrEqual(4.5);
    expect(card.caption.ratio,`${description}: ${card.title} caption ${JSON.stringify(card.caption)}`).toBeGreaterThanOrEqual(4.5);
  }
}
async function readSample(page,description) {
  const sample=await page.evaluate(label=>window.navigationContrastSample(label),description);
  assertContrast(sample,description);
  return sample;
}
async function assertInteractionStates(page,description) {
  const links=page.locator(".lesson-navigation a");
  await page.locator(".lesson-navigation").scrollIntoViewIfNeeded();
  await page.mouse.move(0,0);
  await readSample(page,description+" normal");
  for(const link of await links.all()){
    await link.hover();
    await readSample(page,description+" hover");
  }
  // Actual sequential keyboard movement, including the reverse direction.
  await links.first().focus();
  await page.keyboard.press("Tab");
  await expect(links.last()).toBeFocused();
  for(const [index,key] of [[1,"Shift+Tab"],[0,"Tab"]]){
    const sample=await readSample(page,description+" keyboard focus");
    const focus=sample.cards[index];
    expect(focus.focusVisible).toBe(true);
    expect(focus.outline.style).not.toBe("none");
    expect(focus.outline.width).toBeGreaterThanOrEqual(2);
    expect(focus.outline.againstOutside).toBeGreaterThanOrEqual(3);
    expect(focus.outline.againstCard).toBeGreaterThanOrEqual(3);
    await page.keyboard.press(key);
  }
  await expect(links.last()).toBeFocused();
}

for(const route of routes){
  test(`adjacent lesson title and caption contrast stay readable through theme changes: ${route==="add-subtract"?"addition":route}`,async({page},info)=>{
    test.setTimeout(120000);
    await page.emulateMedia({colorScheme:"light",reducedMotion:"no-preference"});
    await page.goto(`/lessons/${route}/`);
    await expect(page.locator(".lesson-navigation a")).toHaveCount(2);
    await setTheme(page,"light");
    await installContrastProbe(page);
    await assertInteractionStates(page,route+" explicit light");
    await setTheme(page,"dark");
    await assertInteractionStates(page,route+" explicit dark");
    // Enter system mode while OS preference is light, then flip both ways
    // without reloading, preserving normal motion preferences.
    await setTheme(page,"system");
    await assertInteractionStates(page,route+" system light");
    await page.emulateMedia({colorScheme:"dark"});
    await assertInteractionStates(page,route+" system dark");
    await page.emulateMedia({colorScheme:"light"});
    await assertInteractionStates(page,route+" system light again");
    const changes=await page.evaluate(()=>window.navigationContrastChanges);
    expect(changes.filter(c=>c.trigger==="theme-change").length).toBeGreaterThanOrEqual(2);
    expect(changes.filter(c=>c.trigger==="system-change").length).toBeGreaterThanOrEqual(2);
    for(const sample of changes)assertContrast(sample,`${route} immediate ${sample.trigger} ${sample.theme}/${sample.systemDark}`);
    // Keep all responsive preview examples on one project. The phone project
    // independently verifies the ordinary touch-sized viewport and keyboard.
    if(info.project.name==="desktop")for(const width of [360,768,1024,1440]){
      await page.setViewportSize({width,height:1000});
      for(const theme of ["light","dark"]){
        await setTheme(page,theme);
        await page.locator(".lesson-navigation").scrollIntoViewIfNeeded();
        await readSample(page,`${route} preview ${width} ${theme}`);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.screenshot({path:`.artifacts/nav-contrast-${route}-${width}-${theme}.png`});
      }
    }
    const measurements=await page.evaluate(()=>window.navigationContrastMeasurements);
    await mkdir(".artifacts",{recursive:true});
    await writeFile(`.artifacts/nav-contrast-${route}-${info.project.name}.json`,JSON.stringify(measurements,null,2));
  });
}

test("Chapter II source and debugger controls keep contrast during actual theme changes",async({page})=>{
  test.setTimeout(120000);
  await page.emulateMedia({colorScheme:"light",reducedMotion:"no-preference"});
  for(const route of ["read-bits","decimal-digit-counter"]){
    await page.goto(`/lessons/${route}/`);
    await setTheme(page,"light");
    if(route==="decimal-digit-counter"){
      await fillSource(page,alternative);
      // The composed result activity has one primary action, not the
      // old hidden advanced Debug button. Pause at the real linked result.
      await page.getByRole("button",{name:"Run to result",exact:true}).click();
      await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
      await expect(page.locator("#chapter-live-step")).toContainText("t2 = 3");
    }
    await installContrastProbe(page);
    for(const theme of ["dark","light","dark"]){
      await setTheme(page,theme);
      // Theme-change listener above still samples the actual immediate state.
      // Move off the control for a separate, explicit non-hover sample.
      await page.mouse.move(0,0);
      const sample=await page.evaluate(()=>window.navigationContrastSample("control-theme"));
      expect(sample.controls.length).toBeGreaterThan(0);
      for(const control of sample.controls)
        expect(control.reading.ratio,`${route} ${theme}: ${control.label}`).toBeGreaterThanOrEqual(4.5);
      // Hover is a genuine primary-action state, not a reason to omit its
      // painted foreground/background from the contrast assertion.
      const primary=page.locator(".build-toolbar button.primary:visible");
      await expect(primary).toHaveCount(1);
      await primary.hover();
      const hovered=await page.evaluate(()=>window.navigationContrastSample("control-hover"));
      const id=await primary.getAttribute("id");
      const normal=sample.controls.find(control=>control.id===id);
      expect(normal).toBeTruthy();
      expect(normal.reading.brightness).toBeNull();
      const painted=hovered.controls.find(control=>control.id===id);
      expect(painted,`${route} ${theme}: hovered ${id}`).toBeTruthy();
      expect(painted.reading.brightness).toBe(0.94);
      expect(painted.reading.ratio,`${route} ${theme} hovered: ${painted.label}`).toBeGreaterThanOrEqual(4.5);
      console.log("CONTROL_CONTRAST",JSON.stringify({route,theme,id,normal:normal.reading,hovered:painted.reading}));
    }
    const changes=await page.evaluate(()=>window.navigationContrastChanges);
    expect(changes.filter(change=>change.trigger==="theme-change").length).toBeGreaterThanOrEqual(3);
    for(const change of changes)for(const control of change.controls)
      expect(control.reading.ratio,`${route} immediate ${change.theme}: ${control.label}`).toBeGreaterThanOrEqual(4.5);
    if(route==="decimal-digit-counter"){
      await page.locator("#stop").click();
      await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:45000});
    }
  }
});

test("packaged release theme controls keep special-template navigation contrast",async({page})=>{
  test.setTimeout(90000);
  const root=path.resolve(".build/site");
  const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",
    ".css":"text/css",".wasm":"application/wasm",".woff2":"font/woff2"};
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,"http://local").pathname;
      const file=pathname.endsWith("/")?pathname+"index.html":pathname;
      res.setHeader("Content-Type",mime[path.extname(file)]??"application/octet-stream");
      res.end(await readFile(path.join(root,file)));
    }catch{res.statusCode=404;res.end();}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try{
    const base="http://127.0.0.1:"+server.address().port;
    for(const route of ["hello-world","take-program-outside","add-subtract"]){
      await page.emulateMedia({colorScheme:"light",reducedMotion:"no-preference"});
      await page.goto(base+`/lessons/${route}/`);
      await setTheme(page,"light");
      await installContrastProbe(page);
      await setTheme(page,"dark");
      await assertInteractionStates(page,`packaged ${route} dark`);
      await setTheme(page,"system");
      await assertInteractionStates(page,`packaged ${route} system light`);
      await page.emulateMedia({colorScheme:"dark"});
      await assertInteractionStates(page,`packaged ${route} system dark`);
      const changes=await page.evaluate(()=>window.navigationContrastChanges);
      expect(changes.some(c=>c.trigger==="system-change")).toBe(true);
      for(const sample of changes)assertContrast(sample,`packaged ${route} immediate ${sample.trigger}`);
    }
  }finally{
    await page.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});
