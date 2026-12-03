# Chapter X authored concurrency checkpoint

B under #103/#79. Eight approved units authored, six complete explicit bare-metal projects with visible lesson.s and lab.ld, distinct LR/SC single-hart/deterministic failure diagnostics, mode0/1/2 and independent scaffold/reference, plus pure 10.5/10.6 models. No production changes or activation. Actual pinned GNU assembler/linker -march=rv64ima_zicsr_zifencei -mabi=lp64 and --no-relax -T lab.ld build genuine ELF entry 0x80000000 and inspect_result symbols, exact hashes; independent native GNU Binutils 2.44 builds and readelf compares all six base artifacts. This is assembly/link/inspection only; no real multi-hart target execution on B. QEMU-system-riscv64 unavailable in B environment; C owns scoped actual multi-hart/A/FENCE.I/privilege/coherent shared memory/hart debugger/timeout qualification and target decision. Single QEMU-user or host conceptual interleaving is not real multi-hart evidence.

- 10.1 MODE0 COUNT1 only, explicitly reject invalid bounded combinations. Real order and shared bytes must be observed; conceptual lost update vs serial separate.
- 10.2 exact constrained retry body, explicit complete single-hart and long barrier failure diagnostic (not an eventual progress promise). Require actual SC status, old/new bytes, reservation invalidation and per-hart identity.
- 10.3 MODE1 AMOADD old value, exact modular case expectations not observations.
- 10.4 MODE2 lock0/free or held, no owner inference or fairness; actual critical-section trace and host timeout needed.
- 10.5 simplified RVWMO only (one writer/reader), no herd validation or hardware outcome claim. 10.6 simplified coherent per-location order, no cross-address order or MESI. Both no-Run models with reset/back pending UX.
- 10.7 exact single-hart FENCE.I fixture, original ELF word independently decoded, actual writable/executable target, patch bytes/local sync and returned results require qualification; no use of unqualified xv6 user text.
- 10.8 deterministic wrong complete draft, full scaffold, deliberate atomic and LR/SC references. Exact future actual result/trace, bounded completion and exports; no source-pattern grading.

Conceptual fixtures verify specified arithmetic/order only. Local 10.1/10.3 independent novel dual-hart UX before reuse; canonical 10.2 Reservation and retry remains separately gated; actual all-stop vs selected stopped hart, current/historical identity, artifact/source/trace, cancellation and actual timeouts mandatory. Explicit linker and target flags exported. A owns shared editor and catalogue; no browser Run or external target substitution pending architect. No legacy removal or merged-predecessor gate. Full integrated actual browser/viewport/keyboard/undo/export/offline and CI/review before release.

**Local scoped shared target preparation**: #103 SPEC_READY 7374332354
authorizes one common typed bare-metal project extension. See
[shared profile evidence](chapter10-typed-project-profile.md). Actual build-only
two-file identity, source/options archive/replay and selected positive
one-hart UART worker are locally checked. Two-hart runtime acceptance,
actual per-hart/peer behavior, independent reference UI and final
integration/CI remain gated. No route activation, publication or new PR.

**Local 10.1/10.3 shared reference**: accepted exact cumulative HartPair
assets and typed project profile now exercise ordinary actual two-hart
Run/Step/current-state and archive/offline in an opt-in package only.
See [bounded actual evidence](chapter10-hartpair-reference.md); independent
local reference review and all final gates remain. Default routes unchanged.

**Superseding scope, #103 SPEC_READY 7388733557:** the historical 10.7
instruction-modification fixture and artifact qualification described
above are not the canonical learner demonstration. The approved
replacement uses two prelinked static functions with FENCE.I between
them and fresh source builds; it does not modify executable memory or
test protection or cache coherence. See [current integrated scope](chapter10-final-integration.md).
