#!/usr/bin/env python3
"""Independent system-QEMU replay of the exact complete xv6 ordinary write ECALL activity."""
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
    assert ksym["syscall"] == 0x80004ce6 and ksym["sys_write"] == 0x8000834e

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
                entry = usym["_start"]
                debug.bp(entry)
                hart, regs = debug.resume()
                assert regs[32] == entry and sent.is_set()
                assert b"xv6 kernel is booting" in output and b"init: starting sh" in output
                debug.bp(entry, remove=True)
                call,after,result,msg=[usym[k] for k in ('call_write','after_write','inspect_result','msg')]
                status,capture,dispatch,stored,ret_pc,sret=0x80004800,0x80004836,0x80004d1e,0x80004d2a,0x800044f6,0x3ffffff10e
                fd,length,expected=identity['fd'],identity['length'],identity['result']
                signed=lambda x: x if x<(1<<63) else x-(1<<64)
                def read(addr):
                    data=debug.mem(addr,8);assert len(data)==8;return int.from_bytes(data,'little')
                def pid(p):return read(p+56)&0xffffffff
                def proc(regs):return read(0x800282a0+regs[4]*128)
                def stop(pc):
                    debug.bp(pc);_,registers=debug.resume();assert registers[32]==pc;debug.bp(pc,remove=True);return registers
                trace=[]
                def record(stage,pc,**row):trace.append(dict(stage=stage,pc=pc,**row))
                regs=stop(call);args=[regs[i] for i in [10,11,12,17]];assert [signed(args[0]),*args[1:]]==[fd,msg,length,16];record('user-before-ecall',call,args=args)
                regs=stop(status);assert regs[15]&0x100==0;record('kernel-sstatus-read',status,sstatus=regs[15],previousPrivilegeUser=True)
                regs=stop(capture);p,t=regs[9],regs[14];actual=pid(p);assert regs[4]==0 and actual>0 and regs[12]==8 and regs[15]==call and read(p+88)==t and read(t+24)==call
                saved=[read(t+i) for i in [112,120,128,168]];assert saved==args;record('actual-user-trap',capture,hart=0,pid=actual,cause=regs[12],savedPC=read(t+24),savedArgs=saved)
                regs=stop(ksym['syscall']);assert proc(regs)==p and read(t+24)==after;record('syscall-dispatch-entry',ksym['syscall'],pid=actual,advancedPC=read(t+24))
                regs=stop(dispatch);assert regs[13]==16 and regs[14]==ksym['sys_write'];record('actual-table-dispatch',dispatch,pid=actual,service=regs[13],target=regs[14])
                regs=stop(ksym['sys_write']);assert proc(regs)==p and regs[1]==0x80004d20;record('actual-sys-write',ksym['sys_write'],pid=actual)
                debug.bp(ksym['filewrite']);debug.bp(stored);_,regs=debug.resume();seen=regs[32]==ksym['filewrite'];debug.bp(ksym['filewrite'],remove=True)
                if seen:
                    assert proc(regs)==p and regs[11]==msg and regs[12]==length;record('actual-filewrite',ksym['filewrite'],pid=actual,address=regs[11],length=regs[12]);_,regs=debug.resume()
                assert regs[32]==stored;debug.bp(stored,remove=True)
                assert seen==(fd==1) and signed(regs[10])==signed(read(t+112))==expected and read(t+24)==after;record('actual-stored-return',stored,pid=actual,result=signed(read(t+112)),savedPC=read(t+24),filewriteSeen=seen)
                regs=stop(ret_pc);assert proc(regs)==p and regs[15]==after;record('kernel-sepc-restored',ret_pc,pid=actual,restoredPC=regs[15])
                regs=stop(sret);assert signed(regs[10])==expected;record('actual-sret-instruction',sret,returnValue=signed(regs[10]))
                regs=stop(after);assert signed(regs[10])==expected;record('actual-user-return',after,a0=signed(regs[10]))
                regs=stop(result);assert signed(regs[8])==expected;record('actual-result',result,s0=signed(regs[8]))
                regs=stop(ksym['exit']);assert proc(regs)==p and regs[10]==0;record('actual-exit',ksym['exit'],pid=actual,status=0)
                assert debug.call('D')=='OK'
                assert done.wait(15),output[-500:]
                clean=bytes(output).replace(b'\r',b'');start=b'workbench; echo __COURSE_DONE__\n'
                actual_output=clean.split(start,1)[1].split(b'__COURSE_DONE__\n',1)[0]
                assert actual_output==identity['expectedOutput'].encode(),actual_output
                assert b'usertrap()' not in clean
                print(json.dumps(dict(event='trace',label=identity['label'],trace=trace,pid=actual,actualResult=expected,actualSerialHex=actual_output.hex(),actualGuestReturn=True)),flush=True)
        finally:
            process.kill();process.wait();reader.join(timeout=1)

if __name__=='__main__': main()
