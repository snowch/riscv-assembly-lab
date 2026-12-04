# Chapter XII 12.5 typed timer polling — local technical foundation

Scope: #108 decision 7394742145; #111 retained reference base
`be9cc50e277685173ddfb810ee119e8f73d8a174`. Selected runtime unchanged
from accepted main 97441f96 (WASM SHA 0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc).
This is a technical-only opt-in, not a learner route, shared UI redesign,
or independent approval.

The shared typed project validator permits Run for deliberately scoped
`timer-compare` with `typedTimerReference:true`: exact complete authored
`lesson.s` and `lab.ld` after line-ending/trailing whitespace normalization,
one hart, exact RV64IMA/LP64 visible linker/options, DELTA 0/100/10000/100000.
Unqualified source/options remain editable and buildable/exportable; the
validator checks submitted source rather than replacing any bytes or using a
hidden wrapper. Link binding verifies the unique actual linked result and park
and the two normal disarm instructions in the read-only ELF. No runtime
replacement. No route/catalogue activation or generator change.

The same shared worker emits `typedTimerIdentity` (unique run, actual ELF
hash, submitted typed snapshot hash, operation) at build; at a current pause
`state.timerObservation` carries that identity plus actual PC, pause ID and
`atResult`. Only at the linked result does it include actual s0/s1/s2,
bounded DELTA and actual fixed documented compare readback (error and value).
Other pauses have no timer result fields. Generic memory/watch reads are
not performed for this scoped reference. Continue executes the visible
ordinary disarm; on reaching the actual linked park, the worker sends a
`park.timerObservation` tied to the observed result pause and same identity
with actual compare readback. If no result pause occurred that observation
is unavailable. No additional CPU instructions, arbitrary device reads,
physical timing, or IRQ-delivery claim.

## Actual technical evidence

[Raw Node and Chromium logs](../review-evidence/chapter12-timer-typed-local/).
All four fresh approved source cases were rebuilt with actual GNU as/ld,
actual submitted files restored from the current source archive; each emitted
distinct current run/ELF/project/operation identities. Existing worker
30-second active execution limit and bounded browser test waits retained.
Actual current values in the run:

| DELTA | s0 start | s1 compare | s2 sampled | actual compare readback | after visible disarm |
|---:|---:|---:|---:|---:|---|
| 0 | 3 | 3 | 7 | 3 | max unsigned 64-bit |
| 100 | 3 | 103 | 103 | 103 | max unsigned 64-bit |
| 10000 | 3 | 10003 | 10004 | 10003 | max unsigned 64-bit |
| 100000 | 3 | 100003 | 100004 | 100003 | max unsigned 64-bit |

All readback errors were zero, actual s1−s0 matched DELTA and actual s2≥s1.
These sampled ticks are not a wall-time promise. A DELTA0 case also started
at a real pre-startup pause; a DELTA100 case stepped one normal instruction
after the result; both non-result pauses carried no timer reading. The
actual linked project/source archive and actual ELF metadata/hash were
checked. Unqualified benign DELTA1 was tested for build-only (no CPU
execution); changed linker content and unqualified opt-in are rejected by
the Run scope, without altering source. Node 1 test and direct Chromium
1 test containing four real cases passed.

## Remaining

A owns the common current-state renderer/controller composition and
first 12.1 UX gate. After coordination, enable only the approved local
12.5 reference and show actual values/readback, truthful result vs park,
current identity checks, cancellation/restore/offline and supported-run
boundary; do not infer elapsed seconds or an IRQ. 12.6 and 12.7 remain
separate typed integration and scoped normal trap-reference gates; prior
positive technical findings are preserved, not requalified here. Integrated
full exact-head CI, independent review and publication checks remain.
