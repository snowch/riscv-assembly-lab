// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { buildOffline } from "../tools/offline.mjs";
import { preparePublishedRelease } from "../tools/retain-for-publish.mjs";
const hash = (body) => createHash("sha256").update(body).digest("hex");
test("nested lesson assets pin to one release and every recorded byte hash matches", async () => {
  const root = await mkdtemp(join(tmpdir(), "riscv-release-"));
  try {
    await mkdir(root + "/lessons/add-subtract", { recursive: true });
    await mkdir(root + "/course");
    await writeFile(
      root + "/index.html",
      "<html><head></head><body><!-- app-status-control --></body></html>",
    );
    await writeFile(root + "/course/client.js", "export const value=42;");
    await writeFile(root + "/style.css", "body{color:green}");
    await writeFile(
      root + "/lessons/add-subtract/index.html",
      '<html><head><script type="module" src="../../course/client.js"></script><link rel="stylesheet" href="../../style.css"></head><body><!-- app-status-control --><a href="../next/">Next lesson</a></body></html>',
    );
    const release = await buildOffline(root, { commit: null, date: null });
    const html = await readFile(root + "/lessons/add-subtract/index.html", "utf8");
    assert(html.includes("../../releases/" + release.id + "/course/client.js"));
    assert(html.includes("../../releases/" + release.id + "/style.css"));
    assert(html.includes('href="../next/"'));
    assert(!html.includes("releases/" + release.id + "/../../"));
    assert.equal((html.match(/id="app-status-dialog"/g) || []).length, 1);
    for (const file of release.files) {
      const body = await readFile(
        root + "/releases/" + release.id + "/" + file.path,
      );
      assert.equal(body.length, file.bytes, file.path);
      assert.equal(hash(body), file.sha256, file.path);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("publication keeps current root bytes canonical while retaining verified modern immutable releases", async () => {
  const root = await mkdtemp(join(tmpdir(), "riscv-publish-current-"));
  const priorRoot = await mkdtemp(join(tmpdir(), "riscv-publish-prior-"));
  try {
    const create = async (directory,worker) => {
      await mkdir(directory+"/course",{recursive:true});
      await writeFile(directory+"/index.html",'<html><head><script src="course/worker.js"></script></head><body><!-- app-status-control --></body></html>');
      await writeFile(directory+"/course/worker.js",worker);
      await writeFile(directory+"/course/catalog.json",JSON.stringify([worker]));
      return buildOffline(directory,{commit:null,date:null});
    };
    const prior=await create(priorRoot,"modern previous worker");
    const current=await create(root,"current worker");
    const oldAlias=Buffer.from("ancient pre-manifest worker");
    const previousManifest={...prior,legacyAssets:[
      {path:"course/worker.js",bytes:oldAlias.length,sha256:hash(oldAlias)}
    ]};
    const requested=[];
    const fetcher=async url=>{
      const path=new URL(url).pathname.slice(1);requested.push(path);
      if(path==="release.json")return new Response(JSON.stringify(previousManifest));
      if(path==="course/worker.js")return new Response(oldAlias);
      try{return new Response(await readFile(priorRoot+"/"+path));}catch{return new Response(null,{status:404});}
    };
    const published=await preparePublishedRelease(root,"https://example.test/",fetcher);
    assert.equal(published.id,current.id);
    assert.deepEqual(published.retainedReleases,[prior.id]);
    assert(!Object.hasOwn(published,"legacyAssets"));
    assert(!requested.includes("course/worker.js"),"do not fetch historical mutable aliases");
    for(const file of current.files) for(const path of [file.path,"releases/"+current.id+"/"+file.path]){
      const bytes=await readFile(root+"/"+path);
      assert.equal(bytes.length,file.bytes,path);assert.equal(hash(bytes),file.sha256,path);
    }
    for(const file of prior.files){
      const bytes=await readFile(root+"/releases/"+prior.id+"/"+file.path);
      assert.equal(bytes.length,file.bytes,file.path);assert.equal(hash(bytes),file.sha256,file.path);
    }
    assert.equal(await readFile(root+"/course/worker.js","utf8"),"current worker");
    assert.equal(await readFile(root+"/releases/"+prior.id+"/course/worker.js","utf8"),"modern previous worker");
    assert.deepEqual(JSON.parse(await readFile(root+"/release.json","utf8")),published);
    assert.deepEqual(JSON.parse(await readFile(root+"/releases/"+current.id+"/release.json","utf8")),published);
    // A root alias mutation would break current identity even if immutable bytes still match.
    await writeFile(root+"/course/worker.js",oldAlias);
    await assert.rejects(()=>preparePublishedRelease(root,undefined),/Current publication asset failed verification: course\/worker.js/);
    await writeFile(root+"/course/worker.js","current worker");
    await writeFile(root+"/releases/"+current.id+"/course/worker.js",oldAlias);
    await assert.rejects(()=>preparePublishedRelease(root,undefined),/Current publication asset failed verification: releases\//);
  }finally{
    await rm(root,{recursive:true,force:true});await rm(priorRoot,{recursive:true,force:true});
  }
});
