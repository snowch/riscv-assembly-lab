// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, mkdir, writeFile, readFile, rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
import {assertJobs,assertPublish,verifyInventories,assertBrowserResults} from "../tools/ci-verification.js";
import {packageIdentity,verifyPackage} from "../tools/ci-package.js";

const sha="a".repeat(40), other="b".repeat(40), jobs=["deterministic","node","qemu","corpus","browser"];
const successes=names=>Object.fromEntries(names.map(name=>[name,{result:"success"}]));
const inventoryFixture=()=>{
  const base=Array.from({length:8},(_,i)=>({
    project:i%2?"phone":"desktop",file:"tests/browser/example.spec.js",
    title:["","lesson","test "+i%4],repeat:i>>2
  }));
  const inv=(tests,shard,mode="listed",status="passed")=>({sha,shard,mode,status,tests});
  return {all:inv(base,0),shards:Array.from({length:4},(_,i)=>{
    const selected=base.slice(i*2,i*2+2);
    return {listed:inv(selected,i+1),executed:inv(selected.map((t,j)=>({...t,outcome:j?"skipped":"expected",attempts:1})),i+1,"executed"),completion:{sha,shard:i+1,completed:true}};
  })};
};
test("required aggregate accepts only all five successful verification jobs",()=>{
  const successful=successes(jobs);
  assert.doesNotThrow(()=>assertJobs(successful));
  for(const name of jobs){
    for(const result of ["failure","cancelled","skipped",""]) {
      assert.throws(()=>assertJobs({...successful,[name]:{result}}),/not successful/);
    }
    const missing={...successful};delete missing[name];
    assert.throws(()=>assertJobs(missing),/not successful/);
  }
  assert.throws(()=>assertJobs(null),/not successful/);
});
test("four actual identities equal native list including project/title/repeat and existing skip outcomes",()=>{
  const {all,shards}=inventoryFixture(), report=verifyInventories(sha,all,shards);
  assert.equal(report.listed,8);
  assert.deepEqual(report.projects,{desktop:4,phone:4});
  assert.deepEqual(report.outcomes,{expected:4,skipped:4,unexpected:0,flaky:0});
  assertBrowserResults(report);
});
test("gate rejects omitted, duplicate, unlisted, wrong SHA or missing actual shard identity",()=>{
  const check=mutate=>{
    const {all,shards}=inventoryFixture();mutate(all,shards);
    assert.throws(()=>verifyInventories(sha,all,shards));
  };
  check((all,shards)=>shards.pop());
  check((all,shards)=>delete shards[1].executed);
  check((all,shards)=>shards[0].executed.sha=other);
  check((all,shards)=>shards[0].executed.tests.pop());
  check((all,shards)=>shards[0].executed.tests[0].repeat=99);
  check((all,shards)=>shards[0].listed.tests[0].project="missing");
  check((all,shards)=>all.tests.push(all.tests[0]));
  check((all,shards)=>{shards[0].listed.tests=shards[1].listed.tests;shards[0].executed.tests=shards[1].executed.tests;});
  check((all,shards)=>{shards[0].listed.tests.pop();shards[0].executed.tests.pop();});
  check((all,shards)=>shards[0].executed.tests[0].attempts=0);
});
test("actual shard failures and interrupted runs cannot pass via artifact success",()=>{
  for(const [status,outcome] of [["failed","unexpected"],["interrupted","skipped"],["timedout","unexpected"],["passed","flaky"]]){
    const {all,shards}=inventoryFixture();
    shards[2].executed.status=status;shards[2].executed.tests[0].outcome=outcome;
    const report=verifyInventories(sha,all,shards);
    assert.throws(()=>assertBrowserResults(report),/not wholly successful/);
  }
});
test("all four successful shard completion markers are required after evidence upload",()=>{
  for(const corrupt of [null,{sha:other,shard:3,completed:true},{sha,shard:2,completed:true},{sha,shard:3,completed:false}]){
    const {all,shards}=inventoryFixture();
    shards[2].completion=corrupt;
    const report=verifyInventories(sha,all,shards);
    assert.equal(report.shards[2].complete,false);
    assert.throws(()=>assertBrowserResults(report),/not wholly successful/);
  }
});
test("package and deployment require verified exact current main, never PR or other ref",()=>{
  for(const required of [["check","deterministic"],["check","package"]]){
    const good={ref:"refs/heads/main",eventName:"push",sha,currentMain:sha,needs:successes(required),required};
    assert.doesNotThrow(()=>assertPublish(good));
    assert.doesNotThrow(()=>assertPublish({...good,eventName:"workflow_dispatch"}));
    assert.throws(()=>assertPublish({...good,ref:"refs/heads/feature"}),/current tested main/);
    assert.throws(()=>assertPublish({...good,eventName:"pull_request"}),/current tested main/);
    assert.throws(()=>assertPublish({...good,currentMain:other}),/current tested main/);
    assert.throws(()=>assertPublish({...good,needs:{...good.needs,check:{result:"failure"}}}),/not successful/);
    assert.throws(()=>assertPublish({...good,needs:{check:{result:"success"}}}),/not successful/);
  }
});
test("workflow retains stable check and both publication jobs depend on success and main-only guards",async()=>{
  const workflow=await readFile(new URL("../.github/workflows/pages.yml",import.meta.url),"utf8");
  const section=name=>workflow.split("\n  "+name+":\n")[1].split(/\n  [a-z]+:\n/)[0];
  assert.match(section("check"),/name: check\s+needs: \[deterministic, node, qemu, corpus, browser\]\s+if: always\(\)/);
  assert.match(section("browser"),/fail-fast: false\s+max-parallel: 4\s+matrix:\s+shard: \[1, 2, 3, 4\]/);
  const browser=section("browser");
  assert.match(browser,/name: browser-previews-[^]*name: Record successful completion of this shard\s+if: success\(\)[^]*name: browser-verification-/);
  assert.match(browser,/playwright test --shard=\$\{\{ matrix\.shard \}\}\/4 --workers=2/);
  assert.match(section("package"),/if: github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'\s+needs: \[check, deterministic\]/);
  assert.match(section("deploy"),/if: github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'\s+needs: \[check, package\]/);
});
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
test("exact build package digest rejects changed/missing/extra assets and stale release metadata",async()=>{
  const folder=await mkdtemp(join(tmpdir(),"ci-package-")),root=join(folder,"site"),manifest=join(folder,"manifest.json"),releaseId="c".repeat(64),asset=Buffer.from("actual HTML");
  const immutable=join(root,"releases",releaseId);
  const release={schema:1,id:releaseId,commit:sha,date:"2026-12-02",bytes:asset.length,files:[{path:"index.html",bytes:asset.length,sha256:hash(asset)}]};
  try{
    await mkdir(immutable,{recursive:true});
    for(const path of [root,immutable]){
      await writeFile(join(path,"index.html"),asset);
      await writeFile(join(path,"release.json"),JSON.stringify(release));
    }
    const identity=await packageIdentity(root,sha), bytes=JSON.stringify(identity);
    await writeFile(manifest,bytes);
    assert.deepEqual(await verifyPackage(root,manifest,sha,hash(bytes)),identity);
    await assert.rejects(verifyPackage(root,manifest,other,hash(bytes)),/Release commit differs/);
    await assert.rejects(verifyPackage(root,manifest,sha,"d".repeat(64)),/manifest digest differs/);
    await writeFile(join(root,"extra.txt"),"extra");
    await assert.rejects(verifyPackage(root,manifest,sha,hash(bytes)),/files\/identity differ/);
    await rm(join(root,"extra.txt"));
    await writeFile(join(immutable,"index.html"),"changed");
    await assert.rejects(verifyPackage(root,manifest,sha,hash(bytes)),/Release asset differs/);
    await rm(join(root,"index.html"));
    await assert.rejects(verifyPackage(root,manifest,sha,hash(bytes)),/Release asset differs/);
  }finally{await rm(folder,{recursive:true,force:true});}
});
