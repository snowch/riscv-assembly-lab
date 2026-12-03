// Copyright © 2026 Christopher Snow
// Persistent actual scoped eager user-context regression; no external QEMU or
// teaching source wrapper. The complete technical fixture checks all raw FPRs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
test('actual cold and restored xv6 preserve all 32 FPRs and fcsr through fork and wait',async()=>{
  const path=fileURLToPath(new URL('../tools/check-fp-context-all32.js',import.meta.url));
  const {stdout}=await run(process.execPath,[path],{timeout:120000});
  const results=stdout.split('\n').filter(l=>l.startsWith('SUMMARY ')).map(s=>JSON.parse(s.slice(8)));
  assert.deepEqual(results.map(r=>r.mode),['cold','restored']);
  for(const r of results){assert.ok(r.switches>0);assert.equal(r.all32PlusFcsrChecks,165);assert.equal(r.actualGuestReturn,true);}
});
