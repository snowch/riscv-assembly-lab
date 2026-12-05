# Shared Pico 2 lesson expansion — 2026-12-05

Baseline: 51/118 lessons with browser-built firmware; 67 outstanding. This batch adds 16 (23.9% of outstanding), reaching 67/118. Coverage means a browser firmware build from the current editor for the stated supported activity, not a claim that every draft, target feature, or assessment case runs on the board.

## Learner design and technical review

Independent reviews of Chapters 7–8, 9–11, 12–14 and a cross-course skeptical review prioritised real, visible, transferable observations. The lesson's existing target remains authoritative for its full learning objective. No second editor, hidden source replacement, automatic register selection, or simulated board evidence was added. The secondary build action produces UF2 (and ELF32 for projects); actual shared-source branches are visible. Existing linker and hart settings must match the authored project. Report contracts explicitly name registers/ranges, signed width and allocations.

| Lesson | Board activity / constraint |
|---|---|
| 7.3 | Actual dependent arithmetic, not pipeline timing |
| 7.9, 7.11 | Actual bounded array sum, including faulty/repaired comparison; not cache or timing evidence |
| 10.2 | Single-hart LR.W/SC.W draft; no peer interference |
| 10.7 | Real static local FENCE.I; no code modification or peer |
| 11.2 | Actual supplied stack alignment and marker bytes; not OS loader |
| 11.3 | Adapter write count and message bytes; not OS privilege transition |
| 12.1 | Same message loop, SDK USB character output rather than virt UART |
| 12.2 | Explicit paired word copy/clear; SDK startup has already occurred |
| 12.3 | Actual RAM symbol addresses and copied bytes, fixed board linker, separate ELF32 |
| 12.4 | RP2350 UART0 TXFF poll and bounded data-register writes; USB report of accepted writes, not wire evidence |
| 12.5 | SDK timer elapsed-deadline polling, not hardware compare interrupt |
| 14.1 | Signed-32 statistics within original 8-byte slots, guard report |
| 14.2 | Assembly-only ABI practice, learner must implement stats.s; selected registers, stack before/after and guards; no C or RV64 extrema |
| 14.3 | Explicit two-target nested-call repair, signed-32 cases |
| 14.4 | Actual final register values, including deliberately initialized t4 for wrong-destination case, not instruction trace |

Physical-board operation has not been tested. UART constants checked against pinned Pico SDK RP2350 generated headers (UART0_BASE 0x40070000, UARTFR offset 0x18, TXFF mask 0x20, UARTDR offset 0, GP0 UART function 2); real linked SDK exports used. Timer uses real time_us_64 and bounded unsigned elapsed comparison. These are firmware-link qualifications, not peripheral/USB measurements.

## Verification

- Existing all-companions build test now covers all 67 contracts, including intentional blank and TODO assembly failures, submitted completed assembly-only ABI practice, actual ELF32 and RP2350 RISC-V UF2.
- Independent QEMU RV32 Linux I/O shim exercises actual shared assembly and reporter on representative originals, edited values, strides, the intentional faulty sum and repair, LR/SC, static FENCE.I, stack/marker, write count, boot message, paired copy, stats/guards, nested repair, separate-object ABI and wrong destination. QEMU user-mode is **not** Pico firmware, a board peripheral simulator or evidence of physical USB.
- Existing RV64 authored and linked behaviour retained, with strictly enumerated dual-source variants in exact-source bare-metal gates; original variants remain accepted.
- Independent browser review at mobile/dark viewport built and downloaded new firmware from the actual editor and verified the reservation draft gate. The full release workflow remains required.

Outstanding dual-hart, floating-point/vector, virtual-memory/OS, real hardware compare/trap, custom board linker and RV32 C/ABI cases remain limited or planned; do not present partial observations as qualification of the absent mechanism.
