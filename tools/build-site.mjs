import { cp, mkdir, rm, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { buildOffline } from "./offline.mjs";
await rm(".build/site", { recursive: true, force: true });
await mkdir(".build/site", { recursive: true });
await cp("site", ".build/site", { recursive: true });
const commit =
  process.env.COURSE_COMMIT ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const release = await buildOffline(".build/site", {
  commit,
  date: new Date().toISOString().slice(0, 10),
});
const catalogue = JSON.parse(await readFile(".build/site/course/catalog.json", "utf8"));
const expectedLessons = new Set(catalogue.map(lesson => `lessons/${lesson.id}/index.html`));
const releasedLessons = new Set(release.files.map(file => file.path).filter(path => /^lessons\/[^/]+\/index\.html$/.test(path)));
if (expectedLessons.size !== catalogue.length || releasedLessons.size !== expectedLessons.size ||
    [...expectedLessons].some(path => !releasedLessons.has(path)))
  throw new Error("Course catalogue and offline lesson routes differ.");
console.log(
  `Built ${release.files.length} verified files, ${(release.bytes / 1e6).toFixed(1)} MB.`,
);
