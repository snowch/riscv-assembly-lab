import {expect,test} from "@playwright/test";
test("Integrated VI current artifact and result capture at 360px",async({page:p})=>{
 test.setTimeout(180000);await p.setViewportSize({width:360,height:800});
 for(const [id,n] of [["pc-relative-relocations",37],["linker-relaxation",8],["elf-headers-segments",42],["linker-scripts-placement",19],["mixed-project-repair",15],["rebuild-exported-source",15]]){
  await p.goto("/lessons/"+id+"/");await expect(p.locator("#project-file-picker")).toBeVisible();
  const geometry=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {gap:r(".build-toolbar").top-r("#source-editor").bottom,run:r("#run").bottom,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY};});
  expect(geometry.gap).toBe(0);expect(geometry.overflow).toBe(0);expect(geometry.run).toBeLessThanOrEqual(geometry.height);expect(geometry.scroll).toBe(0);
  await p.screenshot({path:".artifacts/vi-integrated-"+id+"-initial.png"});
  await p.locator("#project-assemble").click();await expect(p.locator("#state-badge")).toHaveText("Assembled",{timeout:60000});
  await p.locator("#project-object-summary").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-integrated-"+id+"-objects.png"});
  await p.locator("#project-link").click();await expect(p.locator("#state-badge")).toHaveText("Linked",{timeout:60000});
  await p.locator("#project-elf-summary").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-integrated-"+id+"-linked.png"});
  await p.locator("#run").click();await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:60000});await expect(p.locator("[data-live-step=destination]")).toContainText("Actual s1 = "+n);
  await expect(p.locator("[data-live-step=destination]")).toBeInViewport();await p.screenshot({path:".artifacts/vi-integrated-"+id+"-result.png"});
  await p.locator("#continue").click();await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  console.log("VI_SCREEN",JSON.stringify({id,geometry,result:n}));
 }
});
