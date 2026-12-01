#!/usr/bin/env python3
"""Observe authored Chapter X LR/SC projects and isolated width/alignment controls."""
import json
from pathlib import Path
import runpy
import tempfile

SCRIPTS = Path(__file__).resolve().parent
common = runpy.run_path(str(SCRIPTS / "check-qemu.py"))
assemble = common["assemble"]
authored = common["authored"]
debugger_harts = common["debugger_harts"]
instruction = common["instruction"]
machine = common["machine"]
run = common["run"]
MASK = common["MASK"]
UNIT = "reservation-retry"
S0, S1, T2, T3, T4, T5, PC = 8, 9, 7, 28, 29, 30, 32


def uint(data):
    return int.from_bytes(data, "little")


def execute_authored(debug, harts, kind, count, initial, symbols, ops):
    tids = debugger_harts(debug, harts)
    reset = {tid: hex(debug.regs(tid)[PC]) for tid in tids}
    assert set(reset.values()) == {"0x1000"}

    counter, entry, result = (symbols[k] for k in ("counter", "_start", "inspect_result"))
    assert uint(debug.mem(counter, 8)) == initial & MASK
    lr = instruction(ops, "lr.d.aq")
    sc = instruction(ops, "sc.d.rl")
    peer_store = instruction(ops, "sd", "t5,0(s1)") if kind == "invalidation" else None
    watch = [entry, result, lr, sc]
    if peer_store is not None:
        watch.append(peer_store)
    for address in watch:
        debug.bp(address)

    boot = {}
    trace = []
    active_lr = {}
    successes = [0] * harts
    for _ in range(12 + 20 * count):
        tid, before = debug.resume()
        pc = before[PC]
        if pc == entry:
            assert tid not in boot
            after = debug.step(tid, pc)
            assert after[PC] == entry + 4 and after[S0] in range(harts)
            boot[tid] = {"entryPC": hex(pc), "mhartid": after[S0]}
            if len(boot) == harts:
                debug.bp(entry, remove=True)
            continue
        hart = before[S0]
        assert hart == boot[tid]["mhartid"]
        if pc == result:
            assert hart == 0
            break

        assert pc in watch
        assert before[S1] == counter
        other_pcs = {other: hex(debug.regs(other)[PC]) for other in tids if other != tid}
        before_bytes = debug.mem(counter, 8)
        after = debug.step(tid, pc)
        assert after[PC] == pc + 4
        assert other_pcs == {other: hex(debug.regs(other)[PC]) for other in other_pcs}
        after_bytes = debug.mem(counter, 8)
        item = {
            "hart": hart, "pc": hex(pc), "afterPC": hex(after[PC]), "otherHartPCs": other_pcs,
            "instruction": ops[pc][1], "word": ops[pc][0], "address": hex(counter),
            "beforeBytes": before_bytes.hex(), "afterBytes": after_bytes.hex(),
        }
        if pc == lr:
            assert hart not in active_lr
            assert after[T2] == uint(before_bytes) and before_bytes == after_bytes
            active_lr[hart] = after[T2]
            item.update(event="LR", old=hex(after[T2]))
        elif pc == sc:
            old = active_lr.pop(hart)
            candidate = (old + 1) & MASK
            assert before[T3] == candidate
            status = after[T4]
            if status == 0:
                assert uint(before_bytes) == old and uint(after_bytes) == candidate
                successes[hart] += 1
            else:
                assert after_bytes == before_bytes
            item.update(event="SC", old=hex(old), candidate=hex(candidate), status=hex(status))
        else:
            assert kind == "invalidation" and hart == 1 and pc == peer_store
            assert before[T5] == 42 and uint(after_bytes) == 42
            item.update(event="peer-store", value=hex(before[T5]))
        trace.append(item)
    else:
        raise AssertionError("bounded LR/SC checkpoint count exhausted")

    assert set(item["mhartid"] for item in boot.values()) == set(range(harts))
    assert not active_lr
    final = debug.mem(counter, 8)
    if kind == "invalidation":
        assert [(row["hart"], row["event"]) for row in trace] == [(0, "LR"), (1, "peer-store"), (0, "SC")]
        assert uint(final) == 42 and before[T5] == 42 and before[T4] != 0
        assert successes == [0, 0]
    else:
        assert successes == [count] * harts
        assert uint(final) == (initial + count * harts) & MASK
        assert before[T5 if kind == "single" else T2] == uint(final)

    return {
        "resetPCs": reset, "boot": boot, "resultPC": hex(result), "resultHart": 0,
        "counterAddress": hex(counter), "finalBytes": final.hex(), "successesByHart": successes,
        "trace": trace,
    }


def execute_width(debug, width, bad, symbols, ops):
    tids = debugger_harts(debug, 1)
    assert debug.regs(tids[0])[PC] == 0x1000
    counter = symbols["counter"]
    initial = debug.mem(counter, 16)
    assert initial.hex() == "000000804433221110325476bebafeca"
    lr, sc = [symbols[label] for label in ("try_lr", "try_sc")]
    result, trap = [symbols[label] for label in ("inspect_result", "inspect_trap")]
    for address in [result, trap]:
        debug.bp(address)
    _, regs = debug.resume()
    pc = regs[PC]
    assert regs[S0] == 0
    final = debug.mem(counter, 16)
    old = (0xffffffff80000000 if width == 4 else 0x1122334480000000)
    trapped = pc == trap
    cause = regs[20] if trapped else None
    fault_pc = regs[21] if trapped else None
    value = regs[22] if trapped else None
    if bad is None:
        assert pc == result and regs[T2] == old and regs[T4] == 0
        assert regs[T5] == uint(final[:8])
        expected = {4: "0100009044332211", 8: "0100009088776655"}
        assert final.hex() == expected[width] + initial[8:].hex()
    else:
        assert trapped and final == initial
        assert regs[T4] == MASK  # The trapping instruction never writes an SC status.
        assert fault_pc == (lr if bad == "LR" else sc)
        assert value == counter + width // 2
        assert cause == (4 if bad == "LR" else 6)

    return {
        "width": width, "misaligned": bad, "checkpointPC": hex(pc), "trapped": trapped,
        "mcause": cause, "mepc": hex(fault_pc) if trapped else None,
        "mtval": hex(value) if trapped else None,
        "lrWord": ops[lr][0], "scWord": ops[sc][0],
        "lrPC": hex(lr), "scPC": hex(sc), "counterAddress": hex(counter),
        "lrValue": None if bad == "LR" else hex(regs[T2]),
        "scStatus": None if trapped else hex(regs[T4]), "t4": hex(regs[T4]),
        "beforeBytes": initial.hex(), "afterBytes": final.hex(),
    }


def replay(name, original, edited, harts, check):
    with tempfile.TemporaryDirectory(prefix="chapter10-lrsc-") as folder:
        elf, symbols, words, hashes = assemble(Path(folder), original, edited, authored(UNIT, "lab.ld"))
        with machine(elf, harts) as debug:
            row = check(debug, symbols, words)
    print(json.dumps(dict(case=name, harts=harts, **hashes, **row)), flush=True)


def main():
    print(run(common["QEMU"], "--version").decode().splitlines()[0])
    print(run(common["GNU"] + "as", "--version").decode().splitlines()[0])
    print(f"authored source {common['SOURCE_HEAD']}", flush=True)
    vectors = [("single", 1, 1, initial) for initial in (0, 7, -1)]
    vectors += [("dual", 2, count, initial) for count, initial in [(0, 0), (1, 0), (5, 0), (17, 0), (3, 7)]]
    vectors.append(("invalidation", 2, 1, 0))
    files = {"single": "lesson-single-hart.s", "dual": "lesson.s", "invalidation": "lesson-failure-diagnostic.s"}
    for kind, harts, count, initial in vectors:
        original = authored(UNIT, files[kind])
        edited = original.replace(b".equ COUNT,1", f".equ COUNT,{count}".encode())
        edited = edited.replace(b"counter: .dword 0", f"counter: .dword {initial}".encode())
        replay(f"{kind}-{count}-{initial}", original, edited, harts,
               lambda d, s, i: execute_authored(d, harts, kind, count, initial, s, i))

    diagnostic = (SCRIPTS / "lrsc-width-alignment.s").read_bytes()
    for width in (4, 8):
        for bad in (None, "LR", "SC"):
            edited = diagnostic.replace(b".equ WIDTH, 8", f".equ WIDTH, {width}".encode())
            if bad:
                edited = edited.replace(f".equ BAD_{bad}, 0".encode(), f".equ BAD_{bad}, {width // 2}".encode())
            replay(f"width-{width}-{bad or 'aligned'}", diagnostic, edited, 1,
                   lambda d, s, i: execute_width(d, width, bad, s, i))
    print(f"PASS {len(vectors)}/{len(vectors)} authored LR/SC cases and 6/6 width/alignment controls")


if __name__ == "__main__":
    main()
