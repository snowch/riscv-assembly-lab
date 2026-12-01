# Chapter X QEMU qualification for 10.1–10.4

The QEMU tests execute complete projects in draft #106 at
`495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4`. They read the visible source
and linker files from that commit. Fresh variants edit the `COUNT` constant,
the initialized counter or the lock-protected increment. The replay records
authored source, executed source, linker and ELF SHA-256 for every case.
Current checkout base was `fffc1c617f7de00968538db6e8e81111dfeb3fe3`.

## Independent QEMU results

QEMU system RISC-V 10.0.13 Debian build `1:10.0.13+ds-0+deb13u1`,
`virt` with two harts, 128 MiB, no BIOS or OS, native GNU binutils 2.44.
The replay uses QEMU TCG single-thread scheduling with an all-stop debugger
on a local ephemeral loopback port. The guest executes the authored hart
program on two emulated CPU cores sharing QEMU memory. Debugger pauses and
single-steps select the observed schedule, so the trace establishes the
specified observations under that schedule. It supplies no hardware timing,
fairness or weak-memory-frequency measurement.

The assembler uses `-march=rv64ima_zicsr_zifencei -mabi=lp64 -mno-relax`.
GNU ld uses the authored `lab.ld` and `--no-relax`. The GNU default ISA
versions appear in the exact 10.1 ELF's attribute log as
`rv64i2p0_m2p0_a2p0_zmmul1p0_zaamo1p0_zalrsc1p0`, with privilege
specification 1.11. The linker warns that the authored bare-metal LOAD
segment covers both text and data with RWE flags. The linked entry was
`0x80000000` and both real QEMU harts handed off from reset PC `0x1000`.
A single-step of the authored `mhartid` read established actual identities
0 and 1. The host initially read the loader's initialized bytes, then
measured the final shared bytes at hart 0's linked `inspect_result` after
both done flags. Each measured event records the other hart's PC and
checks that a debugger step of the selected hart leaves that PC unchanged.

| Activity | Actual cases | Raw observations |
| --- | --- | --- |
| 10.1 deterministic lost update | Initial 0, 7, −1 → 1, 8, 0 | Both harts' actual LD result checkpoints before either SD. Each hart writes the same incremented value. |
| 10.3 AMOADD.D.AQRL | Counts 0, 1, 5, 17 from 0 → 0, 2, 10, 34. Initial 7/count 3 → 13 and initial −1/count 1 → 1. | Actual loaded old values from the result register form the unique expected modulo-64-bit sequence, with count operations for each hart. |
| 10.4 AMOSWAP.W.AQ/RL | Same six cases plus count 5/increment 3 → 30. | Actual successful acquire enters with lock 1 and old value 0. Every release pairs with the owner's entry and follows the exact counter increment. Single-step verifies lock 0 after each release and no trace overlap. |

All 16 cases reached hart 0's linked result with both done flags and
lock 0. The raw log includes actual checkpoint PCs, assembled instruction
words, recorded registers, memory bytes and the hart identities.

## 10.2 reservation success, invalidation and width

The replay uses the exact `lesson-single-hart.s`, `lesson.s` and
`lesson-failure-diagnostic.s` from the same #106 commit. QEMU passed 9/9
authored cases. Single-hart initial 0, 7 and −1 became 1, 8 and 0. The
dual-hart count 0, 1, 5 and 17 cases from 0 ended at 0, 2, 10 and 34.
Initial 7 with count 3 ended at 13. Each hart completed the prescribed
number of successful SCs. The trace captures each actual LR and SC
register and shared bytes, the actual instruction address and word, and
the other hart's PC. A fresh LR preceded every retry. The traced schedule
included failed SCs for all positive dual-hart counts. Retry counts are
specific to the observed debugger schedule.

In the authored deterministic invalidation case, actual hart 0's
`lr.d.aq` at `0x80000020` read 0 from `0x80000098`. Actual hart 1's
`sd` at `0x8000007c` wrote 42 there. Hart 0's `sc.d.rl` at
`0x80000040` attempted to write 1. Its actual status was nonzero and the
shared bytes remained `2a00000000000000`. Hart 0 reached its linked
result with 42. The observed status was 1 on this QEMU build. The lesson
only needs the architectural zero versus nonzero distinction.

A separate complete technical fixture, `lrsc-width-alignment.s`, includes
a visible machine-mode trap handler. Its 6/6 QEMU controls showed:

| Control | Actual result |
| --- | --- |
| Aligned LR.W/SC.W | LR sign-extended `0x80000000` to `0xffffffff80000000`. SC returned 0 and stored low bits `0x90000001`, preserving upper bits `0x11223344`. |
| Aligned LR.D/SC.D | LR read all 64 bits, `0x1122334480000000`. SC returned 0 and stored `0x5566778890000001` across all eight bytes. |
| Misaligned LR.W and LR.D | With offsets +2 and +4 respectively, actual `mcause` was 4 and `mepc` pointed to the linked LR. |
| Misaligned SC.W and SC.D | Following an aligned LR, SC at +2 and +4 trapped with actual `mcause` 6 and `mepc` at the linked SC. The destination register retained its sentinel. |

All four traps recorded the actual misaligned address in `mtval` and
preserved the initialized word and adjacent guard. Both aligned stores
preserved the same adjacent guard. Raw execution and SHA-256 values are
in `qemu-lrsc.log`. These cases establish the measured QEMU behavior for
normal RAM, the specified distinct-value write and the tested widths
and offsets.

## Pinned browser runtime blocker

Chromium 156.0.8078.79 directly instantiated main's browser WASM
`cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`
using its actual JS bindings. It ran the **same 10.1 ELF** as QEMU
(`3606212242d972d6ed956748ff7a3e54936b7f1338d4b60300664c10f171ce18`).
The direct core starts at linked ELF entry `0x80000000`. After the real
bounded 10,000-cycle run it remained at `0x80000068` in `wait_ready` with
actual hart ID 0, counter 0, hart 0 ready, hart 1 ready clear and both done
flags clear. It never reached the linked result. The diagnostic exercises
the pinned core in Chromium, so it does not provide product UI evidence.

The pinned source archive SHA-256 is
`cb14d54173e32f4c5e7f485bda3efc096e3c3e64122b594a23c3c93d0fd0448a`.
Its `src/lib.rs` defines an `Emulator` with one `Cpu`; `tick()` drives
that CPU. `src/cpu.rs` holds that CPU's PC, registers, MMU and reservation.
The pinned FENCE and FENCE.I implementation entries return `Ok(())`
without a modeled ordering or instruction-fetch effect. This evidence
supports the bounded external emulator activities and a browser target
decision for actual Chapter X multi-hart execution. Browser activation
requires an engine with separate hart state, shared memory and verified
synchronization, or a revised target specification from the architect.

10.4 missing-release timeout, 10.5/10.6 model comparison, 10.7 FENCE.I
and 10.8 full integrated
acceptance remain separate work. The replay establishes the actual
selected aq/rl instruction behavior in these QEMU cases, with no claim
about the full RVWMO model.

## Replay

Have QEMU system RISC-V, GNU RV64 binutils, and the authored commit locally.
Fetch the chapter branch if your clone lacks the authored commit.

```sh
git fetch origin feat/103-chapter-x
python3 docs/review-evidence/chapter10-qemu-atomics/check-qemu.py
python3 docs/review-evidence/chapter10-qemu-atomics/check-lrsc.py
python3 docs/review-evidence/chapter10-qemu-atomics/check-qemu.py --wasm
```

`RISCV_QEMU_SYSTEM` and `RISCV_GNU_PREFIX` select the installed tools.
The Chromium diagnostic uses the repository's Playwright dependency and
`CHROMIUM_PATH` defaults to `/usr/bin/chromium`.
