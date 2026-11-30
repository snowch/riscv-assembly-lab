// Generate isolated test sources from the merged Phase A commit.
// Keep the deployment prefix and make deliberate network-race interception
// observable in the built release, where a service worker would intercept it.
import { mkdir, readFile, writeFile, symlink } from "node:fs/promises";
import { resolve } from "node:path";

const repo = resolve(process.env.SMOKE_REPO ?? process.cwd());
const run = resolve(repo, ".artifacts/published-reference");
const cases = resolve(run, "tests/browser");
await mkdir(cases, { recursive: true });
for (const name of ["site", "content"]) {
  try { await symlink(resolve(repo, name), resolve(run, name), "dir"); }
  catch (error) { if (error.code !== "EEXIST") throw error; }
}
for (const name of [
  "reference-ux.spec.js", "opening-lesson.spec.js", "add-reference.spec.js",
  "editor-helpers.js", "theme-control.js",
]) {
  const original = await readFile(resolve(repo, "tests/browser", name), "utf8");
  let adapted = original.replace(/page\.goto\((["'`])\//g, "page.goto($1./");
  if (name === "opening-lesson.spec.js") {
    // The opening suite's two race tests deliberately hold a real WASM fetch.
    // Block service workers for this file so Playwright observes that request.
    // The reference and offline suites continue to exercise real service workers.
    adapted = adapted.replace('test.use({ storageState:', 'test.use({ serviceWorkers: "block", storageState:');
  }
  if (name === "reference-ux.spec.js") {
    // The separate Hello controller loads its starter asynchronously. On the
    // public network wait for the complete starter before copying/editing it.
    adapted = adapted.replace("  const starter=await page.locator('#source').inputValue();",
      "  await expect(page.locator('#source')).toHaveValue(/_start:/);\n  const starter=await page.locator('#source').inputValue();");
  }
  if (name.endsWith(".spec.js")) {
    // Explicitly verify every loaded learner page is the selected release.
    adapted = adapted.replace(/(await page\.goto\([^\n]+\);)/g,
      `$1\n  await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content", process.env.REFERENCE_RELEASE);`);
  }
  await writeFile(resolve(cases, name), adapted);
}
for (const name of ["playwright.config.mjs", "offline-reference.spec.js"]) {
  const source = await readFile(new URL(name, import.meta.url), "utf8");
  await writeFile(resolve(name === "offline-reference.spec.js" ? cases : run, name), source);
}
console.log(run);
