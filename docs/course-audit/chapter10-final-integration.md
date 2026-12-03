# Chapter X canonical integrated candidate

Existing #106 on independently accepted Chapter IX
`fef3d9172e1a57e43826a1d440077c0b72b1dddc`.
[#103 SPEC_READY 7388733557](https://github.com/snowch/riscv-assembly-lab/issues/103#issuecomment-7388733557)
supersedes the former 10.7 instruction-modification demonstration.
All eight canonical units integrated in the same common project editor,
normal source/export/identity lifecycle and canonical navigation.
No additional legacy route retirement, no duplicate controller/workspace,
no compatibility aliases, no Mermaid. Independent review and guarded
merge, published verification and closure remain separate.

| Unit | Current objective / observation | Retained evidence and limits |
|---|---|---|
| 10.1 | Real shared word and selected/peer registers, direct conceptual read/write order | [Shared counter model](chapter10-shared-counter-model.md), scoped actual reference accepted 7380319788 |
| 10.2 | Actual normal two-hart LR/SC retry, distinct one-hart normal success and separate barrier diagnostic | [Current reservation](chapter10-single-reservation-current.md), [literal result labels](chapter10-single-literal-labels.md); scoped review 7387009391, no semantic role inferred after edit |
| 10.3 | Real AMOADD returned old vs shared RAM | [Actual shared reference](chapter10-hartpair-reference.md); scoped review 7380319788 |
| 10.4 | Ordinary actual lock acquire/release and counter; bounded failure no result and fresh normal | [Lock and repair](chapter10-lock-repair-reference.md), independently accepted unchanged historical [bounded observation](../review-evidence/ch10-b8a9d-bounded-lock/) exact 29cbb6da at b8a9d611; no repeat |
| 10.5 | Conceptual message passing, local ordering/fence choices | [Pure ordering models](chapter10-ordering-reference.md); scoped review 7385435150, not CPU or formal herd validation |
| 10.6 | Conceptual per-address coherence vs cross-address consistency | Same scoped pure model evidence; no measured hardware behavior |
| 10.7 | **Replacement** static one-hart instruction fetch/FENCE.I with two prelinked functions, fresh builds and real pause registers | New ordinary exact scoped tests; no live instruction modification, W/X/protection experiment, stale-fetch promise or measured cache/coherence claim |
| 10.8 | Numerical lost result, independent complete repair and actual atomic/reference drafts | [Lock and repair](chapter10-lock-repair-reference.md), scoped review 7385435150 |

Prior [current-main restack](chapter10-current-main-restack.md) and
actual accepted positive scope/checkpoints remain applicable; no
unnecessary repetition of unchanged full CPU or viewport matrices.
Historical 10.7 metadata and technical qualification records retain
provenance only; the former learner demonstration is superseded, not
rerun or presented as newly qualified. The learning objective remains
instruction-fetch synchronization on the executing hart; the static
demonstration cannot establish hardware or remote cache coherence.
