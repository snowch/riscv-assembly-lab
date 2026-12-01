#!/usr/bin/env python3
"""Independent QEMU observations of the bounded prototype's atomic controls.

The existing exact QEMU harness owns the local-only debug connection and
toolchain. This adds only the complete technical fixtures for #121.
"""
import json
import pathlib
import subprocess
import tempfile

FOLDER = pathlib.Path(__file__).resolve().parent
ROOT = FOLDER.parents[2]
REFERENCE = "687791528266daa285a0a18647cfffa8bc526594"
REFERENCE_PATH = "docs/review-evidence/chapter10-qemu-atomics/check-qemu.py"
source = subprocess.check_output(
    ["git", "-C", str(ROOT), "show", f"{REFERENCE}:{REFERENCE_PATH}"])
harness = {"__file__": str(ROOT / REFERENCE_PATH), "__name__": "qemu_reference"}
exec(compile(source, REFERENCE_PATH, "exec"), harness)
assemble = harness["assemble"]
authored = harness["authored"]
machine = harness["machine"]
debugger_harts = harness["debugger_harts"]
run = harness["run"]
linker = authored("reservation-retry", "lab.ld")


def word(debug, address):
    return int.from_bytes(debug.mem(address, 8), "little")


def observation(width, mode):
    fixture = (FOLDER / "atomic-edges.s").read_bytes()
    edited = fixture.replace(b".equ WIDTH,8", f".equ WIDTH,{width}".encode())
    edited = edited.replace(b".equ MODE,0", f".equ MODE,{mode}".encode())
    # QEMU uses 128 MiB. Use its corresponding RAM boundary, not the
    # prototype's 4 MiB endpoint, for the outside-window controls.
    if mode in (3, 4, 8):
        edited = edited.replace(b"0x80400000", b"0x88000000")
    with tempfile.TemporaryDirectory(prefix="chapter10-qemu-reference-") as path:
        elf, syms, _, evidence = assemble(pathlib.Path(path), fixture, edited, linker)
        with machine(elf, 1) as debug:
            base = syms["counter"]
            before, before_guard = word(debug, base), word(debug, syms["guard"])
            debug.bp(syms["inspect_result"])
            debug.bp(syms["inspect_trap"])
            first = None
            if mode != 5:
                debug.bp(syms["try_atomic"])
                _, regs = debug.resume()
                assert regs[32] == syms["try_atomic"]
                h0 = debugger_harts(debug, 1)[0]
                first_regs = debug.step(h0, syms["try_atomic"])
                debug.bp(syms["try_atomic"], remove=True)
                first = dict(pc=hex(first_regs[32]), status=hex(first_regs[29]),
                             amoRD=hex(first_regs[31]), counter=hex(word(debug, base)))
            _, regs = debug.resume()
            trapped = regs[32] == syms["inspect_trap"]
            assert trapped or regs[32] == syms["inspect_result"]
            final, guard = word(debug, base), word(debug, syms["guard"])
            assert guard == before_guard
            assert before == 0x1122334480000000
            if mode in (5, 6, 7):
                assert trapped and regs[20] == (4 if mode == 5 else 6)
                assert final == before and regs[29:32] == [2**64 - 1] * 3
                assert regs[21] == syms["try_lr" if mode == 5 else "try_atomic"]
                assert regs[22] == base + width // 2
            if mode == 0:
                assert not trapped and regs[29] == 0 and regs[30] != 0
                assert final == (0x1122334490000001 if width == 4 else 0x5566778890000001)
            if mode == 8:
                assert trapped and regs[20] == 7 and final == before
            return dict(width=width, mode=mode, trap=trapped,
                        cause=hex(regs[20]) if trapped else None,
                        mepc=hex(regs[21]) if trapped else None,
                        mtval=hex(regs[22]) if trapped else None,
                        lr=hex(regs[7]), status=hex(regs[29]),
                        second_status=hex(regs[30]), amoRD=hex(regs[31]),
                        final=hex(final), guard=hex(guard), first=first, **evidence)


def spans(kind):
    fixture = (FOLDER / "reservation-spans.s").read_bytes()
    edited = fixture.replace(b".equ CASE,0", f".equ CASE,{kind}".encode())
    with tempfile.TemporaryDirectory(prefix="chapter10-qemu-spans-") as path:
        elf, syms, _, evidence = assemble(pathlib.Path(path), fixture, edited, linker)
        with machine(elf, 2) as debug:
            hart0, hart1 = debugger_harts(debug, 2)
            base = syms["counter"]
            def step(hart):
                reply = debug.call(f"vCont;s:{hart}")
                assert reply.startswith("T")
                return debug.regs(hart)
            def until(hart, address):
                for _ in range(150):
                    if debug.regs(hart)[32] == address:
                        return
                    step(hart)
                raise AssertionError(f"QEMU selected hart failed to reach {address:#x}")
            before, before_guard = word(debug, base), word(debug, syms["guard"])
            until(hart0, syms["hart0_lr"])
            lr = step(hart0)
            assert lr[32] == syms["hart0_sc"]
            until(hart1, syms["peer_write"])
            peer = step(hart1)
            assert peer[32] == syms["peer_result"]
            after, after_guard = word(debug, base), word(debug, syms["guard"])
            sc = step(hart0)
            assert sc[32] == syms["inspect_result"]
            final, guard = word(debug, base), word(debug, syms["guard"])
            assert guard == after_guard
            expected = [0xaa22334480000000, before, before, 0x8081828384858687, before + 1]
            expected_guard = [0x0102030405060799, before_guard, 0x8081828384858687,
                              before_guard, before_guard]
            assert after == expected[kind] and after_guard == expected_guard[kind]
            assert final == (after if sc[29] else (0x5566778890000001 if kind != 3
                                  else (after & 0xffffffff00000000) | 0x90000001))
            return dict(kind=kind, lrPC=hex(syms["hart0_lr"]), peerPC=hex(syms["peer_write"]),
                        scPC=hex(syms["hart0_sc"]), before=hex(before), beforeGuard=hex(before_guard),
                        after=hex(after), afterGuard=hex(after_guard), sc_status=hex(sc[29]),
                        lr=hex(lr[7]), final=hex(final), guard=hex(guard), **evidence)


if __name__ == "__main__":
    print(json.dumps(dict(qemu=run(harness["QEMU"], "--version").decode().splitlines()[0], harness=REFERENCE)), flush=True)
    for width in (4, 8):
        for mode in range(9):
            print(json.dumps(observation(width, mode)), flush=True)
    for kind in range(5):
        print(json.dumps(spans(kind)), flush=True)
