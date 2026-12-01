#!/usr/bin/env python3
"""Run the exact Chapter X projects in a bounded local dual-hart QEMU VM."""
import argparse
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import time

SOURCE_HEAD = "495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4"
GNU = os.environ.get("RISCV_GNU_PREFIX", "riscv64-linux-gnu-")
QEMU = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")
MASK = (1 << 64) - 1
ROOT = Path(__file__).resolve().parents[3]


def run(*args):
    return subprocess.check_output(args, cwd=ROOT, timeout=10)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def authored(unit, name):
    return run("git", "show", f"{SOURCE_HEAD}:content/chapter-10/{unit}/{name}")


class Debugger:
    def __init__(self, connection):
        self.connection = connection

    def call(self, command):
        payload = command.encode("ascii")
        checksum = f"{sum(payload) % 256:02x}".encode()
        self.connection.sendall(b"$" + payload + b"#" + checksum)
        while (mark := self.connection.recv(1)) != b"$":
            if not mark:
                raise EOFError("QEMU closed the debugger connection")
        data = bytearray()
        while (item := self.connection.recv(1)) != b"#":
            if not item:
                raise EOFError("QEMU closed the debugger connection")
            data.extend(item)
        assert int(self.connection.recv(2), 16) == sum(data) % 256
        self.connection.sendall(b"+")
        return data.decode("ascii")

    def regs(self, hart):
        assert self.call(f"Hg{hart}") == "OK"
        data = bytes.fromhex(self.call("g"))
        assert len(data) >= 33 * 8
        return [int.from_bytes(data[i:i + 8], "little") for i in range(0, 264, 8)]

    def bp(self, addr, remove=False):
        op = "z" if remove else "Z"
        assert self.call(f"{op}1,{addr:x},4") == "OK"

    def resume(self):
        reply = self.call("vCont;c")
        assert reply.startswith("T"), reply
        hart = re.search(r"thread:([^;]+);", reply)[1]
        return hart, self.regs(hart)

    def step(self, hart, addr):
        self.bp(addr, remove=True)
        reply = self.call(f"vCont;s:{hart}")
        assert reply.startswith("T"), reply
        self.bp(addr)
        return self.regs(hart)

    def mem(self, address, length):
        return bytes.fromhex(self.call(f"m{address:x},{length:x}"))


def build(directory, unit, count, initial, increment=1):
    original = authored(unit, "lesson.s")
    source = re.sub(rb"(?m)^\.equ COUNT,\d+$", f".equ COUNT,{count}".encode(), original)
    source = source.replace(b"counter: .dword 0", f"counter: .dword {initial}".encode())
    if increment != 1:
        assert unit == "lock-acquire-release"
        prior = b"        addi t2,t2,1"
        assert source.count(prior) == 1
        source = source.replace(prior, f"        addi t2,t2,{increment}".encode())
    return assemble(directory, original, source, authored(unit, "lab.ld"))


def assemble(directory, original, source, linker):
    assembly = directory / "lesson.s"
    link_script = directory / "lab.ld"
    obj = directory / "lab.o"
    elf = directory / "lab.elf"
    assembly.write_bytes(source)
    link_script.write_bytes(linker)
    run(GNU + "as", "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax", "-o", obj, assembly)
    run(GNU + "ld", "--no-relax", "-T", link_script, "-o", elf, obj)
    symbols = {}
    for line in run(GNU + "nm", "-n", elf).decode().splitlines():
        found = re.fullmatch(r"([0-9a-f]+)\s+\w\s+(\S+)", line)
        if found:
            symbols[found[2]] = int(found[1], 16)
    instructions = {}
    for line in run(GNU + "objdump", "-d", "-M", "no-aliases", elf).decode().splitlines():
        found = re.match(r"\s*([0-9a-f]+):\s+([0-9a-f]{8})\s+(.+)", line)
        if found:
            instructions[int(found[1], 16)] = (found[2], found[3].strip())
    return elf, symbols, instructions, {
        "authoredSourceSHA256": sha(original),
        "executedSourceSHA256": sha(source),
        "linkerSHA256": sha(linker),
        "elfSHA256": sha(elf.read_bytes()),
    }


def instruction(instructions, mnemonic, operands=None):
    matches = []
    for addr, (_, text) in instructions.items():
        parts = text.split(None, 1)
        op = parts[0]
        args = parts[1] if len(parts) == 2 else ""
        if op == mnemonic and (operands is None or args == operands):
            matches.append(addr)
    assert len(matches) == 1, (mnemonic, operands, matches, instructions)
    return matches[0]


def values(debug, symbols):
    return {
        name: debug.mem(symbols[name], size)
        for name, size in (("counter", 8), ("ready", 8), ("done", 8), ("lock", 4))
    }


def debugger_harts(debug, count):
    harts = []
    reply = debug.call("qfThreadInfo")
    while reply.startswith("m"):
        harts.extend(reply[1:].split(","))
        reply = debug.call("qsThreadInfo")
    assert len(harts) == count and reply == "l", (harts, reply)
    return harts


def execute(debug, unit, count, initial, increment, symbols, instructions):
    harts = debugger_harts(debug, 2)
    reset = [debug.regs(hart)[32] for hart in harts]
    assert reset == [0x1000, 0x1000]
    before = values(debug, symbols)
    assert before["counter"] == (initial & MASK).to_bytes(8, "little")
    assert all(not any(before[k]) for k in ("ready", "done", "lock"))

    events = {}
    operations = {}
    if unit == "two-harts-shared-word":
        load = instruction({a: i for a, i in instructions.items() if a < symbols["wait_ready"]}, "ld", "t2,0(s1)")
        store = instruction(instructions, "sd", "t2,0(s1)")
        events.update({load + 4: "loaded", store: "store"})
        operations.update({load + 4: load, store: store})
    elif unit == "atomic-add":
        amo = instruction(instructions, "amoadd.d.aqrl")
        events[amo + 4] = "atomic-old"
        operations[amo + 4] = amo
    else:
        acquire = instruction(instructions, "amoswap.w.aq")
        release = instruction(instructions, "amoswap.w.rl")
        events.update({acquire + 8: "lock-enter", release: "lock-release"})
        operations.update({acquire + 8: acquire, release: release})

    result = symbols["inspect_result"]
    entry = symbols["_start"]
    for address in [entry, result, *events]:
        debug.bp(address)
    trace = []
    boot = {}
    loaded = set()
    owner = None
    owner_initial = None
    previous = []
    limit = 10 + 4 * count
    for _ in range(limit):
        tid, regs = debug.resume()
        pc = regs[32]
        if pc == entry:
            assert tid not in boot
            stepped = debug.step(tid, pc)
            assert stepped[8] in (0, 1) and stepped[32] == entry + 4
            boot[tid] = {"entryPC": hex(pc), "mhartid": stepped[8]}
            if len(boot) == 2:
                debug.bp(entry, remove=True)
            continue
        hart = regs[8]
        assert boot[tid]["mhartid"] == hart
        if pc == result:
            assert hart == 0
            break
        event = events[pc]
        peer = next(other for other in harts if other != tid)
        peer_pc = debug.regs(peer)[32]
        state = values(debug, symbols)
        operation = operations[pc]
        row = {"hart": hart, "pc": hex(pc), "event": event, "peerPC": hex(peer_pc),
               "checkpointInstruction": instructions[pc][1],
               "operationPC": hex(operation), "operation": instructions[operation][1],
               "operationWord": instructions[operation][0],
               "t2": hex(regs[7]), "t3": hex(regs[28]),
               "counter": state["counter"].hex(), "lock": state["lock"].hex()}
        if event == "loaded":
            assert regs[7] == initial & MASK
            loaded.add(hart)
        elif event == "store":
            assert loaded == {0, 1}
            assert regs[7] == (initial + 1) & MASK
        elif event == "atomic-old":
            previous.append(regs[7])
        elif event == "lock-enter":
            assert owner is None and regs[28] == 0 and state["lock"] == b"\x01\0\0\0"
            owner = hart
            owner_initial = int.from_bytes(state["counter"], "little")
        elif event == "lock-release":
            assert owner == hart and state["lock"] == b"\x01\0\0\0"
            assert int.from_bytes(state["counter"], "little") == (owner_initial + increment) & MASK
            owner = None
            owner_initial = None
        trace.append(row)
        stepped = debug.step(tid, pc)
        assert stepped[32] == pc + 4
        assert debug.regs(peer)[32] == peer_pc
        if event == "lock-release":
            assert debug.mem(symbols["lock"], 4) == bytes(4)
    else:
        raise AssertionError("bounded checkpoint count exhausted")

    assert {item["mhartid"] for item in boot.values()} == {0, 1}
    final = values(debug, symbols)
    expected = (initial + (1 if unit == "two-harts-shared-word" else 2 * count * increment)) & MASK
    assert regs[7] == expected
    assert final["counter"] == expected.to_bytes(8, "little")
    assert final["done"] == b"\x01\0\0\0\x01\0\0\0"
    assert final["lock"] == bytes(4) and owner is None and owner_initial is None
    if unit == "two-harts-shared-word":
        assert [row["event"] for row in trace[:2]] == ["loaded", "loaded"]
        assert sorted(row["hart"] for row in trace if row["event"] == "store") == [0, 1]
    elif unit == "atomic-add":
        assert sorted(previous) == sorted((initial + i) & MASK for i in range(2 * count))
        assert [sum(row["hart"] == hart for row in trace) for hart in (0, 1)] == [count, count]
    else:
        for hart in (0, 1):
            assert sum(row["event"] == "lock-enter" and row["hart"] == hart for row in trace) == count

    return {
        "resetPCs": [hex(pc) for pc in reset], "boot": boot,
        "initialBytes": {k: v.hex() for k, v in before.items()},
        "linkedResultPC": hex(result), "resultHart": 0, "t2": hex(regs[7]),
        "pausedHartPCs": {t: hex(debug.regs(t)[32]) for t in harts},
        "finalBytes": {k: v.hex() for k, v in final.items()}, "trace": trace,
    }


def connect(port, process):
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError(process.stderr.read().decode())
        try:
            conn = socket.create_connection(("127.0.0.1", port), timeout=4)
            conn.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            return conn
        except ConnectionRefusedError:
            time.sleep(0.025)
    raise TimeoutError("QEMU debugger did not open")


@contextmanager
def machine(elf, harts):
    with socket.socket() as choose:
        choose.bind(("127.0.0.1", 0))
        port = choose.getsockname()[1]
    args = [QEMU, "-machine", "virt", "-accel", "tcg,thread=single", "-smp", str(harts),
            "-m", "128M", "-bios", "none", "-kernel", str(elf), "-display", "none",
            "-serial", "none", "-monitor", "none", "-S", "-gdb", f"tcp:127.0.0.1:{port}"]
    with subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE) as vm:
        try:
            with connect(port, vm) as connection:
                debug = Debugger(connection)
                assert debug.call("?").startswith("T")
                yield debug
        finally:
            vm.kill()


def case(unit, count, initial, increment=1):
    with tempfile.TemporaryDirectory(prefix="chapter10-qemu-") as folder:
        elf, symbols, instructions, evidence = build(Path(folder), unit, count, initial, increment)
        with machine(elf, 2) as debug:
            evidence.update(execute(debug, unit, count, initial, increment, symbols, instructions))
        print(json.dumps(dict(unit=unit, count=count, initial=initial, increment=increment, **evidence)), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--wasm", action="store_true", help="run the companion Chromium diagnostic instead")
    if parser.parse_args().wasm:
        with tempfile.TemporaryDirectory(prefix="chapter10-wasm-") as folder:
            elf, symbols, _, evidence = build(Path(folder), "two-harts-shared-word", 1, 0)
            print(json.dumps(evidence), flush=True)
            output = run("node", Path(__file__).with_name("probe-wasm.mjs"), elf, json.dumps(symbols))
            print(output.decode().strip(), flush=True)
        return
    print(run(QEMU, "--version").decode().splitlines()[0], flush=True)
    print(run(GNU + "as", "--version").decode().splitlines()[0], flush=True)
    print(f"authored source {SOURCE_HEAD}; base {run('git','rev-parse','HEAD').decode().strip()}", flush=True)
    cases = [("two-harts-shared-word", 1, v) for v in (0, 7, -1)]
    for unit in ("atomic-add", "lock-acquire-release"):
        cases.extend((unit, n, i) for n, i in [(0, 0), (1, 0), (5, 0), (17, 0), (3, 7), (1, -1)])
    cases.append(("lock-acquire-release", 5, 0, 3))
    for item in cases:
        case(*item)
    print(f"PASS {len(cases)}/{len(cases)} dual-hart QEMU cases", flush=True)


if __name__ == "__main__":
    main()
