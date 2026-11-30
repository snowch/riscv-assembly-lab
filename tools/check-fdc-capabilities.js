// Copyright © 2026 Christopher Snow
// Bounded Workstream C qualification of the pinned CPU, not a curriculum lesson.
// Run: RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-fdc-capabilities.js
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build,execute} from './course-runner.js';
import {observedBytes,resolveBreakpoints} from '../site/course/debugging.js';
const lesson={id:'source-to-machine',kind:'program',language:'asm'}; // Select actual raw-byte disassembly.
const fixture=(name)=>readFile(new URL(`../tests/fixtures/runtime-fdc/${name}.s`,import.meta.url),'utf8');
const fixtures=[
 {name:'mixed-length',expect:10n,reg:5},
 {name:'fp-single-move',expect:0xffffffffbfc00000n,reg:6,storeOffset:4,storeWidth:4},
 {name:'fp-single-move-positive',source:(await fixture('fp-single-move')).replace('-1.5','1.5').replace('0xbfc00000','0x3fc00000'),expect:0x3fc00000n,reg:6,storeOffset:4,storeWidth:4},
 {name:'fp-double-add',expect:0x400e000000000000n,reg:6,storeOffset:16,storeWidth:8},
 {name:'fp-double-add-negative',source:(await fixture('fp-double-add')).replace('1.5 + 2.25 = 3.75','2.5 + -1.0 = 1.5').replace('0x3ff8000000000000, 0x4002000000000000','0x4004000000000000, 0xbff0000000000000'),expect:0x3ff8000000000000n,reg:6,storeOffset:16,storeWidth:8},
 {name:'fp-single-box',expect:0xffffffff3fc00000n,reg:6,storeOffset:8,storeWidth:8,knownMismatch:0x000000003fc00000n},
 {name:'fp-double-round-up',expect:0x3ff0000000000001n,reg:6,storeOffset:16,storeWidth:8,knownMismatch:0x3ff0000000000000n},
 {name:'fp-single-add',expect:0x40700000n,reg:6,storeOffset:8,storeWidth:4,blocked:'fadd.s'},
];
const hex=n=>`0x${BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,'0')}`;
const byteHex=bytes=>bytes.map(b=>b===null?'??':b.toString(16).padStart(2,'0')).join(' ');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const lowBytes=(value,width)=>Array.from({length:width},(_,i)=>Number((value>>BigInt(i*8))&255n));
const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
const qemuVersion=spawnSync(qemu,['--version'],{encoding:'utf8'});
if(qemuVersion.error)throw qemuVersion.error;
assert.equal(qemuVersion.status,0,qemuVersion.stderr);
console.log('QEMU',qemuVersion.stdout.split('\n')[0]);
const dir=await mkdtemp(join(tmpdir(),'riscv-fdc-'));
async function assertShellReturn(vm,startOutput){
  let output=startOutput.replaceAll('\r','');
  for(let i=0;i<1200&&!output.includes('\n__COURSE_DONE__');i++){
    vm.run_cycles(100000);
    for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);
  }
  assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  return 'actual xv6 shell return';
}
async function qemuCheck(source,f){
  const check=`inspect_result:\n    li t3, ${hex(f.expect)}\n    bne x${f.reg}, t3, failed\n${f.storeWidth?'    bne t2, t3, failed\n':''}    li a0, 0\n    j exit\nfailed:\n    li a0, 1\nexit:\n    li a7, 93\n    ecall\n`;
  // Retain the same instruction/data body. Replace only the xv6 exit block
  // using visible Linux assertions (the QEMU test is NOT an xv6 syscall test).
  assert.ok(source.includes('inspect_result:\n    addi a0, x0, 0\n    addi a7, x0, 2\n    ecall\n'));
  const linux=source.replace('inspect_result:\n    addi a0, x0, 0\n    addi a7, x0, 2\n    ecall\n',check);
  const built=await build(linux,lesson,{},'linux');
  assert.equal(built.program,linux);
  const file=join(dir,f.name+'.elf');await writeFile(file,built.elf);await chmod(file,0o755);
  const result=spawnSync(qemu,[file],{encoding:'utf8',timeout:5000});
  if(result.error)throw result.error;
  assert.equal(result.status,0,result.stderr);
  return {status:result.status,sha256:digest(built.elf)};
}
const summary=[];
try {
  for(const f of fixtures){
    const source=f.source??await fixture(f.name);
    const built=await build(source,lesson);assert.equal(built.program,source);
    const result=resolveBreakpoints(built,{symbols:['inspect_result']});assert.equal(result.length,1);
    const codeRecords=built.disassembly.filter(r=>BigInt(r.address)<result[0]);
    assert.ok(codeRecords.every(r=>/^(?:[0-9a-f]{2} ){1,3}[0-9a-f]{2}$/.test(r.bytes)));
    console.log('BUILD',f.name,JSON.stringify({elfSha256:digest(built.elf),records:codeRecords.map(r=>({address:hex(r.address),bytes:r.bytes,text:r.text,sourceLine:r.sourceLine}))}));
    const paused=execute(built.elf,{debugEntry:built.entry});
    assert.ok(paused.paused);const vm=paused.vm;
    let status='passed', detail;
    try{
      if(f.name==='mixed-length'){
        assert.deepEqual(codeRecords.map(r=>r.bytes.split(' ').length),[2,4,2]);
        const symbols=resolveBreakpoints(built,{symbols:['first_short','full_add','second_short','inspect_result']});
        assert.deepEqual(symbols,[0n,2n,6n,8n].map(n=>BigInt(built.entry)+n));
        assert.deepEqual(resolveBreakpoints(built,{lines:codeRecords.map(r=>r.sourceLine)}),symbols.slice(0,3));
        assert.deepEqual(resolveBreakpoints(built,{addresses:[symbols[1]+2n]}),[]); // middle of the 32-bit instruction
        // Real run to halfword-aligned symbols, then step the final 2-byte instruction.
        assert.ok(vm.run_until_breakpoints(new BigUint64Array([symbols[1]]),100));
        assert.equal(vm.read_pc(),symbols[1]);assert.equal(vm.read_register(5),7n);
        assert.ok(vm.run_until_breakpoints(new BigUint64Array([symbols[2]]),100));
        assert.equal(vm.read_pc(),symbols[2]);assert.equal(vm.read_register(5),12n);
        vm.run_cycles(1);assert.equal(vm.read_pc(),symbols[3]);
        detail={breakpointPcs:symbols.map(hex),observedT0:[7,12,Number(vm.read_register(5))]};
        // Distinct fresh guest proves every individual Step advances the actual
        // PC by the encoded instruction length, including the halfword-aligned
        // 32-bit instruction. The earlier path proves run-to-breakpoint.
        const second=execute(built.elf,{debugEntry:built.entry});assert.ok(second.paused);
        try{
          const observedSteps=[];
          for(let i=0;i<3;i++){
            const pc=second.vm.read_pc(); assert.equal(pc,symbols[i]);
            second.vm.run_cycles(1);
            const next=second.vm.read_pc();assert.equal(next,symbols[i+1]);
            assert.equal(second.vm.read_register(5),[7n,12n,10n][i]);
            observedSteps.push({from:hex(pc),to:hex(next),bytes:Number(next-pc),t0:Number(second.vm.read_register(5))});
          }
          detail.steps=observedSteps;
          await assertShellReturn(second.vm,second.output);
        }finally{second.vm.free();}
      }else{
        // Step real linked instructions through exact checkpoint; expose only actual integer/memory readings.
        for(const row of codeRecords){
          const pc=vm.read_pc();assert.equal(pc,BigInt(row.address));
          try{vm.run_cycles(1);}catch(e){
            if(!f.blocked||!row.text.startsWith(f.blocked)||!(e instanceof WebAssembly.RuntimeError))throw e;
            status='blocked';detail={pc:hex(pc),instruction:row.text,actualError:String(e),checkpointReached:false};break;
          }
          assert.equal(vm.read_pc(),pc+BigInt(row.bytes.split(' ').length));
        }
      }
      if(status==='passed'){
        assert.equal(vm.read_pc(),result[0]);
        const observed=BigInt.asUintN(64,vm.read_register(f.reg));
        if(f.knownMismatch!==undefined&&observed===f.knownMismatch)status='mismatch';
        else assert.equal(observed,f.expect);
        if(f.storeWidth){
          assert.equal(BigInt.asUintN(64,vm.read_register(7)),observed);
          const actual=observedBytes(vm,BigInt(built.data)+BigInt(f.storeOffset),f.storeWidth);
          assert.deepEqual(actual,lowBytes(observed,f.storeWidth));
          detail={gp:[hex(vm.read_register(6)),hex(vm.read_register(7))],expected:hex(f.expect),storedBytes:byteHex(actual),checkpoint:hex(vm.read_pc())};
        }
        detail.shell=await assertShellReturn(vm,paused.output);
      }
    }finally{try{vm.free();}catch{}}
    const independent=await qemuCheck(source,f);
    const resultRow={fixture:f.name,pinnedWasmXv6:status,...detail,independentQemuLinux:independent};
    summary.push(resultRow);console.log('QUALIFICATION',JSON.stringify(resultRow));
    if(f.blocked&&status==='passed')console.log('REQUALIFY',f.name,'now reaches checkpoint; reassess limitation');
  }
  console.log('SUMMARY',JSON.stringify({actualGuestPassed:summary.filter(r=>r.pinnedWasmXv6==='passed').length,actualGuestBlocked:summary.filter(r=>r.pinnedWasmXv6==='blocked').length,actualGuestMismatch:summary.filter(r=>r.pinnedWasmXv6==='mismatch').length,independentQemuPassed:summary.length}));
}finally{await rm(dir,{recursive:true,force:true});}
