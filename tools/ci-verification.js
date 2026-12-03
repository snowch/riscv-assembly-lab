// Copyright © 2026 Christopher Snow
// Fail closed even when artifact/report collection itself succeeds.
import {readFile, appendFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {join} from "node:path";
import {execFileSync} from "node:child_process";

const requiredJobs=["deterministic","node","qemu","corpus","browser"];
const shardCount=4;
export function assertJobs(needs,required=requiredJobs) {
  if (!needs || Object.keys(needs).length!==required.length ||
      required.some(name=>needs[name]?.result!=="success"))
    throw Error("Verification dependency not successful: "+JSON.stringify(needs));
}
export function assertPublish({ref,eventName,sha,currentMain,needs,required}) {
  assertJobs(needs,required);
  if (ref!=="refs/heads/main" || eventName==="pull_request" ||
      !/^[a-f0-9]{40}$/.test(sha) || sha!==currentMain)
    throw Error("Publication requires current tested main SHA");
}

function inventory(value,sha,shard,mode) {
  if (!value || value.sha!==sha || value.shard!==shard || value.mode!==mode ||
      (mode==="listed" ? value.status!=="passed" : !["passed","failed","timedout","interrupted"].includes(value.status)) || !Array.isArray(value.tests) || !value.tests.length)
    throw Error("Missing/failed/incorrect inventory: shard "+shard+" "+mode);
  const map=new Map();
  for (const test of value.tests) {
    const {project,file,title,repeat}=test;
    if (!["desktop","phone"].includes(project) ||
        typeof file!=="string" || !file.startsWith("tests/browser/") ||
        !Array.isArray(title) || !title.length || title.some(s=>typeof s!=="string") ||
        !Number.isInteger(repeat) || repeat<0)
      throw Error("Invalid native Playwright test identity");
    const key=JSON.stringify([project,file,title,repeat]);
    if (map.has(key)) throw Error("Duplicate native Playwright test: "+key);
    if (mode==="executed" &&
        (!["expected","skipped","unexpected","flaky"].includes(test.outcome) ||
         !Number.isSafeInteger(test.attempts) || test.attempts<0 ||
         (test.outcome==="expected" && test.attempts<1)))
      throw Error("Unexpected or absent execution outcome: "+key+" "+test.outcome);
    map.set(key,test);
  }
  return map;
}
export function verifyInventories(sha,unsharded,shards) {
  if (!/^[a-f0-9]{40}$/.test(sha) || !Array.isArray(shards) || shards.length!==shardCount)
    throw Error("Four exact shard inventories required");
  const full=inventory(unsharded,sha,0,"listed"), union=new Set();
  if (new Set([...full.values()].map(t=>t.project)).size!==2)
    throw Error("Both desktop and phone projects required");
  const total={expected:0,skipped:0,unexpected:0,flaky:0}, projects={desktop:0,phone:0}, rows=[];
  for (let i=0;i<shardCount;i++) {
    const {listed,executed,completion}=shards[i]??{};
    const list=inventory(listed,sha,i+1,"listed"), actual=inventory(executed,sha,i+1,"executed");
    if (list.size!==actual.size || [...list.keys()].some(key=>!actual.has(key)))
      throw Error("Executed inventory differs from listed shard "+(i+1));
    const complete=completion?.sha===sha && completion.shard===i+1 && completion.completed===true;
    const counts={shard:i+1,status:executed.status,complete,listed:list.size,desktop:0,phone:0,expected:0,skipped:0,unexpected:0,flaky:0};
    for (const [key,test] of actual) {
      if (!full.has(key)) throw Error("Unexpected shard test "+key);
      if (union.has(key)) throw Error("Duplicate test across shards "+key);
      union.add(key);counts[test.project]++;counts[test.outcome]++;
      projects[test.project]++;total[test.outcome]++;
    }
    rows.push(counts);
  }
  if (union.size!==full.size) throw Error("Missing "+(full.size-union.size)+" unsharded tests");
  return {sha,listed:full.size,projects,outcomes:total,shards:rows};
}
export function assertBrowserResults(result) {
  if (result.shards.some(r=>r.status!=="passed" || !r.complete || r.unexpected || r.flaky))
    throw Error("Browser execution was not wholly successful: "+JSON.stringify(result));
}
async function json(path){return JSON.parse(await readFile(path,"utf8"));}
async function optionalCompletion(path) {
  try { return await json(path); } catch(e) { if (e.code==="ENOENT") return null; throw e; }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const mode=process.argv[2], sha=process.env.CI_EXACT_SHA;
  if (execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()!==sha)
    throw Error("Checkout differs from exact tested SHA");
  const needs=JSON.parse(process.env.CI_JOB_RESULTS??"null");
  if (mode==="publish") {
    const required=process.argv.slice(3);
    assertPublish({ref:process.env.GITHUB_REF,eventName:process.env.GITHUB_EVENT_NAME,sha,currentMain:process.env.CI_CURRENT_MAIN,needs,required});
  } else if (mode==="check") {
    const errors=[];
    try { assertJobs(needs); } catch (e) { errors.push(e.message); }
    // Aggregate real results even when a job failed; every missing/failed
    // inventory remains a hard failure (including artifact upload failures).
    try {
      const full=await json(".ci/unsharded/browser.json"), shards=[];
      for(let i=1;i<=shardCount;i++){
        const dir=join(".ci/shards","browser-verification-"+i+"-"+sha);
        shards.push({listed:await json(join(dir,"listed.json")),executed:await json(join(dir,"executed.json")),completion:await optionalCompletion(join(dir,"complete.json"))});
      }
      const result=verifyInventories(sha,full,shards);
      const summary="Exact checked-out SHA: "+sha+"\n\nNative Playwright identity union and outcomes:\n\n"+
        "| Shard | Status | Completed | Listed | Desktop | Phone | Expected | Skipped | Unexpected | Flaky |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|\n"+
        result.shards.map(r=>"| "+[r.shard,r.status,r.complete?"Yes":"No",r.listed,r.desktop,r.phone,r.expected,r.skipped,r.unexpected,r.flaky].join(" | ")+" |").join("\n")+
        "\n| Total | "+["","",result.listed,result.projects.desktop,result.projects.phone,result.outcomes.expected,result.outcomes.skipped,result.outcomes.unexpected,result.outcomes.flaky].join(" | ")+" |\n";
      console.log(JSON.stringify(result));
      if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
      assertBrowserResults(result);
    } catch(e) {errors.push(e.message);}
    if (errors.length) throw Error(errors.join("\n"));
  } else throw Error("Expected ci-verification check or publish");
}
