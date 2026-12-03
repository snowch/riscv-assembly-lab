# Chapter VIII canonical integration — actual normal FP process context

Existing [#100](https://github.com/snowch/riscv-assembly-lab/pull/100) for
[#97](https://github.com/snowch/riscv-assembly-lab/issues/97).
Independent bounded 8.3/8.4
[UX_REFERENCE_APPROVED](https://github.com/snowch/riscv-assembly-lab/pull/100#issuecomment-7371450452)
at f926d65c1fdc90b916c46fcf041dab3f4ebc93bf. The formerly outstanding positive
8.5 learner-context activity is now implemented to the explicit
[exact source SPEC_READY](https://github.com/snowch/riscv-assembly-lab/issues/97#issuecomment-7372723081).
No broad runtime claim, review or publication claimed. Base main
dc9ec80ba99a2899e52d07faa987cc7ee5fc3651. Prior c53e59013367fafa0db27bb4776d9ef33db6046f
full independent CI run 47065147518 completed successfully; do not mistake
that prior run for the current canonical candidate gate.

## Integration and retained evidence

Current context product 16d1334ead3daf7e92829fe76f5e39a7f8515b06,
test-only 7847a2cdc8c80db67bc62fda26922cdf44e8044e loosens the actual scheduling
interval for the wait assertion while retaining actual wait and all
context-transition assertions. Canonical route retirement/product
4abeeae6d9d4cb02ebe01d63e20351cfcb12a2b6 changes only common navigation,
Playground guidance and removal of one superseded legacy route; the 8.5
context source, workbench, style, and observer are byte-identical.
The earlier [positive integrated evidence](chapter8-positive-integration.md)
retains 35 direct actual checkpoint cases plus two final-product
double-rounding cases, 32 normal + 12 extra mobile viewport checks, both
conceptual models and all four executable routes offline. Real compiled C
bridge, linked ABI flags, legitimate actual stack observations, and calibration
own-attempt/reference cases are unchanged. Prior selected #116 / #84
all-32-FPR/CSR lifecycle qualification remains intact; the new context tests
complement, not replace it. No additional runtime/controller path, guest
kernel, worker or source wrapper is introduced.

Default canonical build: 104 lessons in 19 modules, 73 canonical and 31
legacy, 425 verified release files / 59.8 MB. The original 60 legacy
technical fixtures remain. Only the integer-only FP fragment is replaced:
8.1 teaches representation and field extraction without CPU; 8.3 observes
actual bit-preserving storage; 2.7 and 4.3 cover shifts and width. No old-route
alias. Correct Playground wording distinguishes dedicated FP inspection from
guest qualification. All six required VIII routes are present in the
canonical candidate, not yet independently accepted/published.
No new UI patterns beyond the approved shared shell.

## Exact ordinary 8.5 source and independent observations

Source content/chapter-8/fp-process-context.s SHA256
8ef21714c75cbb5e6d8896906aca8e1391a718167335969bba308fe8502a808e;
visible context.s and user.ld use complete editable source. The ordinary
educational process runs actual fork/getpid/wait/sleep/exit. Baseline parent
f0=3ff8000000000000 and boxed f2=ffffffff80000000, frm=1 flags=8; child
inherits that actual state, then uses f0=4004000000000000, boxed
f2=ffffffff3f800000, frm=3 flags=1. Fresh parent and child literal edits
are independent cases from the specified fixture, not predictions relabelled
as CPU results. The five linked checkpoint PCs are actually observed;
address spaces A/B are mapped from the current direct address-space identity,
not PID or role assumptions. At child_inherited the PID slot is explicitly
not yet read. At parent_resumed the child's returned PID and actual linked
child_status bytes are observed, with wait status zero. Historical rows are
retained only for the same run until the next change/stop; actual Finished
means no live reading. No inferred success from elapsed time or expected bits.

* `learner-node.log`: three exact source cases × two actual cold/restored
  selected guest profiles × five named pauses, actual direct F0/F2/FCSR,
  kernel linked swtch/save/restore/sleep/wait hits, both actual exit 0,
  actual linked wait status 0.
* `worker.log`: same 6 × 5 actual current pauses through the production
  browser worker; build, run and ELF/source identities recorded, direct
  FPR/CSR/address-space/slot observations, actual finished guest return.
* `qemu-{baseline,fresh-parent,fresh-child}.log`: separate native
  QEMU-system 10.0.13 Debian, three actual same-source linked binaries and
  same pinned kernel/disk identity. Compatible single-hart virt/rv64,
  direct target XML register map, same five named checkpoints; actual
  distinct process address spaces, kernel switch 8/10/10 and save/restore
  six each before parent_resumed, real sleep/wait hits, both actual exit 0
  and zero child status. Counts are observations, not assumed scheduler
  timing or required fixed count. Kernel SHA256
  9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4.
  The debugger transport is the previously retained selected technical
  lifecycle evidence file docs/review-evidence/chapter10-qemu-atomics/check-qemu.py
  at 687791528266daa285a0a18647cfffa8bc526594, SHA256
  6ea089180063e78034b10870c7ccc8ffe6a2b71b997aa22c2c29ff14f9d29bc8.
  No guest instrumentation or substituted reporting source.

## Actual viewport, lifecycle and release evidence

[Raw logs and captures](../review-evidence/chapter8-process-context/)
include 67 actual named pause cases: 15 three baseline/fresh cases, five
ordinary diagnostic recovery, two cancelled, 40 across true 360/768/1024/1440
× light/dark (five checkpoints each), five in immutable downloaded actual
offline release. At true 360×800 all ten viewport result/action observations
fit; minimum action top 569.23, action bottom 609.23, maximum actual
rendered result bottom 761.28/right 303.35, no horizontal page overflow.
Measured each rendered text range and actual Run/Continue bounds, not only
parent containers. Adjacent summary has raw current f0/f2/CSR, frm/flags,
space/PID and actual wait result; history detail can scroll independently.
Screenshots include both themes, four widths, five 360 named checkpoints,
fresh edits, historical table detail (360/1440) and offline context. Source
remains complete editable and expanded within the common editor viewport;
normal Run/Continue/Stop is one adjacent row; optional tools are disclosed.
The standard browser integration test runs genuine actual scalar/ABI/
calibration + both conceptual model routes and three context cases, ordinary
diagnostic, cancellation and source archive import/export. Its initial
canonical context product run passed six with two intended desktop-only
skips. Non-FP existing shared project regression passed 2/2. Exact targeted
Node navigation, context runtime, authored/production models and observer
checks pass 16/16. Local browser inventory 848 prior → 856 current;
all prior test IDs retained, eight appended. No deletion or exclusion of
existing tests. Final product 4abeeae6 canonical browser navigation and actual two-process checkpoint checks passed 9/9 with one intended desktop-only skipped duplicate; the actual downloaded offline journey visits all six VIII routes and the next active legacy route. See canonical-nav.log. Initial local retry was required because the shared disk exhausted browser temporary space; retry with TMPDIR on tmpfs passed. Final hosted full CI aggregate exact head remains required.

## Reproduction

```sh
node tools/build-course.js
node tools/build-site.mjs
python3 -m http.server 4660 --bind 127.0.0.1 --directory .build/site
# separate shell
node tools/check-fp-context-learner.mjs
node tools/check-fp-context-learner-worker.mjs
BASE_URL=http://127.0.0.1:4660 ARTIFACTS=/tmp/fp-context-captures node tools/check-fp-context-learner-browser.mjs
```

For independent native QEMU, set PREPARE_CONTEXT to an empty writable directory
for the Node context harness, then use the resulting baseline/fresh-parent/
fresh-child directory with each identity.json and disk. Set
RISCV_QEMU_DEBUG_HELPER to the retained exact debugger transport (above)
and RISCV_QEMU_SYSTEM to the actual local QEMU-system binary; invoke
`python3 tools/check-fp-context-learner-qemu.py <case directory>` per
case. See raw logs for exact configuration and identity. The preserved
native tool is separate evidence from the production browser worker.
