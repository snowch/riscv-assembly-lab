// Copyright © 2026 Christopher Snow
// Test-only mounted production components; no published or generated preview routes.
import { test,expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { escape } from "../../site/course/html.js";
import { floatingReferenceMarkup } from "../../site/course/floating-reference.js";
const load = async id => JSON.parse(await readFile(new URL("../../content/chapter-8/"+id+".json",import.meta.url),"utf8"));
async function mount(page,id,theme,phone){
  const lesson=await load(id);
  await page.setViewportSize(phone?{width:360,height:800}:{width:1440,height:1000});
  let workers=0;page.on("worker",()=>workers++);
  await page.route("**/__test-chapter8-component__",route=>route.fulfill({
    contentType:"text/html",body:`<!doctype html><html lang="en" data-theme="${theme}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/course/floating-reference.css"><title>${escape(lesson.title)}</title><main style="padding:.65rem"><h1 style="font-size:1.45rem;margin:.25rem 0">${escape(lesson.title)}</h1><p style="font-size:.88rem;max-width:48rem;margin:.4rem 0">${escape(lesson.before[0])}</p><div id="model-root">${floatingReferenceMarkup(lesson)}</div></main><script type="module">import { mountFloatingReference } from "/course/floating-reference.js";mountFloatingReference(document.querySelector("#model-root"));</script></html>`}));
  await page.goto("/__test-chapter8-component__");
  await expect(page.getByText(/no CPU execution/).first()).toBeVisible();
  return ()=>workers;
}
async function geometry(page,phone,action,result,label) {
  await action.scrollIntoViewIfNeeded();
  const a=await action.boundingBox(),r=await result.boundingBox();
  const g=await page.evaluate(()=>({width:window.innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,height:window.innerHeight}));
  const width=phone?360:1440,height=phone?800:1000;
  expect(g.width).toBe(width);expect(g.client).toBe(width);expect(g.height).toBe(height);expect(g.scroll).toBe(width);
  expect(a.x).toBeGreaterThanOrEqual(0);expect(a.x+a.width).toBeLessThanOrEqual(width);
  expect(a.y).toBeGreaterThanOrEqual(0);expect(a.y+a.height).toBeLessThanOrEqual(height);
  expect(r.y).toBeGreaterThanOrEqual(0);expect(r.y+r.height).toBeLessThanOrEqual(height);
  console.log(`VIII ${label}: true viewport ${width}×${height}, action bottom ${a.y+a.height}, result bottom ${r.y+r.height}, overflow ${g.scroll-g.client}`);
  if(process.env.CHAPTER8_COMPONENT_EVIDENCE) await page.screenshot({path:`${process.env.CHAPTER8_COMPONENT_EVIDENCE}/${label.replace(/[^a-z0-9]+/gi,"-")}-${width}.png`});
}
test("8.1 production conceptual decoder fields, worked/fresh classes and prior valid recovery",async({page},info)=>{
  const phone=info.project.name==="phone";
  for(const theme of ["light","dark"]){
    const workerCount=await mount(page,"read-binary32",theme,phone);
    const root=page.locator("[data-float-decoder]"),raw=root.locator("[data-float-hex]"),exact=root.locator("[data-float-exact]"),
      decimal=root.locator("[data-float-decimal]"),classification=root.locator("[data-float-class]");
    await expect(raw).toHaveValue("3fc00000");await expect(decimal).toHaveText("1.5");await expect(exact).toHaveText("3 × 2^-1");
    await geometry(page,phone,raw,root.locator(".floating-readings"),`8.1 ${theme}`);
    const sign=root.getByRole("button",{name:"Toggle sign bit"});
    await sign.focus();await sign.press("Space");await expect(raw).toHaveValue("bfc00000");await expect(decimal).toHaveText("−1.5");
    const exponent=root.getByRole("textbox",{name:"Exponent hexadecimal field"});
    await exponent.focus();await exponent.press("ArrowUp");await expect(raw).toHaveValue("c0400000");await expect(decimal).toHaveText("−3");
    const frac=root.getByRole("textbox",{name:"Fraction hexadecimal field"});
    await frac.fill("000000");await expect(raw).toHaveValue("c0000000");await expect(decimal).toHaveText("−2");
    await raw.fill("00000001");await expect(classification).toHaveText("subnormal");await expect(exact).toHaveText("2^-149");
    await raw.fill("0000000g");await expect(raw).toHaveAttribute("aria-invalid","true");
    await expect(root.locator("[data-float-validation]")).toContainText("Showing last valid pattern 00000001");
    await expect(exact).toHaveText("2^-149");
    await raw.fill("000000001");await expect(raw).toHaveAttribute("aria-invalid","true");
    await expect(exact).toHaveText("2^-149");
    for(const [p,c,e] of [["00000000","zero","+0"],["80000000","zero","−0"],["00000001","subnormal","2^-149"],["007fffff","subnormal","8388607 × 2^-149"],["00800000","normal","2^-126"],["7f800000","infinity","+infinity"],["ff800000","infinity","−infinity"],["7fc00000","quiet NaN","quiet NaN"],["7f800001","signaling NaN","signaling NaN"]]){
      await root.locator("[data-float-worked]").selectOption(p);await expect(classification).toHaveText(c);await expect(exact).toHaveText(e);
    }
    await root.getByText("Grouped bit detail").click();await expect(root.locator("[data-float-exponent-bits]")).toHaveText("1111 1111");
    for(const [pattern,prediction,expected] of [["bf000000","normal","−0.5"],["40400000","normal","3"],["80000001","subnormal","−2^-149"],["ffc00000","quiet NaN","quiet NaN"]]){
      await root.locator("[data-float-fresh]").selectOption(pattern);
      const reveal=root.getByRole("button",{name:"Reveal exact value"}),result=root.locator("[data-float-fresh-result]");
      await expect(reveal).toBeDisabled();await expect(result).toBeHidden();
      await root.locator("[data-float-class-prediction]").selectOption(prediction);
      await reveal.press("Enter");await expect(result).toContainText("Correct class.");await expect(result).toContainText(expected);
      await root.getByRole("button",{name:"Inspect this pattern"}).click();await expect(raw).toHaveValue(pattern);
      await geometry(page,phone,reveal,result,`8.1 fresh ${theme}`);
    }
    await root.getByRole("button",{name:"Reset",exact:true}).click();await expect(raw).toHaveValue("3fc00000");
    await expect(root.locator("[data-float-fresh-result]")).toBeHidden();await expect(page.getByRole("button",{name:/^(run|step|assemble|link)$/i})).toHaveCount(0);expect(workerCount()).toBe(0);
  }
});

test("8.2 production exact rounding neighbors, independent predictions, ties and binary64 fields",async({page},info)=>{
  const phone=info.project.name==="phone";
  for(const theme of ["light","dark"]){
    const workerCount=await mount(page,"precision-binary64-rounding",theme,phone);
    const root=page.locator("[data-float-rounding]"), choose=root.locator("[data-round-case]"),mode=root.locator("[data-round-mode]"),predict=root.locator("[data-round-predict]"),
      compare=root.getByRole("button",{name:"Compare exact rounding"}),result=root.locator("[data-round-result]");
    const patterns=[
      ["s-one","3f800000","3f800001","2^-23",["lower","lower","lower","upper","upper"]],
      ["d-one","3ff0000000000000","3ff0000000000001","2^-52",["lower","lower","lower","upper","upper"]],
      ["s-negative","bf800001","bf800000","2^-23",["upper","upper","lower","upper","lower"]],
      ["s-odd","3f800001","3f800002","2^-23",["upper","lower","lower","upper","upper"]],
      ["d-odd","3ff0000000000001","3ff0000000000002","2^-52",["upper","lower","lower","upper","upper"]],
      ["s-integer","4b800000","4b800001","2^1",["lower","lower","lower","upper","upper"]],
      ["d-integer","4340000000000000","4340000000000001","2^1",["lower","lower","lower","upper","upper"]]
    ];
    for(const [id,lower,upper,spacing,answers] of patterns){
      await choose.selectOption(id);await expect(root.locator("[data-round-lower]")).toHaveText(lower);await expect(root.locator("[data-round-upper]")).toHaveText(upper);
      await expect(root.locator("[data-round-spacing]")).toHaveText(spacing);
      for (const [i,m] of ["RNE","RTZ","RDN","RUP","RMM"].entries()){
        // Fresh-case predictions are explicit, including an intentionally opposite choice.
        await mode.selectOption(m);await expect(result).toBeHidden();await expect(compare).toBeDisabled();
        await predict.selectOption(i===1?(answers[i]==="lower"?"upper":"lower"):answers[i]);
        await compare.press("Enter");await expect(result).toContainText(i===1?"Compare your prediction.":"Correct prediction.");
        await expect(result).toContainText(answers[i]==="lower"?lower:upper);
        await expect(root.locator('[data-round-neighbor][data-selected="true"]')).toHaveAttribute("data-round-neighbor",answers[i]);
      }
      if(id==="d-integer"||id==="s-one")await geometry(page,phone,compare,result,`8.2 ${id} ${theme}`);
    }
    await root.getByRole("button",{name:"Reset",exact:true}).click();await expect(choose).toHaveValue("s-one");await expect(result).toBeHidden();
    const decoder=page.locator("[data-float-decoder]"),raw=decoder.locator("[data-float-hex]");
    // The binary64 decoder is a separate section after the rounding activity.
    // Scroll to that section before editing, as a learner does; require the
    // complete action and resulting reading to fit together without scaling.
    await decoder.evaluate(el=>el.scrollIntoView({block:"start"}));
    await expect(raw).toHaveValue("3ff0000000000000");await raw.fill("3ff0000000000001");
    await expect(decoder.locator("[data-float-exact]")).toHaveText("4503599627370497 × 2^-52");
    await geometry(page,phone,raw,decoder.locator(".floating-readings"),`binary64 ${theme}`);
    await raw.fill("0000000000000001");await expect(decoder.locator("[data-float-decimal]")).toHaveText("4.940656458e-324");
    await raw.fill("000000000000000g");await expect(decoder.locator("[data-float-validation]")).toContainText("Showing last valid pattern 0000000000000001");
    await expect(page.getByRole("button",{name:/^(run|step|assemble|link)$/i})).toHaveCount(0);expect(workerCount()).toBe(0);
  }
});
