// Copyright © 2026 Christopher Snow
// Test-only exact Chapter VII fixture #95 8c3541af copy; no duplicate production model.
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
