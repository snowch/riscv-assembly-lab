#!/usr/bin/env python3
"""Recompute recorded actual trace relationships, not a new execution."""
import json
from pathlib import Path
FOLDER=Path(__file__).parent

def rows(name):return [json.loads(line) for line in (FOLDER/name).read_text().splitlines()]
def n(v):return int(v,16) if isinstance(v,str) else v
def signed(v):
    v=n(v)
    return v-(1<<64) if v >= (1<<63) else v
EXPECTED={'starter':(1,3,3,'48690a'),'fresh-text':(1,2,2,'410a'),'zero-length':(1,0,0,''),'invalid-fd':(-1,3,-1,''),'short-length':(1,1,1,'48')}

def verify(r,call,after,result,msg):
    fd,length,ret,out=EXPECTED[r['label']];t=r['trace'];s={x['stage']:x for x in t};names=list(s)
    stages=['user-before-ecall','kernel-sstatus-read','actual-user-trap','syscall-dispatch-entry','actual-table-dispatch','actual-sys-write']+(['actual-filewrite'] if fd==1 else [])+['actual-stored-return','kernel-sepc-restored','actual-sret-instruction','actual-user-return','actual-result','actual-exit']
    assert names==stages and len(t)==len(stages)
    assert n(s[stages[0]]['pc'])==call and after==call+4
    args=s[stages[0]]['args'];assert [signed(args[0]),*[n(x) for x in args[1:]]]==[fd,msg,length,16]
    assert n(s[stages[1]]['pc'])==0x800040fa and n(s[stages[1]]['sstatus'])&0x100==0 and s[stages[1]]['previousPrivilegeUser']
    trap=s[stages[2]];pid=trap['pid'];assert pid==r['pid']>0 and trap['hart']==0 and n(trap['pc'])==0x80004126 and n(trap['cause'])==8 and n(trap['savedPC'])==call and [n(x) for x in trap['savedArgs']]==[n(x) for x in args]
    assert n(s[stages[3]]['pc'])==0x8000454e and n(s[stages[3]]['advancedPC'])==after
    assert n(s[stages[4]]['pc'])==0x8000458a and n(s[stages[4]]['service'])==16 and n(s[stages[4]]['target'])==0x80007a4c
    assert n(s[stages[5]]['pc'])==0x80007a4c
    if fd==1:
        file=s['actual-filewrite'];assert n(file['pc'])==0x80006f92 and n(file['address'])==msg and n(file['length'])==length
    stored=s['actual-stored-return'];assert n(stored['pc'])==0x80004594 and signed(stored['result'])==ret and n(stored['savedPC'])==after and stored['filewriteSeen']==(fd==1)
    returned=s['kernel-sepc-restored'];assert n(returned['pc'])==0x800041b4 and n(returned['restoredPC'])==after
    sret=s['actual-sret-instruction'];assert n(sret['pc'])==0x3ffffff10e and signed(sret['returnValue'])==ret
    user=s['actual-user-return'];assert n(user['pc'])==after and signed(user['a0'])==ret
    done=s['actual-result'];assert n(done['pc'])==result and signed(done['s0'])==ret
    assert all(x['pid']==pid for x in t if 'pid' in x)
    assert n(s['actual-exit']['pc'])==0x8000365c and s['actual-exit']['status']==0
    assert r['actualResult']==ret and r['actualSerialHex']==out and r['actualGuestReturn']
    return [(x['stage'],n(x['pc'])) for x in t]

wasm={};ids={}
for r in rows('wasm-runs.jsonl'):
    if r['event']=='begin': begin=r;ids[r['label']]=(r['sourceSHA256'],r['elfSHA256'])
    else:
        trace=verify(r,*[n(begin[k]) for k in ('call','after','result','addr')]);key=(r['label'],r['mode']);assert key not in wasm;wasm[key]=trace
assert len(wasm)==10
qemu={}
for r in rows('qemu-runs.jsonl'):
    if 'identity' in r: identity=r['identity'];syms=identity['userSymbols'];assert ids[identity['label']]==(identity['sourceSHA256'],identity['elfSHA256'])
    else:
        trace=verify(r,*[syms[k] for k in ('call_write','after_write','inspect_result','msg')]);assert trace==wasm[r['label'],'cold']==wasm[r['label'],'restored'];qemu[r['label']]=trace
assert len(qemu)==5
print('Recorded independent check: 10 WASM + 5 system QEMU exact linked traces; all actual specified results, dispatch/return continuity, source/ELF identities, stage PCs and raw serial bytes match. Raw sstatus may differ by target.')
