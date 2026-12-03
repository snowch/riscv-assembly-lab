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

## Exact product and verification

Integrated static product `18cfb693d9a8eb6507b217cd048d30a0a5c31465`,
compact primary action correction `839e0b41d0e3b2eed13d92f34197affda2ae9c02`,
and test-only manual Continue wait correction
`b7ba5bbed2c2802a4ee838242db663d2044cb1fd`. The last two product/test
heads preserve prior literal-label correction `6d46f6d1` and accepted
green draft `b8a9d611`. Existing 10.4 bounded observation evidence from
29cbb6da retained under its original path; this run did not execute
the superseded or bounded-error experiment again.

Actual static project is the architect's exact source and unchanged
visible lab.ld, explicit one-hart RV64IMA/Zicsr/Zifencei LP64 with
no relaxation. The selected run accepts that static program and fresh
second immediates 9,5,-1; other edits can be separately assembled or
linked, not silently run under the narrow qualification. Actual linked
symbol/ELF instructions are read from the build artifact only; no runtime
instruction-memory inspection/mutation. The exact linked final
inspect_result is a held boundary: ordinary Run pauses there and
Stop releases the session, without executing the self-loop; no guest
exit or park-drain claim. Debug+Step captures actual fence.i when stepped.
Normal Run labels it as a linked instruction only.

Current exact static browser proof:
```sh
node tools/build-course.js
COURSE_COMMIT=839e0b41d0e3b2eed13d92f34197affda2ae9c02 node tools/build-site.mjs
python3 -m http.server 4699 --bind 127.0.0.1 --directory .build/site
# Separate shell:
BASE_URL=http://127.0.0.1:4699 CHROMIUM_PATH=$(command -v chromium) ARTIFACTS=/tmp/static-proof node tools/check-chapter10-static-fence-browser.mjs
```

Ordinary actual static results s0=7/s1=9,5,-1; linked first/second
addresses/instructions, independently checked actual artifact file hashes
and linked ELF SHA-256 against run identity and downloaded ELF bytes;
complete current source/options/visible lab.ld ZIP export/reimport/replay.
True360/768/1024/1440 both light/dark initial and normal actual result,
no overflow. At 360 corrected initial actual Run and Start debugging
share one row, 9px below editor, build-only actions hidden behind
existing Tools, initial Run bottom 649.38. Actual result rows <=789.65
with adjacent action and Stop; actual contextual read-only two-column
concept screenshot retained. Wider actual action/rows fit. No code fold
or new toolbar. Actual Step observed linked fence.i PC
0x80000008 → 0x8000000c. Stop/reset/paused source edit clears,
fresh Run and immutable offline fresh -1 result passed.

Full local static harness on integrated product 18cfb693 exited 0;
visual inspection found build-only buttons exposed at initial 360, so
839e0b41 narrowly corrected composition. All eight exact corrected
viewport/normal Run checks, fresh/zero-overflow archive and actual Step
passed; the harness then read the previous result before the async
Continue completed. Test-only b7ba5bbe waits for the actual new value
and exact focused resume/Continue, stale, fresh and immutable offline
checks exit0; no product execution correction was needed. The raw
matrix log and exact resume log both retained. The canonical offline
navigation test on 18cfb693 including all eight X routes and legacy
boundary, other targeted navigation tests and actual hosted-equivalent
static Run/Step test passed 5/5; corrected final local 10.2 literal-label
four actual cases passed again on b7ba5bbe.
[24 actual captures, logs and SHA checksums](../review-evidence/chapter10-static-final/).

Reproducible editor (15 pinned dependencies), 58 pinned assets and
reproducible xv6 boot checkpoint verified. Targeted Node 21/21 passed
on canonical candidate, including exact static artifact/source cases,
existing typed project/order models and canonical navigation assertions.
Canonical 118 lessons/21 modules, release 466 verified files (62.3MB).
All previously active 110 routes retained; eight canonical Chapter X
routes added, no legacy retirement. Complete default browser inventory
882 tests/89 files (previous 880 + the new actual static test in both
projects); no tests removed, superseded 10.7 artifact test now asserts
static fresh builds rather than an instruction-modification artifact.
Exact full hosted CI and independent final chapter/runtime/UX review
remain required before formal merge/publication.
