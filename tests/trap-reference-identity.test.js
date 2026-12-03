import test from "node:test";
import assert from "node:assert/strict";
import { consecutiveTrapStep } from "../site/course/trap-reference.js";

test("a UI Step transition requires consecutive observed pause IDs and matching trace endpoints",()=>{
 const prev={pause:3,pc:100};
 const trace={from:100,to:104};
 assert.equal(consecutiveTrapStep(prev,{pause:4,pc:104},trace),true);
 assert.equal(consecutiveTrapStep(prev,{pause:5,pc:104},trace),false);
 assert.equal(consecutiveTrapStep(prev,{pause:3,pc:104},trace),false);
 assert.equal(consecutiveTrapStep(prev,{pause:4,pc:108},trace),false);
 assert.equal(consecutiveTrapStep(null,{pause:4,pc:104},trace),false);
 assert.equal(consecutiveTrapStep(prev,{pause:4,pc:104},null),false);
});
