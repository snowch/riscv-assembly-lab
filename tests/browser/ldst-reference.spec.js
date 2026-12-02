// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "./editor-helpers.js";
import {packagedRelease} from "./packaged-release.js";
import {setTheme} from "./theme-control.js";
const starter=await readFile(new URL("../../content/chapter-4/load-store-eight-bytes.s",import.meta.url),"utf8");
const route="/lessons/load-store-eight-bytes/";
const pattern="0x1122334455667788";
const bytes=value=>Array.from({length:8},(_,i)=>((BigInt(value)>>BigInt(i*8))&255n).toString(16).padStart(2,"0"));
const actual=page=>page.locator("#chapter-live-step");
async function paused(page){await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(page){await page.locator("#debug").click();await paused(page);}
async function step(page,expected){await page.locator("#step").click();await paused(page);await expect(actual(page)).toContainText(expected);}
async function geometry(page){
  return page.evaluate(()=>{
    const editor=document.querySelector("#source-editor").getBoundingClientRect(),action=document.querySelector(".build-toolbar").getBoundingClientRect(),result=document.querySelector("#chapter-live-step").getBoundingClientRect();
    const lines=[...document.querySelectorAll(".cm-line")].filter(node=>{const r=node.getBoundingClientRect();return node.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=editor.bottom}).length;
    const primary=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),dest=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();
    return {editorTop:editor.top,lines,gap:action.top-editor.bottom,feedbackGap:result.top-action.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryTop:primary.top,primaryBottom:primary.bottom,destinationTop:dest.top,destinationBottom:dest.bottom,editorVisible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),view:innerHeight};
  });
}
async function inspectBytes(page,A,expected,offset=0){
  // The actual detailed model is populated from worker snapshots, not expected values.
  for(let i=0;i<expected.length;i++){
    const address="0x"+(A+BigInt(offset+i)).toString(16).padStart(16,"0");
    await expect(page.locator('[data-address="'+address+'"] .ldst-byte-value')).toHaveText(expected[i]);
  }
}
async function assertActionVisible(page){
  const g=await geometry(page);
  expect(g.primaryTop).toBeGreaterThanOrEqual(0);expect(g.primaryBottom).toBeLessThanOrEqual(g.view);
  expect(g.destinationTop).toBeGreaterThanOrEqual(0);expect(g.destinationBottom).toBeLessThanOrEqual(g.view);
  expect(g.editorVisible).toBeGreaterThanOrEqual(60);
  expect(Math.abs(g.gap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedbackGap)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);
  return g;
}
async function act(page,value=pattern,loadOffset=8,capture=null){
  await expect(page.locator("#step")).toBeHidden();
  await start(page);
  await expect(page.locator("#debug")).toBeHidden();
  await expect(page.locator(".build-toolbar .primary:visible")).toHaveCount(1);
  await expect(actual(page)).toContainText("LD address");
  const A=BigInt((await page.locator("#ldst-address").innerText()).split(": ").at(-1));
  await expect(page.locator("#ldst-calc")).toContainText("("+loadOffset+")");
  await expect(page.locator("#ldst-direction")).toContainText("Memory → register t1");
  if(capture){await page.screenshot({path:".artifacts/ldst-"+capture+"-before-LD.png"});console.log("LDST_BEFORE_ACTION",JSON.stringify({capture,geometry:await geometry(page)}));}
  await expect(page.locator('.ldst-byte[data-addressed="true"]')).toHaveCount(8);
  await inspectBytes(page,A,bytes(0x0102030405060708n));
  await inspectBytes(page,A,bytes(0),16);
  await inspectBytes(page,A,bytes(loadOffset===0?pattern:value),8);
  await step(page,"Actual t1 = "+"0x"+BigInt(value).toString(16).padStart(16,"0"));
  await expect(page.locator("#ldst-direction")).toContainText("t1 → memory");
  if(capture){const g=await assertActionVisible(page);await page.screenshot({path:".artifacts/ldst-"+capture+"-after-LD.png"});console.log("LDST_AFTER_LD",JSON.stringify({capture,geometry:g}));}
  await step(page,"Actual stored bytes: "+bytes(value).join(" "));
  await expect(page.locator('.ldst-byte[data-addressed="true"]')).toHaveCount(8);
  await expect(page.locator('.ldst-byte[data-changed="true"]')).toHaveCount(bytes(value).filter(x=>x!=="00").length);
  await expect(page.locator(".ldst-byte-delta")).toHaveCount(bytes(value).filter(x=>x!=="00").length);
  await inspectBytes(page,A,bytes(value),16);
  await inspectBytes(page,A,bytes(loadOffset===0?pattern:value),8);
  await inspectBytes(page,A,bytes(0x0102030405060708n));
  if(capture){const g=await assertActionVisible(page);await page.screenshot({path:".artifacts/ldst-"+capture+"-after-SD.png"});console.log("LDST_AFTER_SD",JSON.stringify({capture,geometry:g}));}
  return A;
}
// Measure the actual token glyph range, not merely the vertically visible line.
async function literalBounds(page,literal) {
  const line=page.locator(".cm-line").filter({hasText:literal});
  await expect(line).toHaveCount(1);
  const g=await line.evaluate((node,literal)=>{
    const start=node.textContent.indexOf(literal),end=start+literal.length;
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    const range=document.createRange();let offset=0,foundStart=false,foundEnd=false;
    for(let text;(text=walker.nextNode());){
      const next=offset+text.length;
      if(!foundStart&&start>=offset&&start<next){range.setStart(text,start-offset);foundStart=true;}
      if(foundStart&&!foundEnd&&end>offset&&end<=next){range.setEnd(text,end-offset);foundEnd=true;break;}
      offset=next;
    }
    if(!foundStart||!foundEnd)throw new Error("Literal not mapped to visible editor text");
    const b=range.getBoundingClientRect(),e=document.querySelector("#source-editor").getBoundingClientRect(),scroll=document.querySelector(".cm-scroller");
    return {literal,left:b.left,right:b.right,top:b.top,bottom:b.bottom,
      editorLeft:e.left,editorRight:e.right,editorTop:e.top,editorBottom:e.bottom,viewport:innerWidth,height:innerHeight,scrollLeft:scroll.scrollLeft};
  },literal);
  expect(g.left).toBeGreaterThanOrEqual(Math.max(0,g.editorLeft));
  expect(g.right).toBeLessThanOrEqual(Math.min(g.viewport,g.editorRight));
  expect(g.top).toBeGreaterThanOrEqual(Math.max(0,g.editorTop));
  expect(g.bottom).toBeLessThanOrEqual(Math.min(g.height,g.editorBottom));
  expect(g.scrollLeft).toBe(0);
  return g;
}
async function editLiteralInEditor(page,oldValue,newValue){
  const line=page.locator(".cm-line").filter({hasText:oldValue});
  await line.click();
  await page.keyboard.press("End");
  for(let i=0;i<oldValue.length;i++)await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.insertText(newValue);
}
for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  test("LDST viewport "+width+" "+theme,async({page},info)=>{
    test.skip(info.project.name!=="desktop","Explicit eight viewport/theme matrix");
    test.setTimeout(180000);
    await page.setViewportSize({width,height});await page.goto(route);await setTheme(page,theme);
    await expect(page.locator(".build-toolbar .primary:visible")).toHaveCount(1);
    await page.evaluate(()=>scrollTo(0,0));await expect(page.locator("#source")).toHaveValue(starter);
    const initial=await geometry(page);expect(initial.lines).toBeGreaterThanOrEqual(width===360?1:3);expect(initial.overflow).toBe(0);
    const literal=await literalBounds(page,pattern);
    await page.screenshot({path:".artifacts/ldst-"+width+"-"+theme+"-initial.png"});
    const capture=width+"-"+theme;
    const edited=starter.replace(pattern,"0xff");
    await editLiteralInEditor(page,pattern,"0xff");
    await expect(page.locator("#source")).toHaveValue(edited);
    const editedLiteral=await literalBounds(page,"0xff");
    await page.screenshot({path:".artifacts/ldst-"+capture+"-edited.png"});
    const editedA=await act(page,"0xff",8,capture+"-edited");
    const editedGeometry=await assertActionVisible(page);
    await expect(page.locator("#source")).toHaveValue(edited);
    await page.screenshot({path:".artifacts/ldst-"+capture+"-edited-result.png"});
    console.log("LDST_EDITED_VIEW",JSON.stringify({width,height,theme,literal,editedLiteral,geometry:editedGeometry,address:editedA.toString(16),actual:await actual(page).innerText()}));
    await page.locator("#stop").click();await expect(actual(page)).toBeHidden();
    await page.locator("#restore").click();await expect(page.locator("#source")).toHaveValue(starter);
    const A=await act(page,pattern,8,capture+"-starter");
    expect(A).toBe(editedA);
    const g=await assertActionVisible(page);
    await page.screenshot({path:".artifacts/ldst-"+capture+"-result.png"});
    await page.locator("#number-observation").scrollIntoViewIfNeeded();
    await page.screenshot({path:".artifacts/ldst-"+capture+"-detail.png"});
    console.log("LDST_VIEW",JSON.stringify({width,height,theme,initial,geometry:g,address:A.toString(16),actual:await actual(page).innerText()}));
  });
}
test("LDST edits and real generic fallback",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto(route);
  await fillSource(page,starter.replace("ld t1, 8(t0)","ld t1, 0(t0)"));
  const baseAddress=await act(page,"0x0102030405060708",0);
  await page.locator("#stop").click();await expect(actual(page)).toBeHidden();
  const negative=starter.replace("    ld t1, 8(t0)\n    sd t1, 16(t0)","    addi t0,t0,16\n    ld t1,-8(t0)\n    sd t1,0(t0)").replace("lesson_data:","    .zero 16\nlesson_data:");
  await fillSource(page,negative);expect(await act(page,pattern,-8)).toBe(baseAddress+16n);
  await page.locator("#stop").click();
  await fillSource(page,starter.replaceAll("lesson_data","renamed_data"));
  await start(page);await expect(page.locator("#ldst-status")).toContainText("unavailable");
  await expect(page.locator("#ldst-detail")).toBeHidden();await expect(actual(page)).toContainText("Actual t0");
  await page.locator("#stop").click();
  await fillSource(page,starter.replace("ld t1, 8(t0)","lw t1, 8(t0)"));
  await start(page);await expect(page.locator("#ldst-detail")).toBeHidden();
  await step(page,"0x0000000055667788");
  await expect(page.locator("#ldst-last")).toBeHidden(); // LW never attributed to LD.
  await page.locator("#stop").click();
  await fillSource(page,starter.replace(pattern,"0"));await act(page,"0");
  await expect(actual(page)).toContainText("no observed byte changed");
  await expect(page.locator('.ldst-byte[data-changed="true"]')).toHaveCount(0);
  console.log("LDST_EDIT",info.project.name);
});


test("LDST shortened current named object preserves truthful generic readings",async({page},info)=>{
 test.setTimeout(180000);await page.goto(route);
 // Two elements remain in lesson_data; an unrelated adjacent word remains
 // untouched. Both real operations stay wholly within the current two words.
 const edited=starter.replace("  .dword 0\n.text","next_word: .dword 0x55\n.text")
   .replace("ld t1, 8(t0)","ld t1, 0(t0)").replace("sd t1, 16(t0)","sd t1, 8(t0)");
 await fillSource(page,edited);await start(page);
 await expect(page.locator("#ldst-status")).toContainText("unavailable");
 await expect(page.locator("#ldst-detail")).toBeHidden();
 await expect(actual(page)).toContainText("Actual t0");
 await page.locator("#step").click();await paused(page);
 await expect(actual(page)).toContainText("0x0102030405060708");
 await page.locator("#step").click();await paused(page);
 await expect(page.locator("#ldst-detail")).toBeHidden();
 await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
 const pending=page.waitForEvent("download");await page.locator("#download").click();
 expect(await readFile(await (await pending).path(),"utf8")).toBe(edited);
 console.log("LDST_SHORTENED_FALLBACK",info.project.name,edited.length);
});
test("LDST exercise independent draft, recovery, undo and exact export",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto(route);
  const example=starter.replace("ld t1, 8(t0)","ld t1, 0(t0)");
  await fillSource(page,example);
  await page.screenshot({path:".artifacts/ldst-"+info.project.name+"-edited.png"});
  await page.locator('#chapter-exercise button[data-chapter-draft="exercise"]').click();
  await expect(page.locator("#source")).toHaveValue(starter);
  const repair=starter.replace("    ld t1, 8(t0)\n    sd t1, 16(t0)","    addi t0,t0,8\n    ld t1,0(t0)\n    sd t1,8(t0)");
  for(const value of ["0xff","0","0x8000000000000001"]){
    await fillSource(page,repair.replace(pattern,value));
    // Exercise's base is A+8; the data value and actual store are still independently observed.
    await start(page);await expect(page.locator("#ldst-calc")).toContainText("(0)");
    const A=BigInt((await page.locator("#ldst-address").innerText()).split(": ").at(-1));
    await inspectBytes(page,A,bytes(value),8);
    await step(page,"Actual t1 = 0x"+BigInt(value).toString(16).padStart(16,"0"));
    await step(page,"Actual stored bytes: "+bytes(value).join(" "));
    await inspectBytes(page,A,bytes(value),16);await inspectBytes(page,A,bytes(0x0102030405060708n));
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  }
  const edited=repair.replace(pattern,"0x8000000000000001");
  await expect(page.locator("#source")).toHaveValue(edited);
  const pending=page.waitForEvent("download");
  await page.locator("#download").click();
  expect(await readFile(await (await pending).path(),"utf8")).toBe(edited);
  await page.locator("#restore").click();await expect(page.locator("#source")).toHaveValue(starter);
  await page.locator("#restore").click();await expect(page.locator("#source")).toHaveValue(edited);
  await page.locator('[data-chapter-draft="explore"]').first().click();
  await expect(page.locator("#source")).toHaveValue(example);
  await start(page);
  await fillSource(page,example.replace("ld t1, 0(t0)","not_a_real_instruction t1,0(t0)"));
  await expect(actual(page)).toBeHidden();await expect(page.locator("#ldst-detail")).toBeHidden();
  await page.locator("#debug").click();await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(actual(page)).toBeHidden();
  await page.screenshot({path:".artifacts/ldst-"+info.project.name+"-error.png"});
  await fillSource(page,example);
  if(await page.locator("#workspace-tools-dock").isVisible()) await page.getByRole("button",{name:"Tools",exact:true}).click();
  await act(page,"0x0102030405060708",0);
  await page.screenshot({path:".artifacts/ldst-"+info.project.name+"-recovered.png"});
  console.log("LDST_DRAFT_EXPORT_RECOVERY",info.project.name,edited.length);
});

test("LDST local packaged release executes the edited complete program offline",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One saved release suffices");
  test.setTimeout(180000);
  const pack=await packagedRelease(context);
  try{
    await page.goto(pack.base+"/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
    await context.setOffline(true);
    await page.goto(pack.base+route);
    const edited=starter.replace("ld t1, 8(t0)","ld t1, 0(t0)");
    await fillSource(page,edited);await act(page,"0x0102030405060708",0);
    const pending=page.waitForEvent("download");await page.locator("#download").click();
    expect(await readFile(await (await pending).path(),"utf8")).toBe(edited);
    await page.screenshot({path:".artifacts/ldst-offline.png"});
    console.log("LDST_OFFLINE",edited.length);
  }finally{await pack.close();}
});
