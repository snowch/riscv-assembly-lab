// Copyright © 2026 Christopher Snow
// Dedicated technical test harness, not product worker or learner integration.
importScripts('/vendor/binutils/riscv64-linux-gnu-as.js');const asFactory=Module;
importScripts('/vendor/binutils/riscv64-linux-gnu-ld.js');const ldFactory=Module;
onmessage=async({data:{unit,label,source,script}})=>{
 let vm,observedRuntimeSHA256=null,pendingProbes=null,probeSymbols=null;
 try{
  const {readElf}=await import('/course/elf.js');
  const runtime=await import('/vendor/runtime/riscv_emu_rust_wasm.js');
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw new Error(p);return new Uint8Array(await r.arrayBuffer());};
  const [ab,lb,wb]=await Promise.all(['/vendor/binutils/as-new.wasm','/vendor/binutils/ld-new.wasm','/vendor/runtime/riscv_emu_rust_wasm_bg.wasm'].map(get));
  const report=[],log=x=>report.push(x),opts={noInitialRun:true,print:log,printErr:log};
  const assembler=await asFactory({...opts,wasmBinary:ab});assembler.FS.writeFile('lesson.s',source);
  if(assembler.callMain(['-march=rv64ima_zicsr_zifencei','-mabi=lp64','-mno-relax','-g','lesson.s','-o','lesson.o']))throw Error(report.join('\n'));
  const object=assembler.FS.readFile('lesson.o').slice(),ld=await ldFactory({...opts,wasmBinary:lb});
  ld.FS.writeFile('lesson.o',object);ld.FS.writeFile('lab.ld',script);
  if(ld.callMain(['--no-relax','-T','lab.ld','lesson.o','-o','lab.elf']))throw Error(report.join('\n'));
  const elf=ld.FS.readFile('lab.elf').slice(),p=readElf(elf),s=n=>BigInt(p.symbols.get(n).value);
  const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  const h=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,'0');
  observedRuntimeSHA256=await hash(wb);
  await runtime.default({module_or_path:wb});vm=runtime.WasmRiscv.new();
  const before=vm.read_pc();vm.setup_program(elf);
  const entry=vm.read_pc();if(entry!==s('_start'))throw Error('actual ELF entry mismatch');
  const result={unit,label,sourceSHA256:await hash(new TextEncoder().encode(source)),linkerSHA256:await hash(new TextEncoder().encode(script)),elfSHA256:await hash(elf),runtimeSHA256:observedRuntimeSHA256,preSetupPC:h(before),entryPC:h(entry),serial:[],actualCheckpoint:false,info:{}};
  const drain=()=>{for(let x;(x=vm.get_output())!==0;)result.serial.push(x);};
  const regs=()=>Array.from({length:33},(_,i)=>i===32?vm.read_pc():vm.read_register(i));
  const go=addresses=>{for(let i=0;i<30;i++){if(vm.run_until_breakpoints(new BigUint64Array(addresses),100000)){drain();return regs();}drain();}throw Error('bounded actual breakpoint not reached, PC '+h(vm.read_pc()));};
  const step=()=>{vm.run_cycles(1);drain();return regs();};
  const read64=a=>{const err=new Uint8Array(1),v=vm.load_doubleword(a,err);return {error:err[0],value:h(v)};};
  const target=s('inspect_result');
  if(unit==='timer-pending-state'){
   probeSymbols=Object.fromEntries(['wait_zero_pending','zero_pending','wait_future_clear','future_clear','inspect_result'].map(n=>[n,h(s(n))]));
   pendingProbes={};
   go([s('wait_zero_pending')]);const a=step();
   pendingProbes.initial={pc:h(a[32]),mip:h(a[8]),mtime:read64(0x0200bff8n),compare:read64(0x02004000n)};
   go([s('wait_future_clear')]);const b=step();
   pendingProbes.future={pc:h(b[32]),mip:h(b[9]),mtime:read64(0x0200bff8n),compare:read64(0x02004000n)};
  }
  if(unit==='mmio-poll'){
   const a=go([s('poll_tx')]);if(a[32]!==s('poll_tx'))throw Error('actual MMIO instruction not reached');
   const x=step(),y=step(),z=step();step();
   result.info={lsrSample:h(x[6]),mask:h(y[6]),writeAddress:h(z[5]),writeByte:Number(z[10]&255n)};
  }
  if(unit==='trap-save-restore'){
   const a=go([s('handler')]);let z;
   for(let i=0;i<5;i++)z=step();
   const saved=Array.from({length:4},(_,i)=>read64(z[2]+BigInt(i*8)));
   const mret=s('park')-4n,b=go([mret]),after=step();
   result.info={handlerPC:h(a[32]),incoming:[a[5],a[6],a[7],a[28]].map(h),saved,mcause:h(b[9]),mepc:h(b[18]),mretPC:h(mret),resumedPC:h(after[32]),preMret:[b[5],b[6],b[7],b[28]].map(h),resumed:[after[5],after[6],after[7],after[28]].map(h),compare:read64(0x02004000n)};
  }
  let z;
  if(unit==='uart-timer-counter'){
   let hits=0;
   for(let i=0;i<(label==='stalled-missing-increment'?8:12);i++){
    z=go([s('handler'),target]);if(z[32]===target)break;hits++;
   }
   result.info={actualIrqEntries:hits,compare:read64(0x02004000n)};
   if(label==='stalled-missing-increment'){result.info.boundedNoResult=z[32]!==target;result.serialHex=result.serial.map(x=>x.toString(16).padStart(2,'0')).join('');result.lastPC=h(z[32]);postMessage(result);return;}
  }else z=go([target]);
  if(z[32]!==target)throw Error('actual inspect_result not reached');
  result.actualCheckpoint=true;result.resultPC=h(target);result.registers=Object.fromEntries(z.slice(0,32).map((x,i)=>['x'+i,h(x)]));
  if(unit==='single-hart-lr-regression')result.info={counterReadback:read64(s('counter'))};
  if(unit==='timer-pending-state')result.info={compareReadback:read64(0x02004000n),pendingProbes,probeSymbols};
  if(unit==='timer-compare'){
   result.info={mtimeStart:h(z[8]),compare:h(z[9]),mtimeObserved:h(z[18]),readback:read64(0x02004000n)};
   step();step();result.info.disarmedReadback=read64(0x02004000n);
  }
  // The actual UART holding register can still have the final byte pending
  // at the result. Preserve the exact checkpoint, then separately continue
  // the visible program toward park and allow bounded device ticks.
  drain();result.serialAtResultHex=result.serial.map(x=>x.toString(16).padStart(2,'0')).join('');
  if(['boot-print','mmio-poll','uart-timer-counter'].includes(unit)){
   if(unit==='uart-timer-counter'){result.info.postDisarmIrq=vm.run_until_breakpoints(new BigUint64Array([s('handler')]),100000);drain();}
   else vm.run_cycles(1000);drain();result.afterDrainPC=h(vm.read_pc());
  }
  result.serialHex=result.serial.map(x=>x.toString(16).padStart(2,'0')).join('');
  postMessage(result);
 }catch(e){postMessage({unit,label,error:String(e.stack??e),runtimeSHA256:observedRuntimeSHA256,pendingProbes,probeSymbols,pc:vm?'0x'+vm.read_pc().toString(16):null});}
 finally{vm?.free();}
};
