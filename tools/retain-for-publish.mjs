// Copyright © 2026 Christopher Snow
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { validateRelease } from "../site/release-contract.mjs";
import { retainPublishedReleases } from "./retain-releases.mjs";

// Current release URLs are canonical. A previous modern release may remain
// under its immutable namespace for the current update/offline lifecycle;
// pre-manifest compatibility aliases must never override current root files.
export async function preparePublishedRelease(directory, source, fetcher = fetch) {
  const release = validateRelease(JSON.parse(await readFile(directory + "/release.json", "utf8")));
  delete release.legacyAssets;
  release.retainedReleases = await retainPublishedReleases(directory,source,{currentId:release.id,fetcher});
  // Validate both current paths after all retention work, before upload.
  for (const file of release.files) {
    for (const path of [file.path, "releases/"+release.id+"/"+file.path]) {
      const body = await readFile(directory+"/"+path);
      const hash = createHash("sha256").update(body).digest("hex");
      if (body.length!==file.bytes || hash!==file.sha256)
        throw Error("Current publication asset failed verification: "+path);
    }
  }
  for (const path of ["release.json", "releases/" + release.id + "/release.json"])
    await writeFile(directory + "/" + path, JSON.stringify(release));
  return release;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await preparePublishedRelease(".build/site",process.env.PUBLISHED_COURSE_URL);
