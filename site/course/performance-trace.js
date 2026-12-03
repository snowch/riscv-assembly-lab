// Copyright © 2026 Christopher Snow
// Actual capture adapter for VII. Only consecutive genuine debugger pauses
// joined by a worker Step trace count. Models never execute or time the CPU.
import {boundedDataWindow} from "./named-data-window.js";
import {linkedEncoding} from "./encoding-observation.js";
import {renderLiveStepSummary} from "./live-step-summary.js";
const symbol=(build,name)=>build?.symbols?.find(item=>item.name===name);
const hex=n=>"0x"+BigInt(n).toString(16);
const signed=n=>BigInt.asIntN(64,BigInt(n)).toString();
const reg=(row,name)=>row.registers[name]==null?null:BigInt(row.registers[name]);
const fields=w=>w==null?null:{opcode:Number(w&127n),rd:Number(w>>7n&31n),f3:Number(w>>12n&7n),rs1:Number(w>>15n&31n),rs2:Number(w>>20n&31n),f7:Number(w>>25n&127n),imm:Number(BigInt.asIntN(12,w>>20n))};
const isR=(f,rd,rs1,rs2,f7=0)=>f?.opcode===0x33&&f.f3===0&&f.f7===f7&&f.rd===rd&&f.rs1===rs1&&f.rs2===rs2;
const isI=(f,opcode,f3,rd,rs1,imm)=>f?.opcode===opcode&&f.f3===f3&&f.rd===rd&&f.rs1===rs1&&f.imm===imm;
const isBranch=(f,rs1)=>f?.opcode===0x63&&f.f3===1&&f.rs1===rs1&&f.rs2===0;
function branchTarget(row){
 const w=row.word;if(w==null||fields(w)?.opcode!==0x63)return null;
 const offset=BigInt.asIntN(13,((w>>31n&1n)<<12n)|((w>>7n&1n)<<11n)|((w>>25n&63n)<<5n)|((w>>8n&15n)<<1n));
 return row.from+offset;
}
export const hazardOperations=[{type:"ld",src:["t0"],dest:"t2"},{type:"alu",src:["t2","t1"],dest:"t3"},{type:"alu",src:["t3","t1"],dest:"t4"}];

// Restrict mappings to observed linked operations and the authored graph.
// Any unsupported edit leaves actual readings intact but disables feed.
export function mapActualTrace(type,rows,build,start,end){
 const count=rows.length,words=rows.map(r=>fields(r.word));
 if(!count||rows[0].from!==start||rows.at(-1).to!==end||
    rows.some((r,i)=>i>0&&rows[i-1].to!==r.from))return null;
 if(type==="clock")return {count};
 if(type==="pipeline")return count===4?{count}:null;
 if(type==="raw-pipeline"){
  const window=boundedDataWindow(build,"value",8);
  return window?.length===8&&rows[0]?.address===window.address&&count===3&&isI(words[0],3,3,7,5,0)&&isR(words[1],28,7,6)&&isR(words[2],29,28,6)&&rows.every(r=>r.to===r.from+4n)
   ? {count,operations:hazardOperations}:null;
 }
 if(type==="control-penalty"){
  if(count%3||count<3||count>24)return null;
  let branches="";
  for(let i=0;i<count;i+=3){
   const [a,b,c]=words.slice(i,i+3);
   if(!isI(a,0x13,0,6,6,1)||!isI(b,0x13,0,5,5,-1)||!isBranch(c,5)||branchTarget(rows[i+2])!==start||rows[i+2].from+4n!==end||
      rows[i].from!==start||rows[i].to!==start+4n||rows[i+1].to!==start+8n||
      ![start,end].includes(rows[i+2].to))return null;
   branches+=rows[i+2].to===start?"T":"N";
  }
  return /^T{0,7}N$/.test(branches)?{count,branches}:null;
 }
 if(type==="trace-cache"||type==="integrated-estimate"){
  const array=boundedDataWindow(build,"array",128);if(array?.length!==128||count!==20)return null;
  const A=array.address,offsets=[],addresses=[];let branches="";
  for(let i=0;i<count;i+=5){
   const [a,b,c,d,e]=words.slice(i,i+5),r=rows[i];
   if(!isI(a,3,3,28,5,0)||!isR(b,7,7,28)||!isR(c,5,5,29)||!isI(d,0x13,0,6,6,-1)||!isBranch(e,6)||branchTarget(rows[i+4])!==start||rows[i+4].from+4n!==end||
      r.from!==start||rows.slice(i,i+4).some(row=>row.to!==row.from+4n)||![start,end].includes(rows[i+4].to))return null;
   const address=r.address;if(address==null||address<A||address+8n>A+128n||A%32n!==0n)return null;
   offsets.push(Number(address-A));addresses.push(hex(address));branches+=rows[i+4].to===start?"T":"N";
  }
  const stride=offsets[1];if(![8,16,32].includes(stride)||offsets.some((v,i)=>v!==i*stride)||branches!=="TTTN")return null;
  return {count,baseAddress:hex(A),offsets,addresses,branches};
 }
 if(type==="issue-renaming"){
  return count===4&&isR(words[0],29,5,6,1)&&isR(words[1],30,7,28)&&isR(words[2],31,29,5)&&isR(words[3],11,30,6)&&rows.every(r=>r.to===r.from+4n)?{count}:null;
 }
 return null;
}

export function mountPerformanceTrace(lesson,onMapped){
 const root=document.getElementById("performance-trace");
 if(!root)return null;
 const get=id=>document.getElementById(id),set=(id,value)=>get(id).textContent=value;
 const apply=get("performance-use-trace");
 let build=null,activity=null,previous=null,rows=[],capturing=false,broken=false,mapped=null,identityReady=false;
 function renderRows(){
  set("performance-trace-count",String(rows.length));
  const list=get("performance-trace-rows");
  list.replaceChildren(...rows.map(row=>{
   const li=document.createElement("li");li.textContent=hex(row.from)+" → "+hex(row.to)+" · "+row.instruction+
      (row.address!=null?" · load address "+hex(row.address):"")+(row.bytes?" · observed bytes "+row.bytes:"")+(row.branch?" · actual "+row.branch+" · linked target "+hex(branchTarget(row))+" · fall-through "+hex(row.from+4n):"");return li;
  }));
 }
 function invalidate(message){
  build=activity=previous=mapped=null;rows=[];capturing=broken=identityReady=false;
  set("performance-trace-source-hash","—");set("performance-trace-build-hash","—");
  set("performance-trace-status",message);set("performance-trace-identity","No current capture.");
  renderRows();apply.disabled=true;onMapped(null);
  if(lesson.model.type!=="pipeline")renderLiveStepSummary();
 }
 function actualRow(prior,now){
  const f=fields(prior.word),address=f?.opcode===3&&f.f3===3&&f.imm===0&&f.rs1===5?reg(prior,"t0"):null;
  const memory=prior.memory;
  let bytes=null;
  if(address!=null&&memory?.address!=null&&memory.bytes){
   const offset=address-BigInt(memory.address);
   if(offset>=0n&&offset+8n<=BigInt(memory.bytes.length)){
    const selected=memory.bytes.slice(Number(offset),Number(offset)+8);
    if(selected.every(b=>Number.isInteger(b)&&b>=0&&b<=255))bytes=selected.map(b=>b.toString(16).padStart(2,"0")).join(" ");
   }
  }
  const target=branchTarget({word:prior.word,from:prior.pc});
  const branch=target!==null?(target===prior.pc+4n?"next PC ambiguous":now.pc===prior.pc+4n?"not taken":now.pc===target?"taken":"next PC outside linked branch choices"):null;
  return {from:prior.pc,to:now.pc,word:prior.word,instruction:prior.instruction,address,bytes,branch};
 }
 apply.addEventListener("click",()=>{
  if(mapped&&identityReady){onMapped(mapped);set("performance-trace-status","Current actual trace supplied explicitly to the conceptual model.");}
 });
 invalidate("Start debugging at the named body entry and Step every instruction to inspect_result; Run/Continue alone does not capture skipped steps.");
 return view=>{
  if(view.context?.id!==lesson.id||view.stale||!view.build||
     ["Stopped","Error","Could not start","Earlier result","Finished"].includes(view.badge)){
   invalidate(view.stale?"Source changed. Trace and supplied model cleared.":"No live capture. Start debugging and Step the body again.");return;
  }
  if(build!==view.build||activity!==view.activity){
   invalidate("New current build. Pause at the named body entry, then Step each actual instruction.");
   build=view.build;activity=view.activity;
   const currentBuild=build,currentActivity=activity,currentSource=view.buildSource;
   const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
   Promise.all([digest(currentSource??""),digest(JSON.stringify([currentBuild.symbols,currentBuild.dataSymbols??[],currentBuild.disassembly]))]).then(([sourceHash,linkedHash])=>{
    if(build!==currentBuild||activity!==currentActivity)return;
    identityReady=true;set("performance-trace-source-hash","Submitted source SHA-256: "+sourceHash);
    set("performance-trace-build-hash","Actual linked symbols/instruction records SHA-256: "+linkedHash);
    apply.disabled=!mapped;
   }).catch(()=>{if(build===currentBuild){set("performance-trace-build-hash","Current build identity could not be verified. Trace application disabled.");identityReady=false;apply.disabled=true;}});
  }
  if(!view.paused||view.busy||!view.state||view.pc==null||view.pauseId==null)return;
  const pc=BigInt(view.pc),evidence=linkedEncoding(build,pc),current={pc,pauseId:view.pauseId,registers:{...view.state.registers},memory:view.state.memory,
   word:evidence?.word??null,instruction:evidence?.row?.text??"Unavailable linked instruction"};
  const first=symbol(build,lesson.performanceTrace.start),last=symbol(build,"inspect_result");
  if(!first||!last){invalidate("Current build lacks the named body or result symbol. No model mapping.");return;}
  const start=BigInt(first.address),end=BigInt(last.address);
  if(previous?.pauseId!==current.pauseId){
   if(mapped&&previous?.pc===end&&pc!==end){
    rows=[];mapped=null;apply.disabled=true;onMapped(null);
    set("performance-trace-status","Stepped beyond inspect_result. Rebuild for a new complete trace.");
   }
   if(capturing&&!broken&&previous){
    const trace=view.lastStep;
    if(current.pauseId===previous.pauseId+1&&trace?.from!=null&&trace?.to!=null&&BigInt(trace.from)===previous.pc&&BigInt(trace.to)===pc&&rows.length<80){
     rows.push(actualRow(previous,current));
    }else{broken=true;mapped=null;apply.disabled=true;onMapped(null);}
   }
   if(!capturing&&pc===start&&!broken){capturing=true;rows=[];}
   previous=current;
   if(capturing&&pc===end){
    capturing=false;mapped=!broken?mapActualTrace(lesson.model.type,rows,build,start,end):null;
    apply.disabled=!mapped||!identityReady;
    set("performance-trace-status",mapped?"Complete consecutive actual body trace. Supply it to the conceptual model with Use captured trace.": "Actual result reached; body trace is incomplete or edited beyond the supported mapping. No model input available.");
   }else if(broken)set("performance-trace-status","An unobserved interval interrupted capture. Debug again and Step each body instruction.");
   else if(capturing)set("performance-trace-status","Capturing consecutive actual machine instructions to inspect_result.");
   else if(!mapped)set("performance-trace-status","Actual pause outside a complete trace. Start at the named body entry and Step to inspect_result.");
   set("performance-trace-identity","Current linked build "+build.bytes+" bytes · "+lesson.performanceTrace.start+" "+hex(start)+" · inspect_result "+hex(end)+" · pause "+current.pauseId);
   renderRows();
   if(mapped?.addresses)set("performance-trace-identity",get("performance-trace-identity").textContent+" · linked array "+mapped.baseAddress+" · actual addresses "+mapped.addresses.join(", "));
   if(mapped?.branches)set("performance-trace-identity",get("performance-trace-identity").textContent+" · actual branches "+mapped.branches);
  }
  if(lesson.model.type!=="pipeline")renderLiveStepSummary({
   current:"Actual next PC "+hex(pc)+" · "+current.instruction,
   last:rows.length?"Captured "+rows.length+" actual body instruction"+(rows.length===1?"":"s"):"",
   destination:pc===end?"Actual result: "+lesson.observe.map(name=>name+" = "+signed(current.registers[name])).join(" · "):lesson.observe.slice(0,3).map(name=>name+" = "+signed(current.registers[name])).join(" · "),
   interpretation:pc===end?"Model application is separate below.":"Step instruction to capture the next real observation."
  });
 };
}
