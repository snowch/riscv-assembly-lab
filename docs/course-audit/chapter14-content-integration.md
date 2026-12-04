# Chapter XIV independent mastery staged checkpoint

#109 / #39 / #79. The six Chapter XIV units now have complete authored projects and technical checks. Product integration must present independent current drafts, explicit solution reveals and observations from each actual run.

## 14.1 guarded array statistics and 14.3 fault repair

The Chapter XIV count decision approves visible address subtraction. Each nonempty source loads both labels, subtracts the base and shifts the aligned byte count right by three. Empty inputs explicitly set a0 and a1 to zero. The assembler objection is resolved by the approved source edit. [Architect decision](https://github.com/snowch/riscv-assembly-lab/issues/109#issuecomment-7302129244)

The 14.1 blank opens with an empty source file. All eleven complete references are separate reveal projects, covering the starter and ten fresh vectors up to 64 elements. Actual pinned GNU and xv6 stepping checked pre-call a0, t0, a1, a2, emitted SUB and SRLI words, output stores, signed output dwords, guard bytes, preserved s0–s11 and SP at return, and normal exit. Observed byte counts include 40, 8 and 512. The reference initializes extrema from the first element, then visits that element again in the loop. Zero uses a null pointer and executes no array loads.

14.3 has separate count, return and combined faulty projects plus repaired reveals for the starter, empty, one and negative-only vectors. The inclusive count fault reaches the after guard on nonempty inputs. The empty-input branch skips that fault and still exercises the separate return failure. Real starter max and sum become 0x7766554433221100 and 0x7766554433221105. The nested call makes ra point to the repeated store path, including when n is zero. The host-side trace stops after 96 instructions and releases the guest. The repaired source stops at the correct count, uses a 16-byte frame to preserve the original ra and reaches the actual caller and exit.

## 14.2 actual separate caller/library

The three exact approved starter files use ordinary externally visible observed, not a cast discarding volatility. SDK-independent pinned TCC/GNU objects (Chapter V/VI toolchain path), linked and genuine user guest execution. The starter follows the architect's exact static const input; the 10 fresh C callers include LP64 compile-time size check, explicit guarded input and output where n>0, and null pointer+zero count for empty. No signed arithmetic overflow in C expected checks. All source projects are explicit: blank library scaffold and independent fresh blank practice, optional complete reference for each, unresolved export negative, wrong unsigned comparator diagnostic and separate ABI callers/scaffolds. No hidden assembly wrapper/fixture, generated runtime injection or reporter. Learner transfers their own library to fresh practice; the complete reference is only revealed by choice.

Actual checks:
- 11 C caller cases, actual caller.o undefined stats only, separate stats.o defined symbol, linked call/result, actual a0=0, actual result/guard bytes. Actual LD addresses observed from entry at each named routine through checkpoint: exact distinct n elements only, never past guard, n=0 pointer0 and no LD. The approved routine reads first element twice (initialization and first loop iteration); actual load count for n>0 is n+1, not n, and zero when n=0. Fresh guarded input bytes unchanged; exact starter unguarded input bytes unchanged, and its separate ABI starter includes both input guards.
- 11 separate complete assembly ABI caller cases, actual s0–s11=0x10..0x1b and SP preserved, RA equals linked inspect_result, stored sp_before matches, guard bytes, actual n distinct input addresses and n+1 load count for positive n; correct outputs and no illegal empty read. No hidden test caller.
- Blank and renamed export genuinely fail link; separate wrong comparator unsigned mixed signed values returns a0=1 actual. Correct signed library returns a0=0 and exact bytes in recovery. No stale success.
- Independent native optimization comparison: local GCC g40a0c160a 16.1.0 (verified cross target accepts RV64) and GNU Binutils for Debian 2.44, actual `-march=rv64g -mabi=lp64d -mno-relax -O2 -ffreestanding -fno-pic -fno-common -nostdlib -c caller.c`, separate GNU as of exact start/stats and no-relax linked actual user.ld. ABI integer contract LP64 (`long` 64-bit, ELF LP64D flags inherited from existing user toolchain); no FP code/ABI claim. Actual disassembly shows linked call to stats then loads/comparison of externally visible result/guards; no unresolved helper besides stats. All eleven optimized linked images independently reached actual same user guest checkpoint a0=0 and correct output/guards. The optimized comparison is not a new production compiler or runtime target; product pinned TCC path remains tested separately. Evidence raw native disassembly and SHA/checkpoints.

Rubric requires actual result/guard/no out-of-bounds evidence, symbol/link/recovery, actual ABI preservation and source exports. UX integration: independent scaffold and reference identities, actual linked arrow and errors, current-source edit and observation, clear actual output memory, no prerequisite/answer leakage.

## 14.4 actual linked decode and 14.5 model separation

Exact starter learner source and complete fresh visible data/count edits plus one bounded changed ADD destination. Actual linked LD/ADD/BNE words 0x0002be03/0x01c383b3/0xfe0318e3; decoded I/R/B fields and reencoded equal actual words. Destination t4 edit changes ADD word to 0x01c38eb3 and observed t2 stays0, t4 receives each element. No string matching assumed; actual emitted words and CPU states tested. Pinned linked .text bytes are identical for all three data-only edits and differ for destination edit. Actual seven guest traces: starter, zero-sum, negative-only, positive-only, one/four iterations with negative data, destination edit. Actual loop instruction count 5 per iteration, actual addresses and register sums/count/branch path, actual input bytes. Actual starter linked base happened to align (0x11000 in local build), actual values [7,-2,5], sums 7,5,10, branch TTN, 15 retired user-loop instructions excluding setup and exit. Do not infer cache or pipeline timing from emulator.

14.5 reuses the **same source/project identity** for starter; conceptual model is separately labelled, not inferred performance. The exact Chapter VII test-side pipeline/cache functions at #95 8c3541af are copied in temporary scoped fixture only; one canonical production model at integration. Independent hand-derived 15-row IF/ID/EX/MEM/WB schedules agree exactly with Chapter VII model. Under its explicitly additive trace model (no overlap/no cache latency for pipeline schedule): 15 instructions +4 fill/drain, forwarding RAW stalls 3 (one LD-use each iteration), no-forwarding RAW stalls 12 (LD-use and ADDI count→BNE); taken branches TTN add 4 cycles (two each). Conceptual totals 26/35 only within stated model. Fresh input 5/20 actual instruction trace, separate model 10/13 and 34/46. These are **model cycles, not observed timing**. A normalized 32-byte aligned model base (not asserted physical address), 4 sets direct mapped cold read-only: offsets 0,8,16 => MHH; 0,32,64 => MMM; 0,128,0 => MMM; same aligned addresses 2-way LRU with 4 sets => MMH. Fresh one/four accesses M/MHHH. No emulator timing claim. Independent hand rows and answer reveal are staged in config, require architect UI integration review. Learner derives first, reveals only by choice; no duplicate learner model or alternate canonical route.

## 14.6 real bare-metal port

Eleven complete bare-metal projects share the exact 14.1 statistics routine and Chapter XII visible lab.ld and UART routines. The separate blank project exposes the linker file. Pinned GNU WASM as/ld used the Chapter XII RV64 LP64 flags and linked each complete port at the expected RAM entry and aligned stack.

Independent native GNU 2.44 and system QEMU 10.0.13 virt M-mode ran all eleven exact exported sources and linker files. The debugger checked actual pre-call pointers and count, ABI preservation at return, s0–s2 and both guarded memory regions at inspect_result. The actual serial stream was 30 0a in every case. Those bytes mark progress to inspection. The result registers and memory verify the calculation. The port parks after inspect_result. Production browser bare-metal qualification remains a separate gate. [Chapter XII qualification](https://github.com/snowch/riscv-assembly-lab/issues/108)

## Evidence and remaining

Run the portable, pinned guest and artifact checks with:

```sh
node --test --test-concurrency=1 tests/chapter14-*.test.js
```

Independent native QEMU verification:

```sh
RISCV_GNU_PREFIX=riscv64-linux-gnu- RISCV_QEMU_USER=qemu-riscv64 \
  RISCV_QEMU_SYSTEM=qemu-system-riscv64 python3 tests/fixtures/chapter14-qemu.py
```

The native comparison uses the same xv6-source ELF with a Linux-user debugger paused at the linked result before the xv6 exit call. It independently checked 27 user-mode sources, including extra guard reads and repeated return addresses. The pinned xv6 runs cover actual guest completion. The 11 system-QEMU port runs independently cover real UART and result memory. Raw source and ELF hashes, count and output measurements are in [the consolidated pinned log](../review-evidence/chapter14-complete/pinned.log) and [the native QEMU log](../review-evidence/chapter14-complete/qemu.log). Prior C, ABI, decode and model evidence is in [the scoped evidence directory](../review-evidence/chapter14-scoped).

A still owns canonical assessment integration and independent UX review across the complete chapter. Acceptance needs learner-style blank and fresh practice, reveal, genuine run and cancel, rebuild, current-source export/import, offline behavior, accessibility, viewport checks and published smoke. Hosted CI for this draft and independent architecture review remain required.

## 14.1 authored blank-task correction (local, #115 / #109)

Implements the **authored-content** part of [SPEC_READY refinement 7313274707](https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7313274707). The 14.1 before-editor contract uses the exact corrected visit/no-outside-read/zero-count wording and the ordinary signed RV64 API. The blank source and all eleven previously staged complete reference files remain unchanged. A owns the eventual rendered assessment integration:

- Show `array-statistics.json.before` and `blankTaskContract.dataSpecification` before or immediately adjacent to the blank editor, as copyable **data-only** content, never prefilled source. The data block exactly matches the reference's authored data declarations; it supplies no executable implementation.
- For each expected case, surface `caseTable[].ownDraftTask` with inputs and expected results, keeping the learner's own current draft. Empty uses zero count and null input pointer without a read. Required observation symbols are declared in `blankTaskContract.requiredSymbols`.
- Show `referenceExplanation.paragraphs` **only after deliberate reference reveal**, not in blank task/hint or grading. It explains why the retained reference may have an extra load for positive count while an alternate valid single-load-per-element solution is equally correct. Assess distinct in-range addresses, guard preservation and results, not exact load count; unchanged guards alone do not demonstrate absence of outside reads.
- Use `observationContract` for subsequent current-build actual s0/s1/s2 and 24 output bytes, with separate expected data. Missing symbols suppress unavailable results and permit actual manual debugging.

Scoped authored structural and ordinary numerical checks: `node --test tests/chapter14-blank-contract.test.js` passed 2/2, including all eleven signed expected vectors (including the two wrapping sums), exact data-only block and truly empty blank draft. No executable source, generated route, shared UI/controller/runtime, actual guest/fault case, remote PR head or chapter activation changed. This is not rendered UX, actual learner execution or integration acceptance; those and current exact CI/independent review remain pending.
