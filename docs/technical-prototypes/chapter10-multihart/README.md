# Chapter X browser feasibility

Technical prototype for the browser target in issue #103. It starts from
main `fffc1c617f7de00968538db6e8e81111dfeb3fe3` and the pinned combined
riscv-rust source archive with SHA-256
`cb14d54173e32f4c5e7f485bda3efc096e3c3e64122b594a23c3c93d0fd0448a`.
The bundled source archive carries the engine's MIT license and dependency
notices. The patch adds a separate technical WASM handle and leaves the
single-hart API's ordinary paths intact. Build products stay outside the
checkout and outside the release manifest.

## Architecture

The existing ELF loader allocates one 128 MiB RAM image and places the
linked sections once. Two actual pinned `Cpu` instances retain their own
PC, integer/floating registers, CSR, instruction-decoder state and LR
reservation. Both start at the linked entry. Each selected Step calls
the pinned CPU fetch/decode/execute path once, with the same DRAM
allocation owned by that hart for the duration of the step. A swap
transfers the memory wrapper rather than copying RAM. Non-running
peer state is retained. An overlapping physical RAM write can invalidate
the peer's reservation, including a write of identical bytes.

The bounded proof uses flat RV64 machine-mode RAM. The physical memory
writer records accesses below the decoded load/store path. This lets
the peer invalidation use the actual store address and width. The
prototype's LR/SC mode also introduces natural alignment checks and
clears its active reservation after each SC attempt. QEMU evidence from
draft #120 remains the independent external reference.

The browser test scheduler supplies only the selected hart and step
budget. It obtains all register and memory values from the WASM engine
after execution. The serialized scheduling policy commits each instruction
before another hart can execute, with memory changes immediately visible.
This is sequentially consistent functional scheduling for these flat
RAM exercises. FENCE and aq/rl impose no additional delay in this
already serialized path. The prototype does not model weak-memory
outcomes or simultaneous hardware timing. The per-hart device objects
are outside this shared RAM qualification.

## Measured results

The probe loads the exact visible sources from authored #106
`495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4`, with explicit fresh-input
edits and the exact linker file. It verifies linked PCs against native
GNU 2.44 disassembly and records the source and ELF SHA-256 for each case.
One complete additional fixture demonstrates register, CSR and shared
memory independence. The raw Chromium observations include separate
states and observed execution order.

| Probe | Results |
| --- | --- |
| Hart independence | Both executed CSRR mhartid and returned 0/1. Separate mscratch values were 16/17. Selected Steps preserved the peer's PC, GPRs, observed CSRs and tick counter. Hart 1's SD of 99 was read by hart 0, which then stored 101 for hart 1 to read. Both used the ELF's initialized shared word. |
| 10.1 shared word | Initial 0, 7, −1 yielded 1, 8, 0 under 1:1 and 1:3 schedules. All six traces had two actual LDs followed by two SDs. |
| 10.3 atomic add | Counts 0, 1, 5, 17 from 0 yielded 0, 2, 10, 34. Initial 7/count 3 yielded 13 and initial −1/count 1 yielded 1. All 12 traces checked the actual unique AMO old values and single-Step update under 1:1 and 1:3 schedules. |
| 10.2 forced conflict | The authored diagnostic and its initialized-42 variant passed under both schedules. Hart 0 reserved the word, hart 1 wrote 42 to that address, then hart 0's SC failed with 42 preserved. The same-value variant observed 42 before and after the peer write and an actual reservation invalidation. |

Each run loads fresh RAM and hart contexts. The probe bounds the total
selected steps and asserts actual linked completion. Product runner
cancellation, device/bus semantics, ELFs outside the controlled technical
fixtures, release offline installation and small-device memory behavior
remain separate qualification work.

The prototype WASM is 293,470 bytes and requires no new dependencies. The
observed WASM linear-memory high-water across the replay is 270,336,000
bytes (about 258 MiB). That is a measurable constraint for course-device
sizing. The prototype still uses the pinned 128 MiB loader, including its
growth policy, and keeps two CPU/device structures. It needs a smaller
explicit RAM policy or memory-allocation change measured on intended
devices before a release recommendation.

## Reproduce

With Rust 1.85.1, its wasm32 target, cached lockfile dependencies,
wasm-bindgen 0.2.100, GNU RV64 binutils, and Chromium/Playwright:

```sh
git fetch origin feat/103-chapter-x
sh docs/technical-prototypes/chapter10-multihart/build.sh /tmp/chapter-x-build
node docs/technical-prototypes/chapter10-multihart/probe.mjs /tmp/chapter-x-build/web
```

Use a fresh build directory. Set `RISCV_GNU_PREFIX` if the installed
toolchain uses a different prefix and `CHROMIUM_PATH` for the browser.
The replay initializes the module from local bytes in a Chromium context
with networking disabled.

Before engine selection, qualify the full constrained LR/SC matrix and
browser width/alignment traps, overlapping disjoint and equal-value
cases, lock and missing-release, and the independent repair. FENCE.I
instruction-fetch behavior, cancellation/reset through a worker, product
offline and runtime integration are separate gates. Coordinate any
eventual canonical artifact changes with #102 and #116.
