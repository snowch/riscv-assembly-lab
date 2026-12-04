# Optional 13.2: check RV32 decimal conversion on a host

No board or flash is required. The five-file firmware project remains separate: main.c, lab.S, CMakeLists.txt, build.sh and acquire.sh. Save/export all five exactly to one project folder. The firmware is for optional non-W Pico 2 RP2350 RISC-V, but this checker runs **only the current lab.S arithmetic routines** with an independent RV32 caller in QEMU's virt machine. It does not execute the Pico SDK program, emulate RP2350, check USB serial transport, or observe a physical board.

## Complete separate checker sources

Save these five repository files into a separate checker folder, keeping filenames unchanged:

- [run-rv32-decimal.sh](../../tests/fixtures/chapter13/run-rv32-decimal.sh): explicit host build and run script
- [rv32-decimal-cases.c](../../tests/fixtures/chapter13/rv32-decimal-cases.c): actual bounded sum, decimal bytes, returned pointer, terminator, untouched prefix and guards
- [rv32-test.S](../../tests/fixtures/chapter13/rv32-test.S): actual RV32 test entry, return and SP/s0/s1 preservation checks
- [rv32-test.ld](../../tests/fixtures/chapter13/rv32-test.ld): explicit QEMU virt CPU-only linker layout
- [rv32-decimal-zero-fault.S](../../tests/fixtures/chapter13/rv32-decimal-zero-fault.S): separate deliberately faulty zero-loop diagnostic

These are visible test sources, not hidden support. Never add their files to CMakeLists.txt or build/flash the test ELF as board firmware.

## Host prerequisites and command

Use a Linux host with Bash and GNU coreutils (timeout, realpath, sha256sum), a writable output directory, the **pinned Pico RISC-V GCC 16.1.0 toolchain** (from the approved project acquire.sh, with bin/riscv32-pico-elf-gcc), and qemu-system-riscv32 (verified here with QEMU 10.0.13) on the host. The checker does not require the Pico SDK or Picotool; the separate actual firmware build still uses its pinned complete dependencies.

In the checker folder, set the following paths for your own local installation, current five-file export, and a fresh output location:

    TOOLCHAIN=/absolute/path/to/pico-riscv-toolchain
    QEMU_SYSTEM_RISCV32=/absolute/path/to/qemu-system-riscv32
    PROJECT_DIR=/absolute/path/to/current-five-file-project
    NEW_OUTPUT_DIR=/absolute/path/to/new-cpu-check-output
    bash run-rv32-decimal.sh "$TOOLCHAIN" "$QEMU_SYSTEM_RISCV32" "$NEW_OUTPUT_DIR" "$PROJECT_DIR/lab.S"

The last argument is the exact current edited assembly, not a hidden reference. The command prints its SHA-256 and compiler/emulator versions and actual produced ELF hashes. It checks sum32 and u32_decimal on the seven specified values, plus the independent null/count-zero path. Current assembly success is explicitly printed as PASS. It then builds the separate faulty diagnostic (expected failure status 1), independently verifies the empty string at returned index 10 on zero and intact nonzero cases/guards, then rebuilds the same supplied current assembly and confirms PASS. Unexpected current or diagnostic failure/timeout exits nonzero; read the actual message and restore/fix your visible current lab.S before rerunning into a fresh output directory. An expected diagnostic failure is success of the diagnostic, not success of the faulty program.

The CPU checker initializes guards and prefix bytes to sentinels for actual tests; the conceptual 11-byte decimal buffer does not assume an initialized prefix. Serial strings listed in the lesson are **expected**, not physically observed.
