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

The prototype allocates one fixed 4 MiB RAM image at
`0x80000000` and places the file-backed ELF load segments once. It uses
the pinned program-header reader after checking the flat little-endian
RV64 executable header, table and file ranges. Every load segment's
entire memory extent must fit the 4 MiB window and have equal physical
and virtual addresses. The aligned entry must point inside an executable
file-backed segment. Uninitialized bytes, including BSS, come from the
single zeroed allocation. Two actual pinned `Cpu` instances retain their own
PC, integer/floating registers, CSR, instruction-decoder state and LR
reservation. Both start at the linked entry. Each selected Step calls
the pinned CPU fetch/decode/execute path once, with the same DRAM
allocation owned by that hart for the duration of the step. A swap
transfers the memory wrapper rather than copying RAM. Non-running
peer state is retained. An overlapping physical RAM write can invalidate
the peer's reservation, including a write of identical bytes. The
bounded mode checks the complete width of instruction and data accesses
before touching RAM. An access outside the flat machine-mode RAM window
delivers the corresponding architectural access fault.

The bounded proof uses flat RV64 machine-mode RAM. The MMU accumulates
every committed physical write span below the decoded load/store path.
Same-page stores record the full span; a page-crossing store follows
the pinned per-byte slow path and records each committed byte, including
unchanged values. The scheduler invalidates any overlapping reservation
after all writes from a selected instruction. Whole-width boundary
preflight occurs before stores, so the out-of-window controls commit no
bytes. The atomic path validates alignment, then the flat writable RAM
range, before testing SC reservation identity/width or loading AMO data.
It consumes the selected reservation on each SC attempt. This profile
requires the same aligned address and width for successful SC. Unsupported
range or alignment produces architectural access or misalignment faults. QEMU evidence from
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
| Bounded ELF load | A full linked ELF with a BSS extending beyond 4 MiB was rejected. WASM allocated one extra 64 KiB page while reporting the error, with zero configured RAM images loaded. |
| RAM edge | Three real programs wrote and read the final valid eight bytes and observed zeroed BSS. An eight-byte load/store crossing the boundary and a fetch starting at the boundary reached their linked trap checkpoints with `mcause` 5, 7 and 1 respectively, exact `mepc/mtval`, and unchanged last valid word. |
| Hart independence | Both executed CSRR mhartid and returned 0/1. Separate mscratch values were 16/17. Selected Steps preserved the peer's PC, GPRs, observed CSRs and tick counter. Hart 1's SD of 99 was read by hart 0, which then stored 101 for hart 1 to read. Both used the ELF's initialized shared word. |
| 10.1 shared word | Initial 0, 7, −1 yielded 1, 8, 0 under 1:1 and 1:3 schedules. All six traces had two actual LDs followed by two SDs. |
| 10.3 atomic add | Counts 0, 1, 5, 17 from 0 yielded 0, 2, 10, 34. Initial 7/count 3 yielded 13 and initial −1/count 1 yielded 1. All 12 traces checked the actual unique AMO old values and single-Step update under 1:1 and 1:3 schedules. |
| 10.2 forced conflict | The authored diagnostic and its initialized-42 variant passed under both schedules. Hart 0 reserved the word, hart 1 wrote 42 to that address, then hart 0's SC failed with 42 preserved. The same-value variant observed 42 before and after the peer write and an actual reservation invalidation. |

The additional `reservation-spans.s` and `atomic-edges.s` are complete
technical programs. The five span controls place the reserved eight-byte
word at page offset 4088. A changed and an equal-value cross-page SH at
A+7 both invalidate the browser reservation; the disjoint SD at A+8
allows the SC, while a peer SD over LR.W and peer AMOADD.D over LR.D
both cause nonzero SC and preserve the peer's exact bytes. The 18
width/address cases test each of W/D, successful SC and second attempt,
width mismatch, address mismatch, SC outside RAM (with and without a
live reservation at a valid in-RAM address), misaligned LR, SC and AMO,
and AMO outside RAM. A matching reservation outside RAM cannot be
created under this profile. Actual guest trap results have the expected
cause, linked mepc/mtval and unchanged destination/guard bytes.

The local QEMU 10.0.13 reference log records 23 corresponding fixture variants
using the exact existing QEMU harness commit
`687791528266daa285a0a18647cfffa8bc526594`. Its outside-window addresses
are adapted to the 128 MiB QEMU RAM endpoint. Successful aligned stores,
modified-value reservation conflict, disjoint control, LR sign
extension, and the tested misalignment/AMO access faults agree with the
browser profile. QEMU's recorded same-value cross-page SH allowed SC
success; its SC outside RAM with invalid or address-mismatched reservation
returned nonzero instead of trapping. QEMU's LR.D-to-SC.W mismatch
returned nonzero while the first SC altered low data bytes, as recorded
at the first instruction checkpoint. These are observed reference-engine
differences, and the browser profile deliberately enforces all committed
overlaps, full range checks and exact width/address identity. The QEMU
observations are not used to waive required architectural invalidation
or to infer behavior for untested ISA cases. The profile is a flat RAM
functional sequential schedule; general SMP, MMIO sharing, weak ordering,
timer/interrupt and instruction-cache properties remain outside this
evidence.

## Complete authored synchronization runs

The existing runtime was left byte-for-byte unchanged while the probe
added 63 complete-source cases. The harness executes the selected hart
using the two fixed sequential schedules (1:1 and hart1-heavy 1:3), or
hart0 alone for the single-hart reference. Source and ELF hashes are
recorded for every case. The scheduler records observations at actual
linked instruction PCs; the peer's complete observed state is compared
before and after every selected Step, including the specifically required
reservation invalidation when a peer store commits.

| Authored activity | Actual observations |
| --- | --- |
| 10.2 single and dual LR/SC | 3 single-hart initial values 0, 7 and −1, and 12 dual rows from the six count/initial vectors. Every actual LR's observed register and reservation precede its SC. Nonzero SC leaves actual bytes unchanged, successful SC updates the counter, and the next LR reads the real current word. H0/H1 success counts match COUNT; actual retries vary by schedule. |
| 10.4 lock | 14 rows, six baseline vectors and increment-3 with COUNT=5 under both schedules. The actual AMOSWAP.W old value establishes ownership. Every critical LD/SD is within that owner's interval; release writes zero and closes it. Final lock zero and both actual done flags 1. Increment-3 result 30. |
| 10.4 omitted release control | Both schedules reached exactly 400 selected Steps without linked result. One owner wrote the one increment and lock stayed 1. The non-owner attempted acquisition unsuccessfully 89 times under the 1:1 schedule and 39 times on the 1:3 schedule; the actual owner differs. Actual per-hart PCs, done flags and memory retained. No claim about timing/fairness. |
| 10.8 independent repair | 32 rows with broken and incomplete scaffold, plus full authored AMO and LR/SC references for all six vectors and increment-3. The broken draft produces 1 with two actual LDs then two SDs. The no-operation scaffold produces 0. Both repaired references produce 0/2/10/34, 13, 1 (wrap), and 30 on the increment-3 fresh case. |

The complete raw traces are in
`chromium-synchronization-observations.json`; the earlier 50 cases are
in `chromium-observations.json`. Every recorded event contains the actual
hart, Step identity, before/after PCs, linked instruction word and
shared before/after bytes. Actual LR/SC statuses, lock old words and
ownership, and AMO old values are included where applicable. Both
offline-context replays matched all 113 rows byte for byte; the earlier
50-row record remains exact. The same native runtime library tests
again passed 39 tests with its 11 inherited ignored cases. A further
independent QEMU 10.0.13 run evaluated all 33 unique visible source and
ELF variants. Every corresponding Chromium row matched the QEMU source
SHA, ELF SHA, linked-result/no-result outcome, final counter and lock
word. The QEMU bounded omission run used 400 selected Steps, including
its own boot path; actual PCs and the one done flag are recorded in
`qemu-synchronization-observations.jsonl`. The bounded browser profile
still measures 5.3125 MiB WASM linear memory.


## Local instruction-fetch and technical worker lifecycle

The complete 10.7 authored source is tested with the initial ADDI result
7 and the explicit replacement words `00900513`, `00500513` and
`fff00513`. The four local cases (including the visible FENCE.I-to-NOP
control) add the actual target PC and fetched instruction word before
and after the store, the executed FENCE.I word and PC, and the two actual
returned values. Chromium and independent QEMU 10.0.13 match 4/4
source/ELF hashes, target/result PCs and values. The linked native GNU
ELF reports an R E LOAD segment; the isolated flat machine-mode RAM
profile permits the actual checked physical store and subsequent fetch.
This demonstrates the writable/executable physical target for this
bare-metal activity, with neither per-page permissions nor guest code
write authority implied. The actual modified word gives 9, 5 or −1.
The NOP control also gives 9; the functional core fetches current RAM,
so this does not establish FENCE.I necessity, hardware cache coherence
or remote instruction synchronization. Both offline-context direct
replays match all 117 rows, including the previous 113 unchanged.
The raw local traces are in `chromium-fence-observations.json` and
`qemu-fence-observations.jsonl`.

The test-only worker and service worker are isolated under this
prototype directory. A real Chromium installation downloads the exact
six shell/module/runtime/project artifacts and checks their SHA-256
and lengths against a manifest whose actual cached SHA is also
verified. With the browser context offline, a fresh page reloads from
the controlled local cache, creates a real module Worker, instantiates
the cached prototype WASM and executes complete cached authored lock
projects. Both measured runs recorded zero requests to the loopback
server after going offline. In-worker results expose the actual two
architectural snapshots, counter, lock and done bytes, source/ELF SHA,
generation, request identity and selected-Step count. These technical
controls passed in each of two fresh browser contexts:

- One real selected-hart Step, with peer snapshot unchanged.
- Cancellation of a running chunked 100,000-Step-budget omitted-release
  project at the acknowledged 112 and 128 actual Steps respectively.
  No subsequent progress or terminal message from the cancelled request.
  The frozen context rejects another Run until reset.
- Reset after cancellation and a reset during a running project create
  a fresh state and incremented generation; no subsequent stale
  messages from the reset request's old run.
- A 400-Step bounded omitted-release run returns the explicit
  no-result status with actual lock 1 and counter 1.
- Fresh normal COUNT=5 gives genuine linked result, counter 10,
  lock 0, and both done flags. Failed project load clears that result
  and a new Run is rejected until a fresh project.
- Termination of an actively running Worker after actual progress emits
  no further message. A fresh replacement Worker independently loads
  from the cache, starts with reset contexts, and reproduces the
  identical linked result.

The normal and timeout worker results match the exact direct
synchronization source/ELF identities, actual per-hart PCs, and counter.
Cancellation Step totals depend on real event scheduling and are
recorded as observed, with no timing or fairness promise.
`chromium-worker-observations.json` retains both runs. This is local
technical offline installation/replay of the prototype. Canonical
published course cache integration, user-device checks, and the
specified learner controller/UI are separate gates requiring selection
and review.


## Desktop mobile-emulated resource measurements

The architect's resource constraint gate has an additional bounded
measurement of the exact unchanged candidate. Chromium 156.0.8078.79
ran on Linux x86_64 with an emulated 360 × 800 CSS viewport, device
pixel ratio 3 and one touch point; the page reported actual inner and
visual width 360. This was a desktop browser with mobile presentation
emulation, not a physical phone or an imposed device RAM limit.

Two new isolated browser instances ran the complete existing local
cached/offline worker lifecycle. At each of 16 stages, browser CDP
`SystemInfo.getProcessInfo` enumerated that instance's processes; Linux
`/proc/<pid>/smaps_rollup` supplied actual RSS, PSS (proportional share
of mapped resident pages) and private resident memory. All enumerated
process readings succeeded in both runs. The record retains PID, process
type and each measured quantity. The worker runs within Chromium's
renderer architecture, so these are measured renderer-group and
CDP-reported-process aggregates, not separately attributed Worker heap
or physical-device memory. The PSS aggregate gives a more meaningful
account of shared pages than summing RSS, although successive snapshots
are non-atomic and process membership can change. The maximum is a
maximum of the recorded samples, not an instrumented continuous peak.

| Measured stage | Renderer PSS (KiB), run 1 / run 2 | All reported process PSS (KiB), run 1 / run 2 |
| --- | ---: | ---: |
| Online empty technical shell, before cache | 49,589 / 58,433 | 156,555 / 166,216 |
| Offline fresh page, before worker | 70,574 / 101,332 | 181,016 / 214,746 |
| Actual cold worker ready from cache | 86,435 / 114,549 | 196,825 / 227,804 |
| Active worker after actual progress | 89,710 / 115,845 | 200,112 / 229,108 |
| Reset during active run | 97,437 / 130,041 | 208,113 / 243,692 |
| Bounded no-result | 104,179 / 130,938 | 215,095 / 244,589 |
| Linked result | 108,485 / 131,431 | 219,430 / 245,082 |
| Maximum sampled | 108,917 / 131,618 | 219,909 / 245,208 |
| All workers terminated | 102,187 / 124,936 | 213,283 / 238,962 |
| Browser context closed | 0 / 0 | 111,446 / 113,835 |

Within each run the same four renderer process IDs were present before
and after the cold worker loaded. The renderer-group PSS difference
between those samples was 15,861 and 13,217 KiB respectively. This is
the observed group change under the technical workload, not a
dedicated Worker-only allocation measurement. At the context-closed
sample no renderer process was reported. The page and browser overhead,
test observations retained in the page, process lifecycle and cache
state affect this measurement; a high-water sample alone cannot
establish a memory leak or residency on a different browser/device.
The earlier 5.3125 MiB WASM linear-memory result is a separate metric.

Both measured runs passed the unchanged selected-step, cancellation,
reset, no-result, stale-error, termination and replacement assertions.
They verified all six cached asset digests and made zero server
requests after going offline. The only different cached document is
the empty technical shell's added viewport meta element; actual
runtime/module/project artifact hashes and linked normal/timeout
observations match the prior technical worker record. An additional
normal (non-mobile-resource) run also passed with the original
manifest and matching normal/timeout observations. Raw resource
readings and that regression result are in
`chromium-resource-observations.json`. No physical-device resource or
performance limit is inferred; intended Android/iOS browser testing
and the canonical published release remain unqualified.


Each run loads fresh RAM and hart contexts. The probe bounds the total
selected steps and asserts actual linked completion. Product runner
cancellation, device/bus semantics, ELFs outside the controlled technical
fixtures, release offline installation and small-device memory behavior
remain separate qualification work.

The prototype WASM is 302,351 bytes and requires no new dependencies.
Chromium 156.0.8078.79 with networking disabled measured 1,114,112 bytes
of WASM linear memory immediately after module initialization and
5,570,560 bytes (5.3125 MiB) after the first and last accepted programs.
The original feasibility commit `53f5e304b365140abc8c27e92f989d1f8663ea9f`
measured 270,336,000 bytes on the same test environment. The measured
high-water fell 97.94%. All 23 original execution cases matched the first feasibility
observations with only the measured memory-size field excluded; all 27
rows at the reviewed af2db658 head matched exactly, including the
measured memory-size and allocation fields. The four boundary and 23 new atomic controls bring the total to 50.
This measurement concerns WASM linear memory. Browser process RSS and
intended-device memory behavior have separate verification.

A clean extraction rebuilt both generated files and reproduced the
50 Chromium rows byte-identically. The pinned native library suite passed
39 tests with 11 existing ignored cases, including the added native MMU
committed-span test.
`fcbd27ae3692a095a25f74dd14f11ce9643fb10438164491b1c897dff9a4888b` is the
new WASM SHA-256. The pinned single-hart loader, shipped binary, and
release asset list stay on their existing implementation.

## Reproduce

With Rust 1.85.1, its wasm32 target, cached lockfile dependencies,
wasm-bindgen 0.2.100, GNU RV64 binutils, and Chromium/Playwright:

```sh
git fetch origin feat/103-chapter-x
sh docs/technical-prototypes/chapter10-multihart/build.sh /tmp/chapter-x-build
node docs/technical-prototypes/chapter10-multihart/probe.mjs /tmp/chapter-x-build/web
node docs/technical-prototypes/chapter10-multihart/probe-worker.mjs /tmp/chapter-x-build/web
node docs/technical-prototypes/chapter10-multihart/probe-worker.mjs /tmp/chapter-x-build/web --resource
```

Use a fresh build directory. Set `RISCV_GNU_PREFIX` if the installed
toolchain uses a different prefix and `CHROMIUM_PATH` for the browser.
The replay initializes the module from local bytes in a Chromium context
with networking disabled.

The independent QEMU comparison can be reproduced using GNU binutils,
QEMU system RV64, and the exact QEMU evidence branch:
```sh
git fetch origin feat/103-qemu-atomics-evidence
python3 docs/technical-prototypes/chapter10-multihart/qemu-atomic-reference.py
python3 docs/technical-prototypes/chapter10-multihart/qemu-synchronization-reference.py
python3 docs/technical-prototypes/chapter10-multihart/qemu-fence-reference.py
```

Before engine selection, obtain independent review of the complete
bounded technical evidence. Product runtime and release offline
integration, actual device resource behavior, and learner-facing
reference qualification remain distinct delivery gates. The
synchronization evidence covers the selected flat sequential schedules,
with no claim of general SMP timing or weak-memory outcomes. Coordinate any
eventual canonical artifact changes with #102 and #116.
