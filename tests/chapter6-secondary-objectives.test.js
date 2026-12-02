// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {config,project,restore,observeProject,u,exactProjectTrace} from "./fixtures/secondary-projects-runtime.js";
test("6.7 actual GNU/TinyCC saturation policy two calls, defined wrap fault, repair and preserved ABI",async()=>{
 const name="saturation-policy",f=await config(6,name),rows=[f.worked,...f.cases];
 const run=async(files,inputs,result,bad=false)=>observeProject(files,(vm,b)=>({inputs,bad,...exactProjectTrace(vm,b,{names:["sat_add","sat_inc"],args:inputs,results:result})}));
 for(const row of rows){const inputs=row.slice(0,2),values=row.slice(2),files=await project(6,name,f,inputs);
  console.log("SAT_OK",JSON.stringify(await run(files,inputs,values)));
 }
 for(const row of rows.filter(([a,b,c,d])=>u(BigInt(a)+BigInt(b))!==u(c)||u(BigInt(a)+1n)!==u(d)).slice(0,3)){
  const inputs=row.slice(0,2),values=row.slice(2),wrong=await project(6,name,f,inputs,true),[a,b]=inputs.map(BigInt);
  console.log("SAT_WRONG",JSON.stringify(await run(wrong,inputs,[u(a+b).toString(),u(a+1n).toString()],true)));
  const repaired=await restore(wrong,6,name,f);assert.equal(repaired["start.s"],wrong["start.s"]);
  console.log("SAT_REPAIR",JSON.stringify(await run(repaired,inputs,values)));
 }
});
test("authored VI two-file manifest round-trip (technical file identity, not browser export)",async()=>{
 const {authoredRoundTrip}=await import("./fixtures/secondary-projects-runtime.js");
 console.log("AUTHORED_EXPORT",JSON.stringify({name:"saturation-policy",drafts:await authoredRoundTrip(6,"saturation-policy")}));
});
