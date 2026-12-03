// Copyright © 2026 Christopher Snow
// Component-level exercises before A's actual route integration. These are
// production model markup/controller interactions, not canonical route or
// shared-shell UX acceptance. The pure models never mount a CPU workbench.
import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { purePerformanceMarkup } from "../../tools/performance-reference-markup.js";

const field=(page,id)=>page.locator("#"+id);
async function component(page,id) {
  const model=JSON.parse(await readFile(new URL("../../content/chapter-7/"+id+".json",import.meta.url)));
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/course/performance-reference.css"></head>
   <body><main class="performance-cache">${purePerformanceMarkup(model)}</main>
   <script type="module">import {mountPerformanceReference} from "/course/performance-reference.js";mountPerformanceReference();</script></body></html>`;
  await page.route("**/component-"+id+".html",route=>route.fulfill({contentType:"text/html",body:html}));
  await page.setViewportSize({width:360,height:800});
  await page.goto("/component-"+id+".html");
  await expect(page.getByRole("heading",{name:"Conceptual model — not measured CPU timing"})).toBeVisible();
  await expect(field(page,"source")).toHaveCount(0);await expect(field(page,"run")).toHaveCount(0);
  await expect(field(page,"model-prev")).toBeDisabled();
}
async function next(page){await field(page,"model-next").press("Enter");}
async function previous(page){await field(page,"model-prev").press("Enter");}
async function reset(page){await field(page,"model-reset").press("Enter");}

test("7.5 predictor component uses visible editable outcome input and cold reset",async({page})=>{
  await component(page,"branch-prediction-model");
  await field(page,"prediction-bits").selectOption("2");
  await field(page,"prediction-outcomes").fill("TTN");
  await expect(field(page,"prediction-state")).toHaveText("0");
  await next(page);
  await expect(field(page,"prediction-before")).toHaveText("0");
  await expect(field(page,"prediction-guessed")).toHaveText("N");
  await expect(field(page,"prediction-actual")).toHaveText("T");
  await expect(field(page,"prediction-hit")).toHaveText("Miss");
  await expect(field(page,"prediction-state")).toHaveText("1");
  await next(page);await expect(field(page,"prediction-state")).toHaveText("2");
  await next(page);await expect(field(page,"prediction-guessed")).toHaveText("T");
  await expect(field(page,"prediction-actual")).toHaveText("N");
  await expect(field(page,"prediction-misses")).toHaveText("3");
  await expect(field(page,"model-next")).toBeDisabled();
  await previous(page);await expect(field(page,"prediction-misses")).toHaveText("2");
  await reset(page);await expect(field(page,"prediction-state")).toHaveText("0");
  await field(page,"prediction-outcomes").fill("X");
  await expect(field(page,"prediction-error")).toContainText("Use only T or N");
  await expect(field(page,"model-next")).toBeDisabled();
  await field(page,"prediction-outcomes").fill("");
  await expect(field(page,"model-next")).toBeDisabled();
  await expect(field(page,"prediction-accuracy")).toHaveText("—");
  await field(page,"prediction-outcomes").fill("TTTT");
  await field(page,"prediction-bits").selectOption("1");
  for(let i=0;i<4;i++)await next(page);
  await expect(field(page,"prediction-misses")).toHaveText("1");
});

test("7.6 locality component displays one byte-accessed line range and changes input cleanly",async({page})=>{
  await component(page,"memory-hierarchy-locality");
  await next(page);await expect(field(page,"locality-hit")).toHaveText("Miss");
  await next(page);await expect(field(page,"locality-start")).toHaveText("0");
  await expect(field(page,"locality-hit")).toHaveText("Hit");
  await expect(field(page,"locality-strip").locator("[data-active=true]")).toHaveText("8–15");
  await next(page);await expect(field(page,"locality-start")).toHaveText("16");
  await previous(page);await expect(field(page,"locality-start")).toHaveText("0");
  await reset(page);await expect(field(page,"locality-misses")).toHaveText("0");
  await field(page,"locality-line").selectOption("8");
  for(let i=0;i<5;i++)await next(page);
  await expect(field(page,"locality-misses")).toHaveText("4");
  await expect(field(page,"locality-hits")).toHaveText("1");
  await field(page,"locality-stream").selectOption("15,16,17,15");
  await field(page,"locality-line").selectOption("16");
  for(let i=0;i<4;i++)await next(page);
  await expect(field(page,"locality-misses")).toHaveText("2");
});

test("7.8 write policy component distinguishes dirty eviction, bypass and no final flush",async({page})=>{
  await component(page,"cache-write-policies");
  await next(page);await expect(field(page,"write-resident")).toContainText("dirty");
  await expect(field(page,"write-writes")).toHaveText("0");
  await next(page);await expect(field(page,"write-hit")).toHaveText("Hit");
  await next(page);await expect(field(page,"write-eviction")).toContainText("Block 0");
  await expect(field(page,"write-eviction")).toContainText("dirty");
  await expect(field(page,"write-writes")).toHaveText("1");
  await previous(page);await expect(field(page,"write-writes")).toHaveText("0");
  await reset(page);await expect(field(page,"write-fills")).toHaveText("0");
  await field(page,"write-policy").selectOption("wt-nwa");
  await next(page);await expect(field(page,"write-hit")).toHaveText("Miss · bypass");
  await expect(field(page,"write-resident")).toHaveText("Empty");
  await next(page);await expect(field(page,"write-writes")).toHaveText("2");
  await next(page);await next(page);await expect(field(page,"write-fills")).toHaveText("2");
  await field(page,"write-policy").selectOption("wb-wa");
  await field(page,"write-stream").selectOption("W0,W8");
  await next(page);await next(page);
  await expect(field(page,"model-next")).toBeDisabled();
  await expect(field(page,"write-resident")).toContainText("dirty");
  await expect(field(page,"write-writes")).toHaveText("0");
});
