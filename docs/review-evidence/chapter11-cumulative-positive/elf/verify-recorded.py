#!/usr/bin/env python3
"""Independent recomputation of actual positive loader/entry records."""
import json
from pathlib import Path
FOLDER=Path(__file__).parent

def rows(name):return [json.loads(line) for line in (FOLDER/name).read_text().splitlines()]
def n(v):return int(v,16) if isinstance(v,str) else v
markers={'starter':0x1122334455667788,'marker-zero':0,'marker-minus-one':(1<<64)-1,'marker-fresh':0x0102030405060708,'stack-edit':0x1122334455667788}

def verify(label,segments,entry_addr,result_addr,events):
    loader,entry,result,exit=[events[k] for k in ('loader','entry','result','exit')]
    assert n(loader['pc'])==0x8000802e and n(loader['entryFromTrapframe'])==entry_addr and loader['pid']>0
    stack_base=n(loader['stackBase']);stack_top=n(loader['stackTop']);sp=n(loader['initialSP'])
    assert stack_top-stack_base==4096 and stack_base<=sp<stack_top and sp%16==0
    max_end=max(n(s['start'])+n(s['memorySize']) for s in segments);assert stack_top==((max_end+4095)&~4095)+8192
    pages=[(v,s['elfFlags']) for s in segments for v in range(n(s['start']),n(s['start'])+n(s['memorySize']),4096)]
    actual_pages=loader['programMappedPages'];assert [(n(p['page']),p['declaredElfFlags']) for p in actual_pages]==pages
    assert all(p['flags']&17==17 for p in actual_pages) and loader['stackFlags']&17==17
    assert n(loader['argcBeforeReturn'])==1 and n(loader['argvFromTrapframe'])==sp
    assert n(entry['pc'])==entry_addr and n(entry['sp'])==sp and n(entry['a0Argc'])==1 and n(entry['a1Argv'])==sp
    argv0=n(entry['argv0']);assert stack_base<=argv0 and argv0+16<=stack_top and n(entry['argvTerminator'])==0 and bytes.fromhex(entry['argv0Hex'])==b'workbench\0'
    assert n(result['pc'])==result_addr and n(result['s0'])==sp and n(result['s1'])==1 and n(result['s2'])==sp and n(result['s3'])==0
    assert n(result['sp'])==sp-(16 if label=='stack-edit' else 0)
    marker=markers[label];assert n(result['t2'])==marker and bytes.fromhex(result['markerBytesHex'])==marker.to_bytes(8,'little')
    if label=='stack-edit':assert n(events['restored']['pc'])==result_addr+4 and n(events['restored']['sp'])==sp
    else:assert 'restored' not in events
    assert n(exit['pc'])==0x80003cda and exit['status']==0
    return dict(entry=entry_addr,result=result_addr,sp=sp,stackFlags=loader['stackFlags'],pages=[(n(p['page']),p['flags'],p['declaredElfFlags']) for p in actual_pages],marker=marker,stackBase=stack_base,stackTop=stack_top,argv0=argv0)

event_keys={'actual-loader-commit':'loader','actual-entry':'entry','actual-result':'result','actual-restored-sp':'restored','actual-exit':'exit'}
wasm={};ids={}
for r in rows('wasm-runs.jsonl'):
    if r['event']=='begin':begin=r;events={};ids[r['label']]=(r['sourceSHA256'],r['elfSHA256'])
    elif r['event']=='summary':
        assert r['actualGuestReturn'] and r['pid']==events['loader']['pid'];key=(r['label'],r['mode']);assert key not in wasm
        wasm[key]=verify(r['label'],begin['segments'],n(begin['entry']),n(begin['result']),events)
    else:events[event_keys[r['event']]]=r
assert len(wasm)==10
qemu={}
for r in rows('qemu-runs.jsonl'):
    if 'identity' in r:
        identity=r['identity'];assert ids[identity['label']]==(identity['sourceSHA256'],identity['elfSHA256'])
    else:
        assert r['actualGuestReturn'] and r['pid']==r['observed']['loader']['pid'];syms=identity['userSymbols'];v=verify(r['label'],identity['segments'],syms['_start'],syms['inspect_result'],r['observed']);assert v==wasm[r['label'],'cold']==wasm[r['label'],'restored'];qemu[r['label']]=v
assert len(qemu)==5
print('Recorded verification: 10 pinned WASM +5 independent system QEMU positive loader/entry/result traces; exact source/ELF, mapped pages, stack, argc/argv, markers and edited/restored SP all agree.')
