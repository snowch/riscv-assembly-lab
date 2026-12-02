// Copyright © 2026 Christopher Snow
// One immutable browser/package input, transferred only within the exact run.
import {createHash} from "node:crypto";
import {readFile, readdir, writeFile, appendFile} from "node:fs/promises";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import {validateRelease} from "../site/release-contract.mjs";

const hash = body => createHash("sha256").update(body).digest("hex");
async function tree(root, prefix = "") {
  const files = [];
  for (const entry of await readdir(join(root,prefix),{withFileTypes:true})) {
    const path = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await tree(root,path+"/"));
    else if (entry.isFile()) {
      const body = await readFile(join(root,path));
      files.push({path, bytes:body.length, sha256:hash(body)});
    } else throw Error("Non-regular package entry: "+path);
  }
  return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
export async function packageIdentity(root,sha) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("Exact tested SHA required");
  const body = await readFile(join(root,"release.json"));
  const release = validateRelease(JSON.parse(body));
  if (release.commit !== sha) throw Error("Release commit differs from exact tested SHA");
  const immutable = await readFile(join(root,"releases",release.id,"release.json"));
  if (!body.equals(immutable)) throw Error("Current and immutable release metadata differ");
  const files = await tree(root), byPath = new Map(files.map(f=>[f.path,f]));
  for (const expected of release.files) {
    for (const path of [expected.path,"releases/"+release.id+"/"+expected.path]) {
      const actual=byPath.get(path);
      if (!actual || actual.bytes!==expected.bytes || actual.sha256!==expected.sha256)
        throw Error("Release asset differs: "+path);
    }
  }
  return {sha,release:release.id,files};
}
export async function verifyPackage(root,manifestPath,sha,digest) {
  const manifest = await readFile(manifestPath);
  if (!/^[a-f0-9]{64}$/.test(digest) || hash(manifest)!==digest)
    throw Error("Package manifest digest differs from build job");
  const actual=await packageIdentity(root,sha);
  if (JSON.stringify(actual)!==manifest.toString())
    throw Error("Downloaded package files/identity differ from deterministic build");
  return actual;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const sha=process.env.CI_EXACT_SHA, mode=process.argv[2];
  if (execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()!==sha)
    throw Error("Checkout differs from exact tested SHA");
  const root=".build/site", manifest=".build/ci-site.json";
  let identity;
  if (mode==="create") {
    identity=await packageIdentity(root,sha);
    const bytes=JSON.stringify(identity);
    await writeFile(manifest,bytes);
    if (process.env.GITHUB_OUTPUT)
      await appendFile(process.env.GITHUB_OUTPUT,"manifest_sha="+hash(bytes)+"\n");
    console.log("Build manifest SHA256:",hash(bytes));
  } else if (mode==="verify") {
    identity=await verifyPackage(root,manifest,sha,process.env.CI_PACKAGE_DIGEST);
  } else throw Error("Expected ci-package create or verify");
  console.log("Exact checked-out SHA",identity.sha,"release",identity.release,"package files",identity.files.length);
}
