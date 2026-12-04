// Copyright © 2026 Christopher Snow
// Transparent conceptual model fixtures, NOT emulator timing or learner UI.
export function clock(count,cpi,ghz){
 if(!Number.isInteger(count)||count<0||!Number.isFinite(cpi)||cpi<=0||!Number.isFinite(ghz)||ghz<=0)throw Error("invalid model input");
 return {cycles:count*cpi,ns:count*cpi/ghz,ipc:count?1/cpi:null,gips:count?ghz/cpi:null};
}
export function pipeline(ops,forwarding=true){
 const rows=[];const writers=new Map();
 for(const [i,op] of ops.entries()){
  const previous=rows[i-1];const fetch=previous?Math.max(previous.if[0]+1,previous.id[0]):1;
  const begin=previous?Math.max(fetch+1,previous.id[1]+1):fetch+1;let end=begin;
  for(const src of op.src??[]){
   const dep=writers.get(src);if(dep)end=Math.max(end,forwarding?(dep.load?dep.mem:dep.ex):dep.wb);
  }
  const row={if:[fetch,begin-1],id:[begin,end],ex:end+1,mem:end+2,wb:end+3,load:op.type==="ld"};
  rows.push(row);if(op.dest)writers.set(op.dest,row);
 }
 return {rows,cycles:rows.at(-1)?.wb??0,stalls:rows.length?rows.at(-1).wb-(rows.length+4):0};
}
export function predict(outcomes,bits=1){
 if(!/^[TN]{0,24}$/.test(outcomes)||![1,2].includes(bits))throw Error("invalid prediction input");
 let state=0,misses=0;const rows=[];
 for(const actual of outcomes){const previous=state,prediction=bits===1?(state?"T":"N"):(state>=2?"T":"N"),hit=prediction===actual;if(!hit)misses++;
  state=bits===1?Number(actual==="T"):Math.min(3,Math.max(0,state+(actual==="T"?1:-1)));
  rows.push({previous,prediction,actual,hit,state,misses});
 }
 return {rows,misses,accuracy:rows.length?(rows.length-misses)/rows.length:null};
}
export function lineCache(addresses,line=16){
 if(![8,16,32].includes(line)||addresses.some(x=>!Number.isSafeInteger(x)||x<0))throw Error("invalid line/address");
 const seen=new Set(),rows=addresses.map(address=>{const block=Math.floor(address/line),hit=seen.has(block);seen.add(block);return {address,block,start:block*line,hit};});
 return {rows,misses:rows.filter(x=>!x.hit).length};
}
export function cache(reads,{line=16,sets=4,ways=1,policy="wb-wa"}={}){
 if(![8,16,32].includes(line)||!Number.isInteger(sets)||sets<=0||!Number.isInteger(ways)||ways<=0||!["wb-wa","wt-wa","wt-nwa"].includes(policy))throw Error("invalid cache configuration");
 const state=Array.from({length:sets},()=>[]);let fills=0,writes=0;
 const rows=reads.map(entry=>{
  const [kind,address]=Array.isArray(entry)?entry:["R",entry];if(!["R","W"].includes(kind)||!Number.isSafeInteger(address)||address<0)throw Error("invalid access");
  const block=Math.floor(address/line),set=block%sets,tag=Math.floor(block/sets),resident=state[set],index=resident.findIndex(x=>x.block===block),hit=index>=0;
  let evicted=null,bypassed=false;
  if(hit){const item=resident.splice(index,1)[0];if(kind==="W"){if(policy==="wb-wa")item.dirty=true;else writes++;}resident.push(item);}
  else if(kind==="W"&&policy==="wt-nwa"){writes++;bypassed=true;}
  else{if(resident.length===ways){evicted=resident.shift();if(evicted.dirty)writes++;}fills++;const dirty=kind==="W"&&policy==="wb-wa";if(kind==="W"&&policy!=="wb-wa")writes++;resident.push({block,tag,dirty});}
  return {kind,address,block,set,tag,hit,evicted,bypassed,fills,writes,state:structuredClone(state)};
 });
 return {rows,misses:rows.filter(x=>!x.hit).length,fills,writes,state:structuredClone(state)};
}
export function schedule(ops,{ooo=false,width=1}={}){
 const pending=new Set(ops.map((_,i)=>i)),issues=[],done=[];let cycle=0;
 while(pending.size){
  cycle++;if(cycle>1000)throw Error("impossible dependency graph");
  let count=0;
  for(const i of [...pending]){
   const ready=(ops[i].deps??[]).every(d=>done[d]!==undefined&&done[d]<cycle);
   if(!ready){if(!ooo)break;continue;}
   issues[i]=cycle;done[i]=cycle+ops[i].latency-1;pending.delete(i);if(++count===width)break;
  }
 }
 return {issues,done,complete:done.length?Math.max(...done):0};
}
export function estimate(trace,{forwarding=true,line=16}={}){
 // Explicitly additive teaching model, no overlap or real CPU timing.
 const misses=cache(trace.offsets,{line}).misses,base=trace.count?trace.count+4:0,
 raw=trace.offsets.length*(forwarding?1:4),branch=trace.branches.filter(x=>x==="T").length*2;
 return {base,raw,branch,misses,cache:misses*5,total:base+raw+branch+misses*5};
}
export function rename(ops,initial={}){
 const mapping={...initial},rows=[];let next=0;
 for(const op of ops){
  const sources=(op.src??[]).map(name=>{if(!(name in mapping))mapping[name]=name+":initial";return mapping[name];});
  const destination=op.dest===undefined?null:"Pnew"+next++;
  if(destination!==null)mapping[op.dest]=destination;
  rows.push({sources,destination,mapping:{...mapping}});
 }
 return rows;
}
