// Copyright © 2026 Christopher Snow
// Persistent scoped actual FP scalar guest smoke, no optional QEMU dependency.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
test('actual scoped FMUL/FMA/compare/class/conversion FP guest vectors',{timeout:240000},async()=>{
 const {stdout}=await promisify(execFile)(process.execPath,[fileURLToPath(new URL('../tools/check-fp-lesson-ops.js',import.meta.url)),'--scalar-only','--guest-only'],{timeout:235000});
 const line=stdout.split('\n').find(x=>x.startsWith('SUMMARY '));assert.ok(line);
 const s=JSON.parse(line.slice(8));assert.equal(s.scalarCases,154);assert.equal(s.guestScalarPassed,154);assert.equal(s.qemuScalarPassed,null);
});
