# #105 historical 9.1 bounded mixed-width checkpoint

Historical provenance retention only. The original accepted technical checkpoint
[`b642e604461758cd22806a26b9cf1f7ea4ea17be`](https://github.com/snowch/riscv-assembly-lab/tree/b642e604461758cd22806a26b9cf1f7ea4ea17be)
used the then-selected #98 runtime
`6a553c4737fba116327b57aeb4b21b1fdb35ce56` (WASM SHA-256
`cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`,
checkpoint SHA-256
`c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`).
These are the original pins, not a claim that the later selected cumulative
runtime is byte-identical. The independently accepted bounded finding
[7310241659](https://github.com/snowch/riscv-assembly-lab/pull/105#issuecomment-7310241659)
records 140/140 independently checked decoded observations and successful
[historical CI 46564638185](https://github.com/snowch/riscv-assembly-lab/actions/runs/46564638185).
No fresh browser, QEMU or stale checker execution is performed by this
retention commit; no new qualification is claimed.

See [original seven paths, Git blobs and SHA-256s](MANIFEST.md) for precise
provenance. The original linked ELF metadata is copied byte-for-byte.
The [ordinary-positive raw log excerpt](production-worker-positive.log)
retains the unedited original lines for the five normal Step paths, one
normal cancellation/worker replacement and one named result run; it also
retains five independent Linux-user QEMU exit assertions and historical
tool versions. It is a **subset**, not a replacement for the complete old
log. Original report, checker and other historical records are linked by
exact provenance but are not copied as active tests or executed. The
independently recorded rejection observations concern pre-execution
assembler/debugger validation, not any claim about CPU legality at arbitrary
addresses. The archive neither requests a non-start execution nor reproduces
any unsafe path.

The three complete original source fixture Git blobs already match the
successor's visible content/chapter-9 sources byte-for-byte, including the
compile-time immediate diagnostic fixture; the actual source files remain
in their one canonical location. No duplicate fixture, worker, controller,
runtime, release route or CI step is introduced.

## Ordinary results retained and current successor linkage

| Original positive actual case | Observed t0 at result | Current successor coverage |
| --- | --- | --- |
| Starter 7, 5, −2 — mixed 2/4/2-byte length | 10 | Existing local #101 actual Step, linked source/bytes/PC and result |
| Fresh 3, 4, −1 | 6 | Existing local #101 actual Step and disconnected replay |
| Fresh −5, 7, 2 | 4 | Existing local #101 actual Step |
| Fresh 31, −16, −32 | −17 | Existing local #101 actual Step |
| Ordinary full-width repair, 32, 5, −2 — 4/4/2-byte length | 35 | Existing local #101 actual Step and linked boundaries |
| Canceled edited worker | No completed result | Existing local #101 actual edit/stale/cancel/reset |
| Fresh named-result run | 10 | Existing local #101 current source/result and normal continuation |

The local successor product checkpoint is
`baf7b1a0d127762674f63bebdb90172a28b5ea96` (see
[local exact handoff](https://github.com/snowch/riscv-assembly-lab/pull/101#issuecomment-7370150215)
and [local reference audit](../../chapter9-local-reference.md)).
Its base accepted main `dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`
contains the separately selected #116 FP/CLINT foundation. The active
Node and local reference browser regressions on this successor already
cover normal positive 9.1 operations, ordinary compile-time repair,
fresh source cases, viewer-only instruction-start feedback, reset,
cancellation and fresh offline replay. Do not duplicate them or treat the
retained historical QEMU evidence as a fresh combined-runtime test.

Exact recorded local evidence and hashes are referenced from
[the #82 consolidation archive](../runtime-fdc-a7022d0/SELECTED-MAPPING.md)
and the #101 handoff above. Required final selected cumulative-runtime C
qualification, independent 9.1 UX approval, remaining IX content and Zbb/V
runtime gates, exact integrated full CI and publication remain open.
No general C, F/D, Zbb, V or LP64D ABI support claim. Do not close #105
until an independent architect verifies evidence retention in the
eventually merged successor; no self-closure or new PR.
