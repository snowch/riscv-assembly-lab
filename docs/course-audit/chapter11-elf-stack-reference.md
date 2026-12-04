# Local 11.2 bounded actual entry and stack reference

Retained local branch `b380e0db7319b6532e2b7f6174657a4884dd71cd`,
exact tested product `05e5acc5186b41dbb38badbddaf0bd861fe931ed`.
[#127 technical acceptance](https://github.com/snowch/riscv-assembly-lab/issues/127#issuecomment-7337439567)
is historical exact positive evidence; does not establish a selected current
production browser mapping interface. No remote push, public activation,
merge or independent acceptance. Existing #107 remains draft on its earlier
base. Retained 11.9 local reference unchanged.

## Scope and truthfulness

The unmodified complete authored 11.2 starter is expanded/editable
(source SHA-256 82e79291667bc37ccec9fa522060c47385f1686024b1add12e6bf7fdbac93391).
No duplicate runner, wrapper, new runtime or privilege capability.
Normal Debug pauses at actual linked entry before the first instruction;
Continue reaches the named result. Normal Run reaches the actual result
with the real entry PC/SP captured at the entry breakpoint. Current linked
entry, named marker and exact eight-byte data extent are validated by the
actual built ELF; a read-only bounded sample is taken only at matching
actual result PC and marker address. Observed bytes are not derived from
t2. No new arbitrary memory accessor. Scope-gated real run/pause identity,
current source fingerprint and actual source/ELF SHA-256 bind the observation;
Stop, source change and completion clear it. Existing shared source/ELF
download actions export exactly the current artifact.

The small address strip reports observed actual entry SP and current SP,
not fabricated process-map boundaries. Declared ELF load-segment ranges
and flags are separately labeled declarations. **Actual mapped stack
boundaries/permissions and argc/argv remain unavailable**: this retained
browser runtime and currently accepted main fef3d9172's browser wrapper
do not expose a qualified read-only mapped-boundary/permission or
argument-byte observation interface. No arbitrary mapping probes, guard
or fault exercise, no Linux entry assumption, and no argument-control
exercise or interpretation. The independently accepted historical native
mapping/argument evidence is not substituted for current browser data.
Separate selected-runtime qualification and integrated review are required.

## Actual scoped test

```sh
node tools/build-course.js --review-ascii --review-elf-stack
COURSE_COMMIT=05e5acc5186b41dbb38badbddaf0bd861fe931ed node tools/build-site.mjs
python3 -m http.server 4692 --bind 127.0.0.1 --directory .build/site
# Separate shell:
CHROMIUM_PATH=$(command -v chromium) ARTIFACTS=/tmp/elf-stack-proof node tools/check-chapter11-elf-stack-browser.mjs
node --test tests/chapter11-{ascii-output,elf-stack}-binding.test.js
```

Opt-in 84 lessons/19 modules, immutable package 350 verified files (55.5MB).
Default regenerated 82/18 older-base catalogue and generated pages
byte-identical to retained base, no 11.2/11.9 activation. This is not a
current-main integration or full hosted verification.

Actual exact package focused harness exit 0: both light/dark true360×800
initial and entry/normal Run/Continue; actual entry PC 0x10000, SP 0x13fe0,
16-byte alignment, saved SP and t2, raw named marker bytes
88 77 66 55 44 33 22 11. Fresh marker 0, all ones, 0x0102030405060708
produce actual matching raw little-endian bytes; explicit ordinary
aligned stack allocation SP=0x13fd0 at checkpoint, single actual Step
restores SP before exit. Actual ELF download SHA-256 equals the linked
worker observation and downloaded source equals the complete current edit.
Fresh immutable download then offline network context actual edited marker
replay and Finish. No console or page errors. Visible declared-versus-
observed wording and count-one authored copy, zero horizontal overflow;
initial Run bottom 669.72, actual entry rows <=788.94, actual result
rows <=788.79, action and rows fit simultaneously. Nine representative
PNG captures, exact logs/checksums and Node 4/4 retained in
[review evidence](../review-evidence/chapter11-elf-stack-local/).

Remaining: actual selected cumulative browser mapped-boundary/permission
qualification and architect disposition of argument observations; integrate
with current common controller/runtime only at coordinated predecessor
gate, current source/export/offline/viewport and full hosted exact-head
regression, independent scoped UX/runtime approval before activation. No
claim of final unit/chapter readiness or privileged/fault work.

A separate focused ordinary actual current-state regression on the same
package passed 11.9 starter output count6/zero bytes and Stop, 11.2 Stop,
editing actively paused source clears stale observations, fresh marker0
and Finish clears. Reproduce by copying the retained regression.mjs to
repository root and running against the opt-in server.
