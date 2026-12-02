#!/usr/bin/env python3
"""Independent system-QEMU replay of the exact complete xv6 timer-preemption activity."""
import hashlib
import json
import os
import pathlib
import shutil
import socket
import subprocess
import sys
import threading

FOLDER = pathlib.Path(__file__).resolve().parent
ROOT = FOLDER.parents[2]
REFERENCE = "687791528266daa285a0a18647cfffa8bc526594"
REFERENCE_PATH = "docs/review-evidence/chapter10-qemu-atomics/check-qemu.py"
helper = subprocess.check_output(["git", "-C", str(ROOT), "show", f"{REFERENCE}:{REFERENCE_PATH}"])
harness = {"__file__": str(ROOT / REFERENCE_PATH), "__name__": "qemu_reference"}
exec(compile(helper, REFERENCE_PATH, "exec"), harness)
Debugger, connect = harness["Debugger"], harness["connect"]
QEMU = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    directory = pathlib.Path(sys.argv[1]).resolve()
    identity = json.loads((directory / "identity.json").read_text())
    kernel = ROOT / "site/images/kernel"
    assert sha(kernel) == identity["kernelSHA256"] == "4a0a1555faa8160bf5e445cbb95af73d6cff28f1a45257db98e30417dc4507af"
    assert sha(directory / "workbench.elf") == identity["elfSHA256"]
    assert sha(directory / "fs.img") == identity["runDiskSHA256"]
    disk = directory / "qemu-run.img"
    shutil.copyfile(directory / "fs.img", disk)
    usym, ksym = identity["userSymbols"], identity["kernelSymbols"]
    assert identity["kernelEntry"] == 0x80000000 and identity["userEntry"] == usym["_start"]
    assert ksym["swtch"] == 0x80003d10 and ksym["yield"] == 0x80003972
    swtch, yield_pc = ksym["swtch"], ksym["yield"]

    with socket.socket() as pick:
        pick.bind(("127.0.0.1", 0))
        port = pick.getsockname()[1]
    options = [
        "-machine", "virt", "-cpu", "rv64,pmp=false", "-accel", "tcg,thread=single",
        "-m", "128M", "-smp", "1", "-bios", "none", "-kernel", str(kernel),
        "-nographic", "-monitor", "none", "-global", "virtio-mmio.force-legacy=true",
        "-drive", f"file={disk},if=none,format=raw,id=x0", "-device", "virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0",
        "-S", "-gdb", f"tcp:127.0.0.1:{port}",
    ]
    options += ["-icount", "shift=6,align=off"]
    print(json.dumps(dict(qemu=subprocess.check_output([QEMU, "--version"], text=True).splitlines()[0],
                          configuration=options, identity=identity)), flush=True)
    with subprocess.Popen([QEMU, *options], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, bufsize=0) as process:
        output = bytearray()
        sent = threading.Event()
        done = threading.Event()
        def serial():
            while True:
                byte = process.stdout.read(1)
                if not byte:
                    return
                output.extend(byte)
                if not sent.is_set() and b"$ " in output:
                    sent.set()
                    process.stdin.write(b"workbench; echo __COURSE_DONE__\n")
                    process.stdin.flush()
                if b"\n__COURSE_DONE__\r\n" in output or b"\n__COURSE_DONE__\n" in output:
                    done.set()
        reader = threading.Thread(target=serial, daemon=True)
        reader.start()
        try:
            with connect(port, process) as connection:
                connection.settimeout(15)
                debug = Debugger(connection)
                assert debug.call("?").startswith("T")
                entry = usym["_start"]
                debug.bp(entry)
                hart, regs = debug.resume()
                assert regs[32] == entry and sent.is_set()
                assert b"xv6 kernel is booting" in output and b"init: starting sh" in output
                debug.bp(entry, remove=True)
                capture, timervec, exit_pc = 0x80004126, 0x800086f0, 0x8000365c
                cpus, loop, work_done, result = 0x8002a2a0, usym['work_loop'], usym['work_done'], usym['inspect_result']
                points = {capture, swtch, yield_pc, timervec, exit_pc, work_done, result}
                active_points = set(points)
                for address in sorted(points):
                    debug.bp(address)
                pending, roles, completed, exits = {}, {}, {}, {}
                outgoing, active, previous, timer_entries, switches, resumed, events = None, None, None, 0, 0, 0, 0
                target = None
                peer_pairs = []
                def read(addr):
                    raw = debug.mem(addr, 8)
                    assert len(raw) == 8
                    return int.from_bytes(raw, 'little')
                def pid(proc):
                    return read(proc+56) & 0xffffffff
                def state(regs):
                    return dict(zip(['s0','s1','s2','s3','s4','s5','s6'], [regs[i] for i in [8,9,18,19,20,21,22]]))
                def role(proc_id, r):
                    q = r['s6']
                    assert q in (0,1)
                    assert roles.setdefault(q, proc_id) == proc_id
                    return q
                def emit(event, **row):
                    nonlocal events
                    events += 1
                    print(json.dumps(dict(event=event, seq=events, **row)), flush=True)
                for _ in range(1000):
                    expected = pending.get(active)
                    target = expected['savedPC'] if expected and expected['scheduled'] else None
                    wanted = points | ({target} if target is not None else set())
                    for address in active_points - wanted: debug.bp(address, remove=True)
                    for address in wanted - active_points: debug.bp(address)
                    active_points = wanted
                    hart, regs = debug.resume()
                    pc = regs[32]
                    if pc == timervec:
                        timer_entries += 1
                        emit('machine-timer-vector', pc=pc, ordinal=timer_entries)
                    elif pc == capture:
                        p, t = regs[9], regs[14]
                        actual = pid(p)
                        assert read(p+88)==t and read(t+24)==regs[15] and regs[4]==0
                        active=actual
                        saved, scause=regs[15], regs[12]
                        previous=(actual, scause, read(t+168))
                        if loop<=saved<work_done and scause==0x8000000000000001:
                            assert actual not in pending
                            r=dict(zip(['s0','s1','s2','s3','s4','s5','s6'],[read(t+i) for i in [96,104,176,184,192,200,208]]))
                            q=role(actual,r)
                            assert saved in (loop,loop+4,loop+8)
                            assert r['s1']==(r['s0']-(1 if saved==loop+4 else 0))*(7 if q else 3)
                            pending[actual]=dict(savedPC=saved,state=r,yielded=False,out=False,scheduled=False,peer=None,bothWorkNotDone=False)
                            emit('timer-user-trap',pid=actual,hart=0,cause=scause,savedPC=saved,state=r)
                    elif pc==yield_pc:
                        p=read(cpus+regs[4]*128); actual=pid(p); e=pending.get(actual)
                        if e is not None and regs[1]==0x800041fc:
                            assert previous[:2]==(actual,0x8000000000000001)
                            e['yielded']=True; emit('timer-yield',pid=actual,hart=0,returnPC=regs[1])
                    elif pc==swtch:
                        if regs[1]==0x80003602:
                            p=regs[10]-96; actual=pid(p); assert read(cpus+regs[4]*128)==p
                            pstate=read(p+24)&0xffffffff; e=pending.get(actual); outgoing=(actual,pstate,bool(e and e['yielded']))
                            if outgoing[2]:
                                assert pstate==2; e['out']=True; emit('switch-out',pid=actual,hart=0,runnable=True)
                            else: emit('switch-out-other',pid=actual,hart=0,procState=pstate,observedSyscall=previous[2] if previous and previous[:2]==(actual,8) else None)
                            active=None
                        elif regs[1]==0x80003568:
                            p=regs[11]-96; actual=pid(p); assert read(cpus+regs[4]*128)==p and read(p+24)&0xffffffff==3
                            active=actual
                            if outgoing and outgoing[2]:
                                prev=outgoing[0]; e=pending[prev]; assert e['out']
                                if prev!=actual:
                                    e['peer']=actual;e['bothWorkNotDone']=not any(x in completed.values() for x in [actual,prev])
                                    emit('switch-in',outgoing=prev,incoming=actual,hart=0,bothWorkNotDone=e['bothWorkNotDone'])
                                else: emit('timer-same-process',pid=actual,hart=0)
                            else: emit('switch-in-other',outgoing=outgoing[0] if outgoing else None,incoming=actual,hart=0)
                            e=pending.get(actual)
                            if e and e['out']: e['scheduled']=True
                            outgoing=None
                        else: raise AssertionError(hex(regs[1]))
                    elif pc==work_done:
                        r=state(regs); q=role(active,r); assert q not in completed
                        assert r['s0']==1048576 and r['s1']==1048576*(7 if q else 3)
                        completed[q]=active;emit('work-done',pid=active,role=q,pc=pc,state=r)
                    elif pc==result:
                        r=state(regs); assert role(active,r)==0 and len(completed)==2
                        assert r['s2']==r['s3']==completed[1] and r['s0']==1048576 and r['s1']==3145728
                        assert not pending and completed[1] in exits
                        emit('parent-wait-result',pid=active,pc=pc,state=r,actualChildPid=completed[1]); break
                    elif pc==exit_pc:
                        actual=pid(read(cpus+regs[4]*128))
                        if actual in roles.values():
                            assert regs[10]==0; exits[actual]=0;emit('exit-call',pid=actual,status=0,pc=pc)
                    elif expected and pc==target:
                        r=state(regs);assert r==expected['state'];resumed+=1
                        if expected['bothWorkNotDone'] and expected['peer'] is not None:
                            peer_pairs.append((active,expected['peer']))
                        emit('actual-resume',pid=active,pc=pc,state=r,peer=expected['peer']);pending.pop(active)
                    else: raise AssertionError(hex(pc))
                    debug.step(hart,pc)
                else: raise AssertionError('no bounded parent result')
                switches=sum(a!=b and a in roles.values() and b in roles.values() for a,b in peer_pairs)
                assert len(roles)==2 and roles[0]!=roles[1] and switches>0 and resumed>=switches
                # Actual parent exit, then resume uninstrumented to shell.
                for address in active_points-{exit_pc}: debug.bp(address,remove=True)
                hart, regs=debug.resume(); assert regs[32]==exit_pc and pid(read(cpus+regs[4]*128))==roles[0] and regs[10]==0
                emit('exit-call',pid=roles[0],status=0,pc=exit_pc)
                debug.bp(exit_pc,remove=True)
                assert debug.call('D')=='OK'
                assert done.wait(15), output[-500:]
                assert b'usertrap()' not in output
                emit('summary',timerEntries=timer_entries,actualPeerSwitches=switches,actualResumes=resumed,pids=roles,actualGuestReturn=True)
        finally:
            process.kill()
            process.wait()
            reader.join(timeout=1)

if __name__=='__main__': main()
