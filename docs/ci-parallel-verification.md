# Parallel verification and publication (#128)

## Baseline — actual completed hosted runs

Main was `8e2877d5c5b91df478caf90541fe6faf018663e1` at the decision.
[Main run 46905979662](https://github.com/snowch/riscv-assembly-lab/actions/runs/46905979662)
succeeded on 2 December 2026. Durations come from GitHub's job/step timestamps
(`GET /repos/snowch/riscv-assembly-lab/actions/runs/46905979662/jobs`).

| Serial check step(s) | Seconds | New job |
|---|---:|---|
| Checkout, Node 24, npm ci | 12 | Each independent verification runner |
| Bundled editor, asset/checkpoint check, generated pages check | 2 | Deterministic build |
| Node suite and native background protocol | 534 | Node |
| QEMU/system/binutils install, external xv6 transfer, independent reference recordings, counter, JAL/JALR, multiply, divide, digit counter, ADD, I/S, B/J, U-format, pseudo/link, fetch/next-PC, datapath, independent loop checks | 158 | Independent QEMU/reference |
| Complete lesson and challenge corpus | 158 | Corpus (own QEMU install) |
| Install Chromium with OS dependencies | 13 | Each browser shard |
| Build and full desktop/phone Playwright suite (two workers; including offline) | 3,367 | Build once + four native shards |
| Preview artifact | 14 | Four named shard evidence artifacts |
| Published-release retention/current-file verification and Pages artifact | 8 | Exact tested main packaging |
| Pages deployment | 107 | Main-only deployment |

Check job elapsed **4,271 s (71m 11s)**; browser/build alone **3,367 s
(56m 07s)**; deployment job elapsed 110 s. Workflow creation 14:43:44Z,
check started 14:43:47Z (3 s initial queue), completed 15:54:58Z; deploy
15:55:04Z–15:56:54Z, final update 15:56:55Z. Approximate occupied runner
time 4,381 s (73m 01s) before any per-job billing rounding; workflow
wall-clock 4,391 s (73m 11s). Main ran one verification runner
sequentially and then one deployment runner.

[Chapter V run 46909386907](https://github.com/snowch/riscv-assembly-lab/actions/runs/46909386907)
on historical `b5bca33`, not the current main, took 6,521 s (108m 41s)
in its check job; initial queue 4 s; workflow duration 6,525 s. Its browser
step alone took 4,960 s (82m 40s) and the actual log recorded 782 discovered
tests using two workers, 667 passed, 114 existing skips and one failure.
Node took 1,050 s and corpus 237 s. That failure was a real review blocker;
no waiver, rescheduling, or skip is introduced here. This separate larger
candidate is not an apples-to-apples performance baseline.

Native Playwright discovery of the exact accepted main (both projects,
one repeat each) returned 726 test identities: 363 desktop + 363 phone.
A local independent comparison of native `--list` with each native shard
showed the exact set, each identity once:

| Shard | All | Desktop | Phone |
|---|---:|---:|---:|
| 1/4 | 188 | 188 | 0 |
| 2/4 | 178 | 175 | 3 |
| 3/4 | 185 | 0 | 185 |
| 4/4 | 175 | 0 | 175 |

Native test-group scheduling preserves file/suite grouping, not equal
runtime; desktop/phone distribution naturally varies by native shard.
Identity means project, repository-relative file, full title path and
repeat index, not only counts. Runner concurrency entitlement/billing
quota is not known from the completed serial runs. Four shard runners
are requested concurrently (`max-parallel: 4`); Node, QEMU and corpus
also run independently. Actual queue times, overlap, slowest shard,
wall-clock and summed runner job minutes must be measured on the first
full successful parallel hosted run before claiming a speedup. Duplicate
dependency setup, four Chromium installations, package downloads, traces
and reports can increase aggregate runner minutes/storage; no 4× or
billing-saving guarantee.

## Exact package and browser evidence

Every job checks out the workflow's exact `github.sha` (the tested PR
merge commit for pull-request events, the exact branch commit on main).
The PR run remains associated with the reviewed PR head; record both in
review evidence, and rerun after a head/base change. Same Node 24,
ubuntu-24.04 and lockfile; there is no shared mutable build filesystem.

The deterministic job checks editor bytes, all assets and generated
tracked pages, then builds the real `.build/site` immutable release.
`tools/ci-package.js` verifies the release's commit, current and immutable
manifest equality, every release asset at both paths, and SHA256/length
of every file in the package tree. A run-scoped artifact named with
exact SHA transports the package plus full file inventory. Each consumer
verifies the inventory against the deterministic job's digest and
recomputes every file hash. Browser tests still use the checked-out
source-site root, with their own packaged/offline servers serving that
exact verified `.build/site`. All browser runners have two workers, their
own server ports/temporary state, output and screenshots; native shard
selection changes no test assertion or skip. Neither package caches nor
verification outcomes cross runs.

Each `Browser shard N/4` job lists its native shard, then executes it with
Playwright's native `--shard=N/4`. The read-only reporter saves actual
discovery identities and test outcomes (expected/skipped/unexpected/
flaky). Shard evidence includes console log, blob report, previews,
test results and retained failure traces, even on test failure. Download
`browser-previews-N-<sha>` artifacts separately to avoid path collisions.
A shard completion marker is written only after successful test execution
and evidence upload; verification artifacts are uploaded last even on
failure. The tiny `browser-verification-N-<sha>` artifacts and full unsharded
inventory feed the aggregate job; the gate publishes per-shard outcome
counts, including existing skips. No rerun or retry is added.

The stable required job remains **check**. It runs with `always()` and
rejects any non-successful/missing dependency (deterministic, Node,
QEMU, corpus, the four-shard browser matrix). It independently validates
all four executed and listed inventories against unsharded discovery,
requires each test exactly once and an exact success marker for every
shard, rejects absent artifacts, unexpected
outcomes, flaky results and interrupted/canceled/failed shards. Report
collection is not a substitute for tests. The focused CI unit tests
exercise failure, cancellation, missing/skipped dependency, duplicate/
omitted test, failed shard, wrong SHA/tampered package, and publication
guards without attempting to deploy a failed release.

A PR/feature workflow_dispatch never packages for or deploys to Pages.
A successful `check` is necessary before main packaging; package
download must match the exact verified build, retention must preserve
current asset integrity, and the remote main ref is rechecked before
retention/upload. Deploy requires successful check **and** package and
rechecks current main immediately before the Pages deployment action.
Main-only permissions remain scoped; concurrency cancels superseded
heads. After infrastructure merge the independent architect verifies
the first exact-main deployment and published smoke. When a subsequent
chapter restacks, retain its new independent QEMU/native checks in the
appropriate verification job; do not replace the workflow wholesale with
an older serial copy.

## Hosted measurement and review

The first full hosted parallel run at the exact PR head is still required;
capture verification job/shard start/end timestamps, native inventory
union, actual test outcomes, gate success, total runner minutes (sum of
job durations), critical path/queue delay, and wall-clock vs the accepted
main baseline. Keep this PR draft and do not claim READY_FOR_REVIEW
until that evidence is green. Exact hosted timing is recorded in the
review handoff rather than by making a new commit that would invalidate
the tested head. No implementation self-merge.
