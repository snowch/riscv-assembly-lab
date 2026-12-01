#!/usr/bin/env python3
"""Independent system-QEMU replay of the exact complete xv6 FP lifecycle."""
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

PARENT = [0x8000000000000000, 0, 0xffffffff3fc00000, 0x7ff8123456789abc,
          *[0x3ff0000000000000 + i * 0x100001 for i in range(4, 32)], 40]
CHILD = [0, 0x8000000000000000, 0xffffffffc0000000, 0x7ff8000012345678,
         *[0x4000000000000000 + i * 0x200003 for i in range(4, 32)], 97]
CHILD2 = [0x8000000000000000, 0, 0xffffffffbf800000, 0x7ff8abcdef012345,
          *[0x4010000000000000 + i * 0x300005 for i in range(4, 32)], 84]
ZERO = [0] * 33
CASES = [
    ("parent_before_fork1", PARENT),
    ("child1_inherit", PARENT), ("child1_own", CHILD), ("child1_syscall", CHILD),
    ("child1_sleep1", CHILD), ("child1_timer", CHILD), ("child1_sleep2", CHILD),
    ("parent_after_wait1", PARENT),
    ("child2_inherit", PARENT), ("child2_own", CHILD2), ("child2_syscall", CHILD2),
    ("child2_sleep1", CHILD2), ("child2_timer", CHILD2), ("child2_sleep2", CHILD2),
    ("parent_after_wait2", PARENT),
    ("exec_first_zero", ZERO), ("exec_first_dirty", CHILD2), ("exec_second_zero", ZERO),
]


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
    assert ksym["allocproc"] == 0x80003650
    alloc_return = ksym["allocproc"] + 0xd4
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
                for address in [swtch, yield_pc, alloc_return]:
                    debug.bp(address)
                switches = yields = 0
                child_slots = []
                pids = []
                waited_statuses = []

                for name, expected in CASES:
                    target = usym[name]
                    previous_yields = yields
                    debug.bp(target)
                    for _ in range(1000):
                        hart, regs = debug.resume()
                        pc = regs[32]
                        if pc == target:
                            break
                        if pc == swtch:
                            switches += 1
                        elif pc == yield_pc:
                            yields += 1
                        elif pc == alloc_return:
                            assert regs[10] != 0
                            child_slots.append(regs[10])
                        else:
                            raise AssertionError(f"unexpected actual QEMU stop {pc:#x}")
                        debug.step(hart, pc)
                    else:
                        raise AssertionError(f"bounded checkpoint count for {name}")
                    debug.bp(target, remove=True)
                    raw = debug.mem(usym["observed"], 33 * 8)
                    actual = [int.from_bytes(raw[i:i+8], "little") for i in range(0, len(raw), 8)]
                    wait_status = None
                    if name.startswith("parent_after_wait"):
                        wait_status = int.from_bytes(debug.mem(usym["child_status"], 4), "little")
                        assert wait_status == 0
                        waited_statuses.append(wait_status)
                    print(json.dumps(dict(name=name, pc=hex(regs[32]), switches=switches, yields=yields,
                        timerSincePrevious=yields - previous_yields, childWaitStatus=wait_status,
                        raw=[hex(x) for x in actual])), flush=True)
                    assert actual == expected, (name, actual, expected)
                    if name.endswith("_syscall"):
                        pids.append(regs[10])
                    if name.endswith("_timer"):
                        assert yields > previous_yields, f"actual timer yield missing during {name}"

                assert switches > 0 and len(child_slots) == 2 and child_slots[0] == child_slots[1]
                assert len(pids) == 2 and pids[0] != pids[1] and all(p > 0 for p in pids)
                for address in [swtch, yield_pc, alloc_return]:
                    debug.bp(address, remove=True)
                exit_pc = ksym["exit"]
                debug.bp(exit_pc)
                hart, regs = debug.resume()
                assert regs[32] == exit_pc and regs[10] == 0
                final_exit_status = regs[10]
                debug.bp(exit_pc, remove=True)
                assert debug.call("D") == "OK"
            assert done.wait(15), "actual shell return not observed"
            clean = output.decode(errors="replace").replace("\r", "")
            assert "workbench; echo __COURSE_DONE__\n__COURSE_DONE__" in clean
            assert "usertrap()" not in clean
            print(json.dumps(dict(passed=True, rawChecks=18*33, switches=switches, yields=yields,
                childPids=pids, childSlots=[hex(x) for x in child_slots],
                childWaitStatuses=waited_statuses, finalExitStatus=final_exit_status, serial=clean)), flush=True)
        finally:
            process.kill()
            reader.join(timeout=2)
            if not done.is_set():
                print(json.dumps(dict(incompleteSerial=output.decode(errors="replace"))), flush=True)


if __name__ == "__main__":
    main()
