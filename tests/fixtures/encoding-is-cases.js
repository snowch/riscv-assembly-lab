// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const dir=new URL("../../content/chapter-3/",import.meta.url);
export const starter=await readFile(new URL("read-immediate-offsets.s",dir),"utf8");
export const exercise=await readFile(new URL("read-immediate-offsets-exercise.s",dir),"utf8");
export const lesson=JSON.parse(await readFile(new URL("read-immediate-offsets.json",dir),"utf8"));
export const F=0x1122334455667788n,S=0x0102030405060708n,G=0x0badc0den;
export const cases=[
  {ld:-8,sd:8,ldWord:0xff82b383,sdWord:0x0072b423,values:[F,F,S,F,G]},
  {ld:0,sd:16,ldWord:0x0002b383,sdWord:0x0072b823,values:[S,F,S,0n,S]},
  {ld:0,sd:-8,ldWord:0x0002b383,sdWord:0xfe72bc23,values:[S,S,S,0n,G]},
  {ld:8,sd:16,ldWord:0x0082b383,sdWord:0x0072b823,values:[0n,F,S,0n,0n]},
];
export const wrong={ld:8,sd:0,ldWord:0x0082b383,sdWord:0x0072b023,values:[0n,F,0n,0n,G]};
export const variants=[{...cases[0],imm:15,immWord:0x00f00313},{...cases[0],imm:-2048,immWord:0x80000313},{...cases[0],imm:2047,immWord:0x7ff00313}];
export const sourceFor=(c,base=starter)=>base.replace(/addi t1,x0,-?\d+/,"addi t1,x0,"+(c.imm??-8)).replace(/ld t2,-?\d+\(t0\)/,"ld t2,"+c.ld+"(t0)").replace(/sd t2,-?\d+\(t0\)/,"sd t2,"+c.sd+"(t0)");
export const resultRegs=["t2","t3","t4","t5","t6"];
export const singleFaults=[
  {target:0,ld:8,sd:8,ldWord:0x0082b383,sdWord:0x0072b423,values:[0n,F,S,0n,G]},
  {target:0,ld:-8,sd:0,ldWord:0xff82b383,sdWord:0x0072b023,values:[F,F,F,0n,G]},
  {target:1,ld:8,sd:16,ldWord:0x0082b383,sdWord:0x0072b823,values:[0n,F,S,0n,0n]},
  {target:1,ld:0,sd:0,ldWord:0x0002b383,sdWord:0x0072b023,values:[S,F,S,0n,G]},
  {target:2,ld:8,sd:-8,ldWord:0x0082b383,sdWord:0xfe72bc23,values:[0n,0n,S,0n,G]},
  {target:2,ld:0,sd:0,ldWord:0x0002b383,sdWord:0x0072b023,values:[S,F,S,0n,G]},
  // In the fourth target the planted LD already matches. A wrong LD must
  // still be detected independently; the planted SD is a distinct fault.
  {...cases[1],target:3},
  {...wrong,target:3},
  // A zero-valued store to an already-zero word leaves that word unchanged;
  // the linked instruction verifies the destination independently.
  {target:3,ld:8,sd:8,ldWord:0x0082b383,sdWord:0x0072b423,values:[0n,F,S,0n,G]},
];
