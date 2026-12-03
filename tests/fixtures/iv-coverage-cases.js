// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const root=n=>new URL("../../content/chapter-"+n+"/",import.meta.url);
export const source=(n,name)=>readFile(new URL(name+".s",root(n)),"utf8");
export const manifest=async(n,name)=>JSON.parse(await readFile(new URL("followup-objectives/"+name+".json",root(n)),"utf8"));
export const u=x=>BigInt.asUintN(64,BigInt(x));
export const pack32=a=>a.flatMap(w=>Array.from({length:4},(_,i)=>Number((BigInt(w)>>BigInt(i*8))&255n)));
export const unsignedCases=async()=>{
 const f=await manifest(4,"widened-unsigned-array");
 return [f.worked,...f.cases];
};
export const arrayEdit=(s,c)=>{
 let i=0;
 s=s.replace(/^    \.word .*$/gm,()=> "    .word "+c.words[i++]);
 if(i!==8)throw Error("expected 8 actual .word declarations");
 return s.replace("li t1,4","li t1,"+c.n).replace("li t2,2","li t2,"+c.index);
};
export const halvingEdit=(s,value,n)=>s.replace("li t0,8","li t0,"+value).replace("li t1,-1","li t1,"+n);
export const signedFaultExpected=(c,selectedBad,sumBad)=>{
 const n=Number(c.n),i=Number(c.index),words=c.words.map(BigInt),load=(w,bad)=>bad?BigInt.asIntN(32,w):w;
 return [i<n?load(words[i],selectedBad):0n,i<n?1n:0n,BigInt(n),words.slice(0,n).reduce((sum,w)=>sum+load(w,sumBad),0n)].map(String);
};
export const utf8Edit=s=>s.replace(/^source: \.byte .*$/m,"source: .byte 195,169,0,4,5,6,7,8").replace("li t3,8","li t3,3");
