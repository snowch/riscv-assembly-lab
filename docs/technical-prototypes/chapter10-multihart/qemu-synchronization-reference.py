#!/usr/bin/env python3
"""Independent QEMU checks of the complete authored synchronization variants."""
import json
import pathlib
import runpy
import tempfile

FOLDER = pathlib.Path(__file__).resolve().parent
ref = runpy.run_path(str(FOLDER / "qemu-atomic-reference.py"))
authored, assemble, machine = (ref[key] for key in ("authored", "assemble", "machine"))
debugger_harts, word = (ref[key] for key in ("debugger_harts", "word"))
harness = ref["harness"]
run = ref["run"]
VECTORS = [(0, 0), (0, 1), (0, 5), (0, 17), (7, 3), (-1, 1)]
MASK = 2**64 - 1


def replay(unit, file, mode, role, initial, count, increment=1, missing=False):
    original = authored(unit, file)
    edited = original.replace(b"counter: .dword 0", f"counter: .dword {initial}".encode())
    edited = edited.replace(b".equ COUNT,1", f".equ COUNT,{count}".encode())
    if increment != 1:
        if mode == "lrsc":
            edited = edited.replace(b"addi t3,t2,1", f"addi t3,t2,{increment}".encode())
        elif mode == "lock":
            edited = edited.replace(b"        addi t2,t2,1", f"        addi t2,t2,{increment}".encode())
        elif mode == "amo":
            edited = edited.replace(b"amoadd.d.aqrl t2,t6,(s1)",
                                    f"li t5,{increment}\n        amoadd.d.aqrl t2,t5,(s1)".encode())
    if missing:
        edited = edited.replace(b"amoswap.w.rl zero,zero,(s5)", b"nop # deliberately omitted release")
    single = file == "lesson-single-hart.s"
    with tempfile.TemporaryDirectory(prefix="chapterx-qemu-sync-") as path:
        elf, syms, _, evidence = assemble(pathlib.Path(path), original, edited, authored(unit, "lab.ld"))
        with machine(elf, 1 if single else 2) as debug:
            base = syms["counter"]
            assert word(debug, base) == (initial & MASK)
            harts = debugger_harts(debug, 1 if single else 2)
            if missing:
                for index in range(400):
                    hart = harts[index % 2]
                    assert debug.call(f"vCont;s:{hart}").startswith("T")
                    assert debug.regs(harts[0])[32] != syms["inspect_result"]
                regs = debug.regs(harts[0])
                reached = False
                assert word(debug, base) == (initial + increment) & MASK
                assert word(debug, syms["lock"]) & 0xffffffff == 1
                assert word(debug, syms["done"]) in (1, 1 << 32)
            else:
                debug.bp(syms["inspect_result"])
                hart, regs = debug.resume()
                assert hart == harts[0] and regs[32] == syms["inspect_result"]
                reached = True
                target_count = 1 if mode == "broken" else 0 if mode == "scaffold" else count * (1 if single else 2)
                assert word(debug, base) == (initial + target_count * increment) & MASK
                if single:
                    assert regs[30] == word(debug, base)
                else:
                    assert word(debug, syms["done"]) == 0x100000001
                    assert word(debug, syms["lock"]) & 0xffffffff == 0
            result = dict(role=role, mode=mode, initial=initial, count=count, increment=increment,
                          reached=reached, selected_step_budget=400 if missing else None,
                          linked_result=hex(syms["inspect_result"]), actual_hart0_pc=hex(regs[32]),
                          pcs=[hex(debug.regs(hart)[32]) for hart in harts], final=hex(word(debug, base)),
                          lock=None if single else hex(word(debug, syms["lock"]) & 0xffffffff),
                          done=None if single else hex(word(debug, syms["done"])), **evidence)
            print(json.dumps(result), flush=True)


if __name__ == "__main__":
    print(json.dumps(dict(qemu=run(harness["QEMU"], "--version").decode().splitlines()[0],
                          harness=ref["REFERENCE"])), flush=True)
    for initial in (0, 7, -1):
        replay("reservation-retry", "lesson-single-hart.s", "lrsc", "chapter10.2-single", initial, 1)
    for initial, count in VECTORS:
        replay("reservation-retry", "lesson.s", "lrsc", "chapter10.2-dual", initial, count)
        replay("lock-acquire-release", "lesson.s", "lock", "chapter10.4-lock", initial, count)
    replay("lock-acquire-release", "lesson.s", "lock", "chapter10.4-lock", 0, 5, 3)
    replay("lock-acquire-release", "lesson.s", "lock", "chapter10.4-omitted-release", 0, 1, missing=True)
    replay("shared-counter-repair", "lesson.s", "broken", "chapter10.8-broken", 0, 1)
    replay("shared-counter-repair", "lesson-scaffold.s", "scaffold", "chapter10.8-scaffold", 0, 1)
    for mode, file in (("amo", "lesson-atomic-reference.s"), ("lrsc", "lesson-lr-reference.s")):
        for initial, count in VECTORS:
            replay("shared-counter-repair", file, mode, f"chapter10.8-{mode}", initial, count)
        replay("shared-counter-repair", file, mode, f"chapter10.8-{mode}", 0, 5, 3)
