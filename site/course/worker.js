// Copyright © 2026 Christopher Snow
// Each job owns a fresh machine; the runner supplies prepared tool modules.
importScripts("../vendor/binutils/riscv64-linux-gnu-as.js");
const createAssembler = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-ld.js");
const createLinker = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-objdump.js");
const createObjdump = Module;
let projectOperation = null, projectCapture = null, projectModule = null, projectIdentity = null,
  runtimeContext = null;
let singleReservationIdentity=null,staticFenceIdentity=null,typedBootIdentity=null,typedBootEntry=null;
let typedTimerIdentity=null,typedTimerCheckpoint=null;
let timerInterruptIdentity=null,timerInterruptCheckpoint=null,timerInterruptTrace=null;
let storageIdentity=null,storageCheckpoint=null,storageTrace=null;
let portIdentity=null,portCheckpoint=null,portTrace=null;
let pair = null, pairIdentity = null, selectedHart = 0, pairTurn = 0,
  pairSteps = 0, pairEvents = [], pairEventsTruncated = false, pairPastResult = false, pairSkipBreak = null;
const send = (type, data = {}) => postMessage({ type, ...data,
  ...(projectOperation !== null ? {projectOperation} : {}) });
let vm,
  built,
  lesson,
  mode = "idle",
  stage = "boot",
  pending = "",
  token = "",
  outputBytes = 0,
  uartTextSupported = true,
  activeStarted = 0,
  stopped = false,
  stepCount = 0,
  pauseId = 0,
  initialSp = null,
  initialPc = null,
  inspection,
  breakpointSelection = {},
  selectedBreakpoints = [],
  watches = [],
  pendingStep = null,
  startAtBreakpoint = false,
  fpIdentity = null;
let decoder = new TextDecoder();
const text = (value) =>
  "0x" + BigInt.asUintN(64, BigInt(value)).toString(16).padStart(16, "0");
async function loadLinkerScript(path) {
  const r = await fetch(path);
  if (!r.ok)
    throw new Error(
      `Could not load ${path} (HTTP ${r.status}). Retry Build & Run.`,
    );
  return r.text();
}
function drainBytes() {
  const bytes = [];
  let c;
  while ((c = vm.get_output()) !== 0) bytes.push(c);
  return new Uint8Array(bytes);
}
function drain() {
  return decoder.decode(drainBytes(), { stream: true });
}
const qualifiedUartText = b => b === 10 || b === 13 || (b >= 32 && b <= 126);
function freeMachine() {
  const current = vm;
  vm = null;
  current?.free();
  const previousPair=pair;
  pair=null;
  previousPair?.free();
}
function finish(error) {
  if (stopped) return;
  try { freeMachine(); } catch (cleanupError) { error ??= cleanupError; }
  if (!error && projectCapture) {
    // The program has genuinely finished. Only the immutable assembly
    // capture remains; another link/run always creates a fresh machine.
    mode = "project-ready";
    send("done", {retainProjectCapture:true});
    return;
  }
  stopped = true;
  mode = "finished";
  projectCapture = null;
  if (error) send("error", { message: error.message || String(error) });
  else send("done");
}
// 12.5 fixed documented compare readback, only for the validated current
// ordinary timer fixture at its actual result and disarm boundaries.
function timerCompareReadback(){
  const error=new Uint8Array(1);
  const value=vm.load_doubleword(0x02004000n,error);
  return {error:error[0],value:error[0]===0?text(value):null};
}

// The ordinary exact timer handler is observed only at its linked entry,
// saved-frame and return boundaries. All readings are current architectural
// registers or the four fixed words of the validated linked stack frame.
function irqRegisters(){
  return {t0:text(vm.read_register(5)),t1:text(vm.read_register(6)),t2:text(vm.read_register(7)),
    t3:text(vm.read_register(28)),sp:text(vm.read_register(2))};
}
function irqAfterExecution(){
  if(!timerInterruptIdentity)return;
  const scope=built.timerInterruptScope,trace=timerInterruptTrace,pc=vm.read_pc();
  if(trace.pendingReturn){
    trace.pendingReturn=false;
    trace.trap.resumed={pc:text(pc),registers:irqRegisters()};
  }
  if(pc===BigInt(scope.handler)){
    if(++trace.handlerEntries>(scope.kind==="trap"?1:scope.count))
      throw Error("Unexpected extra ordinary handler entry; no completed normal result.");
    trace.entries.push({pc:text(pc),s0:text(vm.read_register(8))});
    if(scope.kind==="trap")trace.trap={handlerPC:text(pc),incoming:irqRegisters()};
  }
  if(scope.kind!=="trap"||!trace.trap)return;
  if(pc===BigInt(scope.saved)){
    const sp=vm.read_register(2),top=BigInt(scope.stackTop);
    const fixedFrame=sp===top-32n&&BigInt(trace.trap.incoming.sp)===top&&sp>=BigInt(scope.stackBottom);
    trace.trap.saved={pc:text(pc),sp:text(sp),words:fixedFrame?Array.from({length:4},(_,i)=>{
      const error=new Uint8Array(1),value=vm.load_doubleword(sp+BigInt(i*8),error);
      return {error:error[0],value:error[0]===0?text(value):null};
    }):null};
  }
  if(pc===BigInt(scope.mret)){
    trace.trap.beforeReturn={pc:text(pc),registers:irqRegisters(),
      cause:text(vm.read_register(9)),mepc:text(vm.read_register(18))};
    trace.pendingReturn=true;
  }
}
function irqInternalBreakpoints(){
  if(!timerInterruptIdentity)return [];
  const scope=built.timerInterruptScope;
  return (scope.kind==="trap"?[scope.handler,scope.saved,scope.mret]:[scope.handler]).map(BigInt);
}
function irqParkObservation(pc,extra={}){
  if(!timerInterruptCheckpoint)return null;
  const scope=built.timerInterruptScope;
  return {...timerInterruptIdentity,phase:"park",pc,checkpointPauseId:timerInterruptCheckpoint.pauseId,
    checkpointPC:timerInterruptCheckpoint.pc,handlerEntries:timerInterruptTrace.handlerEntries,
    compareReadback:scope.kind==="counter"&&scope.count===0?null:timerCompareReadback(),...extra};
}

// Ordinary 12.2/12.3 named allocated words only. No generic memory or
// device observation is exposed by this opt-in.
function storageWords(){
  return built.storageScope.words.map(binding=>{
    const bytes=inspection.observedBytes(vm,BigInt(binding.address),binding.extent);
    return {...binding,address:text(binding.address),bytes,
      value:bytes.length===8&&bytes.every(b=>Number.isInteger(b)&&b>=0&&b<=255)?
        text(bytes.reduce((n,b,i)=>n|(BigInt(b)<<BigInt(i*8)),0n)):null};
  });
}
function storageHeld(){
  return storageIdentity&&built.storageScope.held&&vm.read_pc()===BigInt(built.storageScope.result);
}
function storageUart(){
  return storageIdentity&&built.storageScope.kind==="uart";
}
// Observe each fixed authored UART instruction by executing one real step.
// The LSR sample is the actual result of the authored LBU; the write operand
// is captured before the actual SB executes. Never read the holding register.
function storageUartPoints(){
  if(!storageUart())return [];
  const s=built.storageScope;return [s.lsr,s.mask,s.branch,s.write].map(BigInt);
}
function storageUartArrival(){
  if(!storageUart())return;
  const scope=built.storageScope,pc=vm.read_pc();
  const kind=["lsr","mask","branch","write"].find(k=>BigInt(scope[k])===pc);
  storageTrace.pending=kind?{kind,pc:text(pc),t0:text(vm.read_register(5)),t1:text(vm.read_register(6)),a0:text(vm.read_register(10))}:null;
}
function storageUartAfterStep(){
  if(!storageUart())return;
  const before=storageTrace.pending,after=vm.read_pc(),scope=built.storageScope;
  if(before){
    const event={kind:before.kind,from:before.pc,to:text(after)};
    if(before.kind==="lsr"&&BigInt(before.t0)===0x10000000n&&after===BigInt(scope.mask))
      Object.assign(event,{address:text(BigInt(before.t0)+5n),sample:text(vm.read_register(6)),width:1});
    else if(before.kind==="mask"&&after===BigInt(scope.branch))
      Object.assign(event,{sample:before.t1,mask:0x20,result:text(vm.read_register(6))});
    else if(before.kind==="branch"&&(after===BigInt(scope.lsr)||after===BigInt(scope.write)))
      Object.assign(event,{value:before.t1,taken:after===BigInt(scope.lsr)});
    else if(before.kind==="write"&&BigInt(before.t0)===0x10000000n&&after===BigInt(scope.write)+4n)
      Object.assign(event,{address:before.t0,byte:Number(BigInt(before.a0)&255n),width:1,executed:true});
    else throw Error("Unexpected transition in the fixed ordinary UART instruction sequence.");
    if(storageTrace.events.length<256)storageTrace.events.push(event);
    else storageTrace.truncated=true;
  }
  storageUartArrival();
}
function storageParkObservation(pc){
  if(!storageCheckpoint)return null;
  return {...storageIdentity,phase:"park",pc,checkpointPauseId:storageCheckpoint.pauseId,checkpointPC:storageCheckpoint.pc,
    ...(storageUart()?{observedBytes:outputBytes,supported:uartTextSupported}: {})};
}
// Exact, ordinary 14.6 port: internal linked boundary observations only.
// Input loads are actual instruction steps at the two validated linked PCs.
const portSaved=[8,9,18,19,20,21,22,23,24,25,26,27];
function portRegisters(){
 return {sp:text(vm.read_register(2)),ra:text(vm.read_register(1)),saved:portSaved.map(i=>text(vm.read_register(i)))};
}
function portInternalBreakpoints(){
 if(!portIdentity||portTrace.returned)return [];
 const s=built.portScope;
 return [...(!portTrace.entry?[s.stats]:[]),s.returnPC,...s.loads.map(l=>l.pc)].map(BigInt);
}
function portArrival(){
 if(!portIdentity)return;
 const s=built.portScope,t=portTrace,pc=vm.read_pc();
 if(pc===BigInt(s.stats)&&!t.entry){
   const a0=vm.read_register(10),a1=vm.read_register(11),a2=vm.read_register(12);
   if(a0!==(s.count?BigInt(s.values):0n)||a1!==BigInt(s.count)||a2!==BigInt(s.windows.out.address)||
      vm.read_register(2)!==BigInt(s.stackTop)||vm.read_register(1)!==BigInt(s.returnPC))
     throw Error("Current ordinary port call did not match its linked input and stack contract.");
   t.entry={pc:text(pc),a0:text(a0),a1:text(a1),a2:text(a2),...portRegisters()};
 }
 if(pc===BigInt(s.returnPC)&&t.entry&&!t.returned){
   t.returned={pc:text(pc),...portRegisters()};
 }
 if(!t.returned&&!t.pending){
   const load=s.loads.find(l=>BigInt(l.pc)===pc);
   if(load){
     const address=vm.read_register(10);
     if(!t.entry||s.count===0||address<BigInt(s.values)||address+8n>BigInt(s.end)||address%8n!==0n||t.reads.length>=s.count+1)
       throw Error("Current ordinary port input-load contract unavailable.");
     t.pending={pc,address,rd:load.rd};
   }
 }
}
function portAfterStep(){
 if(!portIdentity)return;
 const t=portTrace,p=t.pending;
 if(p){
  if(vm.read_pc()!==p.pc+4n)throw Error("Current ordinary port load transition unavailable.");
  t.reads.push({pc:text(p.pc),address:text(p.address),value:text(vm.read_register(p.rd))});t.pending=null;
 }
 portArrival();
}
function portResult(registers){
 const s=built.portScope,t=portTrace;
 const expected=s.count?s.count+1:0,distinct=new Set(t.reads.map(r=>r.address));
 if(!t.entry||!t.returned||t.reads.length!==expected||distinct.size!==s.count)
   throw Error("Current ordinary port ABI/load evidence incomplete; no result claim.");
 const windows={};
 for(const [name,binding] of Object.entries(s.windows)){
  const bytes=inspection.observedBytes(vm,BigInt(binding.address),binding.length);
  if(bytes.length===binding.length&&bytes.every(v=>Number.isInteger(v)&&v>=0&&v<=255))windows[name]={address:text(binding.address),bytes};
 }
 return {case:s.id,count:s.count,entry:t.entry,returned:t.returned,reads:t.reads.slice(),windows,
   s0:registers.s0,s1:registers.s1,s2:registers.s2,sp:registers.sp,uartBytes:t.uartBytes.slice()};
}
function portParkObservation(pc){
 if(!portCheckpoint)return null;
 return {...portIdentity,phase:"park",pc,checkpointPauseId:portCheckpoint.pauseId,checkpointPC:portCheckpoint.pc,
   uartBytes:portTrace.uartBytes.slice()};
}
function finishPark() {
  if(typedTimerIdentity&&built.timerScope&&vm.read_pc()===BigInt(built.timerScope.park)){
    const pc=text(vm.read_pc());
    // An actual result snapshot is required before a post-disarm observation.
    // No extra CPU instructions or generic device/memory probes are needed.
    send("park",{arrivalPC:pc,afterPC:pc,timerObservation:typedTimerCheckpoint?{
      ...typedTimerIdentity,phase:"park",pc,checkpointPauseId:typedTimerCheckpoint.pauseId,
      checkpointPC:typedTimerCheckpoint.pc,compareReadback:timerCompareReadback()
    }:null});
  }
  const irqCounter=timerInterruptIdentity&&built.timerInterruptScope.kind==="counter";
  if(storageIdentity&&!storageUart()&&!built.storageScope.held){
    const pc=text(vm.read_pc());
    send("park",{arrivalPC:pc,afterPC:pc,storageObservation:storageParkObservation(pc)});
  }
  if(timerInterruptIdentity&&!irqCounter){
    const pc=text(vm.read_pc());
    send("park",{arrivalPC:pc,afterPC:pc,timerInterruptObservation:irqParkObservation(pc)});
  }
  // #108 12.1 explicit project: the final emitted UART byte can be pending
  // at park. Tick only at that actual boundary, bounded; no OS exit claim.
  if (built.buildOptions && (lesson.id === "boot-print"||irqCounter||storageUart()||portIdentity)) {
    const arrivalPC = vm.read_pc();
    // The authored 12.1 park is exactly the visible WFI/self-loop. Do not
    // continue running arbitrary edited code beyond a declared park label.
    const at = address => built.allInstructions.find(i => BigInt(i.address) === address)?.text.trim();
    const jump = at(arrivalPC + 4n)?.match(/^(?:j\s+|jal\s+zero,\s*)([0-9a-f]+)(?:\s+<[^>]+>)?$/i);
    if (at(arrivalPC) !== "wfi" || !jump || BigInt("0x" + jump[1]) !== arrivalPC)
      throw new Error("The visible park must wait and loop back to park to finish UART output.");
    const drainCycles = 1000;
    const extraHandler=irqCounter?vm.run_until_breakpoints(new BigUint64Array([BigInt(built.timerInterruptScope.handler)]),drainCycles):null;
    if(!irqCounter)vm.run_cycles(drainCycles);
    consume();
    if(extraHandler===true)throw Error("Unexpected handler entry during the bounded normal park observation.");
    if (stopped) return;
    const afterPC = vm.read_pc();
    if (afterPC !== arrivalPC && afterPC !== arrivalPC + 4n)
      throw new Error("Execution did not remain in the visible park loop.");
    send("park", { arrivalPC: text(arrivalPC), afterPC: text(afterPC), drainCycles, ...(typedBootIdentity?{bootObservation:{...typedBootIdentity,entryPC:typedBootEntry,observedBytes:outputBytes,supported:uartTextSupported}}:{}),
      ...(storageUart()?{storageObservation:storageParkObservation(text(arrivalPC))}:{}),
      ...(portIdentity?{portObservation:portParkObservation(text(arrivalPC))}:{}),
      ...(irqCounter?{timerInterruptObservation:irqParkObservation(text(arrivalPC),{observedBytes:outputBytes,supported:uartTextSupported,
        boundedParkHandlerObserved:extraHandler,observationCycles:drainCycles,
        ...(built.timerInterruptScope.count>0?{postDisarmHandlerObserved:extraHandler}:{})})}:{}) });
  }
  finish();
}
function consume() {
  // The approved 12.1 text path counts the actual nonzero bytes returned
  // by the runtime, not a re-encoding of display text. NUL is the API's
  // empty sentinel; this is deliberately not a general raw-byte recorder.
  if (built.buildOptions && (lesson.id === "boot-print"||timerInterruptIdentity&&built.timerInterruptScope.kind==="counter"||storageUart()||portIdentity)) {
    const bytes = drainBytes();
    if (!bytes.length) return;
    outputBytes += bytes.length;
    if(portIdentity)portTrace.uartBytes.push(...bytes);
    if (outputBytes > 65536) throw new Error("Stopped at the 64 KiB console output limit.");
    uartTextSupported = uartTextSupported && bytes.every(qualifiedUartText);
    const chunk = Array.from(bytes, b => qualifiedUartText(b) ? String.fromCharCode(b)
      : "\\x" + b.toString(16).padStart(2, "0")).join("");
    send("serial", { text: chunk });
    send("output", { text: chunk, uartObservation: { observedBytes: outputBytes, supported: uartTextSupported } });
    return;
  }
  const chunk = drain();
  if (!chunk) return;
  outputBytes += chunk.length;
  if (outputBytes > 65536)
    throw new Error("Stopped at the 64 KiB console output limit.");
  send("serial", { text: chunk });
  if (built.park !== undefined) {
    send("output", { text: chunk.replaceAll("\r", "") });
    return;
  }
  pending += chunk.replaceAll("\r", "");
  if (stage === "boot" && pending.endsWith("$ ")) {
    pending = "";
    stage = "echo";
    mode = lesson.debug ? "seek" : "fast";
    for (const byte of new TextEncoder().encode(`workbench; echo ${token}\n`))
      vm.put_input(byte);
  }
  if (stage === "echo") {
    const end = pending.indexOf("\n");
    if (end >= 0) {
      pending = pending.slice(end + 1);
      stage = "program";
    }
  }
  if (stage !== "program") return;
  const end = pending.indexOf(token);
  if (end >= 0) {
    send("output", { text: pending.slice(0, end) });
    finish();
    return;
  }
  let keep = 0;
  for (let n = 1; n < token.length && n <= pending.length; n++)
    if (pending.endsWith(token.slice(0, n))) keep = n;
  const safe = pending.length - keep;
  if (safe) {
    send("output", { text: pending.slice(0, safe) });
    pending = pending.slice(safe);
  }
}
// Explicit technical opt-in only; current learner routes do not request it.
// The runtime returns no retained physical values outside actual RV64 User FS.
function currentUserFp(pc) {
  const identity = { ...fpIdentity, pc, pauseId };
  if (mode !== "paused")
    return { ...identity, available: false, reason: "not-current-pause" };
  if (typeof vm.read_user_fp_state !== "function")
    return { ...identity, available: false, reason: "runtime-unsupported" };
  const raw = vm.read_user_fp_state();
  if (raw.length !== 35)
    return { ...identity, available: false, reason: "not-current-user-fp-state" };
  const [fs, fcsr, addressSpace, ...registers] = raw;
  return {
    ...identity,
    available: true,
    source: "architectural-user-fpr",
    fs: Number(fs),
    fcsr: text(fcsr),
    frm: Number((fcsr >> 5n) & 7n),
    fflags: Number(fcsr & 31n),
    addressSpace: text(addressSpace),
    registers: registers.map(text),
  };
}
async function sha256(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
}
// The selected cumulative runtime owns both real harts and shared RAM.
// This scheduler serializes real ISA steps; it never simulates an AMO value
// or claims hardware timing. Only actual linked named data is sampled.
function pairWord(name,width=8) {
  const symbol=built.project?.dataSymbols?.find(s=>s.name===name);
  if(!symbol||symbol.address%8!==0||!built.segments.some(s=>(s.flags&2)&&symbol.address>=s.address&&symbol.address+width<=s.address+s.memorySize))return null;
  const address=BigInt(symbol.address),value=pair.read_ram(address);
  return value===undefined?null:{address:text(address),value:text(BigInt.asUintN(width*8,value)),
    bytes:Array.from({length:width},(_,i)=>Number((value>>BigInt(i*8))&255n))};
}
function pairDiagnostic(){
  return lesson.id==="reservation-retry"&&built.project?.entry==="lesson-failure-diagnostic.s"&&
    lesson.projectDrafts?.diagnostic?.entry===built.project.entry;
}
function pairHandshake(){
  // The authored diagnostic places two ordinary uint32 words together
  // at one aligned, file-backed 8-byte RAM window. Observe that exact
  // linked window, not an unaligned doubleword or invented done flags.
  const ready=pairWord("ready"),done=built.project?.dataSymbols?.find(s=>s.name==="done");
  if(!ready||!done||BigInt(done.address)!==BigInt(ready.address)+4n)return null;
  const raw=BigInt(ready.value);
  return {...ready,ready:text(raw&0xffffffffn),done:text((raw>>32n)&0xffffffffn)};
}
function pairRegisters(raw) {
  if(raw.length!==38)throw Error("Selected hart architectural snapshot unavailable.");
  return Object.fromEntries(lesson.registerNames.map((name,i)=>[name,text(raw[6+i])]));
}
function pairInstruction(pc){return built.allInstructions.find(i=>BigInt(i.address)===pc)?.text??null;}
function pairSnapshot(when,trace=null) {
  const raw=[pair.snapshot(0),pair.snapshot(1)];
  const harts=raw.map((r,hart)=>{
    if(r[1]!==BigInt(hart))throw Error("Selected hart identity unavailable.");
    return {hart,pc:text(r[0]),hartId:text(r[1]),registers:pairRegisters(r),
      ...(["reservation-retry","shared-counter-repair"].includes(lesson.id)?{reservation:{active:r[4]===1n,address:r[4]===1n?text(r[5]):null}}:{})};
  });
  const actual=harts[selectedHart],counter=pairWord(lesson.id==="rvwmo-message-passing"?"received":"counter"),diagnostic=pairDiagnostic(),done=diagnostic?null:pairWord("done");
  const lock=lesson.id==="lock-acquire-release"?pairWord("lock",4):null;
  const memory={address:counter?.address??text(built.data),bytes:counter?[...counter.bytes,...Array(56).fill(null)]:Array(64).fill(null)};
  send("snapshot",{state:{registers:actual.registers,memory,initial:{sp:null,pc:text(built.entry)},
    stack:{address:actual.registers.sp,bytes:Array(64).fill(null)},watches:[],
    pairObservation:{...pairIdentity,pauseId,selectedHart,peerPolicy:"both-paused",harts,counter,done,...(lesson.id==="lock-acquire-release"?{lock}:{}),
      events:pairEvents.slice(),eventsTruncated:pairEventsTruncated,...(diagnostic?{diagnostic:true,handshake:pairHandshake()}:{} )}},
    pc:actual.pc,pauseId,when,trace,nextInstruction:pairInstruction(raw[selectedHart][0]),complete:false});
}
function pairAdvance(hart) {
  const before=pair.snapshot(hart),peer=pair.snapshot(1-hart),pc=before[0],instruction=pairInstruction(pc);
  if(!instruction)throw Error("No linked instruction at selected hart PC.");
  const op=instruction.trim(),counter=pairWord(lesson.id==="rvwmo-message-passing"?"received":"counter"),lock=lesson.id==="lock-acquire-release"?pairWord("lock",4):null;
  const reservation=["reservation-retry","shared-counter-repair"].includes(lesson.id);
  // Recognize actual linked instructions and actual effective address, not
  // learner source spelling. Only the previously qualified named words.
  const reg=name=>lesson.registerNames.indexOf(name),raw=(snapshot,name)=>snapshot[6+reg(name)];
  const at=(word,snapshot,base)=>word&&reg(base)>=0&&raw(snapshot,base)===BigInt(word.address);
  const atomic=op.match(/^(amoadd\.d\.aqrl|lr\.d\.aq|sc\.d\.rl|amoswap\.w\.aq|amoswap\.w\.rl)\s+(\w+),(?:(\w+),)?\((\w+)\)$/);
  const loadStore=op.match(/^(ld|sd)\s+(\w+),0\((\w+)\)$/);
  let kind=null,rd=null,rs=null,lockKind=false;
  if(atomic&&reg(atomic[2])>=0&&(!atomic[3]||reg(atomic[3])>=0)){
    const [,mnemonic,destination,operand,base]=atomic;
    if(at(counter,before,base)){
      kind=mnemonic==="amoadd.d.aqrl"?"amoadd":reservation&&mnemonic==="lr.d.aq"?"lr":reservation&&mnemonic==="sc.d.rl"?"sc":null;
    }else if(at(lock,before,base)){
      kind=mnemonic==="amoswap.w.aq"?"acquire":mnemonic==="amoswap.w.rl"?"release":null;
      lockKind=kind!==null;
    }
    rd=destination;rs=operand;
  }else if(loadStore&&reg(loadStore[2])>=0&&at(counter,before,loadStore[3])){
    kind=loadStore[1]==="ld"?"read":"store";rd=loadStore[2];
  }
  if(!pair.step(hart))throw Error("Selected hart cannot advance.");
  pairSteps++;
  const after=pair.snapshot(hart),peerAfter=pair.snapshot(1-hart);
  // A valid successful SC, or the separate diagnostic's ordinary
  // shared store, may clear the matching peer reservation without peer execution. Keep all
  // peer PC/clock/register/CSR state and reservation address strictly held.
  const committedSharedWrite=(kind==="sc"&&rd!=="zero"&&raw(after,rd)===0n)||(pairDiagnostic()&&kind==="store");
  const peerReservationCleared=committedSharedWrite&&peer[4]===1n&&
    peer[5]===BigInt(counter.address)&&peerAfter[4]===0n&&peerAfter[5]===peer[5];
  if(peer.length!==peerAfter.length||peer.some((v,i)=>v!==peerAfter[i]&&!(i===4&&peerReservationCleared)))
    throw Error("Peer architectural state did not remain stopped during the selected ISA step.");
  if(kind&&pairEvents.length<256){
    const observed=lockKind?pairWord("lock",4):pairWord(lesson.id==="rvwmo-message-passing"?"received":"counter"),memory=lockKind?lock:counter;
    pairEvents.push({hart,kind,pc:text(pc),afterPC:text(after[0]),oldMemory:memory.value,
      newMemory:observed?.value??null,returned:["store","sc","release"].includes(kind)||rd==="zero"?null:text(raw(after,rd)),
      ...(lesson.id==="lock-acquire-release"&&!lockKind?{lockAtAccess:lock?.value??null}:{}),
      ...(kind==="lr"?{reservationActive:after[4]===1n,reservationAddress:after[4]===1n?text(after[5]):null}:{}),
      ...(kind==="sc"?{status:rd==="zero"?null:text(raw(after,rd)),candidate:text(raw(before,rs)),peerReservationCleared}:{}),
      ...(kind==="store"&&pairDiagnostic()?{peerReservationCleared}:{} )});
  }
  else if(kind)pairEventsTruncated=true;
  if(pairSteps>100000)throw Error("Stopped at the bounded two-hart step limit.");
  return {from:text(pc),to:text(after[0]),instruction,hart};
}
function pairResultPC(){return BigInt(built.symbols.find(s=>s.name==="inspect_result")?.address??-1);}
function pairAtPark(hart){return built.park!==undefined&&pair.snapshot(hart)[0]===BigInt(built.park);}
function pairTick(){
  for(let i=0;i<32;i++){
    const pc0=pair.snapshot(0)[0];
    if(!pairPastResult&&pc0===pairResultPC()){
      selectedHart=0;paused("Both harts paused at actual hart 0 inspect_result");return;
    }
    if(pairAtPark(0)&&pairAtPark(1)){finish();return;}
    const hart=pairTurn;pairTurn=1-hart;
    if(pairAtPark(hart))continue;
    const pc=pair.snapshot(hart)[0];
    if(!pairPastResult&&hart===selectedHart&&selectedBreakpoints.includes(pc)&&pc!==pairSkipBreak){
      paused("Both harts paused before the selected linked instruction");return;
    }
    pairAdvance(hart);
    if(hart===selectedHart)pairSkipBreak=null;
  }
  schedule();
}
let statsOutputSampler=null,statsIdentity=null;
let asciiRunRevision=null,asciiOutputSampler=null,elfStackSampler=null,elfStackIdentity=null,ecallWriteSampler=null,ecallWriteIdentity=null,processSampler=null,processIdentity=null;
function snapshot(when, trace = null) {
  if(pair){pairSnapshot(when,trace);return;}
  const registers = Object.fromEntries(
    lesson.registerNames.map((name, i) => [name, text(vm.read_register(i))]),
  );
  if (initialSp === null) initialSp = registers.sp;
  const detail = (staticFenceIdentity||typedBootIdentity||typedTimerIdentity||timerInterruptIdentity||storageIdentity||portIdentity)?{stack:{address:text(vm.read_register(2)),bytes:[]},watches:[]}:inspection.inspectionState(vm, built, watches);
  const processObservation=processSampler?.({lesson,binding:built.processBinding,registers,pc:vm.read_pc(),runRevision:asciiRunRevision,pauseId,identity:processIdentity});
  const ecallWrite=ecallWriteSampler?.({lesson,binding:built.ecallWriteBinding,registers,pc:vm.read_pc(),runRevision:asciiRunRevision,pauseId,identity:ecallWriteIdentity,trace});
  const elfStack=elfStackSampler?.({lesson,binding:built.elfStackBinding,registers,entry:{pc:initialPc,sp:initialSp},pc:vm.read_pc(),runRevision:asciiRunRevision,pauseId,identity:elfStackIdentity,observe:(address,count)=>inspection.observedBytes(vm,address,count)});
  const asciiOutput=asciiOutputSampler?.({lesson,binding:built.asciiOutputBinding,registers,pc:vm.read_pc(),runRevision:asciiRunRevision,pauseId,observe:(address,count)=>inspection.observedBytes(vm,address,count)});
  const statsOutput=statsOutputSampler?.({lesson,binding:built.statsOutputBinding,identity:statsIdentity,pc:vm.read_pc(),runRevision:asciiRunRevision,pauseId,observe:(address,count)=>inspection.observedBytes(vm,address,count)});
  const address =
    lesson.memory === "stack" ? vm.read_register(2) : BigInt(built.data);
  const bytes = (staticFenceIdentity||typedBootIdentity||typedTimerIdentity||timerInterruptIdentity||storageIdentity||portIdentity)?[]:
    lesson.memory === "stack"
      ? detail.stack.bytes
      : inspection.observedBytes(vm, address);
  const complete =
    lesson.kind !== "program" && vm.read_pc() === BigInt(built.end);
  let nextInstruction = null;
  if (!complete) {
    vm.disassemble_next_instruction();
    nextInstruction = drain().trim();
  }
  const pc = text(vm.read_pc());
  let singleReservation=null;
  if(singleReservationIdentity){
    const binding=built.project?.singleCounter,atResult=built.symbols.some(s=>s.name==="inspect_result"&&BigInt(s.address)===vm.read_pc());
    let counter=null;
    if(atResult&&binding?.extent===8&&BigInt(registers.s1)===BigInt(binding.address)){
      const bytes=inspection.observedBytes(vm,BigInt(binding.address),8);
      if(bytes.length===8&&bytes.every(b=>Number.isInteger(b)&&b>=0&&b<=255))
        counter={address:text(binding.address),bytes,value:text(bytes.reduce((n,b,i)=>n|(BigInt(b)<<BigInt(i*8)),0n))};
    }
    singleReservation={...singleReservationIdentity,pauseId,pc,atResult,counter};
  }
  let timerObservation=null;
  if(typedTimerIdentity&&built.timerScope){
    const atResult=BigInt(pc)===BigInt(built.timerScope.result);
    timerObservation={...typedTimerIdentity,phase:"pause",pauseId,pc,atResult};
    if(atResult){
      Object.assign(timerObservation,{delta:built.timerScope.delta,s0:registers.s0,s1:registers.s1,s2:registers.s2,compareReadback:timerCompareReadback()});
      typedTimerCheckpoint={pauseId,pc};
    }
  }
  let timerInterruptObservation=null;
  if(timerInterruptIdentity){
    const scope=built.timerInterruptScope,atResult=BigInt(pc)===BigInt(scope.result);
    timerInterruptObservation={...timerInterruptIdentity,phase:"pause",pauseId,pc,atResult};
    if(atResult){
      Object.assign(timerInterruptObservation,{kind:scope.kind,delta:scope.delta,s0:registers.s0,s1:registers.s1,s2:registers.s2,sp:registers.sp,
        handlerEntries:timerInterruptTrace.handlerEntries,entries:timerInterruptTrace.entries,
        compareReadback:scope.kind==="counter"&&scope.count===0?null:timerCompareReadback(),
        ...(scope.kind==="trap"?{trap:timerInterruptTrace.trap}:{count:scope.count,observedBytes:outputBytes,supported:uartTextSupported})});
      timerInterruptCheckpoint={pauseId,pc};
    }
  }
  let storageObservation=null;
  if(storageIdentity){
    const scope=built.storageScope,atResult=BigInt(pc)===BigInt(scope.result);
    storageObservation={...storageIdentity,phase:"pause",pauseId,pc,atResult};
    if(atResult){
      Object.assign(storageObservation,{kind:scope.kind,sp:registers.sp,
        ...(scope.kind==="startup"?{s0:registers.s0,s1:registers.s1,s2:registers.s2,entry:storageTrace.entry,words:storageWords()}:
          scope.kind==="placement"?{t0:registers.t0,t1:registers.t1,t2:registers.t2,t3:registers.t3,entry:storageTrace.entry,words:storageWords(),held:true}:
          {events:storageTrace.events,truncated:storageTrace.truncated,observedBytes:outputBytes,supported:uartTextSupported})});
      storageCheckpoint={pauseId,pc};
    }
  }
  let portObservation=null;
  if(portIdentity){
    const atResult=BigInt(pc)===BigInt(built.portScope.result);
    portObservation={...portIdentity,phase:"pause",pauseId,pc,atResult};
    if(atResult){Object.assign(portObservation,portResult(registers));portCheckpoint={pauseId,pc};}
  }
  const bootObservation=typedBootIdentity?{...typedBootIdentity,entryPC:typedBootEntry,pauseId,pc,observedBytes:outputBytes,supported:uartTextSupported}:null;
  const staticFence=staticFenceIdentity&&built.staticFence?{
    ...staticFenceIdentity,pauseId,pc,atResult:BigInt(pc)===BigInt(built.staticFence.result),
    ...(trace&&BigInt(trace.from)===BigInt(built.staticFence.fence)&&/fence\.i/i.test(trace.instruction)&&BigInt(trace.to)===BigInt(built.staticFence.fence)+4n?{executedFence:{from:trace.from,to:trace.to}}:{})
  }:null;
  send("snapshot", {
    state: {
      registers,
      memory: { address: text(address), bytes },
      initial: { sp: initialSp, pc: initialPc },
      ...(lesson.id === "program-structure" && Number.isSafeInteger(built.messageAddress) && Number.isSafeInteger(built.messageLength) && built.messageLength >= 0 ? { message: { address: text(built.messageAddress), length: built.messageLength, bytes: inspection.observedBytes(vm, BigInt(built.messageAddress), Math.min(built.messageLength, 64)) } } : {}),
      ...detail,
      ...(asciiOutput?{asciiOutput}:{}),
      ...(statsOutput?{statsOutput}:{}),
      ...(elfStack?{elfStack}:{}),
      ...(ecallWrite?{ecallWrite}:{}),
      ...(processObservation?{processObservation}:{}),
      ...(fpIdentity ? { fpObservation: currentUserFp(pc) } : {}),
      ...(singleReservation?{singleReservation}:{}),
      ...(staticFence?{staticFence}:{}),
      ...(bootObservation?{bootObservation}:{}),
      ...(timerObservation?{timerObservation}:{}),
      ...(timerInterruptObservation?{timerInterruptObservation}:{}),
      ...(storageObservation?{storageObservation}:{}),
      ...(portObservation?{portObservation}:{}),
    },
    pc,
    pauseId,
    when,
    trace,
    nextInstruction,
    complete,
  });
}
function paused(when, trace = null) {
  mode = "paused";
  pauseId++;
  snapshot(when, trace);
  send("phase", { phase: "paused", message: when });
}
function insideText(pc) {
  return built.text.some((s) => pc >= BigInt(s.start) && pc < BigInt(s.end));
}
function step() {
  if (mode !== "paused" || stopped) return;
  if(staticFenceIdentity&&built.staticFence&&vm.read_pc()===BigInt(built.staticFence.result)||storageHeld())return;
  try {
    if(pair){
      if(pairAtPark(selectedHart))throw Error("Selected hart is parked; select the other hart or Continue.");
      if(selectedHart===0&&pair.snapshot(0)[0]===pairResultPC())pairPastResult=true;
      const trace=pairAdvance(selectedHart);
      paused("Selected hart stepped; peer remained stopped",trace);return;
    }
    if (++stepCount > 10000)
      throw new Error("Step limit reached. Stop and start a fresh run.");
    const before = vm.read_pc();
    vm.disassemble_next_instruction();
    const instruction = drain().trim();
    // Capture the service number before executing a real ecall. The return
    // observation must not infer the requested service from post-call registers.
    const syscall = /\becall\b/i.test(instruction) ? text(vm.read_register(17)) : null;
    storageUartArrival();portArrival();
    vm.run_cycles(1);
    storageUartAfterStep();portAfterStep();
    irqAfterExecution();
    // A user ecall enters xv6. Returning to user text or completing exit can
    // take several chunks; neither is an execution fault or a new user step.
    if (
      built.park === undefined &&
      !insideText(vm.read_pc()) &&
      /\becall\b/i.test(instruction)
    ) {
      pendingStep = { before, instruction, syscall };
      mode = "step-system-call";
      activeStarted = performance.now();
      send("phase", { phase: "running", message: "Executing system call…" });
      schedule();
      return;
    }
    if (built.park === undefined && !insideText(vm.read_pc()))
      vm.run_until_breakpoints(new BigUint64Array(built.breakpoints), 1000000);
    consume();
    if (stopped) return;
    if (built.park !== undefined && vm.read_pc() === BigInt(built.park)&&!staticFenceIdentity&&!storageHeld()) finishPark();
    else observeStep(before, instruction, syscall);
  } catch (error) {
    finish(error);
  }
}
function observeStep(before, instruction, syscall = null) {
  const after = vm.read_pc();
  if (!insideText(after))
    throw new Error(
      built.park === undefined
        ? "Execution left the user program before reaching another instruction. Inspect the serial log."
        : "Execution left the program’s code. Check the startup, addresses and jumps.",
    );
  const trace = { from: text(before), to: text(after), instruction, ...(syscall !== null ? { syscall } : {}) };
  if (lesson.kind !== "program" && after === BigInt(built.end)) {
    snapshot("After the last lesson instruction", trace);
    mode = "fast";
    activeStarted = performance.now();
    schedule();
  } else paused("After one machine instruction", trace);
}
let scheduled = false;
function schedule() {
  if (scheduled || stopped) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    tick();
  }, 0);
}
function tick() {
  if (stopped || mode === "paused" || mode === "project-ready" || mode === "building") return;
  try {
    if (performance.now() - activeStarted > 30000)
      throw new Error(
        "Stopped after 30 seconds of active execution. Check the loop or use Stop.",
      );
    if(pair){pairTick();return;}
    if (mode === "step-system-call") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array(built.breakpoints),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        const { before, instruction, syscall } = pendingStep;
        pendingStep = null;
        observeStep(before, instruction, syscall);
        if (mode === "paused") return;
      }
    } else if (mode === "seek") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array([BigInt(built.entry)]),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        if (lesson.kind !== "program" && built.entry === built.end) {
          snapshot("No lesson instructions; at the reporting checkpoint");
          mode = "fast";
        } else {
          initialSp = text(vm.read_register(2));
          initialPc = text(vm.read_pc());
          if (
            startAtBreakpoint &&
            selectedBreakpoints.length &&
            !selectedBreakpoints.includes(vm.read_pc())
          ) {
            mode = "continue";
          } else {
            paused(
              startAtBreakpoint && selectedBreakpoints.includes(vm.read_pc())
                ? "Breakpoint reached, before this instruction"
                : lesson.kind === "program"
                  ? "Before the program entry instruction"
                  : "Before the first lesson instruction",
            );
            return;
          }
        }
      }
    } else if (built.park !== undefined) {
      const park = BigInt(built.park);
      const breakpoints = mode === "continue" ? selectedBreakpoints : [];
      let found;
      if(portIdentity&&portTrace.pending){
        vm.run_cycles(1);portAfterStep();found=breakpoints.includes(vm.read_pc())||vm.read_pc()===park;
      }else if(storageUart()&&storageTrace.pending){
        vm.run_cycles(1);storageUartAfterStep();
        found=breakpoints.includes(vm.read_pc())||vm.read_pc()===park;
      }else if(timerInterruptIdentity&&timerInterruptTrace.pendingReturn){
        // The linked ordinary mret is the next actual instruction. One real
        // step preserves its resumed PC instead of skipping it in a chunk.
        vm.run_cycles(1);
        found=breakpoints.includes(vm.read_pc())||vm.read_pc()===park;
      }else{
        found=vm.run_until_breakpoints(new BigUint64Array([park,...breakpoints,...irqInternalBreakpoints(),...storageUartPoints(),...portInternalBreakpoints()]),100000);
        storageUartArrival();portArrival();
      }
      irqAfterExecution();
      consume();
      if (!insideText(vm.read_pc()))
        throw new Error(
          "Execution left the program’s code. Check the startup, addresses and jumps.",
        );
      if (vm.read_pc() === park) {
        if(staticFenceIdentity||storageHeld())paused("At linked inspect_result; Stop to end the held checkpoint.");else finishPark();
        return;
      }
      if (found&&(!timerInterruptIdentity&&!storageUart()&&!portIdentity||breakpoints.includes(vm.read_pc()))) {
        paused("Breakpoint reached, before this instruction");
        return;
      }
    } else if (mode === "continue") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array(
          lesson.kind === "program"
            ? selectedBreakpoints
            : [...selectedBreakpoints, BigInt(built.end)],
        ),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        if (lesson.kind !== "program" && vm.read_pc() === BigInt(built.end)) {
          snapshot("After the last lesson instruction");
          mode = "fast";
        } else {
          paused("Breakpoint reached, before this instruction");
          return;
        }
      }
    } else {
      vm.run_cycles(100000);
      consume();
    }
    schedule();
  } catch (error) {
    finish(new Error("CPU stopped. " + (error.message || String(error))));
  }
}
function configureRun(data) {
  breakpointSelection = data.breakpoints ?? {};
  watches = Array.isArray(data.watches) ? data.watches.slice(0, 8) : [];
  startAtBreakpoint = !!data.startAtBreakpoint;
  lesson.debug = !!data.debug;
}
async function publishBuild(data) {
  built.breakpoints = built.allInstructions.map((i) => BigInt(i.address));
  selectedBreakpoints = inspection.resolveBreakpoints(
    built,
    breakpointSelection,
  );
  if (data.requiredResult) {
    // The single-file learner's visible result label must also be unique.
    // The real assembler may accept repeated labels at the same address; its
    // ELF symbol table alone cannot distinguish those direct definitions.
    const resultName = breakpointSelection.symbols?.[0];
    const repeated = !data.project && lesson.kind === "program" && lesson.language === "asm" &&
      inspection.directAssemblyLabelCount(data.source, resultName) > 1;
    if (repeated) throw new Error("No unique linked inspect_result instruction. More than one direct source definition of the result label. Keep one definition, then Run to result again.");
    if (selectedBreakpoints.length !== 1)
      throw new Error("No unique linked inspect_result instruction. Restore or repair the result label, then Run to result again.");
  }
  // Existing explicit technical FP opt-in; never retain a prior build reading.
  fpIdentity = data.observeUserFp === true && data.debug === true && data.projectMode !== "link" && lesson.kind === "program" && !runtimeContext.bareMetal
    ? { runId: crypto.randomUUID(), elfSHA256: await sha256(built.elf), programSHA256: await sha256(new TextEncoder().encode(built.program)) }
    : null;
  pairIdentity=data.project?.buildOptions?.hartCount===2&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),
      projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),
      projectOperation}:null;
  singleReservationIdentity=lesson.id==="reservation-retry"&&lesson.singleReservationReference&&data.project?.buildOptions?.hartCount===1&&
    data.project?.entry===lesson.projectDrafts?.single?.entry&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  staticFenceIdentity=lesson.staticFenceReference&&lesson.id==="fence-i-local"&&built.staticFence&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  typedBootIdentity=lesson.id==="boot-print"&&lesson.typedBootReference&&data.project?.buildOptions?.hartCount===1&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  typedBootEntry=null;
  typedTimerIdentity=lesson.id==="timer-compare"&&lesson.typedTimerReference===true&&built.timerScope&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  typedTimerCheckpoint=null;
  timerInterruptIdentity=lesson.typedTimerInterruptReference===true&&["trap-save-restore","uart-timer-counter"].includes(lesson.id)&&built.timerInterruptScope&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  timerInterruptCheckpoint=null;timerInterruptTrace=timerInterruptIdentity?{handlerEntries:0,entries:[],trap:null,pendingReturn:false}:null;
  storageIdentity=lesson.typedStorageReference===true&&["startup-storage","linker-placement","mmio-poll"].includes(lesson.id)&&built.storageScope&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  storageCheckpoint=null;storageTrace=storageIdentity?{entry:null,pending:null,events:[],truncated:false}:null;
  portIdentity=lesson.id==="port-statistics"&&lesson.typedPortReference===true&&built.portScope&&projectMode(data)==="run"
    ?{runId:crypto.randomUUID(),elfSHA256:await sha256(built.elf),projectSHA256:await sha256(new TextEncoder().encode(JSON.stringify(projectModule.validateProject(data.project)))),projectOperation}:null;
  portCheckpoint=null;portTrace=portIdentity?{entry:null,returned:null,pending:null,reads:[],uartBytes:[]}:null;
  if(statsOutputSampler){
    asciiRunRevision=data.asciiRunRevision;
    const digest=text=>sha256(new TextEncoder().encode(text));
    statsIdentity={source:await digest(data.source),elf:await sha256(built.elf)};
    if(data.project){
      const {readElf}=await import("./elf.js"),{linkedStatsOutput}=await import("./array-statistics-observation.js");
      const snapshot=projectModule.validateProject(data.project);
      built.statsOutputBinding=linkedStatsOutput(lesson,readElf(built.elf),built.segments,snapshot.files.map(f=>f.name));
      statsIdentity={source:await digest(snapshot.files.find(f=>f.name===snapshot.entry).source),elf:await sha256(built.elf),
        linker:await digest(snapshot.files.find(f=>f.name===snapshot.buildOptions.linkerScript).source),
        projectSHA256:await digest(JSON.stringify(snapshot)),files:await Promise.all(snapshot.files.map(async f=>({name:f.name,sha256:await digest(f.source)}))),projectOperation};
    }
  }
  if(elfStackSampler||ecallWriteSampler||processSampler){
    const identity={source:await sha256(new TextEncoder().encode(data.source)),elf:await sha256(built.elf)};
    if(elfStackSampler)elfStackIdentity=identity;else if(ecallWriteSampler)ecallWriteIdentity=identity;else processIdentity=identity;
  }
  send("built", {
    ...(timerInterruptIdentity?{timerInterruptIdentity}:{}),
    ...(storageIdentity?{storageIdentity}:{}),
    ...(portIdentity?{portIdentity}:{}),
    ...(typedTimerIdentity?{typedTimerIdentity}:{}),
    ...(typedBootIdentity?{typedBootIdentity}:{}),
    ...(staticFenceIdentity?{staticFenceIdentity}:{}),
    ...(singleReservationIdentity?{singleReservationIdentity}:{}),
    ...(pairIdentity?{pairIdentity}:{}),
    ...(fpIdentity ? { fpIdentity } : {}),
    ...(runtimeContext.explicitBareMetal ? { project: {
      target: "bare-metal",
      files: { "lesson.s": built.program, "lab.ld": runtimeContext.linkerScript },
      buildOptions: built.buildOptions,
    } } : {}),
    ...(projectCapture ? {retainProjectCapture:true} : {}),
    bytes: built.elf.length,
    ...(projectCapture || runtimeContext.bareMetal || lesson.datapathModel || lesson.statsReference || lesson.elfStackReference || lesson.ecallWriteReference || lesson.processReference || ["source-to-machine", "focus-on-instructions"].includes(lesson.id) ? { elf: built.elf } : {}),
    objectBytes: built.objectBytes,
    ...(built.project ? { project: built.project } : {}),
    ...(lesson.inspectObject ? {objectInspection:built.objectInspection,objectInspectionError:built.objectInspectionError,elf:built.elf} : {}),
    elfMetadata: built.elfMetadata,
    diagnostics: built.diagnostics,
    program: built.program,
    disassembly: built.disassembly,
    segments: built.segments,
    entry: built.entry,
    lineOffset: built.lineOffset,
    messageAddress: built.messageAddress,
    messageLength: built.messageLength,
    allInstructions: built.allInstructions,
    symbols: built.symbols,
    end: built.end,
    data: built.data,
    hasDataSymbol: built.hasDataSymbol,
    ...(built.dataSymbols?{dataSymbols:built.dataSymbols}:{}),
    ...(built.asciiOutputBinding?{asciiOutputBinding:built.asciiOutputBinding}:{}),
    ...(built.statsOutputBinding?{statsOutputBinding:built.statsOutputBinding,statsIdentity}:{}),
    ...(built.elfStackBinding?{elfStackBinding:built.elfStackBinding,elfStackIdentity}:{}),
    ...(built.ecallWriteBinding?{ecallWriteBinding:built.ecallWriteBinding,ecallWriteIdentity}:{}),
    ...(built.processBinding?{processBinding:built.processBinding,processIdentity}:{}),
  });
}
async function beginBuiltRun(data, context) {
  const {runtime, filesystem, assets, kernel, disk, bareMetal} = context;
  await runtime.default({
    module_or_path: assets.modules.runtime,
  });
  activeStarted = performance.now();
  if(pairIdentity){
    if(typeof runtime.ChapterXHartPair?.load!=="function")throw Error("Selected two-hart runtime unavailable.");
    pair=runtime.ChapterXHartPair.load(built.elf);
    selectedHart=pairTurn=pairSteps=0;pairEvents=[];pairEventsTruncated=false;pairPastResult=false;pairSkipBreak=null;
    if(lesson.debug&&!startAtBreakpoint){paused("Both harts paused before startup");return;}
    mode="continue";
    send("phase",{phase:"running",message:"Running serialized actual hart steps…"});
  } else if (bareMetal) {
    vm = runtime.WasmRiscv.new();
    vm.setup_program(built.elf);
    if(typedBootIdentity)typedBootEntry=text(vm.read_pc());
    if(portIdentity&&vm.read_pc()!==BigInt(built.portScope.entry))throw Error("Actual direct port entry does not match the current linked ELF.");
    if(storageIdentity&&built.storageScope.words){
      if(vm.read_pc()!==BigInt(built.storageScope.entry))throw Error("Actual startup entry does not match the current linked ELF.");
      storageTrace.entry={pc:text(vm.read_pc()),words:storageWords()};
    }
    if (
      lesson.debug &&
      (!startAtBreakpoint ||
        !selectedBreakpoints.length ||
        selectedBreakpoints.includes(vm.read_pc()))
    ) {
      paused("Before the first startup instruction");
      return;
    }
    mode = lesson.debug ? "continue" : "fast";
    send("phase", { phase: "running", message: "Booting the bare-metal ELF…" });
  } else {
    const { createXv6 } = await import("../xv6-checkpoint.mjs");
    const machine = await createXv6(runtime, {
      kernel, disk, runtimeBytes: assets.runtime, checkpoint: assets.checkpoint,
      runDisk: filesystem.replaceGuestFile(disk, "workbench", built.elf),
    });
    vm = machine.vm;
    token = "__COURSE_" + crypto.randomUUID().replaceAll("-", "") + "__";
    mode = "boot";
    send("phase", { phase: "running", message: machine.restored ? "Restoring xv6 checkpoint…" : "Starting xv6…" });
  }
  schedule();
}
function currentAssemblyIdentity(project) {
  const snapshot = projectModule.validateProject(project);
  if (!snapshot.buildOptions) throw new Error("Explicit project options are required.");
  // The only permitted relink change is the actual linker relaxation choice.
  return projectModule.projectAssemblyIdentity(snapshot);
}
function projectMode(data) {
  const requested = data.projectMode ?? "run";
  if (!["assemble","link","run"].includes(requested))
    throw new Error("Choose Assemble, Link, or Run for the current explicit project.");
  return requested;
}
async function completeProjectMode(data) {
  const requested = projectMode(data);
  if (requested === "assemble") {
    const assembly = await projectModule.inspectAssembledProject(projectCapture);
    mode = "project-ready";
    send("project-ready", {stage:"assembled",assembly,retainProjectCapture:true});
    return;
  }
  built = await projectModule.linkProject(projectCapture,{linkerRelax:data.project.buildOptions.linkerRelax});
  if(requested==="run"&&lesson.id==="timer-compare"&&lesson.typedTimerReference===true&&!built.timerScope)
    throw new Error("Current timer source has no verified linked result and disarm boundary.");
  if(requested==="run"&&lesson.typedTimerInterruptReference===true&&["trap-save-restore","uart-timer-counter"].includes(lesson.id)&&!built.timerInterruptScope)
    throw new Error("Current ordinary timer source has no verified linked handler, stack and result boundaries.");
  if(requested==="run"&&lesson.typedPortReference===true&&lesson.id==="port-statistics"&&(!built.portScope||built.project.artifact?.elf?.sha256!==built.portScope.elfSHA256))throw Error("Current exact port source has no verified qualified linked ELF and ordinary boundaries.");
  if(requested==="run"&&lesson.typedStorageReference===true&&["startup-storage","linker-placement","mmio-poll"].includes(lesson.id)&&!built.storageScope)
    throw new Error("Current ordinary source has no verified linked allocation/result boundaries.");
  if (requested === "run" && lesson.staticFenceReference && !built.staticFence) throw new Error("Current static fixture has no verified linked FENCE.I and held result checkpoint.");
  if (requested === "run" && runtimeContext.bareMetal && (!built.park || built.park === built.entry ||
      !built.text.some(({start,end})=>built.park>=start&&built.park<end)))
    throw new Error("Define park on an instruction after startup, where the hart can wait.");
  // A link-only preview has no runtime breakpoint or PC observations.
  await publishBuild(requested === "link" ? {...data,requiredResult:false} : data);
  if (requested === "link") {
    const assembly = await projectModule.inspectAssembledProject(projectCapture);
    mode = "project-ready";
    send("project-ready",{stage:"linked",assembly,retainProjectCapture:true});
    return;
  }
  await beginBuiltRun(data,runtimeContext);
}
function resetForRelink(data) {
  freeMachine();
  built = null;
  stage = "boot";
  pending = token = "";
  outputBytes = stepCount = 0;
  decoder = new TextDecoder();
  fpIdentity = pairIdentity = singleReservationIdentity = staticFenceIdentity = typedBootIdentity = null;typedBootEntry=null;
  typedTimerIdentity=typedTimerCheckpoint=null;
  timerInterruptIdentity=timerInterruptCheckpoint=timerInterruptTrace=null;
  storageIdentity=storageCheckpoint=storageTrace=null;
  portIdentity=portCheckpoint=portTrace=null;
  uartTextSupported = true;
  initialSp = initialPc = pendingStep = null;
  stopped = false;
  mode = "building";
  configureRun(data);
}
onmessage = async ({ data }) => {
  if (data.action === "project-relink") {
    // No second start can mutate an active session. Relink carries a new
    // operation identity so late observations cannot update the new result.
    if (!Number.isSafeInteger(data.projectOperation) ||
        data.projectOperation <= projectOperation) return;
    projectOperation = data.projectOperation;
    try {
      if (!projectCapture || !["paused","project-ready"].includes(mode) || stopped)
        throw new Error("Assemble a current project before relinking.");
      if (data.lesson?.id !== lesson.id || data.lesson?.kind !== lesson.kind ||
          data.lesson?.target !== lesson.target || projectIdentity !== currentAssemblyIdentity(data.project) ||
          projectMode(data) === "assemble")
        throw new Error("Project files or assembly options changed. Assemble the current source again.");
      projectModule.validateProjectRequest(data.project,lesson,projectMode(data));
      resetForRelink(data);
      send("phase",{phase:"building",message:"Relinking captured project objects…"});
      await completeProjectMode(data);
    } catch (error) { finish(error); }
    return;
  }
  if (projectOperation !== null && data.action && data.projectOperation !== projectOperation) return;
  if (data.action === "breakpoints") {
    breakpointSelection = data.selection ?? {};
    if (built && inspection)
      selectedBreakpoints = inspection.resolveBreakpoints(
        built,
        breakpointSelection,
      );
    return;
  }
  if (data.action === "watches") {
    watches = Array.isArray(data.watches) ? data.watches.slice(0, 8) : [];
    return;
  }
  if (data.action === "select-hart") {
    if(pair&&mode==="paused"&&!stopped&&[0,1].includes(data.hart)){
      selectedHart=data.hart;pairSnapshot("Selected hart changed; both harts remain paused");
    }
    return;
  }
  if (data.action === "inspect") {
    if (mode === "paused" && !stopped) {
      try {
        snapshot("Observed at the current pause");
      } catch (error) {
        finish(error);
      }
    }
    return;
  }
  if (data.action === "step") {
    step();
    return;
  }
  if (data.action === "continue") {
    if (mode === "paused") {
      if(staticFenceIdentity&&built.staticFence&&vm.read_pc()===BigInt(built.staticFence.result)||storageHeld())return;
      if(pair){
        if(pair.snapshot(0)[0]===pairResultPC())pairPastResult=true;
        pairSkipBreak=pair.snapshot(selectedHart)[0];
      }
      mode = "continue";
      activeStarted = performance.now();
      send("phase", {
        phase: "running",
        message: "Running to the end of your code…",
      });
      schedule();
    }
    return;
  }
  if (mode !== "idle" || data.action) return;
  mode = "building";
  projectOperation = data.project?.buildOptions ? data.projectOperation : null;
  try {
    lesson = { ...data.lesson, debug: !!data.debug };
    if(["array-statistics","debug-statistics","separate-caller"].includes(lesson.id)&&lesson.statsReference){asciiRunRevision=data.asciiRunRevision;statsOutputSampler=(await import("./array-statistics-observation.js")).sampleStatsOutput;}
    if(lesson.id==="ascii-uppercase"&&lesson.asciiReference){asciiRunRevision=data.asciiRunRevision;asciiOutputSampler=(await import("./ascii-output.js")).sampleAsciiOutput;}
    if(lesson.id==="elf-load-stack"&&lesson.elfStackReference){asciiRunRevision=data.asciiRunRevision;elfStackSampler=(await import("./elf-stack-observation.js")).sampleElfStack;}
    if(["ecall-write","exceptions-interrupts"].includes(lesson.id)&&lesson.ecallWriteReference){asciiRunRevision=data.asciiRunRevision;ecallWriteSampler=(await import("./ecall-write-observation.js")).sampleEcallWrite;}
    if(lesson.id==="timer-context-switch"&&lesson.processReference){asciiRunRevision=data.asciiRunRevision;processSampler=(await import("./process-observation.js")).createProcessSampler();}
    configureRun(data);
    if (data.projectMode && data.projectMode !== "run" && !data.project?.buildOptions)
      throw new Error("Artifact inspection requires a project with explicit build options.");
    if (data.project?.buildOptions && !Number.isSafeInteger(projectOperation))
      throw new Error("An explicit project needs a current session operation identity.");
    const bareMetal = lesson.target === "bare-metal";
    // A separate visible-linker field is the opt-in for the approved complete
    // Chapter XII project. Existing legacy target requests remain unchanged.
    const explicitBareMetal = Object.hasOwn(data, "linkerSource");
    if((lesson.id==="timer-compare"&&lesson.typedTimerReference===true||
      lesson.typedTimerInterruptReference===true&&["trap-save-restore","uart-timer-counter"].includes(lesson.id)||
      lesson.typedStorageReference===true&&["startup-storage","linker-placement","mmio-poll"].includes(lesson.id))&&!data.project?.buildOptions)
      throw new Error("Use the currently submitted complete typed timer source and visible linker.");
    if (data.project) {
      if (explicitBareMetal) throw new Error("Use only the visible project linker script for this submitted project.");
      projectModule = await import("./project-builder.js");
      projectModule.validateProjectRequest(data.project,lesson,projectMode(data));
    }
    if (explicitBareMetal && (!bareMetal || lesson.kind !== "program" || lesson.language !== "asm"))
      throw new Error("An explicit lab.ld requires a complete bare-metal assembly project.");
    send("phase", {
      phase: "loading",
      message: bareMetal ? "Loading the RISC-V tools…" : "Loading tools and xv6…",
    });
    const assets = data.prepared;
    if (!assets?.as) throw new Error("Prepared runner files are missing.");
    try {
      const opening = indexedDB.open("riscv-assembly-tool-modules-v1", 1);
      const db = await new Promise((yes, no) => {
        opening.onsuccess = () => yes(opening.result);
        opening.onerror = () => no(opening.error);
      });
      try {
        const saved = await new Promise((yes, no) => {
          const request = db
            .transaction("modules")
            .objectStore("modules")
            .get(assets.cacheKey);
          request.onsuccess = () => yes(request.result);
          request.onerror = () => no(request.error);
        });
        if (saved?.modules) assets.modules = saved.modules;
      } finally {
        db.close();
      }
    } catch {}
    if (!assets.modules)
      assets.modules = Object.fromEntries(
        await Promise.all(
          ["as", "ld", "objdump", "compiler", "runtime"].map(async (name) => [
            name,
            await WebAssembly.compile(assets[name]),
          ]),
        ),
      );

    const { as, ld, objdump, compiler, script, kernel, disk } = assets;
    const [runtime, builder, filesystem, model, debugging] = await Promise.all([
      import("../vendor/runtime/riscv_emu_rust_wasm.js"),
      import("./builder.js"),
      import("../filesystem.js"),
      import("./model.js"),
      import("./debugging.js"),
    ]);
    function cached(factory, module) {
      return (options) =>
        factory({
          ...options,
          instantiateWasm(imports, receive) {
            const instance = new WebAssembly.Instance(module, imports);
            receive(instance, module);
            return instance.exports;
          },
        });
    }
    lesson.registerNames = model.REGISTERS;
    inspection = debugging;
    send("phase", {
      phase: "building",
      message:
        data.project ? (data.projectMode === "assemble" ? "Assembling explicit project objects…" : "Building explicit project objects and linking…") : lesson.language === "c"
          ? "Compiling C, assembling and linking…"
          : "Assembling and linking…",
    });
    const linkerScript = explicitBareMetal ? data.linkerSource :
      bareMetal && !data.project ? await loadLinkerScript("./bare-metal.ld") : script;
    const buildAssets = {
      as, ld, objdump, compiler,
      script: linkerScript,
      ...(explicitBareMetal ? { target: "bare-metal" } : {}),
    };
    const buildFactories = {
      as: cached(createAssembler, assets.modules.as),
      ld: cached(createLinker, assets.modules.ld),
      objdump: cached(createObjdump, assets.modules.objdump),
    };
    runtimeContext = {runtime,filesystem,assets,kernel,disk,bareMetal,explicitBareMetal,linkerScript};
    if (data.project) {
      if (data.project.buildOptions) {
        projectIdentity = currentAssemblyIdentity(data.project);
        projectCapture = await projectModule.assembleProject(data.project,buildAssets,buildFactories);
        await completeProjectMode(data);
        return;
      }
      built = await projectModule.buildProject(data.project, buildAssets, buildFactories);
    } else built = await builder.buildLesson(data.source, lesson, data.fixture ?? {}, buildAssets, buildFactories);
    await publishBuild(data);
    await beginBuiltRun(data,runtimeContext);
  } catch (error) {
    finish(error);
  }
};
