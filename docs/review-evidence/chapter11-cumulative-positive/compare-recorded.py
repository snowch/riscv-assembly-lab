#!/usr/bin/env python3
"""Independent exact record comparisons; no engine selection or execution claim."""
import json,pathlib,subprocess
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parents[2]
refs={'elf':('abb0c528268481732cf93d182c635edde2f23a00','chapter11-elf-stack'),'ecall':('b22b3c84b3984139fa12a310b5d65128be0a1c19','chapter11-ecall-trace')}
def parse(data):return [json.loads(line) for line in data.splitlines()]
def load(f):return parse(f.read_text())
def old(kind,name):ref,folder=refs[kind];return parse(subprocess.check_output(['git','-C',str(ROOT),'show',f'{ref}:docs/review-evidence/{folder}/{name}'],text=True))
for kind in refs:
    w=load(P/kind/'wasm-runs.jsonl');q=load(P/kind/'qemu-runs.jsonl');prior=old(kind,'wasm-runs.jsonl');pq=old(kind,'qemu-runs.jsonl')
    begins={(r['label'],r['mode']):r for r in w if r['event']=='begin'};old_begins={(r['label'],r['mode']):r for r in prior if r['event']=='begin'};assert len(begins)==10
    for key,b in begins.items():
        assert (b['sourceSHA256'],b['elfSHA256'])==(old_begins[key]['sourceSHA256'],old_begins[key]['elfSHA256'])
        assert b['kernelSHA256']=='9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4'
        assert b['wasmSHA256']=='01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1'
        assert b['diskSHA256']=='90397a946f1a5d458361df39e54056512f083b2a3fb3ecf750889a4eed6d0d4b'
        assert b['checkpointSHA256']=='262630ac50ceb1c0d7dd720000ac03d2bede0c122420fec3f11d94ae54d9196a'
        assert b['checkpointMetadataSHA256']=='170e294c937d1fccbc6d13a125e1148310921cec42b47a84ffe3d738422baa4f'
    ids=[r['identity'] for r in q if 'identity' in r];assert len(ids)==5
    for a in ids:
        b=begins[a['label'],'cold'];assert a['sourceSHA256']==b['sourceSHA256'] and a['elfSHA256']==b['elfSHA256'] and a['kernelSHA256']==b['kernelSHA256'] and a['runDiskSHA256']==b['runDiskSHA256'] and a['originalDiskSHA256']==b['diskSHA256'] and a['candidateWasmSHA256']==b['wasmSHA256'] and a['candidateCheckpointSHA256']==b['checkpointSHA256'] and a['candidateCheckpointMetadataSHA256']==b['checkpointMetadataSHA256']
    if kind=='elf':
        current={(r['label'],r['mode']):r for r in w if r['event']=='actual-result'};previous={(r['label'],r['mode']):r for r in prior if r['event']=='actual-result'}
        for key,r in current.items():assert r['t2']==previous[key]['t2'] and r['markerBytesHex']==previous[key]['markerBytesHex']
        def flags(rs):return sorted({(tuple(p['flags'] for p in r['programMappedPages']),r['stackFlags']) for r in rs if r['event']=='actual-loader-commit'})
        print('11.2 actual raw mapped flags old/candidate:',flags(prior),flags(w),'(not an assumption)')
    else:
        current={(r['label'],r['mode']):r for r in w if r['event']=='trace'};previous={(r['label'],r['mode']):r for r in prior if r['event']=='trace'}
        for key,r in current.items():assert r['actualResult']==previous[key]['actualResult'] and r['actualSerialHex']==previous[key]['actualSerialHex']
        def status(rs):return sorted({next(x['sstatus'] for x in r['trace'] if x['stage']=='kernel-sstatus-read') for r in rs if r.get('event')=='trace'})
        print('11.3 actual raw sstatus old/candidate WASM:',status(prior),status(w),'QEMU:',[hex(x) for x in status(pq)],[hex(x) for x in status(q)])
    print(kind,'10 source/ELF identities preserved from prior accepted proof, 5 fresh QEMU candidate identities match.')
