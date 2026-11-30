// Copyright © 2026 Christopher Snow
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { build,execute } from '../tools/course-runner.js';
import { linkedInstruction,resolveBreakpoints } from '../site/course/debugging.js';
import { branchSourceLine,decodeBranch,observedBranchPath,createBranchObservation } from '../site/course/branch-observation.js';
import { REGISTERS,registerIndex } from '../site/course/model.js';
import { focusRegions } from '../site/course/source-folding.js';
const dir=new URL('../content/chapter-2/',import.meta.url),read=name=>readFile(new URL(name,dir),'utf8');
const lesson=JSON.parse(await read('branch-next-pc.json')),starter=await read('branch-next-pc.s'),exercise=await read('branch-next-pc-exercise.s'),comparison=await read('branch-next-pc-comparison.s');
const bits=value=>BigInt.asUintN(64,BigInt(value));
const withInputs=(source,a,b)=>source.replace(/addi t0, x0, [^\n]+/,'addi t0, x0, '+a).replace(/addi t1, x0, [^\n]+/,'addi t1, x0, '+b);
const snapshot=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
function finish(vm,output){let serial=output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);}
async function actual(source,a,b,path,result,wrong=false){
  const built=await build(source,lesson);assert.equal(built.program,source);const line=branchSourceLine(source),[pc]=resolveBreakpoints(built,{lines:[line]});const decoded=decodeBranch(built,pc),done=linkedInstruction(built,'done');assert.ok(decoded&&done);assert.equal(decoded.branch,pc);assert.equal(decoded.target,BigInt(linkedInstruction(built,'choose_first').address));assert.equal(decoded.fall,pc+4n);assert.equal(decoded.rs1,'t0');assert.equal(decoded.rs2,'t1');
  const {vm,output}=execute(built.elf,{debugEntry:pc});try{
    assert.equal(vm.read_pc(),pc);const before=snapshot(vm);assert.equal(before.registers.t0,bits(a));assert.equal(before.registers.t1,bits(b));
    const observer=createBranchObservation(lesson),view={context:lesson,build:built,paused:true,busy:false,stale:false,badge:'Paused',state:before,pc};
    const initial=observer(view);assert.ok(initial.before);assert.equal(initial.after,null);
    vm.run_cycles(1);const next=vm.read_pc(),after=snapshot(vm);assert.equal(observedBranchPath(decoded,next),path.toLowerCase());assert.equal(after.registers.t2,before.registers.t2);assert.equal(after.registers.t0,bits(a));assert.equal(after.registers.t1,bits(b));
    const observation=observer({...view,pc:next,state:after,lastStep:{from:pc,to:next}});assert.equal(observation.after.pc,next);assert.equal(observation.after.path,path.toLowerCase());
    for(let i=0;i<8&&vm.read_pc()!==BigInt(done.address);i++)vm.run_cycles(1);assert.equal(vm.read_pc(),BigInt(done.address));
    const t2=vm.read_register(registerIndex('t2'));if(result!==null){if(wrong)assert.notEqual(t2,bits(result));else assert.equal(t2,bits(result));}
    assert.equal(vm.read_register(registerIndex('t0')),bits(a));assert.equal(vm.read_register(registerIndex('t1')),bits(b));assert.equal(vm.read_register(0),0n);
    assert.equal(observer({...view,pc:vm.read_pc(),state:snapshot(vm),lastStep:null}).after.path,path.toLowerCase());
    assert.equal(observer({...view,stale:true}).before,null);assert.equal(observer({...view,pc:next,state:after,lastStep:null}).after,null);
    finish(vm,output);
  }finally{vm.free();}
}
test('2.9 actual BLT candidate addresses and both observed paths including equality, all canonical cases',async()=>{for(const [a,b,path,t2] of lesson.workedCases.rows)await actual(withInputs(starter,a,b),a,b,path,t2);});
test('independent BGE wrong starter fails both paths; repaired assignments all fresh cases',async()=>{
  const fixed=exercise.replace('addi t2, t1, 0','addi t2, t0, 0').replace('choose_first:\n    addi t2, t0, 0','choose_first:\n    addi t2, t1, 0');
  for(const [a,b,path,t2] of lesson.chapterDrafts.exercise.cases)await actual(withInputs(fixed,a,b),a,b,path,t2);
  for(const [a,b,path,t2] of lesson.chapterDrafts.exercise.cases.slice(0,2))await actual(withInputs(exercise,a,b),a,b,path,t2,true);
});
test('all BEQ/BNE/BGE/BLTU/BGEU companion observations use actual linked bytes and real next PC',async()=>{for(const [op,a,b,path] of lesson.chapterDrafts.comparison.cases)await actual(withInputs(comparison.replace('blt t0',op+' t0'),a,b),a,b,path,null);});
test('no fabricated branch path, unsupported instruction or ambiguous source, and exact folding boundaries',async()=>{
  const built=await build(starter,lesson),line=branchSourceLine(starter),[pc]=resolveBreakpoints(built,{lines:[line]});assert.equal(decodeBranch(built,pc+4n),null);assert.equal(branchSourceLine(starter.replace('blt t0, t1, choose_first','addi t0, t0, 0')),null);assert.equal(branchSourceLine(starter.replace('blt t0, t1, choose_first','blt t0, t1, choose_first\n    bge t0, t1, done')),null);
  const decoded=decodeBranch(built,pc);assert.equal(observedBranchPath(decoded,pc+128n),'other');assert.equal(observedBranchPath({...decoded,target:decoded.fall},decoded.fall),'same');const regions=focusRegions(starter,'done');assert.equal(regions.length,2);assert.equal(starter.split('\n')[regions[1].first-1].trim(),'addi a0, x0, 0');
  const html=await readFile(new URL('../site/lessons/branch-next-pc/index.html',import.meta.url),'utf8');assert.doesNotMatch(html+starter,/mermaid/i);assert.equal((html.match(/id="debug"/g)||[]).length,1);assert.match(html,/At <code>done<\/code>/);
});
