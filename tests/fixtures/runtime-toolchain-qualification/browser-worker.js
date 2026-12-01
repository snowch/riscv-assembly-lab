// Copyright © 2026 Christopher Snow
// Technical browser fixture, NOT a product worker or learner-facing feature.
// All inputs, options and object names are explicit in the test payload.
importScripts('/vendor/binutils/riscv64-linux-gnu-as.js');
const createAssembler=Module;
importScripts('/vendor/binutils/riscv64-linux-gnu-ld.js');
const createLinker=Module;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof bytes==='string'?new TextEncoder().encode(bytes):bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16);
onmessage=async({data})=>{
 try{
  const {assets,cases}=data;
  const {compileObject}=await import('/course/compiler.js');
  const {readElf}=await import('/course/elf.js');
  const runtime=await import('/vendor/runtime/riscv_emu_rust_wasm.js');
  const {replaceGuestFile}=await import('/filesystem.js');
  const {createXv6}=await import('/xv6-checkpoint.mjs');
  const {observedBytes}=await import('/course/debugging.js');
  await runtime.default({module_or_path:assets.runtime});
  const modules={as:await WebAssembly.compile(assets.as),ld:await WebAssembly.compile(assets.ld)};
  function cached(factory,module,print){
   return factory({noInitialRun:true,print,printErr:print,instantiateWasm(imports,receive){const instance=new WebAssembly.Instance(module,imports);receive(instance,module);return instance.exports;}});
  }
  const results=[];
  for(const c of cases){
   const logs=[],log=x=>logs.push(x),objects={};
   for(const [name,source] of Object.entries(c.sources)){
    const obj=name.replace(/\.[sc]$/,'.o');
    if(name.endsWith('.c'))objects[obj]=(await compileObject(assets.compiler,source,name)).bytes;
    else{
     const as=await cached(createAssembler,modules.as,log);
     as.FS.writeFile(name,source);
     const a=as.callMain(['-march=rv64gc','-mabi=lp64d',c.relaxAsm?'-mrelax':'-mno-relax','-g',name,'-o',obj]);
     if(a)throw new Error(logs.join('\n'));objects[obj]=as.FS.readFile(obj).slice();
    }
   }
   const link=await cached(createLinker,modules.ld,log),script=c.script??assets.script;
   const scriptName=c.script?'layout.ld':'user.ld';
   for(const [name,bytes] of Object.entries(objects))link.FS.writeFile(name,bytes);
   link.FS.writeFile(scriptName,script);
   const args=[c.relaxLink?'--relax':'--no-relax','--require-defined=_start','-T',scriptName,...Object.keys(objects),'-o','program.elf'];
   let status;try{status=link.callMain(args);}catch{status=1;}
   const result={name:c.name,status,logs:logs.join('\n'),sourceHashes:Object.fromEntries(await Promise.all(Object.entries(c.sources).map(async([n,s])=>[n,await hash(s)]))),objectHashes:Object.fromEntries(await Promise.all(Object.entries(objects).map(async([n,s])=>[n,await hash(s)]))),scriptHash:await hash(script)};
   if(status){results.push(result);continue;}
   const elfBytes=link.FS.readFile('program.elf').slice(),elf=readElf(elfBytes);
   result.elfSha256=await hash(elfBytes);
   const symbol=name=>BigInt(elf.symbols.get(name).value);
   const machine=await createXv6(runtime,{kernel:assets.kernel,disk:assets.disk,runtimeBytes:assets.runtime,checkpoint:assets.checkpoint,runDisk:replaceGuestFile(assets.disk,'workbench',elfBytes)});
   const vm=machine.vm;result.restored=machine.restored;
   try{
    let serial='',sent=false;
    const drain=()=>{for(let x;(x=vm.get_output())!==0;)if(x!==13)serial+=String.fromCharCode(x);};
    const pause=symbol(c.pause??'inspect_result');let arrived=false;
    for(let i=0;i<1200;i++){
     if(sent&&vm.run_until_breakpoints(new BigUint64Array([pause]),100000)){arrived=true;break;}
     if(!sent)vm.run_cycles(100000);
     drain();
     if(!sent&&serial.endsWith('$ ')){for(const x of new TextEncoder().encode('workbench; echo __BROWSER90_DONE__\n'))vm.put_input(x);sent=true;}
    }
    if(!arrived)throw new Error('Did not reach '+c.name+', '+serial.slice(-400));
    const snapshot=()=>({pc:h(vm.read_pc()),ra:h(vm.read_register(1)),a0:h(vm.read_register(10)),s1:h(vm.read_register(9)),s2:h(vm.read_register(18)),s3:h(vm.read_register(19)),s4:h(vm.read_register(20)),t0:h(vm.read_register(5)),t1:h(vm.read_register(6))});
    result.before=snapshot();
    if(c.name.startsWith('relax')){
     result.call=h(symbol('call_site'));result.returnHere=h(symbol('return_here'));result.target=h(symbol('increment'));
     for(let i=0;i<(c.relaxLink?1:2);i++)vm.run_cycles(1);
     result.afterCall=snapshot();
     if(!vm.run_until_breakpoints(new BigUint64Array([symbol('return_here')]),100000))throw new Error('return not reached');
     result.returned=snapshot();vm.run_cycles(1);
    }else if(c.name==='layout'){
     const addr=symbol('buffer');result.bufferBefore=observedBytes(vm,addr,16);vm.run_cycles(1);result.bufferAfter=observedBytes(vm,addr,16);
    }
    result.after=snapshot();
    for(let i=0;i<1200&&!serial.includes('\n__BROWSER90_DONE__');i++){vm.run_cycles(100000);drain();}
    result.done=serial.includes('\n__BROWSER90_DONE__');result.serial=serial;
   }finally{vm.free();}
   results.push(result);
  }
  postMessage({results});
 }catch(e){postMessage({error:e.stack??String(e)});}
};
