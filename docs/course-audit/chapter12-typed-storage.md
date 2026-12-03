# Chapter XII ordinary typed startup, placement and UART — local technical foundation

Scope: #108 and #111, retained technical parent
`cc2e2ba4bb2c283d97c2543e89d0a124ce506409`. Existing one-hart shared typed
project and selected engine only (actual WASM SHA
`0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc`).
No product route or UX activation; no runtime, controller or renderer change.

Scoped Run requires `typedStorageReference:true` and the exact authored
complete current source/linker with only these ordinary inputs:
- 12.2 starter and image values 0, -1, 0x0102030405060708,
  0x8000000000000000; no diagnostic/corruption path.
- 12.3 baseline marker values starter/0/-1; linker baseline or alignment
  8/32/64/256 explicitly within .data or .bss independently, or both with
  the same selected alignment. Mixed different alignments and other changes
  are not in this qualified Run set. No section reorder or overflow test.
- 12.4 fixed original A+LF only. Other text edits remain build/export-only
  pending scoped qualification.

All other edits remain visible, editable, assemble/link/exportable, not
substituted or silently executed. Comparison strings validate the submitted
files, not a hidden startup or wrapper. Actual linked ELF binds unique
named result and allocated data words, section identity, segment bounds,
nonoverlap and alignment, and the aligned linked stack extent. The existing
shared worker sends `storageIdentity` (current run/ELF/project/operation);
only an actual named-result pause exposes current
`state.storageObservation` fields. Other pauses have no result values.
Generic memory/watch reads are disabled for this opt-in. No arbitrary
device probe or memory scan.

12.2/12.3 observations read only the fixed named aligned eight-byte
allocated words at actual ELF entry (after the engine's actual loader)
and actual linked result. Each byte and little-endian value is derived
from actual runtime reads. No intermediate named copy/zero checkpoint
is claimed; the current full visible program has entry and result labels.
Result stack/register readings are actual. 12.3 also exposes the
existing actual ELF section/segment/artifact metadata. Its authored
result self-loop is held before execution, not converted into an
invented park or exit; Stop terminates. Step/Continue at that held
checkpoint do not execute the self-loop.

12.4 uses the exact linked instructions. At each actual fixed ordinary
polling instruction, run one actual instruction and record the observed
PC transition, actual LSR register sample (from the authored load),
mask result, branch outcome, and base/byte of the actually executed
store. No host THR read or inferred device bus acknowledgment. Actual
UART bytes are collected using the existing qualified text path; finish
at actual linked park and drain only the existing bounded 1000-cycle
UART lifecycle. The park observation has the same current identity and
observed result pause or is unavailable. No physical transmission,
poll count or timing guarantee.

## Actual technical evidence

[Raw Node and Chromium logs/checksums](../review-evidence/chapter12-storage-typed-local/).
Node 1 test linked all 45 approved cases with actual bound metadata; benign
unsupported B+LF was built only (no CPU execution). Direct Chromium 1 test
(45 real fresh source-archive runs, 21.5s) passed:
- Five startup images. Actual loaded entry run_data and zero_data were
  zero, image was the submitted input; actual result image and copied
  data matched it, zero storage remained zero, actual s0=input/s1=0/s2=0,
  SP actual linked aligned top. This is not evidence the loader failed.
- Thirty-nine ordinary linker cases (three markers × 13 alignment
  selections): actual marker/scratch bytes and register values, distinct
  bound addresses and alignment; actual ELF entry/sections/PT_LOAD
  file/memory sizes recorded. Example baseline marker 0x80000028 and
  scratch 0x80000030; data-only64 marker 0x80000040 and scratch 0x80000048;
  bss-only64 marker unchanged 0x80000028 and scratch 0x80000040; both64
  marker 0x80000040 and scratch 0x80000080. Held result tested with
  Step/Continue and inspect at the same actual pause, then termination.
- Fixed A+LF: actual LSR samples 0x20, 0, 0x20 and actual masks/branch
  outcomes false, true, false. Actual linked stores executed at real
  PC transitions, address 0x10000000 and bytes 65, 10; actual serial
  emitted A at result then full A+LF at qualified park. No THR read.
- Every current source/archive, ELF and operation identity checked,
  distinct fresh run IDs, actual non-result pause without stale fields.

Existing 12.5–12.7 evidence is retained; no repeat in this run. Remaining:
common current-state UI work after applicable reference gate, explicit
supported-run boundaries (including unavailable additional edits),
actual restore/cancellation/offline, revised safe independent tasks
and coverage decisions, full exact-head CI, independent approval and
publication checks. No negative, unsafe or unqualified experiment run.

## Follow-up: approved 12.4 fresh ordinary text

Retained local parent `7f2e75a70512f36a1808bbd1843a815300b5c593`.
The 12.4 scope above is now extended solely to the same complete authored
polling program with first immediate 66/48/90/32, keeping LF and the exact
visible linker. The starter 65 remains valid. Other edits, including the
benign immediate 67, remain build/export-only; no alternative instructions
or arbitrary access are enabled. No worker or runtime changes.

[Actual raw fresh proof](../review-evidence/chapter12-uart-fresh-typed-local/).
Targeted Node 1 test linked the four new exact input variants and checked
the unchanged fixed instruction bindings. Targeted Chromium 1 test ran
four fresh current-source archival replays, distinct current identity:
actual LSR samples, mask/branch transitions and actual linked store
instruction transitions for bytes 66/10, 48/10, 90/10, 32/10. Final real
UART stream exactly B/LF, 0/LF, Z/LF, space/LF, two observed bytes each,
after the qualified park drain; no THR reads or fabricated output.
No rerun of 12.2/12.3, starter 12.4 or 12.5–12.7. The prior 45-case record
is preserved as tested at the prior scope; its B+LF build-only example
was replaced in the test by unsupported 67 for the current contract.
