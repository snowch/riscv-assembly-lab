# Separate actual 10.2 single-hart normal success and diagnostic trace

Exact product `8c4d98ccd37b65a8a77459d38755fa8b0faa5578`; exact
default-worker test correction `dd6d3175e6e6b7b2283b263b227ec88578f415fb`.
Retained green reviewed draft `6a19af91cc433494263bfb849656fae5d67d1b57`
on independently accepted main `fef3d9172e1a57e43826a1d440077c0b72b1dddc`.
Implements bounded ordinary numerical scope from #103 SPEC_READY
[7385475061](https://github.com/snowch/riscv-assembly-lab/issues/103#issuecomment-7385475061)
and #106 scoped acceptance [7385435150](https://github.com/snowch/riscv-assembly-lab/pull/106#issuecomment-7385435150).
No new engine, separate workspace, canonical activation or merge.

## Three distinct complete projects

10.2 default retry remains the actual two-hart project as previously
accepted, and separate one-attempt diagnostic remains distinct. New
single activity exposes the existing independently authored complete
`lesson-single-hart.s` and visible `lab.ld`, selects hartCount=1 with
the same explicit target/build/archive contract. Ordinary profile
validation does not silently accept a mismatched hart count. Actual
worker uses selected one-hart emulator rather than a simulated or
two-hart wrapper. The named linked counter has a verified aligned
eight-byte object extent in the linked data section/segment. At actual
selected current result PC and counter resolved register, the worker
reads exactly those eight bytes; no other new observation read. Current
project/ELF/run/operation/pause and PC bind the sample; t4 and t5 are
separate actual registers, not derived values. Earlier pauses do not
claim SC result. One-hart view does not show peer controls.

At diagnostic result, immediate rows expose actual H0 LR value, H1
numerical store, SC nonzero status and preserved RAM, using retained
real events rather than expected arithmetic. The direct actual
observation/trace link opens the existing details panel, preserving full
PC/register/handshake/retry/lock events and bounded history across the
ordinary two-hart lessons. No independent new UX pattern.

## Exact actual tests

```sh
node tools/build-course.js --review-hartpair --review-reservation --review-reservation-diagnostic --review-lock-repair --review-ordering
COURSE_COMMIT=8c4d98ccd37b65a8a77459d38755fa8b0faa5578 node tools/build-site.mjs
python3 -m http.server 4693 --bind 127.0.0.1 --directory .build/site
# separate shell:
BASE_URL=http://127.0.0.1:4693 CHROMIUM_PATH=$(command -v chromium) node tools/check-hartpair-single-reference-browser.mjs
BASE_URL=http://127.0.0.1:4693 CHROMIUM_PATH=$(command -v chromium) node tools/check-hartpair-diagnostic-reference-browser.mjs
```

Opt-in package 117/21, 470 verified files (62.1MB). Default regenerated
110/20, exact accepted routes/catalogue unchanged, 451 files (60.9MB).
Focused Node 8/8. Exact default new actual hosted-test-equivalent worker
assertion passes local 1/1: both current actual runs, distinct current
identities, source/ELF hash, checkpoint and completion operations. Full
browser inventory now 880/88 (retained all 878 + one test in two projects).

Single harness exit0: actual initial0 →1 and fresh initial7 →8, t4=0,
t5 and separately observed RAM equal actual result. Actual source and
visible linker/options ZIP export/reimport/replay, Stop clears, return to
normal two-hart activity unchanged and Run actual2, and immutable
offline fresh single8. True360 light/dark initial/actual result,
zero overflow; initial Run bottom 708.54; rendered result rows bottom
788.91, adjacent Run bottom 559.54. Existing detailed link opens the
actual observation. Focused diagnostic harness exit0 including both
themes at 360/1440, starter LR0/H1 store42/actual SC1/RAM42→42, edited
LR7/store99/SC nonzero/RAM99→99, exact source/options archive/replay,
restore/fresh and immutable offline. Nonzero status is not a promised
specific code. Prior accepted broader evidence preserved. Logs and
[11 representative actual captures/checksums](../review-evidence/chapter10-single-reservation-current/)
retained.

## 10.4 bounded no-current-result and remaining scope

Retained existing hard 100,000 two-hart step limit, 30s active execution
deadline, cancellation and prior independent technical qualification.
Learner copy explains missing release cannot establish a result and
Stop/fresh normal Run. Actual ordinary valid startup Debug/Stop shows
no current result, clears current readings; fresh normal Run reaches
actual counter2/lock0, actual acquire/release trace readily accessible.
Bounded execution error displays explicit no-result/next-normal-run
rather than success. No deliberate nonterminating/fault scenario was
executed in this run; a separately required missing-release exercise
remains subject to independent bounded disposition. Existing accepted
10.4 normal/fresh/export/offline and 10.8 evidence retained, not repeated.
The required held 10.7 target remains an explicit blocker; no instruction
modification experiment, arbitrary execution or substitute model.
Current full hosted CI, independent review and all canonical integration/
publication gates remain before any activation/READY/merge.
