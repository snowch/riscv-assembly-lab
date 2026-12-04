// Copyright © 2026 Christopher Snow
// Persistent actual raw user FP API and kernel-scope suppression regression.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
test('direct FPR/fcsr returns real raw current user state and never retained kernel bits',async()=>{
  const path=fileURLToPath(new URL('../tools/check-fp-direct-api.js',import.meta.url));
  const {stdout}=await run(process.execPath,[path],{timeout:120000});
  const line=stdout.split('\n').find(l=>l.startsWith('SUMMARY '));
  assert.ok(line);const result=JSON.parse(line.slice(8));
  assert.equal(result.actualDirectFprFcsrChecks,165);
  assert.ok(result.suppressedKernelReads>0);
  assert.equal(result.distinctActualAddressSpaces,true);
  assert.equal(result.actualGuestReturn,true);
});
