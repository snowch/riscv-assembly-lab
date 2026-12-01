#!/usr/bin/env python3
"""Independent bare-metal QEMU observation of authored local FENCE.I fixture."""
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


def replay(new_word, immediate, fence):
    original = authored("fence-i-local", "lesson.s")
    edited = original.replace(b"0x00900513", f"0x{new_word}".encode())
    if not fence:
        edited = edited.replace(b"    fence.i", b"    nop # control for uncached fetch")
    with tempfile.TemporaryDirectory(prefix="chapterx-qemu-fence-") as path:
        elf, syms, ops, evidence = assemble(pathlib.Path(path), original, edited, authored("fence-i-local", "lab.ld"))
        with machine(elf, 1) as debug:
            hart = debugger_harts(debug, 1)[0]
            regs = debug.regs(hart)
            events = []
            for _ in range(100):
                here = regs[32]
                if here == syms["inspect_result"]:
                    break
                before = word(debug, syms["target"]) & 0xffffffff
                assert debug.call(f"vCont;s:{hart}").startswith("T")
                regs = debug.regs(hart)
                after = word(debug, syms["target"]) & 0xffffffff
                instruction = ops.get(here)
                if here == syms["target"]:
                    events.append(dict(op="target", pc=hex(here), actual_word=hex(before), a0=hex(regs[10])))
                elif instruction and instruction[1].split()[0] == "sw":
                    assert before == 0x00700513 and after == int(new_word, 16)
                    events.append(dict(op="patch", pc=hex(here), before=hex(before), after=hex(after)))
                elif instruction and instruction[1].split()[0] == "fence.i":
                    events.append(dict(op="fence.i", pc=hex(here), actual_word=hex(after)))
            assert regs[32] == syms["inspect_result"]
            assert regs[8] == 7 and regs[9] == immediate % 2**64
            assert events[0]["actual_word"] == "0x700513" and events[0]["a0"] == "0x7"
            assert events[-1]["actual_word"] == hex(int(new_word, 16))
            assert events[-1]["a0"] == hex(immediate % 2**64)
            print(json.dumps(dict(word=new_word, immediate=immediate, fence=fence,
                                  target=hex(syms["target"]), linked_result=hex(regs[32]),
                                  initial=hex(regs[8]), final=hex(regs[9]), events=events, **evidence)), flush=True)


if __name__ == "__main__":
    print(json.dumps(dict(qemu=run(harness["QEMU"], "--version").decode().splitlines()[0],
                          harness=ref["REFERENCE"])), flush=True)
    for data, value in (("00900513", 9), ("00500513", 5), ("fff00513", -1)):
        replay(data, value, True)
    replay("00900513", 9, False)
