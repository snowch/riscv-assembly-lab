#!/usr/bin/env python3
"""Recompute actual recorded trace continuity and expectations (no replay claim)."""
import json
from pathlib import Path
FOLDER=Path(__file__).parent

def rows(name):
    return [json.loads(line) for line in (FOLDER/name).read_text().splitlines()]

def num(value):
    return int(value,16) if isinstance(value,str) else value

def verify(records, n, multipliers, summary, loop, done, result):
    traps, yields, out, peers, completions, exits = {}, set(), set(), {}, {}, {}
    resume_count=0
    qualified=[]
    for r in records:
        event=r['event']
        pid=r.get('pid')
        if event=='timer-user-trap':
            assert pid not in traps and num(r['cause'])==0x8000000000000001
            assert num(r['savedPC']) in (loop,loop+4,loop+8) and r['hart']==0
            state={k:num(v) for k,v in r['state'].items()}; role=state['s6']
            assert state['s4']==n and state['s5']==multipliers[role]
            assert state['s1']==(state['s0']-(num(r['savedPC'])==loop+4))*multipliers[role]
            traps[pid]=(num(r['savedPC']),state)
        elif event=='timer-yield':
            assert pid in traps and num(r['returnPC'])==0x800041fc
            yields.add(pid)
        elif event=='switch-out':
            assert pid in yields and r['runnable'] is True
            out.add(pid)
        elif event=='switch-in':
            old=r.get('from',r.get('outgoing')); new=r.get('to',r.get('incoming'))
            assert old in out and old!=new
            peers[old]=(new,r['bothWorkNotDone'])
        elif event=='actual-resume':
            saved,state=traps.pop(pid); assert num(r['pc'])==saved
            assert {k:num(v) for k,v in r['state'].items()}==state
            assert pid in yields and pid in out
            yields.remove(pid);out.remove(pid)
            if pid in peers:
                other,both=peers.pop(pid);assert r['peer']==other
                if both: qualified.append((pid,other))
            resume_count+=1
        elif event=='work-done':
            q=r['role']; assert q not in completions and num(r['pc'])==done
            assert num(r['state']['s0'])==n and num(r['state']['s1'])==n*multipliers[q]
            completions[q]=pid
        elif event=='parent-wait-result':
            assert num(r['pc'])==result and pid==completions[0]
            assert num(r['state']['s2'])==num(r['state']['s3'])==r['actualChildPid']==completions[1]
        elif event=='exit-call':
            assert num(r['status'])==0;exits[pid]=True
    assert not traps and not yields and not out and not peers
    assert set(completions)=={0,1} and completions[0]!=completions[1]
    assert set(exits)==set(completions.values()) and summary['actualGuestReturn']
    count=sum(a!=b and a in exits and b in exits for a,b in qualified)
    assert count==summary.get('peerSwitches',summary.get('actualPeerSwitches'))
    assert resume_count==summary.get('resumes',summary.get('actualResumes'))
    return count,resume_count

total=0; groups=0
for r in rows('wasm-runs.jsonl'):
    event=r['event']
    if event=='begin':
        begin=r;events=[]
    elif event=='summary':
        count,_=verify(events,begin['n'],[begin['mp'],begin['mc']],r,*[num(begin[k]) for k in ('loop','done','result')])
        assert bool(count)==(begin['n']>8)==r['qualifiedPreemption']
        total+=count;groups+=1
    else: events.append(r)
assert groups==8 and total==24
q=rows('qemu-starter.jsonl');syms=q[0]['identity']['userSymbols'];assert q[0]['identity']['sourceSHA256']=='d0519ea0277609636079c5ac59d051299e444fbd995f7e08a30c13582e571445'
assert q[0]['identity']['elfSHA256']=='e46552475902ea40ea6ed5be58473eb3d1efb11df29f18f06ee45c6a7c089dec'
count,_=verify(q[1:-1],1048576,[3,7],q[-1],*[syms[k] for k in ('work_loop','work_done','inspect_result')]);assert count==4
print('Recorded trace verification: 8 WASM executions, 24 real peer-switch/resume sequences; QEMU starter 4; both role counters/sums, wait PID, exits and negative small control match.')
