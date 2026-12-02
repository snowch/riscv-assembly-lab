// Copyright © 2026 Christopher Snow
// Pinned compiler, actual separate complete C/assembly files and guest only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
test('pinned TinyCC emits actual LP64D C↔assembly calls; missing restore violates callee-save',async()=>{
 const path=fileURLToPath(new URL('../tools/check-hard-float-abi.js',import.meta.url));
 const {stdout}=await run(process.execPath,[path,'--pinned-guest-only'],{timeout:120000});
 const line=stdout.split('\n').find(x=>x.startsWith('SUMMARY '));assert.ok(line);
 const r=JSON.parse(line.slice(8));assert.equal(r.pinnedTccGuestPass,4);assert.equal(r.actualNegativeAbiViolations,1);
 assert.equal(r.nativeGccGuestPass,null);assert.equal(r.independentQemuPositive,null);
});
