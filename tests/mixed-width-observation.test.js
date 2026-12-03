import assert from "node:assert/strict";
import {test} from "node:test";
import {linkedRows,linkedWindow,selectionMessage} from "../site/course/mixed-width-observation.js";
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

test("bounded linked window preserves three teaching rows and follows changed actual rows",()=>{
 const rows=[0,2,6,8,12,16,20].map(address=>({address:BigInt(address)}));
 const addresses=list=>list.map(row=>Number(row.address));
 assert.deepEqual(addresses(linkedWindow(rows,0n,null,8n)),[0,2,6]);
 assert.deepEqual(addresses(linkedWindow(rows,8n,6n,8n)),[0,2,6]);
 assert.deepEqual(addresses(linkedWindow(rows,12n,8n,20n)),[8,12,16]);
 assert.deepEqual(addresses(linkedWindow(rows,20n,16n,20n)),[12,16,20]);
 assert.deepEqual(linkedWindow(rows,18n,null,20n),[]);
});
