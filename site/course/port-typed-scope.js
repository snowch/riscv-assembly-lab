// Copyright © 2026 Christopher Snow
// Exact authored positive source/linker pairs, existing one-hart typed target.
// Comparison data are never used to replace learner source or linked artifacts.
import pairs from "./port-typed-scope-data.js";
export function typedPortScope(project){
 const o=project?.buildOptions,files=project?.files;
 if(project?.entry!=="lesson.s"||files?.length!==2||o?.target!=="bare-metal"||o.hartCount!==1||
    o.march!=="rv64ima_zicsr_zifencei"||o.mabi!=="lp64"||o.assemblerRelax!==false||o.linkerRelax!==false||o.linkerScript!=="lab.ld")return null;
 const source=files.find(f=>f.name==="lesson.s")?.source,linker=files.find(f=>f.name==="lab.ld")?.source;
 const pair=pairs.find(p=>p.source===source&&p.linker===linker);
 return pair?{id:pair.id,count:pair.count,elfSHA256:pair.elfSHA256}:null;
}
export function linkedPortScope(project,elf,linked,segments){
 const scope=typedPortScope(project);if(!scope)return null;
 const symbols=[...elf.tables.values()].flat();
 const one=n=>{const found=symbols.filter(s=>s.name===n);return found.length===1?found[0]:null;};
 const names=["_start","stats","putc","inspect_result","park","before","values","end_values","after","out_before","out","out_after","stack_bottom","stack_top"];
 const found=Object.fromEntries(names.map(n=>[n,one(n)]));if(names.some(n=>!found[n]))return null;
 const a=n=>found[n].value,sec=n=>elf.sections[found[n].section],safe=n=>Number.isSafeInteger(n)&&n>=0;
 if(names.some(n=>!safe(a(n)))||elf.entry!==a("_start"))return null;
 const code=sec("_start"),data=sec("before"),stack=sec("stack_bottom");
 if(!code||code.name!==".text"||code.type!==1||(code.flags&4)!==4||!data||data.name!==".data"||data.type!==1||(data.flags&3)!==3||
    !stack||stack.name!==".stack"||stack.type!==8||(stack.flags&3)!==3||a("stack_top")-a("stack_bottom")!==4096||a("stack_top")%16!==0||
    a("stack_bottom")<stack.address||a("stack_top")>stack.address+stack.size)return null;
 const row=address=>linked.allInstructions.some(i=>Number(i.address)===address);
 const inCode=n=>sec(n)===code&&a(n)%4===0&&a(n)>=code.address&&a(n)+4<=code.address+code.size&&row(a(n));
 if(!["_start","stats","putc","inspect_result","park"].every(inCode)||a("stats")>=a("putc"))return null;
 const extent=scope.count*8;
 const widths={before:8,values:extent,end_values:0,after:8,out_before:8,out:24,out_after:8};
 for(const [n,length] of Object.entries(widths)){
   const address=a(n);
   if(sec(n)!==data||address%8!==0||address<data.address||address+length>data.address+data.size||
      !segments.some(s=>(s.flags&2)&&address>=s.address&&address+length<=s.address+s.fileSize))return null;
 }
 if(a("values")!==a("before")+8||a("end_values")!==a("values")+extent||a("after")!==a("end_values")||
    a("out_before")!==a("after")+8||a("out")!==a("out_before")+8||a("out_after")!==a("out")+24)return null;
 const word=address=>{try{return elf.view.getUint32(elf.offset(address),true);}catch{return null;}};
 if(word(a("park"))!==0x10500073||word(a("park")+4)!==0xffdff06f)return null;
 const loads=[];for(let pc=a("stats");pc<a("putc");pc+=4){
  const w=word(pc);if(w===0x00053383)loads.push({pc,rd:7});if(w===0x00053283)loads.push({pc,rd:5});
 }
 if(loads.length!==2||!loads.every(l=>row(l.pc)))return null;
 const calls=[];for(let pc=a("_start");pc<a("inspect_result");pc+=4){
  const w=word(pc);if(w===null||(w&0x7f)!==0x6f||(w>>>7&31)!==1)continue;
  const off=Number(BigInt.asIntN(21,BigInt((w>>>31)*0x100000+((w>>>21)&1023)*2+((w>>>20)&1)*2048+((w>>>12)&255)*4096)));
  if(pc+off===a("stats"))calls.push(pc);
 }
 if(calls.length!==1||!row(calls[0]+4))return null;
 return {...scope,entry:a("_start"),stats:a("stats"),returnPC:calls[0]+4,result:a("inspect_result"),park:a("park"),stackTop:a("stack_top"),stackBottom:a("stack_bottom"),
  values:a("values"),end:a("end_values"),loads,
  windows:Object.fromEntries(["before","after","out_before","out","out_after"].map(n=>[n,{address:a(n),length:widths[n]}]))};
}
