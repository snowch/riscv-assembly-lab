#!/usr/bin/env python3
"""Actual positive learner context source, independent compatible QEMU system."""
import hashlib
import json
import os
import pathlib
import runpy
import shutil
import socket
import subprocess
import sys
import threading
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
QEMU = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")
# The existing normal local QEMU debugger transport, retained from the selected
# technical lifecycle evidence. No guest instrumentation or source substitution.
HELPER = os.environ["RISCV_QEMU_DEBUG_HELPER"]
helper = runpy.run_path(HELPER, run_name="qemu_reference")
Debugger, connect = helper["Debugger"], helper["connect"]
LABELS = ["parent_before_fork", "child_inherited", "child_before_sleep",
          "child_resumed", "parent_resumed"]

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def register_map(debug):
    """QEMU's actual target description, not hard-coded FPR offsets."""
    regs = {}
    next_number = 0
    def read_xml(filename):
        nonlocal next_number
        offset, chunks = 0, []
        while True:
            part = debug.call(f"qXfer:features:read:{filename}:{offset:x},800")
            assert part[:1] in ("l", "m"), (filename, part)
            chunks.append(part[1:])
            offset += len(part) - 1
            if part[0] == "l":
                break
        root = ET.fromstring("".join(chunks).replace("xi:include","include"))
        for element in root.iter():
            if element.tag.endswith("include") and "href" in element.attrib:
                read_xml(element.attrib["href"])
            if element.tag == "reg":
                number = int(element.get("regnum", str(next_number)))
                regs[element.attrib["name"]] = number
                next_number = number + 1
    read_xml("target.xml")
    return regs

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
    names = {address: name for name, address in ksym.items()}
    with socket.socket() as choose:
        choose.bind(("127.0.0.1", 0))
        port = choose.getsockname()[1]
    options = ["-machine", "virt", "-cpu", "rv64,pmp=false", "-accel", "tcg,thread=single",
               "-m", "128M", "-smp", "1", "-bios", "none", "-kernel", str(kernel),
               "-nographic", "-monitor", "none", "-global", "virtio-mmio.force-legacy=true",
               "-drive", f"file={disk},if=none,format=raw,id=x0", "-device", "virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0",
               "-S", "-gdb", f"tcp:127.0.0.1:{port}", "-icount", "shift=6,align=off"]
    print(json.dumps({"qemu":subprocess.check_output([QEMU, "--version"], text=True).splitlines()[0],
                      "configuration":options,"identity":identity,"helperSHA256":sha(pathlib.Path(HELPER))}), flush=True)
    with subprocess.Popen([QEMU, *options], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, bufsize=0) as process:
        output = bytearray()
        sent, done = threading.Event(), threading.Event()
        def serial():
            while True:
                byte = process.stdout.read(1)
                if not byte:
                    return
                output.extend(byte)
                if not sent.is_set() and b"$ " in output:
                    process.stdin.write(b"workbench; echo __COURSE_DONE__\n")
                    process.stdin.flush()
                    sent.set()
                if b"\n__COURSE_DONE__\r\n" in output or b"\n__COURSE_DONE__\n" in output:
                    done.set()
        reader = threading.Thread(target=serial, daemon=True)
        reader.start()
        try:
            with connect(port, process) as connection:
                connection.settimeout(20)
                debug = Debugger(connection)
                assert debug.call("?").startswith("T")
                # Enable target descriptions before register reads.
                debug.call("qSupported:qXfer:features:read+")
                regmap = register_map(debug)
                def read_reg(*aliases):
                    name = next(n for n in aliases if n in regmap)
                    raw = debug.call(f"p{regmap[name]:x}")
                    return int.from_bytes(bytes.fromhex(raw), "little")
                print(json.dumps({"selectedRegisters":{n:v for n,v in regmap.items() if n in ["f0","ft0","f2","ft2","fcsr","frm","fflags","satp"]}}),flush=True)
                entry = usym["_start"]
                debug.bp(entry)
                hart, regs = debug.resume()
                assert regs[32] == entry and sent.is_set()
                debug.bp(entry, remove=True)
                for address in names:
                    debug.bp(address)
                counts = dict.fromkeys(ksym, 0)
                rows, exits, intervals = [], [], []
                for i, label in enumerate(LABELS):
                    target = usym[label]
                    before = dict(counts)
                    debug.bp(target)
                    for _ in range(2000):
                        hart, regs = debug.resume()
                        pc = regs[32]
                        if pc == target:
                            break
                        name = names[pc]
                        counts[name] += 1
                        if name == "exit":
                            exits.append(regs[10])
                        debug.step(hart, pc)
                    else:
                        raise AssertionError("Missing actual checkpoint "+label)
                    debug.bp(target, remove=True)
                    f0, f2 = read_reg("f0","ft0"), read_reg("f2","ft2")
                    if "fcsr" in regmap:
                        fcsr = read_reg("fcsr")
                    else:
                        fcsr = (read_reg("frm") << 5) | read_reg("fflags")
                    space = read_reg("satp")
                    expected = identity["parent"] if i in (0,1,4) else identity["child"]
                    assert (f0,f2,fcsr) == (int(expected[0],16),int(expected[1],16),(expected[2]<<5)|expected[3])
                    waitStatus = int.from_bytes(debug.mem(usym["child_status"],4),"little") if i==4 else None
                    if i==4:
                        assert waitStatus == 0 and regs[9] == rows[2]["s0"]
                    intervals.append({n:counts[n]-before[n] for n in counts})
                    row = dict(label=label,pc=hex(pc),addressSpace=hex(space),f0=hex(f0),f2=hex(f2),fcsr=hex(fcsr),s0=regs[8],s1=regs[9],waitStatus=waitStatus,kernelHits=dict(counts))
                    rows.append(row)
                    print(json.dumps(row),flush=True)
                assert rows[0]["addressSpace"]==rows[4]["addressSpace"]!=rows[1]["addressSpace"]
                assert rows[1]["addressSpace"]==rows[2]["addressSpace"]==rows[3]["addressSpace"]
                assert rows[0]["s0"]>0 and rows[2]["s0"]>0 and rows[0]["s0"]!=rows[2]["s0"]
                assert rows[1]["s0"]==rows[0]["s0"] and rows[2]["s0"]==rows[3]["s0"]
                assert counts["wait"] and intervals[3]["sleep"] and intervals[3]["swtch"] and intervals[3]["fp_save"] and intervals[3]["fp_restore"]
                assert intervals[4]["swtch"] and intervals[4]["fp_save"] and intervals[4]["fp_restore"]
                assert exits==[0]
                for address in names:
                    debug.bp(address, remove=True)
                exit_pc=ksym["exit"]
                debug.bp(exit_pc)
                hart, regs=debug.resume()
                assert regs[32]==exit_pc and regs[10]==0
                debug.bp(exit_pc, remove=True)
                assert debug.call("D")=="OK"
            assert done.wait(20)
            clean=output.decode(errors="replace").replace("\r","")
            assert "workbench; echo __COURSE_DONE__\n__COURSE_DONE__" in clean and "usertrap()" not in clean
            print(json.dumps(dict(passed=True,counts=counts,intervals=intervals,actualChildExit=0,actualParentExit=0,waitStatus=0,serial=clean)),flush=True)
        finally:
            process.kill()
            reader.join(timeout=2)

if __name__ == "__main__":
    main()
