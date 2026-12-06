import { setTheme } from "./theme-control.js";
// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import {canonical} from "./final-clean-break-actions.js";
import {startChapterActivity} from "./chapter2-actions.js";

test("opening the lesson resource guide keeps the paused execution and draft", async ({
  page,
}) => {
  await canonical(page);
  const source = await page.locator("#source").inputValue();
  await startChapterActivity(page);
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  const position=await page.locator("#step-location").textContent();
  const resources=page.getByRole("region",{name:"Lesson resources"});
  const guide=resources.locator("details").filter({has:page.getByText("Executable layout",{exact:true})});
  await guide.locator("summary").press("Space");
  await expect(guide).toHaveJSProperty("open",true);
  await guide.locator("summary").press("Space");
  await expect(guide).toHaveJSProperty("open",false);
  await guide.locator("summary").press("Space");
  await expect(guide).toHaveJSProperty("open",true);
  await expect(page.locator("#state-badge")).toHaveText("Paused");
  await expect(page.locator("#step-location")).toHaveText(position);
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#lesson-complete")).not.toBeChecked();
  await page.locator("#stop").click();

});

test("breadcrumbs provide a compact accessible course menu and reveal the linked module", async ({
  page,
}, info) => {
  for (const width of info.project.name === "desktop" ? [800, 1440] : [390])
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/lessons/add-inside-processor/");
      await setTheme(page, theme);
      const menu = page.locator("#course-navigation"),
        toggle = page.locator("#course-toggle");
      await expect(page.locator(".lesson-breadcrumbs")).toContainText(
        "Chapter 1 — Meet the machine",
      );
      await expect(page.locator("#course-row-progress")).toHaveCount(0);
      await expect(menu).toBeHidden();
      const heading = await page.locator("h1").boundingBox();
      await expect(toggle).toBeEnabled();
      await toggle.focus();
      await page.keyboard.press("Enter");
      await expect(menu).toBeVisible();
      await expect(menu.locator('a[aria-current="page"]')).toBeVisible();
      const openHeading = await page.locator("h1").boundingBox();
      expect(openHeading.y).toBeGreaterThan(heading.y);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(toggle).toBeFocused();
      // The canonical ADD reference replaces the old static operand drawing.
      // It explicitly distinguishes model and actual observed values.
      await expect(page.locator(".reference-first-action")).toContainText("Before ADD");
      await expect(page.locator("#add-model-frame")).toHaveAccessibleName(
        "Illustration of this instruction, not hardware timing. Model controls do not execute or reverse the program.",
      );
      await expect(page.locator("#add-model-unavailable")).toContainText("Pause at a supported ADD");
      await expect(page.locator("#add-before-t2")).toHaveText("—");
      await expect(page.locator("#add-after-t2")).toHaveText("—");
      const resources = page.getByRole("region", { name: "Lesson resources" });
      await expect(resources.locator("summary")).toHaveCount(4);
      await expect(resources.locator("#pico-build-help")).toHaveCount(0);
      await expect(page.locator("#open-lesson-playground")).toBeEnabled();
      await expect(resources.locator("#playground-help")).toHaveCount(0);
      const reference = resources.locator("#lesson-references");
      await expect(reference.locator("summary > .ui-icon")).toBeVisible();
      await expect(reference.locator(".resource-description")).toContainText(
        "Base integer instructions",
      );
      // Complete-source reference intentionally has no second visible listing.
      await expect(resources.locator("#complete-program")).toBeHidden();
      await expect(resources.locator("#complete-program-guide")).toBeHidden();
      await expect(resources.locator("summary:visible")).toHaveCount(2);
      for (const summary of await resources.locator("summary:visible").all()) {
        await expect(summary.locator(".resource-chevron svg")).toBeVisible();
        expect(
          await summary
            .locator(".resource-chevron svg")
            .evaluate((node) => node.getBoundingClientRect().width),
        ).toBe(20);
      }
      const completion = await page.locator(".lesson-completion").boundingBox();
      {
        const guide = resources.locator("details").filter({has:page.getByText("Executable layout",{exact:true})});
        await guide.locator("summary").focus();
        await page.keyboard.press("Space");
        await expect(guide).toHaveJSProperty("open", true);
        await page.keyboard.press("Space");
        await expect(guide).toHaveJSProperty("open", false);
      }
      expect(
        await resources.evaluate((node) =>
          Boolean(
            node.compareDocumentPosition(
              document.querySelector(".lesson-completion"),
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
          ),
        ),
      ).toBe(true);
      expect(completion.height).toBeGreaterThan(44);
      await resources.getByText("References", { exact: true }).click();
      await expect(
        resources.getByRole("link", {
          name: "Runtime, source and licensing record",
        }),
      ).toBeVisible();
      await page.locator("#lesson-complete").check();
      await toggle.click();
      await expect(menu).toBeVisible();
      const completed = menu.locator('[data-completion="add-inside-processor"]');
      await expect(completed).toBeVisible();
      await expect(completed).toHaveRole("img");
      await expect(completed).toHaveAccessibleName("Completed");
      await expect(completed.locator("svg")).toHaveAttribute("aria-hidden", "true");
      await page.locator("#lesson-complete").uncheck();
      await expect(completed).toBeHidden();
      await page.locator(".lesson-breadcrumbs > ol > li > a").click();
      await expect(page).toHaveURL(/\/#chapter-1$/);
      await expect(page.locator("#course-progress")).toContainText("marked complete");
      await expect(page.locator("#course-contents")).toHaveJSProperty(
        "open",
        true,
      );
      await expect(page.locator("#chapter-1")).toHaveJSProperty(
        "open",
        true,
      );
      await expect(page.locator("#chapter-1 > summary")).toBeInViewport();
    }
});
