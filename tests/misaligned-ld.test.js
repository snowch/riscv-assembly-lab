// Copyright © 2026 Christopher Snow
// The default CI suite runs a small real pinned-guest LD regression. Independent
// QEMU and all 17 offsets are exercised by the standalone qualification tool.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
test('actual xv6 doubleword load composes both words at offsets 4 and 12', {timeout:240000}, async()=>{
  const {stdout}=await run(process.execPath,[fileURLToPath(new URL('../tools/check-misaligned-ld.js',import.meta.url)),'--guest-only','--smoke'],{timeout:235000});
  assert.match(stdout,/SUMMARY \{"guest":5,"guestFailures":\[\],"qemu":null,"existingGuard":"pass"\}/);
});
