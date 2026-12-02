#!/usr/bin/env python3
"""Independent system-QEMU replay of the exact complete xv6 normal ELF/stack activity."""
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
ROOT = FOLDER.parents[3]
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
    assert sha(kernel) == identity["kernelSHA256"] == "9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4"
    assert sha(directory / "workbench.elf") == identity["elfSHA256"]
    assert sha(directory / "fs.img") == identity["runDiskSHA256"]
    disk = directory / "qemu-run.img"
    shutil.copyfile(directory / "fs.img", disk)
    usym, ksym = identity["userSymbols"], identity["kernelSymbols"]
    assert identity["kernelEntry"] == 0x80000000 and identity["userEntry"] == usym["_start"]
    assert ksym["exec"] == 0x80007cb8 and ksym["exit"] == 0x80003cda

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
                if output.count(b"__COURSE_DONE__") >= 2 and output.endswith(b"\n"):
                    done.set()
        reader = threading.Thread(target=serial, daemon=True)
        reader.start()
        try:
            with connect(port, process) as connection:
                connection.settimeout(15)
                debug = Debugger(connection)
                assert debug.call("?").startswith("T")
                entry,marker_addr,result=[usym[k] for k in ('_start','marker','inspect_result')]
                commit=0x8000802e;page=4096
                def read(addr):
                    data=debug.mem(addr,8);assert len(data)==8;return int.from_bytes(data,'little')
                def stop(pc):
                    debug.bp(pc);_,registers=debug.resume();assert registers[32]==pc;debug.bp(pc,remove=True);return registers
                debug.bp(commit)
                for _ in range(10):
                    hart,regs=debug.resume();assert regs[32]==commit
                    proc=regs[22]
                    # Ignore boot's unrelated execs. Only observe the named lab image.
                    if sent.is_set() and debug.mem(proc+608,10)==b'workbench\0': break
                    debug.step(hart,commit)
                else: raise AssertionError('no bounded lab exec commit')
                debug.bp(commit,remove=True)
                tf,pt,size,pid=read(proc+88),read(proc+80),read(proc+72),read(proc+56)&0xffffffff
                assert pid>0 and read(tf+24)==entry and regs[9]==1
                segs=identity['segments'];roundup=lambda n:(n+page-1)&~(page-1)
                segment_end=roundup(max(s['start']+s['memorySize'] for s in segs))
                stack_top=size;stack_base=size-page;sp=read(tf+48)
                assert size==segment_end+2*page and stack_base<=sp<stack_top and sp%16==0 and read(tf+120)==sp
                # Inspect final permission bits only for specified positive mapped
                # segment pages and known stack page; no unrelated/guard probes.
                def perms(va):
                    table=pt
                    for level in (2,1):
                        pte=read(table+8*((va>>(12+9*level))&511));assert pte&15==1;table=(pte>>10)<<12
                    return read(table+8*((va>>12)&511))&31
                mapped=[dict(page=v,flags=perms(v),declaredElfFlags=s['elfFlags']) for s in segs for v in range(s['start'],s['start']+s['memorySize'],page)]
                stack_flags=perms(stack_base);assert all(p['flags']&17==17 for p in mapped) and stack_flags&17==17
                observed=dict(loader=dict(pc=commit,pid=pid,entryFromTrapframe=read(tf+24),initialSP=sp,argvFromTrapframe=read(tf+120),argcBeforeReturn=regs[9],programMappedPages=mapped,stackBase=stack_base,stackTop=stack_top,stackFlags=stack_flags))
                regs=stop(entry);assert regs[2]==sp and regs[10]==1 and regs[11]==sp
                argv0,terminator=read(sp),read(sp+8);assert terminator==0 and stack_base<=argv0 and argv0+16<=stack_top
                argument=debug.mem(argv0,10);assert argument==b'workbench\0'
                observed['entry']=dict(pc=entry,sp=regs[2],a0Argc=regs[10],a1Argv=regs[11],argv0=argv0,argvTerminator=terminator,argv0Hex=argument.hex())
                regs=stop(result);expected=int(identity['marker'],0)&((1<<64)-1);edit=identity['edit'];assert regs[8]==sp and regs[9]==1 and regs[18]==sp and regs[19]==0 and regs[2]==sp-(16 if edit else 0) and regs[7]==expected and read(marker_addr)==expected
                observed['result']=dict(pc=result,sp=regs[2],s0=regs[8],s1=regs[9],s2=regs[18],s3=regs[19],t2=regs[7],markerBytesHex=debug.mem(marker_addr,8).hex())
                if edit:
                    regs=stop(result+4);assert regs[2]==sp;observed['restored']=dict(pc=result+4,sp=regs[2])
                regs=stop(ksym['exit']);assert regs[10]==0;observed['exit']=dict(pc=regs[32],status=0)
                assert debug.call('D')=='OK' and done.wait(15),output[-500:]
                assert b'usertrap()' not in output
                clean=bytes(output).replace(b'\r',b'');actual_output=clean.split(b'workbench; echo __COURSE_DONE__\n',1)[1].split(b'__COURSE_DONE__\n',1)[0];assert actual_output==b''
                print(json.dumps(dict(event='trace',label=identity['label'],observed=observed,pid=pid,actualSerialHex=actual_output.hex(),actualGuestReturn=True)),flush=True)
        finally:
            process.kill();process.wait();reader.join(timeout=1)

if __name__=='__main__': main()
