// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const dir=new URL("../../content/chapter-3/",import.meta.url);
export const starter=await readFile(new URL("read-pc-relative-offsets.s",dir),"utf8");
export const exercise=await readFile(new URL("read-pc-relative-offsets-exercise.s",dir),"utf8");
export const comparison=await readFile(new URL("read-pc-relative-offsets-comparison.s",dir),"utf8");
export const lesson=JSON.parse(await readFile(new URL("read-pc-relative-offsets.json",dir),"utf8"));
export const worked=[{n:2,rd:"t2"},{n:0,rd:"t2"},{n:1,rd:"t2"},{n:4,rd:"t2"},{n:2,rd:"t3"},{n:2,rd:"x0"}];
export const fresh=[{n:0,rd:"t2"},{n:1,rd:"t2"},{n:3,rd:"t3"},{n:5,rd:"x0"}];
export const compare=[1,2,3].map(n=>({n,rd:"t2",comparison:true}));
export const faults=[{n:3,rd:"t2",fault:"branch",remaining:3,count:0},{n:3,rd:"t2",fault:"back",remaining:2,count:1},{n:1,rd:"x0",fault:"link",remaining:0,count:1}];
export const wordJ=rd=>({t2:0x008003ef,t3:0x00800e6f,x0:0x0080006f})[rd];
export function sourceFor(c,base=c.comparison?comparison:starter){
  return base.replace(/addi t0,x0,\d+/,"addi t0,x0,"+c.n)
    .replace(/b(?:eq|ne) t0,x0,done/,c.fault==="branch"?"bne t0,x0,done":"beq t0,x0,done")
    .replace(/jal x0,(?:loop|done)/,c.fault==="back"?"jal x0,done":"jal x0,loop")
    .replace(/jal (?:x0|t2|t3),inspect_result/,"jal "+c.rd+",inspect_result");
}
export function controlWords(c){return c.comparison?[[8,0xfe029ce3,-8],[12,wordJ(c.rd),8]]:[[0,c.fault==="branch"?0x00029863:0x00028863,16],[12,c.fault==="back"?0x0040006f:0xff5ff06f,c.fault==="back"?4:-12],[16,wordJ(c.rd),8]];}
export function expected(c,P){const link=P+(c.comparison?16n:20n);return {t0:BigInt(c.remaining??0),t1:BigInt(c.count??c.n),t2:c.rd==="t2"?link:99n,...(!c.comparison?{t3:c.rd==="t3"?link:77n}:{}),zero:0n};}
