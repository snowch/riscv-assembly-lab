#!/usr/bin/env python3
"""Scoped actual QEMU virt check, based on C #113 4b6b71c GDB RSP.
Use only local ephemeral loopback and exact visible lesson files; no product runtime.
"""
# Copyright © 2026 Christopher Snow
import hashlib, json, os, re, socket, subprocess, tempfile, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
FIX = ROOT / "content/chapter-12/trap-save-restore"
PREFIX = os.environ.get("RISCV_GNU_PREFIX", "riscv64-linux-gnu-")
QEMU = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")

def cmd(args, **kw):
    return subprocess.run(args, check=True, capture_output=True, timeout=10, **kw)
def hashb(x):
    return hashlib.sha256(x).hexdigest()
class RSP:
    def __init__(self, sock):
        self.sock = sock
    def packet(self):
        while (c := self.sock.recv(1)) != b"$":
            if not c:
                raise RuntimeError("EOF")
        data = b""
        while (c := self.sock.recv(1)) != b"#":
            if not c:
                raise RuntimeError("EOF")
            data += c
        check = self.sock.recv(2)
        assert int(check, 16) == sum(data) % 256
        self.sock.sendall(b"+")
        return data.decode()
    def call(self, request):
        data = request.encode()
        self.sock.sendall(b"$" + data + b"#" + f"{sum(data)%256:02x}".encode())
        return self.packet()
    def regs(self):
        data = bytes.fromhex(self.call("g"))
        assert len(data) >= 264
        return [int.from_bytes(data[i:i+8], "little") for i in range(0, 264, 8)]
    def bp(self, address, remove=False):
        assert self.call(f'{"z" if remove else "Z"}1,{address:x},4') == "OK"
    def go(self, step=False):
        assert self.call("s" if step else "c").startswith(("T", "S"))
        return self.regs()
    def memory(self, address, n):
        return bytes.fromhex(self.call(f"m{address:x},{n:x}"))

def build(d, src):
    asm, obj, elf = [d / x for x in ["lesson.s", "lesson.o", "lab.elf"]]
    link = FIX / "lab.ld"
    asm.write_text(src)
    cmd([PREFIX+"as", "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax", "-o", str(obj), str(asm)])
    cmd([PREFIX+"ld", "--no-relax", "-T", str(link), "-o", str(elf), str(obj)])
    symbols = {}
    for line in cmd([PREFIX+"nm", "-n", str(elf)], text=True).stdout.splitlines():
        if m := re.match(r"([0-9a-f]+)\s+\w\s+(\S+)", line):
            symbols[m[2]] = int(m[1], 16)
    return elf, symbols

def run(d, src, label, t0, t1, delta, expected):
    elf, s = build(d, src)
    assert s["_start"] == 0x80000000
    serial = d / "serial"
    serial.write_bytes(b"")
    with socket.socket() as choose:
        choose.bind(("127.0.0.1", 0))
        port = choose.getsockname()[1]
    process = subprocess.Popen([QEMU, "-machine", "virt", "-smp", "1", "-m", "128M", "-bios", "none",
        "-kernel", str(elf), "-display", "none", "-serial", "file:"+str(serial), "-monitor", "none",
        "-S", "-gdb", f"tcp:127.0.0.1:{port}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sock = None
    try:
        for _ in range(100):
            try:
                sock = socket.create_connection(("127.0.0.1", port), timeout=2)
                break
            except OSError:
                time.sleep(.025)
        assert sock
        sock.settimeout(3)
        r = RSP(sock)
        assert r.call("?").startswith("T")
        reset = r.regs()[32]
        assert reset == 0x1000
        for sym in ["_start", "handler"]:
            r.bp(s[sym])
            a = r.go()
            assert a[32] == s[sym]
            r.bp(s[sym], True)
        assert a[5:8] == [t0, t1, 8] and a[2] == s["stack_top"]
        # Five instructions: decrement SP and save all four scratch words.
        for _ in range(5):
            z = r.go(True)
        slot = z[2] + 16
        saved = [int.from_bytes(r.memory(z[2] + 8*i, 8), "little") for i in range(4)]
        assert saved == [t0, t1, 8, a[28]]
        assert z[2] == a[2]-32
        # Linked symbol-derived mret address (not fixed), then step actual mret.
        mret = s["park"] - 4
        r.bp(mret)
        before = r.go()
        r.bp(mret, True)
        assert before[32] == mret
        assert before[8] == 1 and before[9] == 0x8000000000000007
        assert before[18] in range(s["wait_irq"], s["inspect_result"]+1, 4)
        assert before[5:8] == [t0,t1,expected]
        assert before[2] == s["stack_top"]
        assert int.from_bytes(r.memory(0x02004000,8),"little") == 2**64-1
        after = r.go(True)
        assert after[32] == before[18] and after[5:8] == [t0,t1,expected]
        # mepc may already be the result; otherwise continue to the linked checkpoint.
        if after[32] != s["inspect_result"]:
            r.bp(s["inspect_result"])
            result = r.go()
            r.bp(s["inspect_result"],True)
        else:
            result = after
        assert result[32] == s["inspect_result"] and result[5:8] == [t0,t1,expected]
        assert result[8] == 1 and result[9] == before[9] and result[2] == s["stack_top"]
        assert serial.read_bytes() == b""
        print(json.dumps(dict(case=label, delta=delta, sourceSHA256=hashb(src.encode()), linkerSHA256=hashb((FIX/"lab.ld").read_bytes()),elfSHA256=hashb(elf.read_bytes()), resetPC=hex(reset),entryPC=hex(s["_start"]),handlerPC=hex(a[32]),savedSlot=hex(slot),saved=[hex(x) for x in saved],mcause=hex(before[9]),mepc=hex(before[18]),preMretPC=hex(before[32]),preMretT2=hex(before[7]),resumedPC=hex(after[32]),resumedT2=hex(after[7]),resultPC=hex(result[32]),t0=hex(result[5]),t1=hex(result[6]),t2=hex(result[7]),sp=hex(result[2]),actualCheckpoint=True)),flush=True)
    finally:
        if sock:
            sock.close()
        process.terminate()
        try:
            process.wait(timeout=1)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()

def edit(src, t0, t1, delta):
    return src.replace("li t0,0x1234", f"li t0,{t0}").replace("li t1,0x5678", f"li t1,{t1}").replace("DELTA,10000", f"DELTA,{delta}")

if __name__ == "__main__":
    print(cmd([QEMU,"--version"],text=True).stdout.splitlines()[0],flush=True)
    print(cmd([PREFIX+"as","--version"],text=True).stdout.splitlines()[0],flush=True)
    starter = (FIX/"lesson.s").read_text()
    fault = (FIX/"lesson-omit-restore.s").read_text()
    repair = fault.replace("    ld t3,24(sp)", "    ld t2,16(sp)\n    ld t3,24(sp)")
    assert repair == starter and fault == starter.replace("    ld t2,16(sp)\n","")
    pairs = [(0x1234,0x5678),(7,9),(-1,0),(0x55,0xaa)]
    n=0
    with tempfile.TemporaryDirectory() as tmp:
        d=Path(tmp)
        for t0,t1 in pairs:
            for delta in [1000,10000,100000]:
                for label,src,expected in [("starter",starter,8),("fault",fault,2**64-1),("repair",repair,8)]:
                    # Keep exact canonical byte representation for sentinel starter; edit other values.
                    fresh = src if (t0,t1,delta)==(0x1234,0x5678,10000) else edit(src,t0,t1,delta)
                    run(d,fresh,label,t0%(2**64),t1%(2**64),delta,expected)
                    n+=1
    print(json.dumps(dict(passed=n,actualQemuTarget="virt RV64 M-mode smp1",physicalHardware=False,browserQualification=False)),flush=True)
