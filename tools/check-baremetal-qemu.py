#!/usr/bin/env python3
# Copyright © 2026 Christopher Snow
# Bounded local QEMU-system educational machine-mode checks over its documented
# GDB remote protocol. No external target or product UI.
import hashlib,json,os,re,socket,struct,subprocess,tempfile,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
FIX=ROOT/'tests/fixtures/runtime-baremetal-qualification'
PREFIX=os.environ.get('RISCV_GNU_PREFIX','riscv64-linux-gnu-')
QEMU=os.environ.get('RISCV_QEMU_SYSTEM','qemu-system-riscv64')
def cmd(args,**kw):return subprocess.run(args,check=True,capture_output=True,timeout=10,**kw)
def hashb(x):return hashlib.sha256(x).hexdigest()
def h(v):return hex(v)
def fdt(data):
 # FDT v17 structure and string blocks.
 head=struct.unpack_from('>10I',data);assert head[0]==0xd00dfeed
 p=head[2];strings=data[head[3]:head[3]+head[8]];stack=[];nodes={}
 def cstr(b,o):return b[o:b.index(b'\0',o)].decode()
 def align(n):return (n+3)&~3
 while True:
  t=struct.unpack_from('>I',data,p)[0];p+=4
  if t==1:
   name=cstr(data,p);p=align(p+len(name)+1);stack.append(name);nodes['/'.join(stack) or '/']={}
  elif t==2:stack.pop()
  elif t==3:
   n,o=struct.unpack_from('>II',data,p);p+=8;nodes['/'.join(stack) or '/'][cstr(strings,o)]=data[p:p+n];p=align(p+n)
  elif t==4:pass
  elif t==9:break
  else:raise AssertionError(t)
 return nodes
def platform(dtb):
 n=fdt(dtb);cpu=n['/cpus'];freq=struct.unpack('>I',cpu['timebase-frequency'])[0]
 mem=next(v for k,v in n.items() if k.startswith('/memory@'))
 serial=next(v for k,v in n.items() if 'serial@10000000' in k or 'uart@10000000' in k)
 clint=next(v for k,v in n.items() if 'clint@2000000' in k)
 reg=lambda v:[hex(x) for x in struct.unpack('>4I',v['reg'])]
 compatible=lambda v:v['compatible'].decode().rstrip('\0').split('\0')
 assert struct.unpack('>4I',mem['reg'])==(0,0x80000000,0,0x8000000)
 assert struct.unpack('>4I',serial['reg'])[:2]==(0,0x10000000)
 assert struct.unpack('>4I',clint['reg'])[:2]==(0,0x02000000)
 assert freq==10_000_000
 print('DTB',json.dumps(dict(sha256=hashb(dtb),memory=reg(mem),uart=reg(serial),uartCompatible=compatible(serial),clint=reg(clint),clintCompatible=compatible(clint),timebaseHz=freq)))
class RSP:
 def __init__(self,s):self.s=s
 def packet(self):
  while (c:=self.s.recv(1))!=b'$':
   if not c:raise RuntimeError('EOF')
  data=b''
  while (c:=self.s.recv(1))!=b'#':
   if not c:raise RuntimeError('EOF')
   data+=c
  check=self.s.recv(2);assert int(check,16)==sum(data)%256;self.s.sendall(b'+')
  return data.decode()
 def call(self,x):
  b=x.encode();self.s.sendall(b'$'+b+b'#'+f'{sum(b)%256:02x}'.encode());return self.packet()
 def regs(self):
  b=bytes.fromhex(self.call('g'));assert len(b)>=264
  return [int.from_bytes(b[i:i+8],'little') for i in range(0,264,8)]
 def bp(self,addr,remove=False):assert self.call(f'{"z" if remove else "Z"}1,{addr:x},4')=='OK'
 def go(self,step=False):assert self.call('s' if step else 'c').startswith(('T','S'));return self.regs()
 def memory(self,address,n):return bytes.fromhex(self.call(f'm{address:x},{n:x}'))
def build(d,unit,source):
 ld=(FIX/unit/'lab.ld').read_bytes();a=d/'lesson.s';o=d/'lab.o';e=d/'lab.elf';l=d/'lab.ld'
 a.write_text(source);l.write_bytes(ld)
 cmd([PREFIX+'as','-march=rv64ima_zicsr_zifencei','-mabi=lp64','-mno-relax','-o',str(o),str(a)])
 cmd([PREFIX+'ld','--no-relax','-T',str(l),'-o',str(e),str(o)])
 symbols={}
 for x in cmd([PREFIX+'nm','-n',str(e)],text=True).stdout.splitlines():
  if m:=re.match(r'([0-9a-f]+)\s+\w\s+(\S+)',x):symbols[m[2]]=int(m[1],16)
 assert symbols['_start']==0x80000000
 return e,symbols,hashb(source.encode()),hashb(ld)
def source(unit,file='lesson.s'):return (FIX/unit/file).read_text()
def cases():
 for unit in ['boot-print','startup-storage','linker-placement','mmio-poll','timer-compare','trap-save-restore','uart-timer-counter']:
  yield unit,'starter',source(unit)
 for txt in ['A\\n','','RV64\\n']:
  yield 'boot-print','msg-'+repr(txt),source('boot-print').replace('Hello, UART!\\n',txt)
 yield 'boot-print','byte-form',source('boot-print').replace('.ascii "Hello, UART!\\n"','.byte 0x41,0x0a')
 for v in [66,48,90,32]:yield 'mmio-poll','byte-'+str(v),source('mmio-poll').replace('li a0,65','li a0,'+str(v))
 for delta in [0,100,100000]:yield 'timer-compare','delta-'+str(delta),source('timer-compare').replace('DELTA,10000','DELTA,'+str(delta))
 fault=source('trap-save-restore','lesson-omit-restore.s')
 yield 'trap-save-restore','fault-omitted-t2',fault
 yield 'trap-save-restore','repaired',fault.replace('    ld t1,8(sp)\n','    ld t1,8(sp)\n    ld t2,16(sp)\n')
 for a,b,d in [(7,9,1000),(-1,0,10000),(0x55,0xaa,100000)]:
  for label,body in [('fresh',source('trap-save-restore')),('fault',fault)]:
   yield 'trap-save-restore',f'{label}-{a}-{b}-{d}',body.replace('li t0,0x1234','li t0,'+str(a)).replace('li t1,0x5678','li t1,'+str(b)).replace('DELTA,10000','DELTA,'+str(d))
 yield 'uart-timer-counter','stalled-missing-increment',source('uart-timer-counter','lesson-repair-exercise.s')
 for count in [0,1,5,9]:yield 'uart-timer-counter','count-'+str(count),source('uart-timer-counter').replace('COUNT,3','COUNT,'+str(count))
 yield 'timer-pending-state','pending-sequence',source('timer-pending-state')
 yield 'timer-pending-state','past-one',source('timer-pending-state').replace('    sd zero,0(t1)','    li t4,1\n    sd t4,0(t1)')
 for v in [0,7,-1]:yield 'single-hart-lr-regression','counter-'+str(v),source('single-hart-lr-regression').replace('counter: .dword 0','counter: .dword '+str(v))
def expected_serial(unit,label,src):
 if unit=='boot-print':
  if '.byte 0x41,0x0a' in src:return b'A\n'
  m=re.search(r'msg:\s*\.ascii "(.*?)"',src);return m[1].replace('\\n','\n').encode()
 if unit=='mmio-poll':return bytes([int(re.search(r'li a0,(\d+)',src)[1]),10])
 if unit=='uart-timer-counter':return ''.join(f'{i}\n' for i in range(1,int(re.search(r'COUNT,(\d+)',src)[1])+1)).encode()
 return b''
def run(d,unit,label,src,boot=False):
 elf,s,sh,lh=build(d,unit,src);serial=d/'serial';serial.write_bytes(b'')
 # ephemeral loopback port only, no exposed debugger service.
 with socket.socket() as choose:choose.bind(('127.0.0.1',0));port=choose.getsockname()[1]
 args=[QEMU,'-machine','virt','-smp','1','-m','128M','-bios','none','-kernel',str(elf),'-display','none','-serial','file:'+str(serial),'-monitor','none','-S','-gdb',f'tcp:127.0.0.1:{port}']
 p=subprocess.Popen(args,stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
 sock=None
 try:
  for _ in range(100):
   try:sock=socket.create_connection(('127.0.0.1',port),timeout=2);break
   except OSError:time.sleep(.025)
  assert sock is not None;sock.settimeout(3);r=RSP(sock)
  assert r.call('?').startswith('T');reset=r.regs()[32];assert reset==0x1000
  if boot:
   first=r.go(True);assert first[32]==0x1004
  r.bp(s['_start']);entry=r.go();assert entry[32]==s['_start'];r.bp(s['_start'],True)
  evidence={'unit':unit,'label':label,'sourceSHA256':sh,'linkerSHA256':lh,'elfSHA256':hashb(elf.read_bytes()),'resetPC':h(reset),'entryPC':h(entry[32])}
  if boot:evidence['firstRomStepPC']=h(first[32])
  target=s['inspect_result'];r.bp(target)
  if unit=='timer-pending-state':
   probes={}
   for key,label,reg in [('initial','wait_zero_pending',8),('future','wait_future_clear',9)]:
    r.bp(s[label]);a=r.go();assert a[32]==s[label];r.bp(s[label],True)
    b=r.go(True)
    probes[key]=dict(pc=h(b[32]),mip=h(b[reg]),mtime=int.from_bytes(r.memory(0x0200bff8,8),'little'),compare=int.from_bytes(r.memory(0x02004000,8),'little'))
   evidence['pendingProbes']=probes
  if unit=='mmio-poll':
   r.bp(s['poll_tx']);a=r.go();assert a[32]==s['poll_tx'];r.bp(s['poll_tx'],True)
   # actual lbu then andi (not THR read).
   x=r.go(True);assert x[6]&0x20;y=r.go(True);assert y[6]==0x20
   # actual branch then sb; PC at sb, actual byte/address registers.
   z=r.go(True);assert z[5]==0x10000000;writeByte=z[10]&255
   r.go(True);evidence.update(lsrSample=h(x[6]),mask=h(y[6]),writeAddress=h(z[5]),writeByte=writeByte)
  if unit=='trap-save-restore':
   handler=s['handler'];r.bp(handler);a=r.go();assert a[32]==handler;r.bp(handler,True)
   for _ in range(5):z=r.go(True)
   saved=[int.from_bytes(r.memory(z[2]+i*8,8),'little') for i in range(4)]
   assert saved==[a[5],a[6],a[7],a[28]]
   mret=s['park']-4;r.bp(mret);b=r.go();assert b[32]==mret;r.bp(mret,True)
   assert b[9]==0x8000000000000007;assert b[18] in range(s['wait_irq'],s['inspect_result']+1,4)
   after=r.go(True);assert after[32]==b[18]
   evidence.update(handlerPC=h(handler),saved=[h(x) for x in saved],mcause=h(b[9]),mepc=h(b[18]),mretPC=h(mret),resumedPC=h(after[32]),preMret=[h(b[i]) for i in [5,6,7,28]],resumed=[h(after[i]) for i in [5,6,7,28]])
  if unit=='uart-timer-counter':
   r.bp(s['handler']);hits=0
   for _ in range(8 if label=='stalled-missing-increment' else 12):
    z=r.go()
    if z[32]==target:break
    assert z[32]==s['handler'];hits+=1
    r.bp(s['handler'],True);r.go(True);r.bp(s['handler'])
   if label=='stalled-missing-increment':
    assert hits==8 and z[32]!=target;assert serial.read_bytes()==b''
    evidence.update(actualIrqEntries=hits,boundedNoResult=True,lastPC=h(z[32]),serialHex='')
    print('QEMU_STALLED',json.dumps(evidence),flush=True);return evidence
   assert hits==int(re.search(r'COUNT,(\d+)',src)[1])
   r.bp(s['handler'],True);evidence['actualIrqEntries']=hits
  else:z=r.go()
  assert z[32]==target
  if unit=='boot-print':
   assert z[8]==z[9];assert z[2]%16==0
   if 'msg_end' in s:assert z[8]==s['msg_end']
   else:assert expected_serial(unit,label,src)==b'';evidence['emptyRodataSymbolsOmitted']=True
  if unit=='startup-storage':assert z[8]==0x1122334455667788 and z[9]==z[18]==0
  if unit=='linker-placement':assert z[5]==s['marker'] and z[6]==s['scratch'] and z[7]==z[28]==0x123456789abcdef0
  if unit=='timer-compare':
   delta=int(re.search(r'DELTA,(\d+)',src)[1]);assert z[9]-z[8]==delta and z[18]>=z[9]
   cmp=int.from_bytes(r.memory(0x02004000,8),'little');assert cmp==z[9]
   evidence.update(mtimeStart=z[8],compare=z[9],mtimeObserved=z[18],compareReadback=cmp)
   r.bp(target,True);r.go(True);r.go(True);assert int.from_bytes(r.memory(0x02004000,8),'little')==2**64-1
   evidence['disarmed']=True
  if unit=='single-hart-lr-regression':
   initial=int(re.search(r'counter: .dword (-?\d+)',src)[1])&(2**64-1);expected=(initial+1)&(2**64-1)
   assert z[8]==0 and z[9]==s['counter'] and z[7]==initial and z[28]==expected and z[29]==0 and z[30]==expected
   observed=int.from_bytes(r.memory(s['counter'],8),'little');assert observed==expected;evidence['counterReadback']=h(observed)
  if unit=='timer-pending-state':
   # s0-s6 capture actual mip transitions: pending, clear, pending, pending
   # with individual enabled/global disabled, split clear, expiry, disarm clear.
   observed=[bool(z[i]&0x80) for i in [8,9,18,19,20,21,22]]
   assert observed==[True,False,True,True,False,True,False]
   assert z[12]&8==0 and z[13]&0x80==0x80
   assert z[14]>z[15] and z[16]>>32==0xffffffff
   assert z[25]==z[23] and z[24]>=z[23] and z[26]&0x80==0
   assert int.from_bytes(r.memory(0x02004000,8),'little')==2**64-1
   evidence.update(pendingSequence=observed,actualMstatus=h(z[12]),actualMie=h(z[13]),futureCompare=z[14],futureMtime=z[15],splitHighWordAllOnes=h(z[16]),splitTarget=z[23],expiryMtime=z[24],splitReadback=z[25],sampledEqualCompare=z[27],disarmed=True)
  if unit=='trap-save-restore':
   assert z[8]==1 and z[2]==s['stack_top']
   a=int(re.search(r'li t0,([^\n]+)\n    li t1,',src)[1],0)&(2**64-1)
   b=int(re.search(r'li t1,([^\n]+)\n    li t2,8',src)[1],0)&(2**64-1)
   assert z[5]==a and z[6]==b and z[7]==(2**64-1 if label.startswith('fault') else 8)
   assert saved[2]==8 and int(evidence['preMret'][2],16)==z[7] and int(evidence['resumed'][2],16)==z[7]
   assert int.from_bytes(r.memory(0x02004000,8),'little')==2**64-1
  if unit=='uart-timer-counter':
   count=int(re.search(r'COUNT,(\d+)',src)[1]);assert z[8]==z[9]==count;assert z[2]==s['stack_top']
   if count:assert int.from_bytes(r.memory(0x02004000,8),'little')==2**64-1
   r.bp(target,True);r.bp(s['handler']);r.bp(s['park']);park=r.go();assert park[32]==s['park'];r.bp(s['park'],True)
   sock.settimeout(.15)
   try:r.go();raise AssertionError('actual extra handler after disarm')
   except socket.timeout:
    sock.settimeout(2);sock.sendall(b'\x03');r.packet()
   assert r.regs()[8]==count;evidence['postDisarmNoIrq']=True
  # The actual serial file is flushed by QEMU while machine is paused.
  out=serial.read_bytes();assert out==expected_serial(unit,label,src),(unit,label,out)
  evidence.update(resultPC=h(target),registers={f'x{i}':h(v) for i,v in enumerate(z[:32])},serialHex=out.hex(),actualCheckpoint=True)
  print('QEMU',json.dumps(evidence),flush=True)
  return evidence
 finally:
  if sock:sock.close()
  p.terminate()
  try:p.wait(timeout=1)
  except subprocess.TimeoutExpired:p.kill();p.wait()
if __name__=='__main__':
 print(cmd([QEMU,'--version'],text=True).stdout.splitlines()[0],flush=True)
 print(cmd([PREFIX+'as','--version'],text=True).stdout.splitlines()[0],flush=True)
 with tempfile.TemporaryDirectory() as tmp:
  d=Path(tmp);dtb=d/'virt.dtb'
  cmd([QEMU,'-machine',f'virt,dumpdtb={dtb}','-smp','1','-m','128M','-bios','none','-display','none'])
  platform(dtb.read_bytes());count=0;stalled=0
  for u,l,s in cases():
   if os.environ.get('RISCV_QEMU_CASE') and os.environ['RISCV_QEMU_CASE']!=u:continue
   e=run(d,u,l,s,boot=count==0);count+=1
   if e.get('boundedNoResult'):stalled+=1
  print('SUMMARY',json.dumps({'actualQemuCases':count,'actualReachedResults':count-stalled,'boundedStalled':stalled,'oneHart':True,'dtbVerified':True,'bootRomAndEntryObserved':True,'actualSerialAndCheckpoints':True}))
