#!/usr/bin/env python3
"""Inspect exact Chapter XIV ELF artifacts with native GNU and actual QEMU."""
# Copyright © 2026 Christopher Snow
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import struct
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content/chapter-14"
TOOLS = os.environ.get("RISCV_GNU_PREFIX", "riscv64-linux-gnu-")
QEMU_USER = os.environ.get("RISCV_QEMU_USER", "qemu-riscv64")
QEMU_SYSTEM = os.environ.get("RISCV_QEMU_SYSTEM", "qemu-system-riscv64")
BEFORE, AFTER = 0x1122334455667788, 0x7766554433221100
S_REGISTERS = (8, 9, *range(18, 28))


def run(args):
    return subprocess.run(args, check=True, capture_output=True, timeout=10).stdout


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def words(values):
    return b"".join(struct.pack("<Q", value % (1 << 64)) for value in values)


def source_project(config, key):
    return config["projects"][key]


def build(temp, project, bare):
    source = CONTENT / project["folder"] / project["entry"]
    linker = source.with_name("lab.ld") if bare else ROOT / "site/course/user.ld"
    obj, elf = temp / "lesson.o", temp / "lesson.elf"
    run([TOOLS+"as", "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax",
         "-o", obj, source])
    run([TOOLS+"ld", "--no-relax", "-T", linker, "-o", elf, obj])
    symbols = {}
    for line in run([TOOLS+"nm", "-n", elf]).decode().splitlines():
        if match := re.fullmatch(r"([0-9a-f]+)\s+\w\s+(\S+)", line):
            symbols[match[2]] = int(match[1], 16)
    code = run([TOOLS+"objdump", "-d", elf]).decode()
    call = re.search(r"^\s*([0-9a-f]+):[^\n]*\bjal\s+[^\n]*<stats>$", code, re.M)
    assert call, code
    return source, linker, elf, symbols, int(call[1], 16)


class Debugger:
    """Minimal local GDB remote protocol for QEMU's bounded debugger session."""

    def __init__(self, conn):
        self.conn = conn

    def byte(self):
        data = self.conn.recv(1)
        if not data:
            raise EOFError("QEMU debugger closed")
        return data

    def call(self, request):
        message = request.encode()
        self.conn.sendall(b"$" + message + b"#" + f"{sum(message)%256:02x}".encode())
        while self.byte() != b"$":
            pass
        result = bytearray()
        while (data := self.byte()) != b"#":
            result.extend(data)
        check = self.byte() + self.byte()
        assert int(check, 16) == sum(result)%256
        self.conn.sendall(b"+")
        return result.decode()

    def registers(self):
        raw = bytes.fromhex(self.call("g"))
        return struct.unpack_from("<33Q", raw)

    def stop_at(self, address):
        assert self.call(f"Z1,{address:x},4") == "OK"
        assert self.call("c").startswith(("T", "S"))
        state = self.registers()
        assert state[32] == address, (hex(state[32]), hex(address))
        assert self.call(f"z1,{address:x},4") == "OK"
        return state

    def step(self):
        assert self.call("s").startswith(("T", "S"))
        return self.registers()

    def memory(self, address, size):
        return bytes.fromhex(self.call(f"m{address:x},{size:x}"))


def inspect(temp, project, row, variant, bare):
    source, linker, elf, symbols, call = build(temp, project, bare)
    endpoint = temp / "rsp"
    endpoint.unlink(missing_ok=True)
    serial = temp / "serial"
    serial.write_bytes(b"")
    if bare:
        command = [QEMU_SYSTEM, "-machine", "virt", "-smp", "1", "-m", "128M", "-bios", "none",
                   "-kernel", elf, "-display", "none", "-serial", "file:"+str(serial),
                   "-monitor", "none", "-S", "-gdb", f"unix:{endpoint},server=on,wait=off"]
    else:
        command = [QEMU_USER, "-g", endpoint, elf]
    process = subprocess.Popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    conn = socket.socket(socket.AF_UNIX)
    try:
        conn.settimeout(4)
        for _ in range(100):
            try:
                conn.connect(str(endpoint))
                break
            except (FileNotFoundError, ConnectionRefusedError):
                if process.poll() is not None:
                    raise RuntimeError(process.stderr.read().decode())
                time.sleep(.01)
        else:
            raise TimeoutError("QEMU debugger socket did not appear")

        debugger = Debugger(conn)
        assert debugger.call("?").startswith(("T", "S"))
        reset_pc = debugger.registers()[32]
        assert reset_pc == (0x1000 if bare else symbols["_start"])
        pre = debugger.stop_at(call)
        inputs = list(map(int, row["input"]))
        expected = list(map(int, row["expected"]))
        out = symbols["out"]
        end = symbols["end_values"]
        assert end == symbols["after"]
        assert end-symbols["values"] == 8*len(inputs)
        assert pre[10:13] == (symbols["values"] if inputs else 0, len(inputs), out)
        if inputs:
            assert pre[5] == end-symbols["values"]
            assert debugger.memory(call-16, 8).hex() == "b382a24093d53200"
        if bare:
            assert pre[2] == symbols["stack_top"]
        assert pre[2]%16 == 0
        source_memory = words([BEFORE, *inputs, AFTER])
        assert debugger.memory(symbols["before"], len(source_memory)) == source_memory
        assert debugger.memory(out-8, 40) == words([BEFORE, 0, 0, 0, AFTER])
        callee = debugger.step()
        assert callee[32] == symbols["stats"] and callee[1] == call+4

        count_fault = variant in ("count", "combined")
        return_fault = variant in ("return", "combined")
        extra_read = None
        if inputs and count_fault:
            for index in range(len(inputs)+1):
                at_load = debugger.stop_at(symbols["loop"])
                assert at_load[10] == symbols["values"]+8*index
                loaded = debugger.step()
                if index == len(inputs):
                    assert at_load[10] == end and loaded[5] == AFTER
                    extra_read = hex(at_load[10])
            expected[1] = max(expected[1], AFTER)
            expected[2] += AFTER

        if return_fault:
            repeated = symbols["write_result"]+4
            first = debugger.stop_at(repeated)
            debugger.step()
            twice = debugger.stop_at(repeated)
            assert first[1] == twice[1] == repeated
            assert twice[2] == pre[2]
            assert tuple(twice[i] for i in S_REGISTERS) == tuple(pre[i] for i in S_REGISTERS)
            checkpoint = {"repeatedPC":hex(repeated), "ra":hex(twice[1]), "stoppedAfterSecondVisit":True}
        else:
            caller = debugger.stop_at(call+4)
            assert caller[1] == call+4 and caller[2] == pre[2]
            assert tuple(caller[i] for i in S_REGISTERS) == tuple(pre[i] for i in S_REGISTERS)
            result = debugger.stop_at(symbols["inspect_result"])
            assert words([result[8], result[9], result[18]]) == words(expected)
            assert result[2] == pre[2]
            checkpoint = {"inspectResultPC":hex(result[32]), "callerReturn":hex(caller[32])}

        assert debugger.memory(symbols["before"], len(source_memory)) == source_memory
        output_bytes = debugger.memory(out-8, 40)
        assert output_bytes == words([BEFORE, *expected, AFTER])
        uart = serial.read_bytes()
        assert uart == (b"0\n" if bare else b"")
        if bare:
            parked = debugger.step()
            assert parked[32] == symbols["park"]
            checkpoint["parkPC"] = hex(parked[32])
        print(json.dumps({"target":"virt RV64 M-mode" if bare else "QEMU Linux-user debugger before xv6 EXIT",
                          "variant":variant, "case":row["id"], "call":hex(call), "a0":hex(pre[10]),
                          "count":pre[11], "byteCount":pre[5] if inputs else None, "a2":hex(pre[12]),
                          "resultHex":output_bytes[8:32].hex(), "sp":hex(pre[2]), "extraRead":extra_read,
                          "uartHex":uart.hex(), "sourceSHA256":sha(source), "linkerSHA256":sha(linker),
                          "elfSHA256":sha(elf), **checkpoint}), flush=True)
    finally:
        conn.close()
        process.terminate()
        try:
            process.wait(timeout=1)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        process.stderr.close()


if __name__ == "__main__":
    for tool in (TOOLS+"as", QEMU_USER, QEMU_SYSTEM):
        print(run([tool, "--version"]).decode().splitlines()[0], flush=True)
    configs = {key:json.loads((CONTENT/(key+".json")).read_text())
               for key in ("array-statistics","debug-statistics","port-statistics")}
    total = 0
    with tempfile.TemporaryDirectory(prefix="xiv-qemu-") as tmp:
        temp = Path(tmp)
        for key, config in configs.items():
            for row in config["caseTable"]:
                if key == "debug-statistics":
                    # The replacement specification removes live historical
                    # fault replay. Only the ordinary corrected source is active.
                    inspect(temp,source_project(config,"repaired-"+row["id"]),row,"repaired",False)
                    total += 1
                else:
                    inspect(temp,source_project(config,row["id"]),row,"reference",key=="port-statistics")
                    total += 1
    print(json.dumps({"actualCases":total,"userDebugger":len(configs["array-statistics"]["caseTable"])+len(configs["debug-statistics"]["caseTable"]),"bareMetal":len(configs["port-statistics"]["caseTable"])}),flush=True)
