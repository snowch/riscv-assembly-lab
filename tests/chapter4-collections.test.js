// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import {src,u,bytes,regs,sym,linePC,memory,step,trace,observe} from "./fixtures/chapter4-runtime.js";
import * as cases from "./fixtures/chapter4-cases.js";
const packed=a=>a.flatMap(bytes);
const declaration=(s,label,directive,data)=>s.replace(new RegExp("^"+label+": "+directive+" .*$","m"),label+": "+directive+" "+data.join(","));
test("4.5 bounds checked before each actual array LD, all fresh inputs",async()=>{
 const s=await src("array-indexing"),f=await src("array-indexing-exercise");
 for(const [a,n,sum,min,max] of [[[7,-3,12,0,5],5,21,-3,12],[[7,-3,-12,0,5],5,-3,-12,7],...cases.arrays]){
  const p=declaration(declaration(s,"array",".dword",a),"count",".dword",[n]);
  await observe(p,"loop",(vm,b)=>{const A=sym(b,"array"),end=sym(b,"inspect_result"),ld=linePC(b,p,"ld a4,0(a3)");let observed=[];
   trace(vm,end,pc=>{if(pc===ld)observed.push(vm.read_register(registerIndex("a3")));});assert.deepEqual(observed,Array.from({length:n},(_,i)=>A+BigInt(i*8)));regs(vm,{t2:n,t4:sum,t5:min,t6:max});memory(vm,A,packed(a));});
 }
 const p=declaration(f,"array",".dword",[5,-2,-7,0,4]);await observe(p,"inspect_result",(vm)=>assert.notEqual(vm.read_register(registerIndex("t5")),u(-7)));
});
test("4.6 actual first swap and reversal on all counts, guards and wrong store",async()=>{
 const s=await src("pointer-reversal"),f=await src("pointer-reversal-exercise");
 for(const [a,n,expected,swaps] of [[[1,2,3,4,5],5,[5,4,3,2,1],2],...cases.reversals]){
  const p=declaration(declaration(s,"array",".dword",a),"count",".dword",[n]);
  await observe(p,"_start",(vm,b)=>{const A=sym(b,"array"),left=sym(b,"guard_left"),right=sym(b,"guard_right"),before=sym(b,"before_swap"),after=sym(b,"after_swap");let observed=0;
   trace(vm,sym(b,"inspect_result"),pc=>{if(pc===before&&observed===0)memory(vm,A,packed(a));if(pc===after){if(observed===0){const e=[...a];[e[0],e[n-1]]=[e[n-1],e[0]];memory(vm,A,packed(e));}observed++;}});
   assert.equal(observed,swaps);regs(vm,{t6:swaps});memory(vm,A,packed(expected));memory(vm,left,bytes(0x1234));memory(vm,right,bytes(0x5678));});
 }
 await observe(f,"inspect_result",(vm,b)=>assert.notDeepEqual(observedBytes(vm,sym(b,"array"),40),packed([5,4,3,2,1])));
});
test("4.7 all bounded string outcomes including NUL and no destination writes on failure",async()=>{
 const s=await src("bounded-strings"),f=await src("bounded-strings-exercise");
 for(const [a,sc,dc,len,status,expected] of [[[72,105,0,81,82,83,84,85],8,8,2,0,[72,105,0,170,170,170,170,170]],...cases.strings]){
  const p=declaration(s,"source",".byte",a).replace("li t2,8","li t2,"+sc).replace("li t3,8","li t3,"+dc);
  await observe(p,"_start",(vm,b)=>{const A=sym(b,"source"),D=sym(b,"dest"),end=sym(b,"inspect_result"),store=linePC(b,p,"sb a4,0(a3)");let writes=0;
   trace(vm,end,pc=>{if(pc===store){assert.equal(vm.read_register(registerIndex("a3")),D+BigInt(writes));writes++;}});assert.equal(writes,status===0?len+1:0);regs(vm,{t4:len,t6:status});memory(vm,A,a);memory(vm,D,expected);memory(vm,sym(b,"guard"),[204]);});
 }
 await observe(f,"inspect_result",(vm,b)=>assert.notDeepEqual(observedBytes(vm,sym(b,"dest"),8),[72,105,0,170,170,170,170,170]));
});
function record(tag,reading,total){return [tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)];}
test("4.8 exact selected layout, modular total, padding and unselected records",async()=>{
 const s=await src("record-layout"),f=await src("record-layout-exercise");
 const base=[[1,-7,100],[2,42,200],[3,-1,300]];
 for(const [i,tag,reading,total,next] of [[1,2,42,200,210],...cases.records]){
  const data=base.map(row=>[...row]);data[i]=[tag,reading,total];
  const p=s.replace(/    \.byte 1[\s\S]*?    \.dword 300/,data.map(([t,r,v])=>`    .byte ${t}\n    .zero 3\n    .word ${r}\n    .dword ${v}`).join("\n")).replace("li t1,1","li t1,"+i);
  await observe(p,"inspect_result",(vm,b)=>{const A=sym(b,"records");regs(vm,{t2:A+BigInt(i*16),t3:tag,t4:reading,t5:next});data[i][2]=next;memory(vm,A,data.flatMap(x=>record(...x)));});
 }
 await observe(f,"inspect_result",(vm,b)=>assert.notEqual(vm.read_register(registerIndex("t2")),sym(b,"records")+16n));
});
test("4.9 real call/return, all caller cases and unfinished scaffold",async()=>{
 const s=await src("array-string-library-reference"),f=await src("array-string-library");
 for(const [a,n,b,sc,dc,sum,status,len,expected] of [[[4,-1,8,0],3,[65,66,0,90],4,4,11,0,2,[65,66,0,170]],...cases.libraries]){
  const p=declaration(declaration(s,"array",".dword",a),"src",".byte",b).replace("li a1,3","li a1,"+n).replace("li a2,4","li a2,"+sc).replace("li a3,4","li a3,"+dc);
  await observe(p,"_start",(vm,built)=>{const sumPC=sym(built,"sum_array"),copyPC=sym(built,"copy_bounded"),sumCall=linePC(built,p,"jal ra,sum_array"),copyCall=linePC(built,p,"jal ra,copy_bounded"),D=sym(built,"dst"),end=sym(built,"inspect_result"),store=linePC(built,p,"sb t2,0(t1)");let calls=[],returns=[],writes=0;
   const sumReturn=linePC(built,p,"jalr x0,0(ra)"),copyReturn=sym(built,"copy_done")+4n;
   trace(vm,end,pc=>{if(pc===sumPC||pc===copyPC)calls.push([pc,vm.read_register(registerIndex("ra"))]);if(pc===sumReturn||pc===copyReturn)returns.push(vm.read_register(registerIndex("ra")));if(pc===store)writes++;});
   assert.deepEqual(calls,[[sumPC,sumCall+4n],[copyPC,copyCall+4n]]);assert.deepEqual(returns,[sumCall+4n,copyCall+4n]);assert.equal(writes,status===0?len+1:0);regs(vm,{s1:sum,s2:status,s3:len});memory(vm,sym(built,"array"),packed(a));memory(vm,sym(built,"src"),b);memory(vm,D,expected);memory(vm,sym(built,"guard"),[204]);});
 }
 await observe(f,"inspect_result",(vm,b)=>{regs(vm,{s1:0,s2:1,s3:0});memory(vm,sym(b,"dst"),[170,170,170,170]);});
});
