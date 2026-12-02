// Copyright © 2026 Christopher Snow
// Persistent real pinned-guest smoke, independent of optional native QEMU.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
for(const [tool,vectors] of [['check-fp-representation.js',56],['check-fp-division.js',134]]){
 test('actual FP WASM guest regression: '+tool,{timeout:240000},async()=>{
  const {stdout}=await run(process.execPath,[fileURLToPath(new URL('../tools/'+tool,import.meta.url)),'--guest-only'],{timeout:235000});
  const line=stdout.split('\n').find(x=>x.startsWith('SUMMARY '));assert.ok(line);
  const summary=JSON.parse(line.slice(8));assert.equal(summary.vectors,vectors);assert.equal(summary.guestPassed,vectors);
  assert.equal(summary.independentQemuAssertions,null);assert.equal(summary.actualGuestReturn,true);
 });
}
