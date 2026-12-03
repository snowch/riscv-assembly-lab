import assert from "node:assert/strict";
import {test} from "node:test";
import {linkedRows,selectionMessage} from "../site/course/mixed-width-observation.js";
test("mixed-width listing reads actual supplied byte counts and maps source lines",()=>{
 const build={lineOffset:2,disassembly:[
  {address:0x10000,text:"c.li t0,7",bytes:"9d 42",sourceLine:8},
  {address:0x10002,text:"addi t0,t0,5",bytes:"93 82 52 00",sourceLine:10},
  {address:0x10006,text:"c.addi t0,-2",bytes:"f9 12",sourceLine:12},
  {address:0x10008,text:"not a linked-byte row",sourceLine:null}
 ]};
 const rows=linkedRows(build);
 assert.deepEqual(rows.map(row=>[row.address,row.width,row.line]),[[0x10000n,2,6],[0x10002n,4,8],[0x10006n,2,10]]);
 assert.match(selectionMessage(rows,"0x10002"),/Linked instruction start/);
 assert.match(selectionMessage(rows,"0x10004"),/inside a 4-byte instruction/);
 assert.match(selectionMessage(rows,"0x10008"),/Not a linked instruction start/);
 assert.match(selectionMessage(rows,"bad input"),/Enter a hexadecimal/);
});
