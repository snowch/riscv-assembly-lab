# Chapter X / #129 bounded shared typed project preparation

Local only on existing #106 history; no learner activation, remote push,
runtime selection, independent acceptance or merge. Selected base
`dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`, existing authored #106
`495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4`, local compatible merge
`e7bc2b50b2404b911b955866a290130ef457b3da`, scoped product
`98f005d43c80169139d7e76170a090a96c869b9e`.
See [#103 SPEC_READY 7374332354](https://github.com/snowch/riscv-assembly-lab/issues/103#issuecomment-7374332354).

## Bounded contract

One existing shared project validator/builder/session/worker/controller,
not another workspace or toolchain. Existing implied xv6 RV64GC/LP64D
profile preserves exact existing options and archives. New explicit
`target: "bare-metal"`, `hartCount: 1 | 2`, `march:
"rv64ima_zicsr_zifencei"`, `mabi: "lp64"`, boolean relaxation
(both off for this qualified build profile), one visible selected .ld,
and visible assembly entry. Reject mixed C, unsupported pair, missing
or duplicate .ld, unknown target and unsupported count before tool
execution. Worker validates same profile as requested lesson target.
No implicit xv6 or LP64D substitution. Shared assembly identity includes
target/hart count and all current files/options except explicitly permitted
linker relaxation; a changed target/hart/source/script cannot reuse an
old capture. Current controller operation/fingerprint and actual worker
operation identity are retained. Source ZIP contains exact source and
options, validates selected activity target when imported, and includes
hart count. Linked evidence archive also checks actual linked options
against current options. Build-only artifacts never report a live CPU
reading. Common conditional options markup exposes explicit profile and
hart count; no broad composition or route generated.

The existing selected runtime is single-hart. Typed two-hart projects
are build-only and a Run request is rejected by ordinary validation
before the engine or tools load, not silently run on one hart. The
only typed positive executable activity allowed in this preparation is
the existing independently qualified XII 12.1 one-hart ordinary UART
reference through the same selected runtime. Its existing learner
route/legacy local adapter remains unchanged, no new UI activation.
Generic linked disassembly uses no-alias `jal zero` for its visible
park loop; the same existing WFI + actual self-loop guard now recognizes
that canonical instruction as well as the previous disassembler's j
alias. No general machine mode, hardware timing, or new ISA support
claim; no self-modifying or unsupported execution.

## Actual selected build and scoped execution

The new permanent Node and actual Chromium production-worker regression
uses the exact #103 existing atomic-add lesson.s/lab.ld as a **build-only**
typed two-hart project. Exact source SHA256
7f891bee2fcf235293045461b0b016da25f3e4b551f66d217d35bc825a4d2eb4;
visible script SHA256 6ea71e021fa911e37c03a6d4da6d33f1e61b5f3436de285d921af97491794f32.
Actual GNU as flags -march=rv64ima_zicsr_zifencei -mabi=lp64 -mno-relax,
actual GNU ld --no-relax --require-defined=_start -T lab.ld.
Actual linked ELF SHA256
f358f7148041e6a5eaadc607a1104deb6a1d41c8c10a4644bde536741857ac73,
entry and PT_LOAD vaddr/paddr 0x80000000, e_flags 0. Actual linked
segment file/memory extent 180 bytes. No CPU start or snapshot. Exact
source/options ZIP reimport changes a selected one-hart setting back to
two-hart source identity, and rebuild reproduces actual object and ELF
hashes. The worker uses real prepare/relink operation identities;
an unsupported two-hart Run is rejected before any tool/runtime phase,
and changed valid hart count refuses stale captured-object relink.
No dual-hart execution result.

Selected XII exact ordinary positive UART source and fresh message
edit run actual typed one-hart worker; actual inspect_result PC
0x8000002c and park 0x80000048, after bounded visible park
0x8000004c. Actual baseline UART "Hello, UART!\n" (13 bytes)
and edited "RV64\n" (5 bytes); actual output count observed, not
calculated from the string. Source and ELF hashes, linked placement,
worker operation and typed settings retained in the [raw evidence](../review-evidence/chapter10-typed-project/).
No independent acceptance claimed.

Exact product browser package 6/6: new typed actual worker, prior
ordinary one-hart worker, VI actual shared worker, actual 6.1
option/ZIP/current-state, 6.8 exact source and build evidence export,
and actual downloaded immutable VI project offline with edited result
14 and options retained. Release
4ce0ba35e2dc1d80d20f94db00715a1e7857dfc3b4d14f9ef4a8e6de190953ef.
No new typed two-hart learner UI or offline execution qualification.

Targeted Node tests 17/17: new typed profile, archive/artifact and
validation; existing V/VI actual project build/link/guest results,
object/relink/relocation/mixed C and source archive. Selected main
native browser inventory 844 → 846 IDs, all prior 844 retained and
two new test entries. Default course is still 99 lessons / 18 modules,
generated course unchanged; actual default immutable package 411
verified files / 58.9 MB. No new Chapter X route.

## Remaining gates

* C / #121 selected cumulative-stage6 two-hart runtime decision
  and actual independent HartPair, per-hart/peer stop/run/pause identity,
  real shared RAM/atomic/reservation semantics and qualification. A
  does not substitute JS execution or synthesize peer state.
* After explicit runtime acceptance and coordinated current-main
  restack (including VIII/IX lane), wire actual selected hart and peer
  pause policy to the shared observer, then local independent 10.1/10.3
  composition and actual viewport/action/current/offline/cancel proof.
  Complete integrated actual #103 acceptance and exact-head full CI
  before formal handoff. No new chapter/PR, no self-merge.
* Future genuine one-hart XII chapter integration can reuse the typed
  contract without depending on dual-hart support. The local XII adapter
  remains as before until its own approved integration.

Run focused Node:
`node --test tests/chapter10-typed-project.test.js tests/project-workspace.test.js tests/project-builder.test.js tests/chapter6-shared-project.test.js`.
For worker proof use actual built served site with Playwright
`tests/browser/chapter10-typed-project-worker.spec.js`.
