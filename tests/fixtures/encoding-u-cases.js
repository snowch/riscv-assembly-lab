// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const dir=new URL("../../content/chapter-3/",import.meta.url);
export const starter=await readFile(new URL("read-upper-immediates.s",dir),"utf8");
export const exercise=await readFile(new URL("read-upper-immediates-exercise.s",dir),"utf8");
export const lesson=JSON.parse(await readFile(new URL("read-upper-immediates.json",dir),"utf8"));
export const base={l:0x12345,a:1};
export const worked=[base,...[0x7ffff,0x80000,0xfffff].map(l=>({...base,l})),...[0,0xfffff,0x80000].map(a=>({...base,a})),{...base,shift:true},{...base,rd:"x0"}];
export const fresh=[{l:0x7ffff,a:0},{l:0x80000,a:0xfffff},{l:0xfffff,a:0x80000},{l:0,a:2}];
export const faults=fresh.flatMap(c=>[{...c,fault:"first"},{...c,fault:"second"}]);
export const signedUpper=field=>BigInt.asIntN(32,BigInt(field)<<12n);
export const u64=n=>BigInt.asUintN(64,n);
export function sourceFor(c,source=starter){
  return source.replace(/(?:lui|auipc) t0,0x[0-9a-f]+/,(c.shift?"addi x0,x0,0\n    ":"")+(c.fault==="first"?"auipc":"lui")+" "+(c.rd??"t0")+",0x"+c.l.toString(16))
    .replace(/(?:lui|auipc) t1,0x[0-9a-f]+/,(c.fault==="second"?"lui":"auipc")+" t1,0x"+c.a.toString(16));
}
export function words(c){
  return [BigInt(c.l)*4096n+BigInt(c.rd==="x0"?0:5)*128n+(c.fault==="first"?0x17n:0x37n),
    BigInt(c.a)*4096n+6n*128n+(c.fault==="second"?0x37n:0x17n),0x800003b7n,0xfffffe17n];
}
export function expected(c,P){return {t0:c.rd==="x0"?99n:u64(signedUpper(c.l)+(c.fault==="first"?P:0n)),t1:u64(signedUpper(c.a)+(c.fault==="second"?0n:P+4n)),t2:0xffffffff80000000n,t3:u64(P+12n-4096n),zero:0n};}
