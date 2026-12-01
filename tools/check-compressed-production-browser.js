// Copyright © 2026 Christopher Snow
// Technical browser test of the production course worker, with complete #99
// 9.1 source, real checkpoint and real guest. No learner route/catalogue changes.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const dir=fileURLToPath(new URL('../site/',import.meta.url));
import {readElf} from '../site/course/elf.js';
import {resolveBreakpoints} from '../site/course/debugging.js';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from './course-runner.js';
const fixture=async name=>readFile(new URL('../tests/fixtures/runtime-compressed-browser/'+name+'.s',import.meta.url),'utf8');
const base=await fixture('compressed-mixed-width');
const exercise=await fixture('compressed-mixed-width-exercise');
const repair=await fixture('compressed-mixed-width-repair');
const cases=[[7,5,-2],[3,4,-1],[-5,7,2],[31,-16,-32]].map(([a,b,c])=>({
  label:[a,b,c].join(','),source:base.replace('c.li t0,7','c.li t0,'+a).replace('addi t0,t0,5','addi t0,t0,'+b).replace('c.addi t0,-2','c.addi t0,'+c),widths:[2,4,2],values:[a,a+b,a+b+c]
}));
cases.push({label:'exercise',source:exercise,invalid:true});
cases.push({label:'repair',source:repair,widths:[4,4,2],values:[32,37,35]});
cases.push({label:'interior',source:base,breakpoint:true});
cases.push({label:'interior-only',source:base,invalidBreakpoint:true});
cases.push({label:'terminated-edit',source:cases[1].source,cancelled:true});
cases.push({label:'named-result',source:base,named:true});
const server=createServer(async (req,res)=>{
  try{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Runtime worker test</title>');return;}
    const file=resolve(dir,'.'+path);
    if(!file.startsWith(dir.endsWith(sep)?dir:dir+sep))throw new Error('invalid path');
    const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm','.ld':'text/plain'}[extname(file)]??'application/octet-stream';
    res.writeHead(200,{'Content-Type':type});res.end(await readFile(file));
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
  browser=await chromium.launch({headless:true});
  console.log('CHROMIUM',browser.version());
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const output=await page.evaluate(async ({cases})=>{
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error('missing '+path);return new Uint8Array(await r.arrayBuffer());};
    const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',objdump:'vendor/binutils/objdump.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
    const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([name,path])=>[name,await get(path)])));
    prepared.script=await (await fetch('course/user.ld')).text();
    prepared.checkpoint={metadata:await (await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
    const results=[];
    for(const c of cases){
      const worker=new Worker('/course/worker.js');
      try{
        const result=await new Promise((yes,no)=>{
          const info={label:c.label,phases:[],snapshots:[],serial:'',built:null,error:null,done:false,cancelled:false};
          const timer=setTimeout(()=>no(new Error('worker timeout '+c.label)),45000);
          const fail=message=>{clearTimeout(timer);no(new Error(c.label+': '+message));};
          worker.onerror=e=>fail(e.message);
          worker.onmessage=({data:m})=>{
            if(m.type==='error'){
              if(!c.invalid&&!c.invalidBreakpoint)fail(m.message);
              else{info.error=m.message;clearTimeout(timer);yes(info);}
            }
            if(m.type==='built')info.built={program:m.program,elf:Array.from(m.elf),disassembly:m.disassembly,allInstructions:m.allInstructions,symbols:m.symbols,entry:m.entry,lineOffset:m.lineOffset};
            if(m.type==='phase')info.phases.push(m.message);
            if(m.type==='serial')info.serial+=m.text;
            if(m.type==='snapshot'){
              info.snapshots.push({pc:m.pc,pauseId:m.pauseId,t0:m.state.registers.t0,trace:m.trace,next:m.nextInstruction});
              const count=info.snapshots.length;
              const stepCount=c.breakpoint?2:c.named?1:4;
              if(c.cancelled&&count===2){worker.terminate();info.cancelled=true;clearTimeout(timer);yes(info);}
              else if(count<stepCount)worker.postMessage({action:'step'});
              else if(count===stepCount)worker.postMessage({action:'continue'});
              else fail('unexpected additional snapshot');
            }
            if(m.type==='done'){info.done=true;clearTimeout(timer);yes(info);}
          };
          const A=results[0]?.built?.entry;
          const breakpoints=c.breakpoint?{addresses:[A+4,A+6]}:c.invalidBreakpoint?{addresses:[A+4]}:c.named?{symbols:['inspect_result']}:{symbols:[]};
          worker.postMessage({source:c.source,lesson:{id:'source-to-machine',kind:'program',language:'asm',memory:'data'},debug:true,startAtBreakpoint:!!(c.breakpoint||c.named||c.invalidBreakpoint),breakpoints,requiredResult:!!(c.breakpoint||c.named||c.invalidBreakpoint),prepared});
        });
        results.push(result);
      }finally{worker.terminate();}
    }
    return results;
  },{cases});
  for(const r of output){
    const c=cases.find(c=>c.label===r.label);
    if(c.invalid){
      assert.equal(r.built,null);assert.equal(r.snapshots.length,0);assert.match(r.error,/illegal operands|improper|invalid/i);
      console.log('ASSEMBLER_REJECTION',JSON.stringify({label:c.label,error:r.error,noSnapshot:true}));
      continue;
    }
    if(c.invalidBreakpoint){
      assert.equal(r.built,null);assert.equal(r.snapshots.length,0);assert.match(r.error,/No unique linked inspect_result instruction/);
      console.log('INTERIOR_ONLY_REJECTION',JSON.stringify({label:c.label,error:r.error,noSnapshot:true}));continue;
    }
    assert.equal(r.built.program,c.source);assert.ok(r.phases.includes('Restoring xv6 checkpoint…'));assert.equal(r.done,!c.cancelled);
    const elf=readElf(r.built.elf), A=elf.entry;
    assert.equal(A,r.built.entry);assert.equal(A,0x10000);
    assert.equal(elf.view.getUint32(48,true),0x5,'RVC and double-float ABI ELF flags');
    const attributes=elf.sections.find(x=>x.name==='.riscv.attributes');assert.ok(attributes);
    const arch=new TextDecoder().decode(elf.bytes.subarray(attributes.offset,attributes.offset+attributes.size)).match(/rv64[^\u0000]+/)?.[0];
    assert.match(arch,/\bc2p0|_c2p0(?:_|$)/);
    const widths=c.widths??[2,4,2],mapped=r.built.disassembly.slice(0,4);
    const offsets=[0];for(const width of widths)offsets.push(offsets.at(-1)+width);
    assert.deepEqual(mapped.map(x=>x.address-A),offsets);
    assert.deepEqual(mapped.slice(0,3).map(x=>x.sourceLine),[6,8,10]);assert.equal(r.built.lineOffset,0);
    for(let i=0;i<3;i++){
      const x=mapped[i],offset=elf.offset(x.address),raw=elf.bytes.subarray(offset,offset+widths[i]);
      assert.equal((raw[0]&3)===3?4:2,widths[i]);
      assert.equal(x.bytes,[...raw].map(x=>x.toString(16).padStart(2,'0')).join(' '));
    }
    const actual=r.snapshots.map(x=>Number(BigInt(x.pc))-A),values=r.snapshots.map(x=>Number(BigInt.asIntN(64,BigInt(x.t0))));
    if(c.breakpoint){assert.deepEqual(resolveBreakpoints(r.built,{addresses:[A+4,A+6]}),[BigInt(A+6)]);assert.deepEqual(resolveBreakpoints(r.built,{addresses:[A+4]}),[]);assert.deepEqual(actual,[6,8]);assert.deepEqual(values,[12,10]);}
    else if(c.named){assert.deepEqual(actual,[8]);assert.deepEqual(values,[10]);}
    else if(c.cancelled){assert.ok(r.cancelled);assert.deepEqual(actual,[0,2]);assert.equal(values[1],3);assert.equal(r.done,false);}
    else{
      assert.deepEqual(actual,offsets);assert.deepEqual(values.slice(1),c.values);
      assert.deepEqual(r.snapshots.slice(1).map(x=>x.pauseId),r.snapshots.slice(0,-1).map(x=>x.pauseId+1));
      assert.ok(r.snapshots.slice(1).every(x=>x.trace?.instruction));
      assert.equal(elf.symbols.get('inspect_result').value-A,offsets.at(-1));
    }
    assert.doesNotMatch(r.serial,/usertrap\(\)/);
    if(r.done){const serial=r.serial.replaceAll('\r',''),marker=serial.match(/workbench; echo (__COURSE_[a-z0-9]+__)/)?.[1];assert.ok(marker);assert.ok(serial.split('\n').some(x=>x.trim()===marker),'actual separate guest completion marker');}
    console.log('BROWSER_WORKER',JSON.stringify({label:c.label,elfSHA256:createHash('sha256').update(elf.bytes).digest('hex'),entry:A.toString(16),elfFlags:'0x5',elfArch:arch,mapped:mapped.slice(0,3),observed:r.snapshots,checkpointRestored:true,done:r.done,cancelled:r.cancelled,completionMarkerObserved:r.done}));
  }
  await browser.close();browser=null;
  // Independent Linux QEMU test wrapper only: actual source/operations unchanged, replace
  // xv6 exit with explicit register assertion and Linux exit(93); never learner-visible.
  const dir=await mkdtemp(join(tmpdir(),'compressed-browser-qemu-'));
  try{
    const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
    const version=spawnSync(qemu,['--version'],{encoding:'utf8'});assert.equal(version.status,0);console.log('QEMU',version.stdout.split('\n')[0]);
    for(const c of cases.filter(c=>c.values)){
      const source=c.source.replace('    li a0,0\n    li a7,2\n    ecall\n',`    li a4,${c.values.at(-1)}\n    bne t0,a4,qemu_bad\n    li a0,0\n    j qemu_exit\nqemu_bad:\n    li a0,1\nqemu_exit:\n    li a7,93\n    ecall\n`);
      const b=await build(source,{kind:'program',language:'asm'},{},'linux');
      const path=join(dir,'program.elf');await writeFile(path,b.elf,{mode:0o755});
      const result=spawnSync(qemu,['-cpu','rv64,c=true',path],{encoding:'utf8',timeout:5000});if(result.error)throw result.error;
      assert.equal(result.status,0,c.label+' '+result.stderr);console.log('QEMU_ASSERTION',JSON.stringify({label:c.label,t0:c.values.at(-1),exit:result.status}));
    }
  }finally{await rm(dir,{force:true,recursive:true});}
  console.log('SUMMARY',JSON.stringify({actualBrowserProductionWorker:output.length,realStepRuns:5,actualContinueDone:7,actualAssemblerRejected:1,interiorBreakpointRejected:1,terminatedEditedWorker:1,qemuAssertions:5}));
}finally{await browser?.close();server.close();}
