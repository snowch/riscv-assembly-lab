// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {positiveWalkConfig,positiveWalk} from "../site/course/sv39-positive-model.js";
const authored=JSON.parse(readFileSync(new URL("../content/chapter-11/sv39-page-walk.json",import.meta.url))).model;
const config=positiveWalkConfig(authored);
test("11.6 fixed positive page-walk arithmetic agrees with authored mapped examples",()=>{
 assert.deepEqual(Object.keys(config),["va","rootPpn","nextPpn","leafFlags"]);
 const expected=[[authored.va,authored.pa],[...authored.cases[0]],[...authored.cases[1]]];
 for(const [i,[va,pa]] of expected.entries()){
  const walk=positiveWalk(config,i,4);
  assert.equal(BigInt(walk.va),BigInt("0x"+va.replace(/^0x/,"")));assert.equal(BigInt(walk.pa),BigInt("0x"+pa.replace(/^0x/,"")));
  assert.deepEqual(walk.vpn,authored.vpn);assert.deepEqual(walk.levels.map(l=>l.entry),authored.entries);
  assert.deepEqual(walk.levels.map(l=>l.ppn),authored.nextPpn);
  assert.deepEqual(walk.levels.map(l=>l.leaf),[false,false,true]);
  assert.equal(walk.offsetDecimal,[1383,0,4095][i]);
  assert.equal(walk.step,4);
 }
});
test("11.6 fixed positive step replay and reset preserve the same three ordinary examples",()=>{
 for(let example=0;example<3;example++){
  const full=positiveWalk(config,example,4);
  for(let step=3;step>=0;step--){
   const prior=positiveWalk(config,example,step);
   assert.deepEqual(prior,{...full,step});
  }
 }
});
