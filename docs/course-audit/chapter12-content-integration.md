# Chapter XII: authored bare-metal checkpoint

**Historical staging record only.** Later architect #108 SPEC_READY 7394742145 and #111 UX_REFERENCE_APPROVED 7398153969 supersede the historical negative learner variants below. The current ordinary integrated candidate and coverage ledger are in [chapter12-final-integration.md](chapter12-final-integration.md). Retain these exact prior artifact and technical provenance records, not as active learner tasks or instructions to replay.

#108 / #79 B content staging, **not activated or runtime qualified**. All seven exact approved complete programs with visible linker source and three complete diagnostic/repair alternatives are staged independently of A (UI/catalogue) and C (actual target qualification). The linker is intentionally identical across projects; retain it in each editable/exportable project. One RV64 QEMU virt candidate, smp=1, 128M RAM, BIOS none; no claim this is yet the real browser bare-metal engine.

| Unit | Authored source and real artifact checks | Remaining actual observation |
|---|---|---|
| 12.1 | boot-print; visible putc and park; ELF entry/stack/source and actual linked message bytes, including empty and literal byte alternatives | boot ROM handoff vs reset vs ELF entry, real serial output and PC, browser boot/MMIO reference |
| 12.2 | startup-storage; separate .rodata source image and .bss destination, real bytes and NOLOAD; complete diagnostic alternative with intentionally dirty zero data | actual before/after data, zero-store removal and recovery; loader behavior not inferred |
| 12.3 | linker-placement; actual marker bytes, entry, segments, alignment 8/32/64/256 inside .data and .bss, LENGTH=16 GNU link diagnostic and restore | actual loaded data/PC/memory; no claim all address alignments change, no fabricated ROM |
| 12.4 | mmio-poll; complete polling UART, assembled B/0/Z/space edits, correct mask and write width | actual LSR/mask/branch/write and serial; holding-register-empty bit is not physical transmit complete |
| 12.5 | timer-compare; exact DELTA edits 0/100/10000/100000 assembled; inspect before disarm | verified DTB, actual mtime/mtimecmp, debugger time policy and continue disarm; no read-count or wall-time guarantee |
| 12.6 | trap-save-restore; correction includes explicit s0 init, csrci mstatus and csrw mie; corrected complete omit-t2-restore diagnostic; assembled sentinels and DELTA variants | actual timer cause/mepc, saved words, corruption and repair, mret/resume and stack; trap-local reference |
| 12.7 | uart-timer-counter; explicit complete repair exercise missing handler increment; all bounded COUNT/DELTA cases assembled, invalid contract inputs rejected by test-side fixture | actual IRQ entries and output, restored state, disarm/no more IRQs, timeout and recovery; export exact ELF and independent QEMU |

No source injected at execution. Every complete project has an explicit file/export manifest. Expected values in configs are acceptance expectations, not recorded observations. No synthetic UART or interrupt model is used to claim success. A must implement the actual exercise validation, editor/export mapping and task-appropriate action/results only after C's capability and architect's local UX gates. Keep complete source initially expanded, optional folding same source, adjacent actual execution and immediate evidence, historical/run identity, error/timeout/recovery, current draft, reset, import/export, offline accessibility and visual review. No activation until required browser target is real, independent external QEMU reproduction is not a silent substitute.

## B artifact evidence

Command: `node --test tests/chapter12-artifacts.test.js` — 4 groups pass; actual GNU WASM binaries SHA256:
- as-new.wasm: `42153e6788cfb8bd93353bd3d86a18ad7e7a9565e259784f42949a321963a2fb`
- ld-new.wasm: `6f6931033fdbb4d4c19274e138d88fa7b89a3f65f5febd9e4597037385dc20fc`

Actual command flags: assembler `-march=rv64ima_zicsr_zifencei -mabi=lp64 -mno-relax -g lesson.s -o lesson.o`, linker `--no-relax -T lab.ld lesson.o -o lab.elf`. Tests log SHA256 of the exact source, linker, object, ELF and actual ELF program headers. No simulated execution. Empty .rodata can disappear from linked ELF; the actual object proves msg and msg_end equal and linked ELF has no nonempty .rodata. Actual intentionally too-small RAM error: section .text does not fit in RAM, region overflowed by 4144 bytes. Normal entry is 0x80000000; all actual linked images use one RWE segment with memory size greater than file size due to NOLOAD stack, the specified permissive teaching linker is not a memory-protection claim.

Independent local **native artifact** comparison, GNU assembler and linker (GNU Binutils for Debian 2.44, riscv64-linux-gnu prefix) with the architect's flags: `riscv64-linux-gnu-as -march=rv64ima_zicsr_zifencei -mabi=lp64 -o lab.o lesson.s`, `riscv64-linux-gnu-ld --no-relax -T lab.ld -o lab.elf lab.o`, `readelf -h -lW -sW lab.elf`. All ten sources assembled/linked; actual GNU warning RWE segment retained (not hidden). Native ELF checksums and program headers from this run below; not QEMU results. C will separately pin target QEMU/DTB/timebase and provide actual execution and serial evidence.

| Project | Native ELF SHA256 | File size | Mem size | Checkpoint |
|---|---|---|---|---|
| boot-print/lesson.s | `032a16998f5441b99c08b7266b6b9454bdf0011d999f5d82a2c205027a668921` | 0x00005d | 0x001060 | 0x8000002c |
| linker-placement/lesson.s | `ab9685e25c2a5fa52f3b9465c7bd014ebf0066cb5639a94488d63c82de2b9151` | 0x000030 | 0x001040 | 0x80000024 |
| mmio-poll/lesson.s | `c189ad28991569af4af408a41abefa644b981b833907539d3d9c4e3ae99221f8` | 0x00003c | 0x001040 | 0x80000018 |
| startup-storage/lesson-diagnostic.s | `11f4fda1d09fd5168543138a395bf51392bad7d02a289a0b59a7dc41dce0de07` | 0x000058 | 0x001070 | 0x80000040 |
| startup-storage/lesson.s | `080c703b3abfdee3dab7bc6708595527e3e9ef8e2a175c2b40382a480172ca47` | 0x000050 | 0x001060 | 0x80000038 |
| timer-compare/lesson.s | `59ecb9835dc26d3370b4749535351c6b05c1d54aa94b65ee31828a5e5ec76633` | 0x000038 | 0x001040 | 0x80000028 |
| trap-save-restore/lesson-omit-restore.s | `37c36eb6115a427c92aeb5ad13f574d9788f524a45ecd873d7c5a4f5af9701c1` | 0x0000b0 | 0x0010b0 | 0x80000064 |
| trap-save-restore/lesson.s | `c0e567165bd84e2c5b893cfd3e39fee8b9df27b81ac87d86b15bf381e3ebd3d6` | 0x0000b4 | 0x0010c0 | 0x80000064 |
| uart-timer-counter/lesson-repair-exercise.s | `79082a222a3cba95cbbd9f2b3470ad59bf1e4c4a53707437cbf31f31405e87a0` | 0x0000f8 | 0x001100 | 0x80000078 |
| uart-timer-counter/lesson.s | `1fd960a95d17331973963df893a59534cba4958150dd0a110d3f2e64bd638073` | 0x0000fc | 0x001100 | 0x80000078 |

All entry points 0x80000000 and stack sizes 4096 bytes with 16-byte-aligned top (observed symbol addresses); the original B artifact batch did not claim actual target execution. Scoped corrected QEMU evidence below. Integrated local UX references, actual target/recovery/export/offline checks, full CI, independent exact-head review and published smoke remain gates.

## 12.6 approved corrected negative (1 Dec)

Architect #108 SPEC_READY 04:42:24 replaces ONLY the omitted t0 load. C #113 historical QEMU evidence showed t0 unchanged even when its restore was removed because the handler never modified t0; that is not a valid negative. The canonical source and linker are unchanged. Fault draft removes only `ld t2,16(sp)`, keeping t0 restore. Restored interrupted t2=8, faulty actual t2=0xffffffffffffffff (signed −1). Learner must compare saved stack slot, pre-mret and resumed actual state and repair, not simply finish. The test asserts the exact difference.

Scoped actual independent QEMU correction: `RISCV_GNU_PREFIX=... RISCV_QEMU_SYSTEM=... python3 tests/fixtures/chapter12-trap-qemu.py` with native GNU 2.44 and QEMU system 10.0.13. Reuses C #113 GDB remote-protocol fixture method, adapted to B exact corrected sources, ephemeral loopback only; no shared C changes. Ran all 4 sentinel pairs × 3 DELTA values × starter, faulty, repair = **36/36** real machine-mode results at linked checkpoint. Actual saved slot value was 8 in every case; pre-mret, resumed and result t2 respectively 8 / all ones / 8, t0/t1 unchanged, cause 0x8000000000000007, SP equals stack_top, actual mret resume PC equals recorded mepc and compare disarmed. Exact source, linker and ELF hashes and sampled addresses for every case in [raw QEMU log](../review-evidence/chapter12-trap-correction/qemu.log).

Canonical source SHA256 4f00bb498af0dadc604f2297d6c91da41b9b9be3460de41b118c0e34786bbae8; corrected fault 7a63ba2233d30d0f51abc334a30380a50042d90ddb9b46e8895823d65f361616; linker d077259f906f552e1ca8c9308c809969231467cda2811c96eea9ec0f54b2d107. Pinned GNU artifact tests 4/4 after correction. C must separately rerun repaired browser runtime and integrated tests; QEMU correction evidence does not authorize browser activation, target qualification, UX approval or merge.
