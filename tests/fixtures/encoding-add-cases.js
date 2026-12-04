// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const dir=new URL("../../content/chapter-3/",import.meta.url);
export const starter=await readFile(new URL("read-add-bits.s",dir),"utf8");
export const exercise=await readFile(new URL("read-add-bits-exercise.s",dir),"utf8");
export const lesson=JSON.parse(await readFile(new URL("read-add-bits.json",dir),"utf8"));
export const variants=[
  {a:7,b:5,op:"add t2,t0,t1",word:0x006283b3,values:[12,77,55]},
  {a:7,b:5,op:"add t3,t0,t1",word:0x00628e33,values:[99,12,55]},
  {a:7,b:5,op:"add t2,t1,t0",word:0x005303b3,values:[12,77,55]},
  {a:3,b:9,op:"add t2,t0,t1",word:0x006283b3,values:[12,77,55]},
  {a:3,b:8,op:"add t2,t0,t1",word:0x006283b3,values:[11,77,55]},
  {a:7,b:5,op:"add x0,t0,t1",word:0x00628033,values:[99,77,55]},
  {a:7,b:5,op:"sub t2,t0,t1",word:0x406283b3,values:[2,77,55],unsupported:true},
];
export const exercises=[
  {a:7,b:5,op:"add t2,t0,t0",word:0x005283b3,values:[14,77,55]},
  {a:3,b:-4,op:"add t4,t1,t1",word:0x00630eb3,values:[99,77,-8]},
  {a:-1,b:2,op:"add t3,t0,t1",word:0x00628e33,values:[99,1,55]},
  {a:2,b:4,op:"add x0,t0,t1",word:0x00628033,values:[99,77,55]},
];
export const sourceFor=(c,base=starter)=>base.replace("addi t0, x0, 7","addi t0, x0, "+c.a).replace("addi t1, x0, 5","addi t1, x0, "+c.b).replace("add t2, t0, t1",c.op);
export const bytesOf=word=>Array.from({length:4},(_,i)=>((word>>>(i*8))&255).toString(16).padStart(2,"0")).join(" ");
