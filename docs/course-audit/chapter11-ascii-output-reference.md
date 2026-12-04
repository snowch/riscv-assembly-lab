# Separate local 11.9 ordinary ASCII output reference

Exact local tested product `5547c8432912a99a2ed2f2011275a1eef4e6631e`
on existing #107 remote `2ed79ced6e1d80fc06baade7237305bf01cd9b6f`,
branch feat/104-chapter-xi, old accepted stack base `6524add`.
[Architect scoped technical acceptance](https://github.com/snowch/riscv-assembly-lab/pull/107#issuecomment-7330922062).
Current main `6d1d256d5cd1f2baf018ffcb1081c231a392409c` is not integrated
yet; no push, restack, activation, independent rendered acceptance, or
chapter merge. Existing authored complete TODO, wrong bound, complete
reference, independent blank draft and previously accepted technical
tests remain unchanged. Invalid33 prior technical evidence retained
without reproduction; no new invalid/fault/privileged activity.

Opt-in local only:
```sh
node tools/build-course.js --review-ascii
COURSE_COMMIT=5547c8432912a99a2ed2f2011275a1eef4e6631e node tools/build-site.mjs
python3 -m http.server 4690 --bind 127.0.0.1 --directory .build/site
# separate shell:
BASE_URL=http://127.0.0.1:4690 ARTIFACTS=/tmp/ch11-ascii node tools/check-chapter11-ascii-reference-browser.mjs
```
For physical disconnection proof the harness additionally accepts
OWN_SERVER_PID only for the dedicated disposable test HTTP server,
terminated after the exact immutable release is downloaded and verified
by the existing app, before the actual offline Run.

## Current bounded observation

Existing shared workbench/controller, Session and worker; no engine,
hidden reporter, general watch or arbitrary memory-read change. Scoped
builder records the uniquely linked output symbol and inspect_result
instruction from the current actual ELF. The exact 32-byte aligned
output extent must be within writable allocated section and actual
writable PT_LOAD region. The assembly symbol has size zero; in the
approved complete source output occupies the final 32 bytes of .data,
so require that actual linked tail (or explicit ELF size 32), never
generic segment fallback. Only at the actual current inspect_result PC
and actual t1 matching the bound output address, with actual requested
t2 length 0–32 and actual run/pause identity, the worker uses the
existing real observedBytes API for precisely the 32 allocated bytes.
An unavailable byte suppresses the current sample; show only requested
bytes, not the full allocation beyond length. Actual signed s0 is shown
separately from memory, no inferred successful conversion.

The controller publishes run revision, current source/build equality,
Session epoch isolation, actual pause/PC and live state; the observer
checks all before exposing bytes/count. Editing, switching activity,
running, Continue, Stop, errors and stale/unavailable samples clear the
live observation. The actual current pair of raw output memory and
returned byte count is co-primary immediately after ordinary Run. Actual
decoded terminal text is separate; no raw terminal-byte fidelity claim.
For valid raw bytes including zero and FF, show actual memory and count,
label terminal/completion unverified; Stop clears. An ordinary TODO
probe on this **old runtime** reached actual count6/zero-filled memory
and actual Error after Continue; printable corrected reference reached
Finished. The old terminal drain uses a zero sentinel. No raw completion
success is inferred and no runtime rewrite or repeat fault experiment.
Verify raw completion/terminal capability during coordinated current
main integration; old pinned WASM SHA256 cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976
differs from accepted main 01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1.

Initial scope includes complete source and compact adjacent action,
visible exact authored explanation in progressive section; actual
own current TODO checkpoint unlocks deliberate separate reference, not
a build or count-only grading. Independent wrong and blank drafts
held separately; source export through existing current-source action.
The opt-in route reuses the **exact accepted main** common reference
composition stylesheet (SHA256
7e7dba3e79e03b3d857ac9676926559c949f787a752002fb1002cd05c74b112c),
present in modern main but absent on this older branch; identical asset
to be retained once at restack. Narrow 11.9 layout only, no font shrink,
new shared toolbar or shell redesign. Current main already has this
shared asset; integrate the scoped adapter rather than duplicate it.

## Actual local proof

[Exact actual logs and 20 viewport captures/checksums](../review-evidence/chapter11-ascii-output-local/)
retain the exact product's 23 ordinary real Run-to-result checks.
Default TODO returns actual count6 with memory 00×6, not a successful
conversion. Actual corrected own draft prints AZ09! and LF, memory
41 5a 30 39 21 0a count6. Wrong upper-bound draft on z{a@ produces
actual 5a 5b 41 40 and stdout Z[A@, count4; corrected bound 122 yields
5a 7b 41 40 and stdout Z{A@, same count4. Fresh empty length0, abc,
XYZ, z{a@, valid raw 00 ff (actual memory/count2; no terminal claim),
32 bytes all pass. Corrected printable ordinary runs finish on Continue;
raw samples Stop at actual checkpoint and clear. Exact edited complete
source download matches current source byte-for-byte. Separate own,
wrong/reference/blank draft restoration checks passed; no new hidden
wrappers. Fresh actual immutable downloaded release offline repair
abc→ABC, count3, completed with browser offline and the dedicated
local HTTP server actually stopped.

True initial scroll=0 and actual result viewport checks at 360×800,
768×900, 1024×900 and 1440×1000 in both themes; 360 initial Run bottom
703.31px, maximum initial Run across profiles 737.25px, actual rendered
co-primary result rows (including mobile32) ≤787.60px on 360, ≤886.85
across all profiles, zero horizontal overflow. Actual normal initial
Run and Start debugging adjacent; existing Tools remains optional.
All visible copy actual DOM count-one. Focused Node binding/current
suppression checks 2/2. Old branch browser inventory 400/50 unchanged
(current accepted main inventory is higher; retain at integration).
Opt-in package 83 lessons/19 modules/345 files; default regeneration
82/18 with index/catalogue/all previously generated routes byte-identical,
11.9 absent. No hosted exact local CI or independent acceptance.

Remaining: architect local reference inspection, coordinated accepted
main/IX predecessor restack and actual current selected runtime replay,
including honest raw completion/terminal limitation disposition; other
Chapter XI user/privileged/process/mapped-state reference and integrated
full viewport/CI/publication gates remain. No merge/activation.
