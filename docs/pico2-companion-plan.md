# Single-editor Pico 2 build target

Every canonical lesson should aim to offer one editable source with two actions: browser execution and Pico 2 firmware build/download. A second board editor or separately authored duplicate example does not meet this goal.

The browser course uses RV64/xv6 and other declared execution or model targets. The non-wireless Pico 2 uses RV32 RISC-V. Where a complete original lesson program is portable, the board build includes its current source unchanged, assembles for RV32, and supplies board-specific startup and output via the existing pinned SDK runtime. For simple xv6 write and exit calls, a board-only assembler macro expands ECALL into the supplied serial-write/return adapter. It is not an xv6 kernel or native ECALL observation on the board. The board reporter prints selected actual registers and named memory at exit for observation exercises, or the program's written text for output exercises; captured register/memory reports repeat after one run; text-only programs repeat so the USB terminal can connect after boot. Other xv6 syscalls are unsupported. RV64-only instructions are not silently translated.

`content/pico2/companions.json` declares only the board output contract for each verified lesson; it contains no second source. `content/pico2/coverage.json` records remaining lessons, including host projects and target limitations. The generated index covers all 118 lessons. New portable programs must remain the primary lesson's one source, with any target-specific support identified separately.

## Verification

- Build the actual rendered lesson starter (or a complete reference program for a blank-file exercise) against the pinned GNU assembler/linker and RP2350 flash runtime.
- Verify ELF32 and RP2350 RISC-V UF2 for every enabled lesson.
- For edited source, verify actual browser output followed by actual Pico firmware build and edited data in the UF2. Invalidate downloads on any source change, and reject assembler failures.
- Preserve the primary lesson's feedback, editor, drafts and debugger. Do not imply a physical test or identical register width on both targets.
- Adapt incompatible lesson programs only when a single source can represent the intended mechanism without compromising the learning outcome. RV64 width, native F/D, RVV, xv6/Sv39 and conceptual timing models require separate scope decisions. Do not reintroduce duplicate editors.

## Observation contracts

Use one or more of these four patterns, selected to match the learning goal:

- **Program output:** the lesson's actual writes appear over USB serial.
- **Register report:** the supplied adapter captures named registers at exit, before the SDK runs; only the declared registers are formatted and printed.
- **Memory report:** the adapter snapshots the exact named ranges at exit and formats their actual bytes in address order. For bounded strings, this is source (8 bytes), destination (8 bytes), and guard (1 byte), alongside length and status. No automatic register or memory discovery; learners can inspect the supplied support. Keep the referenced labels and sizes when using the report.
- **Physical behaviour:** observe an LED, button, interrupt count or other board interaction. The existing Chapter 13 host projects explicitly identify this evidence.

Program end is the reporting point, not single stepping. A program that never exits does not produce an exit report. Register/memory activities now run once per reset, then repeat the captured report, so mutable data is not changed by repeated execution. Text-only programs still repeat. The four additional Chapter 7 builds compare final computation results only, not the physical pipeline, latency or renaming. Remaining coverage entries identify the intended observation pattern where available; target-specific models or artifact-only lessons have no direct board observation until a suitable exercise is designed.
