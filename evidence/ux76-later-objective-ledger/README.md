# Later-unit objective ledger extension — evidence only

A #76/#79. No curriculum changes or retirement approval. This extends the earlier [60-route audit](https://github.com/snowch/riscv-assembly-lab/tree/4a8828fccdcad2e8d0fa125427e5cf9a0f4f03e3/evidence/ux76-offline-retirement-audit-48e53ac) and [B read-only review of the nine distinct I/II holds](https://github.com/snowch/riscv-assembly-lab/issues/39#issuecomment-7300079753). None of that prior disposition or coverage is overwritten. The original nine columns, route order and all 60 entries are retained in objective-ledger.csv; only the 31 rows previously held for later units or local reference are newly examined.

Read authored source/configuration, complete exercise, existing technical tests and chapter integration evidence against each original legacy objective and task (including original domain, width, range, predicate and exact case semantics). These are **recommendations, not acceptance**:

- 15 candidate mappings at objective level, pending actual canonical route and local reference/integrated UX acceptance. Old exact cases can be kept as technical fixtures or explicitly accepted as equivalent. Do not assume examples are identical.
- 14 distinct coverage holds. Most concern C-language contracts (not equivalent to assembly-only arithmetic/control), an exact post-test loop, large-count early termination, narrow unsigned accumulation, active callee-saved register preservation, variable logical bounds rather than fixed page fault, and integer-only FP field extraction.
- 2 spec-only XIV mappings: actual additional read and actual nested-call return fault specified in #109 14.3, not yet authored at audit cutoff. Need exact integrated source/real action evidence. Do not claim runtime support based solely on a specification.
- The other 29 rows carry prior recommendation/status unchanged, including the nine earlier objective holds. No route is approved for deletion. Existing old case counts are not a test-pass count.
- Existing technical fixture checks are linked by chapter-relative names; this is a read-only objective audit, not an independent rerun of all B/C checks. Actual artifact, execution and architecture/UX gates remain separate.

Exact audited source snapshots (source references in CSV are relative to the relevant content/chapter-N directory, and tests relative to tests or tests/browser; B/C snapshots may be draft/unactivated):

- I: [#78 775b0f2ac22d3c78b4cd37aa7ace3088f5c88f22](https://github.com/snowch/riscv-assembly-lab/tree/775b0f2ac22d3c78b4cd37aa7ace3088f5c88f22)
- II: [#94 1851b7034af1c5424c6c97f1b738451b779735bc](https://github.com/snowch/riscv-assembly-lab/tree/1851b7034af1c5424c6c97f1b738451b779735bc)
- III: [#71 972e830047dff1a9a4b5f61fa8cd97b52aba73f4](https://github.com/snowch/riscv-assembly-lab/tree/972e830047dff1a9a4b5f61fa8cd97b52aba73f4)
- IV: [#86 cb9c256315bac856ed70324631ec53cc279a8cd5](https://github.com/snowch/riscv-assembly-lab/tree/cb9c256315bac856ed70324631ec53cc279a8cd5)
- V: [#89 207c0200aea7539e00cbf846c6880aff0172014b](https://github.com/snowch/riscv-assembly-lab/tree/207c0200aea7539e00cbf846c6880aff0172014b)
- VI: [#93 f417ab775bd7ee7ee760c9fb25b9e1076b948476](https://github.com/snowch/riscv-assembly-lab/tree/f417ab775bd7ee7ee760c9fb25b9e1076b948476)
- VII: [#95 8c3541afc616cf27267f4fc9586c9c42069ffaf6](https://github.com/snowch/riscv-assembly-lab/tree/8c3541afc616cf27267f4fc9586c9c42069ffaf6)
- VIII: [#100 ec5a355018afc08d59cf1e6ef42d42f19bb1a20e](https://github.com/snowch/riscv-assembly-lab/tree/ec5a355018afc08d59cf1e6ef42d42f19bb1a20e)
- XI: [#107 89788aa665c6e534c0108ac285fb48afdb08e005](https://github.com/snowch/riscv-assembly-lab/tree/89788aa665c6e534c0108ac285fb48afdb08e005)
- XII: [#111 edf9de4552cf1c4bc8140e57faa2cb036b6dbd8f](https://github.com/snowch/riscv-assembly-lab/tree/edf9de4552cf1c4bc8140e57faa2cb036b6dbd8f)
- XIV: #109 SPEC_READY 14.3, no authored draft at cutoff.
- C platform check #113 exact 4b6b71c4af585eb64fa18dea12f6afe67a506059, with newly architect-approved 12.6 correction and scoped timer investigation, not a broad target acceptance.
- Main: 6524addde99b0098876df803287ec0cf4dd1af27.

Separately, exact unchanged #71 972e830047dff1a9a4b5f61fa8cd97b52aba73f4 desktop final requalification of all 13 actual BNE/BEQ fresh paths passed 1/1 group at 1440×1000, including full source equality, linked PC, ELF hashes and all 32 register checks. Log desktop-exact-fresh.log; prior exact phone 5/5 and desktop 4/4 and prior 40-viewport screenshots in #71. This is not local reference approval. 

Next integration lane: architect disposition of remaining distinct objectives (including prior nine and trip-specific existing hold), then implement approved replacement/retire decisions in coherent batches only after canonical replacements pass their exact local gates. Retain current-course controls, actual programs and genuine observations; never upgrade-compatibility-only work, no duplicate old/new catalogue in final product. Recheck generated links, catalogue, service-worker precache and fresh install/offline after approved retirement. No product/catalogue/build/controller edits were made in this evidence-only branch.
