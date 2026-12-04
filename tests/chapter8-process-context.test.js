// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
test("approved 8.5 exact learner context source, normal baseline and fresh cases in selected cold/restored guest",()=>{
 const path=fileURLToPath(new URL("../tools/check-fp-context-learner.mjs",import.meta.url));
 const output=execFileSync(process.execPath,[path],{encoding:"utf8",timeout:120000,maxBuffer:1024*1024});
 const results=output.split("\n").filter(l=>l.startsWith("SUMMARY ")).map(l=>JSON.parse(l.slice(8)));
 assert.deepEqual(results.map(r=>[r.fixture,r.mode]),["baseline","fresh-parent","fresh-child"].flatMap(f=>["cold","restored"].map(m=>[f,m])));
 assert.ok(results.every(r=>r.actualChildExit===0&&r.actualParentExit===0&&r.waitStatus===0&&r.counts.swtch>0&&r.counts.fp_save>0&&r.counts.fp_restore>0));
});
