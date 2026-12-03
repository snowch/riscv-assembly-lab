// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {file,config,project,restore,observeAsm,observeProject,r,regs,sym,memory,bytes64,trace,linePC,u,exactProjectTrace} from "./fixtures/secondary-projects-runtime.js";
const combineInputs=(s,a,b)=>s.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
async function combineTrace(s,a,b,expected,fa,fb){
 const p=combineInputs(s,a,b);
 return observeAsm(p,(vm,built)=>{
  const S=r(vm,"sp"),F=sym(built,"combine"),D=sym(built,"double_value"),E=sym(built,"inspect_result"),outer=linePC(built,p,"mv s1,a0"),inner=linePC(built,p,fa?"add a0,a0,t0":"add a0,a0,s0"),saveLine=linePC(built,p,fa?"mv t0,a0":"mv s0,a0");
  assert.equal(S%16n,0n);let events=[],savedBytes=null,previousPC=null,previousWord=null;const calls=[],returns=[];
  trace(vm,built,E,(pc,word)=>{
   if(pc===F){regs(vm,{sp:S,ra:outer,a0:a,a1:b,s0:77});assert.equal(previousWord&127,0x6f);assert.equal((previousWord>>>7)&31,1);assert.equal(outer,previousPC+4n);calls.push([previousPC.toString(16),pc.toString(16),outer.toString(16)]);events.push(["combine_entry",pc.toString(16)]);}
   if(pc===saveLine){regs(vm,{sp:S-16n,s0:77,ra:outer});memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));savedBytes=[...bytes64(77),...bytes64(outer)];events.push(["saved_frame",pc.toString(16)]);}
   if(pc===D){regs(vm,{sp:S-16n,a0:b,ra:inner,s0:fa?77:a});assert.equal(previousWord&127,0x6f);assert.equal((previousWord>>>7)&31,1);assert.equal(inner,previousPC+4n);calls.push([previousPC.toString(16),pc.toString(16),inner.toString(16)]);memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));events.push(["double_entry",pc.toString(16)]);}
   if(pc===inner){assert.equal(previousWord,0x00008067);returns.push([previousPC.toString(16),pc.toString(16)]);regs(vm,{sp:S-16n,a0:2n*BigInt(b),t0:99,a1:0,s0:fa?77:a,ra:inner});memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));events.push(["double_return",pc.toString(16)]);}
   if(pc===outer){assert.equal(previousWord,0x00008067);returns.push([previousPC.toString(16),pc.toString(16)]);regs(vm,{sp:S,ra:outer,a0:expected,s0:fb&&!fa?a:77,t0:99,a1:0});events.push(["combine_return",pc.toString(16)]);}
   previousPC=pc;previousWord=word;
  });
  assert.deepEqual(events.map(x=>x[0]),["combine_entry","saved_frame","double_entry","double_return","combine_return"]);
  regs(vm,{s1:expected,s0:fb&&!fa?a:77,s2:S,s3:0,sp:S});
  return {a:String(a),b:String(b),faultA:fa,faultB:fb,events,calls,returns,savedBytes,historicalAfterDeallocation:true,sp:S.toString(16),outer:outer.toString(16),inner:inner.toString(16),s1:String(expected),s0:String(fb&&!fa?a:77),s3:"0"};
 });
}
test("5.4 explicit JAL actual caller/callee s0/ra slots, independent and combined faults, repair",async()=>{
 const base=await file(5,"keep-value-across-call.s"),faultA=await file(5,"keep-value-across-call-fault-temp.s"),faultB=await file(5,"keep-value-across-call-fault-restore.s"),both=await file(5,"keep-value-across-call-exercise.s");
 assert.equal((base.match(/^\s*jal ra,(combine|double_value)$/gm)||[]).length,2);assert.doesNotMatch(base,/\bcall\s/);
 const a=s=>s.replace("mv s0,a0","mv t0,a0").replace("add a0,a0,s0","add a0,a0,t0"),b=s=>s.replace("    ld s0,0(sp)\n","");
 assert.equal(faultA,a(base));assert.equal(faultB,b(base));assert.equal(both,b(a(base)));
 const f=JSON.parse(await file(5,"keep-value-across-call.json"));
 for(const [x,y,z] of [f.worked,...f.cases])console.log("KEEP_OK",JSON.stringify(await combineTrace(base,x,y,z,false,false)));
 for(const [x,y,z] of [f.worked,f.cases[1],f.cases[3]]){
  const t=2n*BigInt(y)+99n;
  console.log("KEEP_FAULT_A",JSON.stringify(await combineTrace(faultA,x,y,t,true,false)));
  console.log("KEEP_FAULT_B",JSON.stringify(await combineTrace(faultB,x,y,z,false,true)));
  console.log("KEEP_BOTH",JSON.stringify(await combineTrace(both,x,y,t,true,true)));
  const restored=both.replace("mv t0,a0","mv s0,a0").replace("add a0,a0,t0","add a0,a0,s0").replace("    ld ra,8(sp)","    ld s0,0(sp)\n    ld ra,8(sp)");
  assert.equal(restored,base);console.log("KEEP_REPAIR",JSON.stringify(await combineTrace(restored,x,y,z,false,false)));
 }
});

// New independent discriminators for existing 5.5; leave its canonical
// complete source, fresh positive fixtures and chapter config unchanged.
import {readFile} from "node:fs/promises";
const recursionFile=n=>readFile(new URL("../content/chapter-5/"+n+".s",import.meta.url),"utf8");
const recInputs=(s,a,b,n)=>s.replace("li a0,7","li a0,"+a).replace("li t0,9","li t0,"+b).replace("li a0,5","li a0,"+n);
const factorial=n=>{let r=1n;for(let i=1;i<=n;i++)r*=BigInt(i);return r;};
async function recursionTrace(s,a,b,n,wrongNinth,wrongBase){
 const p=recInputs(s,a,b,n),sum=BigInt(a)+BigInt(wrongNinth?2:b),product=wrongBase?0n:factorial(n);
 return observeAsm(p,(vm,built)=>{
  const S=r(vm,"sp"),N=sym(built,"ninth_plus_first"),F=sym(built,"factorial"),B=sym(built,"base"),E=sym(built,"inspect_result");
  let prevPC=null,prevWord=null,pending=null,ninthReturn=null,baseVisits=0;
  const frames=[],savedSlots=[],restored=[],returns=[],calls=[];
  trace(vm,built,E,(pc,word)=>{
   if(pending){assert.equal(pc,pending.ra);regs(vm,{sp:pending.sp,a0:pending.value});returns.push({kind:pending.kind,pc:pc.toString(16),sp:pending.sp.toString(16),value:pending.value.toString()});pending=null;}
   if(pc===N){
    assert.equal(prevWord&127,0x6f);assert.equal((prevWord>>>7)&31,1);
    ninthReturn=prevPC+4n;regs(vm,{sp:S-16n,ra:ninthReturn,a0:a,a1:2,a2:3,a3:4,a4:5,a5:6,a6:7,a7:8});
    memory(vm,S-16n,bytes64(b));calls.push({kind:"ninth",pc:pc.toString(16),ra:ninthReturn.toString(16),sp:(S-16n).toString(16),slot0:bytes64(b),slot8:"unspecified"});
   }
   if(pc===N+4n){regs(vm,{t0:b,a0:a,sp:S-16n});}
   if(pc===N+8n){regs(vm,{a0:sum,sp:S-16n,ra:ninthReturn});assert.equal(word,0x00008067);pending={kind:"ninth",ra:ninthReturn,sp:S-16n,value:u(sum)};}
   if(pc===F){
    assert.equal(prevWord&127,0x6f);assert.equal((prevWord>>>7)&31,1);
    const x=BigInt(n-frames.length),sp=S-BigInt(frames.length*16);regs(vm,{a0:x,sp,ra:prevPC+4n});
    calls.push({kind:"factorial",pc:pc.toString(16),ra:(prevPC+4n).toString(16),sp:sp.toString(16),n:x.toString()});
   }
   if(pc===F+16n){
    const x=r(vm,"a0"),sp=r(vm,"sp"),ra=r(vm,"ra");
    assert.equal(sp,S-BigInt((frames.length+1)*16));assert.equal(sp%16n,0n);assert.equal(x,BigInt(n-frames.length));
    memory(vm,sp,bytes64(x));memory(vm,sp+8n,bytes64(ra));
    frames.push({x,sp,ra});savedSlots.push({sp:sp.toString(16),slot0SavedN:bytes64(x),slot8SavedRA:bytes64(ra)});
   }
   if(pc===B){
    baseVisits++;regs(vm,{a0:0,sp:S-BigInt(n*16)});assert.equal(frames.length,n);
   }
   if(pc===B+4n){
    const val=wrongBase?0n:1n,sp=S-BigInt(n*16);regs(vm,{a0:val,sp});assert.equal(word,0x00008067);
    pending={kind:"base",ra:r(vm,"ra"),sp,value:val};
   }
   if(pc===F+28n){
    const top=frames.at(-1);regs(vm,{sp:top.sp,t0:top.x,a0:wrongBase?0n:factorial(Number(top.x)-1)});
   }
   if(pc===F+36n){
    const top=frames.at(-1);regs(vm,{sp:top.sp,ra:top.ra,a0:wrongBase?0n:factorial(Number(top.x))});
    memory(vm,top.sp,bytes64(top.x));memory(vm,top.sp+8n,bytes64(top.ra));
   }
   if(pc===F+40n){
    const top=frames.pop(),sp=top.sp+16n,value=wrongBase?0n:factorial(Number(top.x));regs(vm,{sp,ra:top.ra,a0:value});assert.equal(word,0x00008067);
    restored.push({n:top.x.toString(),sp:sp.toString(16),ra:top.ra.toString(16),historicalSlotsOnly:true});
    pending={kind:"recursive",ra:top.ra,sp,value};
   }
   prevPC=pc;prevWord=word;
  });
  assert.equal(pending,null);assert.equal(baseVisits,1);assert.equal(frames.length,0);assert.equal(savedSlots.length,n);assert.equal(restored.length,n);
  assert.equal(calls.length,n+2);assert.equal(returns.length,n+2);regs(vm,{s1:sum,s2:product,s3:0,sp:S,s0:S});
  return {a,b,n,wrongNinth,wrongBase,actual:[sum.toString(),product.toString(),"0"],sp:S.toString(16),calls,returns,savedSlots,restored,baseVisits};
 });
}
test("5.5 independent ninth-argument and recursion-base faults; actual stack slots, return PCs and repair",async()=>{
 const source=await recursionFile("stack-arguments-recursion"),combined=await recursionFile("stack-arguments-recursion-exercise");
 const ninth=s=>s.replace("add a0,a0,t0","add a0,a0,a1"),base=s=>s.replace("base:\n    li a0,1","base:\n    li a0,0");
 assert.equal(combined,base(ninth(source)));
 for(const [a,b,n] of [[7,9,5],[0,0,0],[2,100,12]]){
  for(const [program,x,y] of [[ninth(source),true,false],[base(source),false,true],[combined,true,true]]){
   const result=await recursionTrace(program,a,b,n,x,y);
   if(x)assert.notEqual(BigInt(result.actual[0]),BigInt(a)+BigInt(b));if(y)assert.notEqual(BigInt(result.actual[1]),factorial(n));
   console.log("RECURSION_WRONG",JSON.stringify(result));
  }
  const fixed=combined.replace("add a0,a0,a1","add a0,a0,t0").replace("base:\n    li a0,0","base:\n    li a0,1");
  assert.equal(fixed,source);console.log("RECURSION_REPAIR",JSON.stringify(await recursionTrace(fixed,a,b,n,false,false)));
 }
});
