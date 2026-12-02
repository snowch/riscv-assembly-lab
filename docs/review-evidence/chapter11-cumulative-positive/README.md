# Nonselecting cumulative candidate positive XI replay (#104)

Binding [SPEC_READY 7337453478](https://github.com/snowch/riscv-assembly-lab/issues/104#issuecomment-7337453478). Review evidence only, parent exactly **unselected** cumulative draft #116 `8e8d7e0cdca22da9ae74e09eae89bc33d6674497`, based on #102 `4607753a25699250856552ed529d562f35601ae9`; prior independent candidate hosted check 46790136123 SUCCESS. This is **not** engine selection, runtime/product modification, product activation, broad OS/privilege/security/ISA qualification, or merge approval. No alteration of #116, #102, canonical main assets or prior accepted evidence. Most recent accepted main at execution `f1d2b62a6711dadc10dbded32c6c0250d7c1ef71` still uses a different selected runtime.

Exact candidate hashes: WASM `01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1`, kernel `9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4`, original disk `90397a946f1a5d458361df39e54056512f083b2a3fb3ecf750889a4eed6d0d4b`, checkpoint binary `262630ac50ceb1c0d7dd720000ac03d2bede0c122420fec3f11d94ae54d9196a`, metadata `170e294c937d1fccbc6d13a125e1148310921cec42b47a84ffe3d738422baa4f`. Candidate kernel differs from prior accepted selected-main proof (previous kernel `4a0a1555...`), so independent system QEMU was **actually rerun**, not reused. Source files copied exactly from independently accepted #127 `abb0c528268481732cf93d182c635edde2f23a00` and #126 `b22b3c84b3984139fa12a310b5d65128be0a1c19`. Each exact positive source, edited literal source SHA, ELF SHA and copied run-disk SHA recorded per actual build/mode and independent QEMU; original source and all edited ELF hashes match prior accepted proofs, actual kernel/engine/checkpoint identity differs.

## Re-derived actual candidate anchors (not old link addresses)

Candidate source archive `site/sources/xv6-lab-fp-context-source.tar.gz`; exact source file hashes in `candidate-kernel-source-hashes.txt`. Re-derived source and current linked disassembly `kernel-anchors.log` from actual candidate binary. In `exec`, actual compiled proc name offset608 (not previous 344) after added FP state, actual `pid` offset56, pagetable80, trapframe88, initial saved SP/entry/args at candidate linked commit `0x8000802e`. Candidate `exec=0x80007cb8`, actual exit `0x80003cda`. Trapframe offsets retained by inspection of candidate proc.h, not assumed. Candidate positive mapped leaf bits are read only for declared load pages and known current stack page; not any unrelated/guard page, physical pointer log, or access/fault test. The actual observed flags remain 31/31/31 for both candidate engines and prior selected run, separately from ELF header flags5/6; not an expectation imported from old evidence. The candidate `uvmalloc` source supplies its own positive mapping policy; checker requires only actual valid + User on these known mapped pages and records raw flags.

Candidate ECALL linked `usertrap=0x800047f2`; actual `sstatus` after CSR read at `0x80004800`, actual saved user PC and scause capture `0x80004836` (actual `a5` sepc, `a2` scause); actual `syscall=0x80004ce6`, dispatch `0x80004d1e` via **a4** (not old a5), real `sys_write=0x8000834e`, linked return `0x80004d20`, actual `filewrite=0x80007868`, stored return capture `0x80004d2a`. Candidate now has separate `usertrapret=0x8000446e`; actual saved sepc restored via **a5** and observed right after CSR write at `0x800044f6` (not old a4), actual mapped trampoline sret derived from candidate source + linked trampoline/sret offset `0x3ffffff10e`. The actual kernel current-CPU structure base `0x800282a0` from linked myproc, PID from current process, not satp. Raw sstatus changed from old selected `0x20` to candidate `0x4020` in WASM, and QEMU `0x200000020`→`0x200004020`; actual SPP remains zero. Raw differences explicitly retained. No physical/PMP/privilege experiment or inferred general debugger capability.

## Fresh actual results

| Positive scope | WASM cold/restored | Independent candidate-kernel QEMU | actual positive relations |
|---|---:|---:|---|
| 11.2 ELF/argv/stack/markers, 5 cases | 10/10 | 5/5 | actual loader commit, declared mapped ranges, actual entry SP/argc+argv string/NUL and null pointer, marker default/0/-1/fresh and paired SP−16/restoration, actual zero exit and empty program stdout/real shell completion |
| 11.3 ordinary ECALL write, 5 cases | 10/10 | 5/5 | actual U ecall, SPP zero, scause8/saved PC+args, actual dispatch/handler, conditional `filewrite` for valid descriptor only, stored result/actual sepc restore/sret/user return, actual output 3/2/0/−1/1 and bytes `48690a`/`410a`/empty/empty/`48`, actual zero exit and shell completion |

Actual independent native QEMU-system-riscv64 10.0.13 same exact candidate kernel and prepared disk with same pinned user ELF, explicit compatible legacy single-hart virt `rv64,pmp=false`, 128 MiB, legacy virtio, `-icount shift=6,align=off` profile as accepted former reference. QEMU does not use candidate WASM or checkpoint; identity metadata records their counterpart hashes solely to tie comparisons. No hardware wall-time/PMP isolation/general platform claim. The specified ordinary invalid fd−1 case is a benign service error returned normally; no negative memory/privilege/fault test. All 30 actual runs have raw stage evidence. Per-activity recorded verifiers recompute all semantic relations for actual new kernel anchors, no new execution claim. `compare-recorded.py` checks identity bindings and differences to prior accepted evidence; current flags and raw status are directly observed.

## Reproduction

Execute from this evidence tree with its exact unchanged candidate parent assets:

```sh
P=docs/review-evidence/chapter11-cumulative-positive
node "$P/elf/check-elf-stack.mjs"
node "$P/ecall/check-ecall.mjs"
D=$(mktemp -d)
for label in starter marker-zero marker-minus-one marker-fresh stack-edit; do
  node "$P/elf/prepare.mjs" "$D" "$label"
  RISCV_QEMU_SYSTEM=/path/to/qemu-system-riscv64 python "$P/elf/check-qemu.py" "$D"
done
for label in starter fresh-text zero-length invalid-fd short-length; do
  node "$P/ecall/prepare.mjs" "$D" "$label"
  RISCV_QEMU_SYSTEM=/path/to/qemu-system-riscv64 python "$P/ecall/check-qemu.py" "$D"
done
python "$P/elf/verify-recorded.py"
python "$P/ecall/verify-recorded.py"
python "$P/compare-recorded.py"
```

Actual checkers copied from independently accepted evidence with candidate-derived anchor, pinned identity and location adaptations; runtime replay executed from isolated C scratch with equivalent absolute imports, committed copies use relative imports only. `SHA256SUMS` binds exact review evidence files. Independent current cumulative technical review, #121 separate selection, product browser trace/source export/cancellation/reset/stale/offline and local reference/final integrated green CI remain mandatory. No competing candidate or merge.
