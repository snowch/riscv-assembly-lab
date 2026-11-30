// Copyright © 2026 Christopher Snow
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {build,execute} from '../tools/course-runner.js';
import {linkedInstruction,resolveBreakpoints} from '../site/course/debugging.js';
import {jumpSourceLine,decodeJump,createJumpTracker} from '../site/course/jump-observation.js';
import {REGISTERS,registerIndex} from '../site/course/model.js';
const read=name=>readFile(new URL('../content/chapter-2/'+name,import.meta.url),'utf8');
const lesson=JSON.parse(await read('jump-next-pc.json')),starter=await read('jump-next-pc.s'),exercise=await read('jump-next-pc-exercise.s');
const snap=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
const bits=n=>BigInt.asUintN(64,BigInt(n));
const inputs=(s,a,b)=>s.replace('addi t2,x0,7','addi t2,x0,'+a).replace('addi t2,t2,3','addi t2,t2,'+b);
async function actual(source,a,b,broken=false,odd=false){
  const built=await build(source,lesson);assert.equal(built.program,source);
  const [pc]=resolveBreakpoints(built,{lines:[jumpSourceLine(source)]});
  const label=n=>BigInt(linkedInstruction(built,n).address),target=label('target'),after=label('after_jump'),result=label('inspect_result');
  const {vm,output}=execute(built.elf,{debugEntry:pc});
  try{
    const view={build:built,badge:'Paused',stale:false},track=createJumpTracker();
    let state=snap(vm),current=vm.read_pc();assert.equal(current,pc);
    const entry=track({...view,state,pc},true);assert.equal(entry.rows.length,0);assert.equal(entry.pending.target,target);assert.equal(entry.pending.link,after);
    const initialLink=state.registers.t0;
    let trace=null,obs=entry,jumps=0;
    for(let i=0;i<10&&current!==result;i++){
      const decoded=decodeJump(built,current,state);
      vm.run_cycles(1);const next=vm.read_pc(),nextState=snap(vm);
      trace={from:current,to:next};obs=track({...view,state:nextState,pc:next,lastStep:trace},true);
      if(decoded){
        jumps++;assert.equal(next,decoded.target);
        const row=obs.rows.at(-1);assert.equal(row.pc,current);assert.equal(row.next,next);
        assert.equal(BigInt(row.after),decoded.rd==='zero'?0n:decoded.link);
        if(jumps===1){assert.equal(next,target);assert.equal(nextState.registers.t0,broken?initialLink:after);}
        if(jumps===2){assert.equal(next,broken?result:after);assert.equal(nextState.registers.t0,broken?result:after+(odd?1n:0n));if(odd)assert.equal(decoded.source&1n,1n);}
      }
      current=next;state=nextState;
      assert.equal(state.registers.zero,0n);
      assert.equal(track({...view,state,pc:current,lastStep:trace},true).rows.length,obs.rows.length);
    }
    assert.equal(current,result);assert.equal(jumps,broken?2:3);
    assert.equal(state.registers.t2,bits(broken?BigInt(a):BigInt(a)+BigInt(b)));
    assert.equal(track({...view,stale:true},true).rows.length,0);
    let serial=output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  }finally{vm.free();}
}
test('2.10 actual three jumps, edited constants and bit-zero clearing',async()=>{
  await actual(starter,7,3);await actual(inputs(starter,-4,2),-4,2);
  await actual(starter.replace('    jalr','    addi t0,t0,1\n    jalr'),7,3,false,true);
});
test('all four independent link repairs discriminate actual wrong and correct results',async()=>{
  for(const [a,b] of lesson.chapterDrafts.exercise.cases){
    await actual(inputs(exercise,a,b),a,b,true);
    await actual(inputs(exercise.replace('jal x0,target','jal t0,target'),a,b),a,b);
  }
});
test('jump selection handles wrong starter and rejects missing/ambiguous target; unmapped op not fabricated',async()=>{
  assert.ok(jumpSourceLine(exercise));assert.equal(jumpSourceLine(starter.replace('jal t0,target','addi t0,x0,0')),null);
  assert.equal(jumpSourceLine(starter+'\njal x0,target'),null);
  const built=await build(starter,lesson);assert.equal(decodeJump(built,BigInt(linkedInstruction(built,'_start').address),{registers:{}}),null);
});
