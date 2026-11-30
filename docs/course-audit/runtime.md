# Runtime support matrix

Baseline [4babf918](https://github.com/snowch/riscv-assembly-lab/tree/4babf918345b53b868f7be7e392bf739ecd5d4de). Build acceptance, functional execution, guest ABI, and physical evidence are separate claims. See [pinned assets](../../asset-manifest.json), [provenance and build revisions](../../site/NOTICE.md), and the [CI workflow](../../.github/workflows/pages.yml).

| Mode | Build and entry | Execution and observation | Limits and evidence |
| --- | --- | --- | --- |
| Focused browser assembly | GNU binutils WASM 2.46.0.20260210; RV64GC/LP64D; generated non-compressed source, inputs, data, reporter and exit | Patched riscv-rust functional CPU with fresh xv6 filesystem. Actual register/memory reporter, CPU pauses, GNU disassembly, optional stack and bounded memory watches | [makeProgram](../../site/course/model.js), [builder](../../site/course/builder.js), [worker](../../site/course/worker.js), [debug tests](../../tests/debugging.test.js). Source expands to multiple instructions. |
| Browser C | Pinned RV64 TinyCC WASM, GNU ld links supplied assembly caller/reporter; freestanding function | Same guest and CPU; actual GNU objdump output and address breakpoints | No system headers or libc. No C source-line association. Compiler input/output caps apply. |
| Full browser assembly | GNU as/ld, learner-owned entry, output and exit. Playground preserves whole source | Fresh xv6 process; write 16, exit 2; debugger samples at actual pauses | No stdin; no automatic register printing. Prior paused state retains its observation time. See [project execution tests](../../tests/playground-execution.test.js). |
| Independent QEMU user | Portable grader harness uses Linux-hosted QEMU user mode for compatible machine code | Independent integer/case comparison | xv6 syscall programs stay in the guest. Corpus acceptance is finite and scoped. See [QEMU checks](../../tools/check-course.js). |
| Bare-metal browser / external QEMU virt | Packaged RV64 ELF with its own entry and platform-specific linker placement | Browser emulator boots it and emits MMIO UART text. Downloadable external QEMU virt path documented | Distinct from xv6 user execution. External QEMU system reproduction and new timer/interrupt capability need their own evidence. |
| Pico 2 builder / board | GNU WASM RV32IMAC/ILP32 links with the relocatable SDK runtime and creates UF2; SDK 2.3.1 | Build artifact can be inspected; execution requires RP2350 Pico 2 in RISC-V mode | Original Pico/RP2040 uses Arm. No physical test in this audit. USB serial belongs to SDK-based firmware, with board-specific setup. |
| Processor teaching models | Future custom HTML/CSS/SVG over architectural inputs or independent deterministic fixtures | Display illustrative stages, timing or cache assumptions with explicit labels | Bundled CPU steps architecturally. No cycle timing, cache/pipeline state or measured hardware throughput is exposed. |

The current xv6 guest lacks FP process-state management. Treat compressed instruction debugger mapping, multi-hart LR/SC and ordering, Zbb/RVV and broader privileged features as unqualified until targeted executable evidence exists. The targeted PTE U/SUM/MXR/MPRV and cache-invalidation fix has actual guard fault coverage and limited scope. The guest retains the 16 MiB debugger workaround. Sources are bounded to 64 KiB, prepared C to 7,500 bytes and C object to 8,192 bytes, ELF to 256 KiB and console to 64 KiB. Documented defaults include 15 seconds for build, 30 seconds for run, and a separate two-minute cancellable asset load.

The page and toolchain are self-hosted. A managed preparation host supplies disposable workers, and [offline release caching](../offline-update-design.md) verifies a complete release and coordinates reload across tabs. Reuse the existing project, draft and storage fallback paths. Any worker protocol extension needs explicit execution-revision checks and release-cache coverage.

### Chapter II JALR qualification

The exact unit 2.10 odd-target regression revealed a JALR bit-zero defect in the bundled functional CPU. The locked source correction clears bit zero after the effective target addition; the regenerated checkpoint manifest binds the new WASM. Actual native, xv6 and independent QEMU checks, including odd/even targets and link repairs, are recorded in [runtime correction](../runtime-jalr-correction.md). This is targeted qualification of the specified jump forms, not wider alignment or hardware timing support.

### Chapter II multiplication qualification

Unit 2.12 uses MUL, MULH, MULHU, MULHSU and MULW. Actual xv6 single steps cover the seven worked vectors, all four repaired exercise vectors and one isolated failure for each planted instruction. The independent QEMU test uses the same multiplication bodies with a Linux test epilogue that checks all five outputs, both preserved inputs and x0. The BigInt oracle serves regression checks. The learner view groups destinations captured during real steps. [xv6 verification](../../tests/multiply-halves.test.js) · [QEMU checker](../../tools/check-multiply-reference.js)

### Chapter II division qualification

Unit 2.13 exercises DIV, REM, DIVU, REMU, DIVW, REMW, DIVUW and REMUW, including a zero divisor and both signed minimum divided by −1 cases. The actual xv6 regression qualifies nine worked vectors, five repaired exercise vectors and one isolated failure for each planted opcode. Independent QEMU checks the same instruction bodies with explicit Linux assertions. The workbench distinguishes instruction-step captures from actual final register readings and labels the quotient relation as a mathematical check. [xv6 verification](../../tests/division.test.js) · [QEMU checker](../../tools/check-division-reference.js)

### Chapter II decimal counter qualification

The 2.14 reference and independent alternative use unsigned division, a working copy and a loop. Real xv6 execution covers all twelve specified inputs through UINT64_MAX, each branch visit for 100, the alternate loop with an inline checkpoint, the repaired zero-boundary draft and both faulty variants. The precheck returned zero for input zero. Signed division returned one at UINT64_MAX. Independent QEMU checks the complete instruction bodies with explicit Linux assertions. The learner's complete source is manually checked at actual breakpoints, with no automatic grading. [xv6 verification](../../tests/digit-counter.test.js) · [QEMU checker](../../tools/check-digit-counter-reference.js)
