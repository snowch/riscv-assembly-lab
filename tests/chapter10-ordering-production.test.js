// Copyright © 2026 Christopher Snow
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {test} from "node:test";
import {initialMessage,messageObservations,coherenceView,coherentWrites} from "../site/course/ordering-model.js";
const authored=id=>JSON.parse(readFileSync(new URL("../content/chapter-10/"+id+".json",import.meta.url))).model;
test("10.5 production model agrees with authored outcomes for both fence choices, all fresh data and reversed stores",()=>{
 const spec=authored("rvwmo-message-passing");
 for(const data of [42,...spec.fresh])for(const reversed of [false,true])for(const producer of [false,true])for(const consumer of [false,true]){
  const model=messageObservations({data,reversed,producer,consumer});
  const expected=!reversed&&producer&&consumer?spec.ordered:spec.unordered;
  assert.deepEqual(model.rows.filter(r=>r.allowed).map(r=>["flag"+r.flag,r.data===null?"no data read":"data"+r.data]),expected.map(([f,d])=>[f,d==="data42"?"data"+data:d]));
  assert.equal(model.writer[0],reversed?"W flag=1":"W data="+data);
  assert.equal(model.writer.includes("fence rw,w"),producer);
  assert.equal(model.reader.includes("if 1: fence r,rw"),consumer);
 }
 assert.throws(()=>messageObservations({...initialMessage,data:0}),RangeError);
});
const read=(observer,address,value)=>({observer,address,value});
test("10.6 production model tracks per-address writes independently for both observers",()=>{
 const spec=authored("coherence-consistency");assert.deepEqual(coherentWrites,spec.writes);
 for(const observer of [0,1]){
  const events=spec.forbiddenReadOrder.map(value=>read(observer,"X",value));
  const result=coherenceView(events);
  assert.deepEqual(result.timeline.map(r=>r.allowed),[true,false]);
  assert.deepEqual(result.views[observer].X,[2]);
  assert.equal(result.timeline[1].previous,2);
  assert.deepEqual(coherenceView(events.slice(0,1)).views,result.views);
 }
 const events=[read(0,"X",1),read(0,"Y",0),read(1,"Y",1),read(1,"X",0),read(0,"X",2),read(1,"X",2),read(1,"Y",0)];
 assert.deepEqual(coherenceView(events).timeline.map(r=>r.allowed),[true,true,true,true,true,true,false]);
 assert.deepEqual(coherenceView(events.slice(0,4)).views,[{X:[1],Y:[0]},{X:[0],Y:[1]}]);
 assert.deepEqual(coherenceView([]).views,[{X:[],Y:[]},{X:[],Y:[]}]);
 assert.throws(()=>coherenceView([read(0,"X",3)]),RangeError);
});
