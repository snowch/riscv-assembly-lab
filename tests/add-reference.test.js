// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {resolveBreakpoints} from "../site/course/debugging.js";
import {addLine,decodeReferenceAdd,createAddObservation,modelSum} from "../site/course/add-reference.js";
const starter=await readFile(new URL("../content/opening/add-inside-processor.s",import.meta.url),"utf8");
const lesson={id:"add-inside-processor",kind:"program",language:"asm"};
const code=(a,b)=>starter.replace("x0, 7","x0, "+a).replace("x0, 5","x0, "+b);
function pause(vm,address) {
  for(let i=0;i<1200;i++)if(vm.run_until_breakpoints(new BigUint64Array([address]),100000))return;
  assert.fail("Machine did not find the linked ADD breakpoint");
}
test("complete canonical ADD executes real before/after snapshots on all six input pairs",async()=>{
  assert.equal(await readFile(new URL("../site/lessons/add-inside-processor/lesson.s",import.meta.url),"utf8"),starter);
  for(const [a,b,sum] of [[7,5,12],[19,5,24],[9,6,15],[0,9,9],[12,0,12],[13,13,26]]){
    const source=code(a,b), built=await build(source,lesson);
    assert.equal(built.program,source);
    const add=decodeReferenceAdd(built,source);
    assert.equal(add.word,0x006283b3);
    assert.equal(add.bytes,"b3 83 62 00");
    assert.deepEqual([add.rd,add.rs1,add.rs2],[7,5,6]);
    assert.deepEqual(resolveBreakpoints(built,{lines:[addLine(source)]}),[add.address]);
    const {vm}=execute(built.elf,{debugEntry:built.entry});
    try {
      pause(vm,add.address);
      assert.equal(vm.read_pc(),add.address);
      const pre=[5,6,7].map(i=> vm.read_register(i));
      assert.equal(pre[0],BigInt(a)); assert.equal(pre[1],BigInt(b));
      // A real read of the prior destination is retained, never guessed.
      const track=createAddObservation();
      const state=values=>({registers:{t0:values[0],t1:values[1],t2:values[2]}});
      const base={context:lesson,build:built,source,paused:true,badge:"Paused"};
      const before=track.update({...base,pc:vm.read_pc(),state:state(pre)});
      assert.equal(before.before.state.registers.t2,pre[2]);
      assert.equal(before.after,null);
      vm.run_cycles(1);
      assert.equal(vm.read_pc(),add.address+4n);
      const post=[5,6,7].map(i=>vm.read_register(i));
      assert.deepEqual(post,[BigInt(a),BigInt(b),BigInt(sum)]);
      const after=track.update({...base,pc:vm.read_pc(),state:state(post),lastStep:{from:add.address,to:vm.read_pc()}});
      assert.equal(after.after.state.registers.t2,BigInt(sum));
      assert.equal(modelSum(pre[0],pre[1]),String(sum));
      assert.equal(track.update({...base,stale:true,paused:false}).before,null);
      assert.equal(track.update({...base,paused:false,state:state(post),pc:vm.read_pc()}).after,null);
    }finally{vm.free();}
  }
});
test("unsupported operand changes, unrelated operation and ambiguous source cannot use the canonical model",async()=>{
  for(const source of [starter.replace("add t2","add t3"),starter.replace("add t2","sub t2"),starter.replace("add t2, t0, t1","add t2, t0, t1\n    add t2, t0, t1")]){
    const b=await build(source,lesson);
    assert.equal(decodeReferenceAdd(b,source),null);
  }
  assert.equal(modelSum(0x7fffffffffffffffn,1n),"-9223372036854775808");
  await assert.rejects(build(starter.replace("add t2","invalid_instruction t2"),lesson));
});

test("real ADD overwrites a separately initialized destination and leaves both sources unchanged",async()=>{
  for(const [setup,prior] of [["addi t2, x0, 99",99n],["li t2, -9223372036854775808",-9223372036854775808n]]){
    const source=starter.replace("    add t2, t0, t1","    "+setup+"\n    add t2, t0, t1");
    const b=await build(source,lesson);
    const add=decodeReferenceAdd(b,source);
    assert.equal(add.word,0x006283b3);
    const {vm}=execute(b.elf,{debugEntry:b.entry});
    try{
      pause(vm,add.address);
      assert.deepEqual([5,6,7].map(i=>BigInt.asIntN(64,vm.read_register(i))),[7n,5n,prior]);
      vm.run_cycles(1);
      assert.equal(vm.read_pc(),add.address+4n);
      assert.deepEqual([5,6,7].map(i=>vm.read_register(i)),[7n,5n,12n]);
    }finally{vm.free();}
  }
});
