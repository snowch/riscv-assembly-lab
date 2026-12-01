// Copyright © 2026 Christopher Snow
// Technical test harness for separately visible complete C and assembly files.
// Not a course/product worker, no learner route or hidden execution code.
importScripts('/vendor/binutils/riscv64-linux-gnu-as.js');
const asFactory=Module;
importScripts('/vendor/binutils/riscv64-linux-gnu-ld.js');
const ldFactory=Module;
onmessage=async({data:{source,csource,mode}})=>{
 try{
  const {compileObject}=await import('/course/compiler.js');
  const {buildProgram}=await import('/build.js');
  const {readElf}=await import('/course/elf.js');
  const {replaceGuestFile}=await import('/filesystem.js');
  const {createXv6}=await import('/xv6-checkpoint.mjs');
  const runtime=await import('/vendor/runtime/riscv_emu_rust_wasm.js');
  const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path);return new Uint8Array(await r.arrayBuffer());};
  const paths={as:'/vendor/binutils/as-new.wasm',ld:'/vendor/binutils/ld-new.wasm',compiler:'/vendor/compiler/tcc.wasm',runtime:'/vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'/images/kernel',disk:'/images/fs.img'};
  const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
  const script=await(await fetch('/course/user.ld')).text();
  const checkpoint=mode==='restored'?{metadata:await(await fetch('/images/boot-checkpoint.json')).json(),bytes:await get('/images/boot-checkpoint.bin')}:null;
  const obj=await compileObject(prepared.compiler,csource,'bridge.c');
  const built=await buildProgram(source,{...prepared,script,debug:true,objects:{'bridge.o':obj.bytes}},{as:asFactory,ld:ldFactory},'caller.s');
  const parsed=readElf(built.elf),sym=n=>BigInt(parsed.symbols.get(n).value);
  const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  await runtime.default({module_or_path:prepared.runtime});
  const machine=await createXv6(runtime,{kernel:prepared.kernel,disk:prepared.disk,runtimeBytes:prepared.runtime,checkpoint,runDisk:replaceGuestFile(prepared.disk,'workbench',built.elf)});
  const vm=machine.vm;
  const h=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,'0');
  let serial='',sent=false;
  try{
   const drain=()=>{for(let x;(x=vm.get_output())!==0;)if(x!==13)serial+=String.fromCharCode(x);};
   for(let i=0;i<1200;i++){
    if(sent&&vm.run_until_breakpoints(new BigUint64Array([BigInt(parsed.entry)]),100000))break;
    if(!sent)vm.run_cycles(100000);drain();
    if(!sent&&serial.endsWith('$ ')){for(const x of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(x);sent=true;}
   }
   if(vm.read_pc()!==BigInt(parsed.entry))throw new Error('actual guest never entered');
   const rows=[];let savedFs0=null;
   for(const name of ['before_c','asm_entry','asm_saved','asm_return','after_c']){
    const pc=sym(name);let reached=false;
    for(let i=0;i<1200&&!reached;i++)reached=vm.run_until_breakpoints(new BigUint64Array([pc]),100000);
    if(!reached||vm.read_pc()!==pc)throw new Error('actual boundary not reached: '+name);
    const fp=vm.read_user_fp_state();if(fp.length!==35)throw new Error('actual raw user state unavailable');
    const sp=vm.read_register(2);
    rows.push({name,pc:h(pc),sp:h(sp),ra:h(vm.read_register(1)),s2:h(vm.read_register(18)),fa0:h(fp[13]),fa1:h(fp[14]),fs0:h(fp[11]),fs1:h(fp[12]),ft0:h(fp[3])});
    if(name==='asm_saved'){const error=new Uint8Array(1);savedFs0=h(vm.load_doubleword(sp+8n,error));if(error[0])throw new Error('actual stack slot inaccessible');}
   }
   for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__\n');i++){vm.run_cycles(100000);drain();}
   postMessage({mode,restored:machine.restored,objectSHA256:await hash(obj.bytes),objectFlags:new DataView(obj.bytes.buffer,obj.bytes.byteOffset).getUint32(48,true),elfSHA256:await hash(built.elf),sourceSHA256:await hash(new TextEncoder().encode(source)),csourceSHA256:await hash(new TextEncoder().encode(csource)),savedFs0,rows,serial,done:serial.includes('\n__COURSE_DONE__\n')});
  }finally{vm.free();}
 }catch(e){postMessage({error:String(e.stack??e)});}
};
