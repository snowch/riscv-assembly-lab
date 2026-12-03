# Chapter VIII — scoped positive integrated candidate (local only)

Product candidate `3f02fc5b1fbe6ba48679af1e03012369c3d3b07f` (integration `70e601fc`, active guidance follow-up `066aaeea`, current actual ELF header details `3f02fc5b`) on
accepted main `dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`;
the prior bounded 8.3/8.4 UX reference was independently approved at
`f926d65c1fdc90b916c46fcf041dab3f4ebc93bf`
([review](https://github.com/snowch/riscv-assembly-lab/pull/100#issuecomment-7371450452)).
The current work extends the **existing opt-in** `--review-fp` chapter
review build to all six routes. No public route activation, chapter
acceptance or general F/D claim. No new runtime, worker or controller.

**Required outstanding gate:** #97 8.5 process-context learner activity
still awaits architect-approved exact source. #84 scoped lifecycle technical
qualification was retained in the selected, merged #116 runtime; that is
not an exact learner-authored context specification or learner UX proof.
See [SPEC_REQUIRED request](https://github.com/snowch/riscv-assembly-lab/issues/97#issuecomment-7371509561).
No same-process ABI substitution, simulated process switch or invented
syscall. The integrated local page explicitly distinguishes the ABI call
activity and this outstanding context subactivity. Whole-chapter release
and formal READY remain gated.

## Scope and objective mapping

| Unit | Integrated scope | Remaining |
|---|---|---|
| 8.1 | Exact binary32 conceptual no-CPU fields and keyboard/hex/fresh prediction | Independent integrated UX review |
| 8.2 | Exact binary64 conceptual no-CPU and all midpoint cases, labelled lower/upper | Independent integrated UX review |
| 8.3 | Genuine FLW/FLD/FSW/FSD from complete editable source, current direct FPR/flags and linked captured byte windows; all four fresh pairs on repaired visible exercise | Independent integrated UX review |
| 8.4 | All authored positive S/D, negative, division, fused, conversion, compare/class and accrued flag variants; activity-specific direct current reading rows and named teaching slots, never a claim of an edited instruction operand | Independent integrated UX review |
| 8.5 | Genuine canonical assembly ABI result, actual saved stack window after ordinary FSD and actual linked return, fresh args and preservation, separately compiled visible C/assembly/linker project with shared actual object/ELF/linked-code details and archive | Exact approved two-role learner context subactivity as above, then integrated review |
| 8.6 | Independent visible TODO attempt, genuine result checkpoint gate before reference, edited correction, raw fresh parameter table with numeric/class outcomes, actual direct ft3, GPR/fflags and observed current linked parameter bytes, fused/separate contrast | Independent integrated UX review |

The common workbench already supports the project editor, build/link,
artifact observation and complete source ZIP import/export. VIII uses it
for the ABI and calibration activities; the visible linker is the existing
course script. A narrow dispatch invokes the FP observer after the common
project artifact observer only on FP activities; non-FP project dispatch
is unchanged. There is one current adjacent summary and one action bar.
No extra hidden runtime instruction/reporting source. The separate C
bridge and assembly caller are the accepted #112 technical positive
fixture, with visible result label and direct raw integer cross-checks;
the separate C object is actually compiled and linked in the product. The current-build captured ELF64 header bytes give actual caller.o e_flags 0x5, bridge.o 0x4 and linked ELF 0x5 (the double-float ABI field); the readout is read-only and clears when stopped. These flags are not proof of all calling-convention behavior.
The existing scoped technical evidence for pinned FP operations, genuine
context lifecycle and independent Linux/system QEMU remains authoritative
for its qualified scope; this session does not retest faults or broaden
that qualification.

## Reproduction

```sh
node tools/build-course.js --review-fp
node tools/build-site.mjs
python3 -m http.server 4650 --bind 127.0.0.1 --directory .build/site
# separate shell
BASE_URL=http://127.0.0.1:4650 ARTIFACTS=/tmp/chapter8 node tools/check-fp-chapter-browser.mjs
```

Default generation remains 99 lessons in 18 modules (all six opt-in
routes absent), 417 verified files / 59.0 MB, and the existing generated
index, catalogue and lesson files match byte-for-byte. Opt-in generation
105 lessons in 19 modules, 433 verified files / 59.9 MB. Scoped Node
14/14 positive authored/production models/navigation and observer checks;
existing non-FP actual Chapter V mixed-project and linked entry/return
regression 2/2.

## Local positive evidence

[Actual captures and logs](../review-evidence/chapter8-positive-integration/)
are the immutable local review package at `066aaeea`: 35 actual positive
checkpoint cases (including fresh paired data, all arithmetic activities
other than the separately rechecked halfway-double activity, canonical and
repaired ABI, separately compiled C bridge + exact archive reimport, own
calibration repair/reveal, raw fresh calibration values and fused contrast).
The ordinary ABI debug flow verifies actual linked entry, normal FSD
current sp+8 bytes (00 00 00 00 00 00 1c 40), actual fa0/fs0 at linked return,
and matching aligned entry/current SP. The source is editable throughout;
all result rows clear on Stop/edit. Calibration's own complete TODO run
unlocks the deliberate reference, not merely a build; the subsequent
learner edit and restore are exercised. The captured parameter bytes
come from actual current named linked memory, not predicted FP bits.

The 32 normal Run viewport cases (four executable routes × 360/768/1024/1440
× light/dark) and 12 additional mobile activity cases assert each
actual rendered text-line rectangle and normal action bounds, not just
the parent's top. At true360 the maximum primary result bottom / action
bottom respectively (px): transfer 790.75 / 656.77, arithmetic 777.14 /
680.97, ABI 791.25 / 631.33, calibration 790.50 / 650.33; additional
variant rows 791.23 / 658.94. Both no-Run conceptual models were actually
exercised at all eight width/theme profiles with keyboard field editing,
validation/reset and independent prediction/reveal; no horizontal page
overflow. Normal result/step screenshots show one adjacent actual action,
complete accessible editable source and progressive disclosure.

The final product `3f02fc5b` differs only in the disclosed ABI header
flags detail and corresponding assertion. Targeted actual final-product
bridge probe verifies caller.o 0x5, bridge.o 0x4 and linked ELF 0x5
(double-float ABI), with actual fa0/fs0 and clearing on Stop. Actual
final-product true360 positive halfway-double and edited ft2 RNE→RUP
cases verify actual ft2 changes from 3ff0000000000000 to
3ff0000000000001, ft3 stays 3ff0000000000001, fflags NX remains set,
and the explicit teaching slot label does not claim an edited operand.
Both normal action / row bottoms 659.94 / 756.11 px. The subsequent
`01986088` commit only retains these exact normal edited-operand
assertions in the reproducible harness. The full viewport, source and
offline observations remain applicable: the final ABI details and
test-only delta do not change the adjacent layout or execution.

Full local whole-chapter opt-in harness exited 0, including the downloaded
immutable release: both conceptual routes and all four executable routes
worked in Chromium's genuinely offline context, with no unexpected page
errors. The full harness is reproducible with the final added detail and
edited-rounding assertions; the separately focused final-product log and
screenshots preserve those extra assertions without repeating unchanged
scope. Hosted exact-head CI and independent review remain required.

**Superseding integration**: architect #97 SPEC_READY 7372723081 resolved the
exact learner context specification. See [canonical Chapter VIII context and
integration evidence](chapter8-process-context.md) for actual same-source
native/worker/browser validation and candidate activation. The local-only
hold and historical route counts above describe the earlier candidate.
