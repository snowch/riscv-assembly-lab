# #84/#97 — bounded actual LP64D C↔assembly ABI qualification

Evidence-only stack on architect-accepted direct FP candidate [#102](https://github.com/snowch/riscv-assembly-lab/pull/102) exact `921336f0f48f7e5256a64a2df81e6a41e6dfe120`. The runtime, guest, compiler, worker and learner routes remain **unchanged**. This is the separate real ABI gate, not independent xv6 OS-lifecycle qualification or general hard-float compiler conformance.

## Complete visible technical files and target

- `tests/fixtures/runtime-hard-float/caller.s` is an explicit assembly entry and callee; SHA256 ff32d292377aa0052e7311100ae0df7b5652536c731cecee0193b834764f3af4.
- `bridge.c` is a separately compiled complete C bridge, SHA256 f4052f4a36e9fd3b5a706aa90a6c635925e0d82e4f97530c1ad4ee507c66c5aa. It calls assembly, and must preserve **b** across that call because the assembly deliberately clobbers caller-saved fa1 and ft0 with a raw NaN payload. This is a technical ABI case, not a curriculum substitution. ASM returns a×b+b, C returns that+b. Caller sets fs0=7 and fs1=-0 raw; callee saves/restores fs0 and caller observes actual stack/return state. No hidden wrapper or reporter in guest computation.
- Pinned unchanged compiler `site/vendor/compiler/tcc.wasm` SHA256 047bba88a9c036598d8d3e7e76750736e8304dc9b8f0604f4e33ecc3b5217b0d upstream lupyuen/tcc-riscv32-wasm commit 8cffa69ed303d80206b7cb6e6e3737506243777c, actual browser adapter `-c -nostdinc -fno-common bridge.c`. Actual object SHA256 06fb6375d17b5ae08d0c89b7a49cb964fe0d6a7014df018f96024216d3889b69; ELF64 RISC-V e_flags 0x4 double-float ABI. TCC object contains no .riscv.attributes; the actual linked assembly ELF has RVC/double-float flags and rv64gc C2.0/F2.2/D2.2 attributes. Do not infer whole compiler coverage from this flag alone.
- Actual pinned GNU WASM assembles with `-march=rv64gc -mabi=lp64d -mno-relax -g`, links both separate objects with `--no-relax --require-defined=_start -T user.ld`. Native independent compiler GCC 16.1.0 g40a0c160a (repository's pinned Pico cross-toolchain, explicit RV64 flags despite executable prefix), `-march=rv64gc -mabi=lp64d -O2 -ffreestanding -fno-common -fno-pic -fno-stack-protector -mno-relax -c`; actual native object flags 0x5 and architecture attributes, separately links using native GNU as/ld. Actual independent Linux QEMU-user version 10.0.13, `-cpu rv64`. ABI reference is RISC-V psABI LP64D, FPR fa0/fa1 and fs0/fs1, not a general all-register/variadic/aggregate proof.
- Selected artifact WASM ba8c6c2b407b5259ce01fc8d97c78c8f877cb4b9644864e5d3c910a0c16e78e3 and actual checkpoint ca9baa1afed34cb55e17f78bddb6ec354b6bd2e82aa85a3e32fbc51187e7cd2a; exact stage5 unchanged.

## Actual evidence

| Input a,b | ASM fa0 at actual return | C fa0 at caller's actual return |
|---|---|---|
| 1.5,2 | 5 (4014000000000000) | 7 (401c000000000000) |
| 2,3 | 9 (4022000000000000) | 12 (4028000000000000) |
| -2,0.5 | -0.5 (bfe0000000000000) | +0 (0000000000000000) |
| 0,4 | 4 (4010000000000000) | 8 (4020000000000000) |

Both pinned TCC and independent native GCC compiled the **same separate C** and linked separate complete caller assembly. All four paired actual xv6 guest variants pass each. Five linked actual checkpoints per guest run use direct architectural state (not FMV-from-FPR reporting): before C call, assembly callee entry, actual saved slot, actual assembly return, actual C return. The observed SP is aligned 16 at boundaries, callee stack moves -16 then restores, actual fs0 saved bytes match incoming bits, RA returns into actual C function and back to caller, s2 retains original SP, fs0/fs1 preserve exact original values. Actual caller-clobbered fa1 and ft0=7ff8123456789abc at assembly return; final C result correct because compiled C code saves/reloads b. Objdump shows TCC spills fa1 at -32(s0), reloads after real R_RISCV_CALL_PLT and computes fadd.d; native GCC independently uses fsd/fa1 and fld/fa1 on its 32-byte stack frame and real fadd.d.

Negative control removes only visible `fld fs0,8(sp)`: both actual guest runs reach assembly return with fs0 changed from 7 (401c…) to 3 (4008…), actual caller-visible violation. Both still complete normally (a successful process exit cannot establish ABI preservation). Independent QEMU reuses same source computation and separate C object, adds explicitly disclosed technical assertions for return register, actual saved slot, preserved sentinels and aligned/restored stack, replaces xv6 exit with Linux exit(93). Eight positive expected exit 0 and two negative expected exit 1 actually pass. Linux does **not** validate xv6 system calls/context.

The actual Chromium dedicated technical harness independently compiled separate C and assembly in browser, linked and executed exact guest runtime. Two cases (cold starter, restored negative input) and ten real observed boundaries: actual object/linked ELF SHA equal the same pinned Node toolchain; real raw FPRs and actual completion. This is **not** product course-worker multipart source integration or UX approval.

## Reproduce

```sh
RISCV_GNU_PREFIX=/path/to/riscv-cross-prefix- RISCV_QEMU=qemu-riscv64 node tools/check-hard-float-abi.js
node --test --test-concurrency=1 tests/hard-float-abi.test.js
node tools/check-hard-float-browser.js
```

The persistent Node test uses only pinned compiler/guest; independent native QEMU is the explicit full checker. Raw logs with actual readelf, relocations, linked disassembly, kernel/CPU observations and independent exits under `docs/review-evidence/hard-float-abi-921336f/`. Native ELF debug path may differ across temporary extraction directories; logged exact hashes are per actual run. Product C/assembly import/editor and direct FP presentation require A's integrated local UX review; independent compatible system QEMU guest lifecycle, all exact CI and architect review remain. No broad LP64D/TCC/F/D claim, no learner activation.
