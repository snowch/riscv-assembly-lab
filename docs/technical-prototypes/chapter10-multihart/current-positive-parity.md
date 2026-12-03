# Bounded current-source/toolchain bridge (not selected multi-hart runtime)

C qualification on exact accepted #121 prototype
`031176dfaf9e0d58ad5d9f1e52e7077811d203ab`, current main
`dc9ec80ba99a2899e52d07faa987cc7ee5fc3651` (including selected #116),
and exact authored Chapter X `495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4`.
Only ordinary positive numerical AMO addition and valid single-hart LR/SC
are executed. No learner activation or new runtime, controller, workspace,
toolchain or target contract is introduced.

## New evidence, not repetition of the prior prebuilt-ELF run

`check-current-positive-parity.mjs` uses the current main production
`buildLesson` / `buildProgram` explicit bare-metal path (the existing
Chapter XII single-assembly-source plus visible linker script capability),
with the exact main GNU assembler/linker/objdump WASM wrappers and bytes.
For each exact authored complete source and linker input it captures the
actual build option arguments, source/script/ELF SHA-256 and linked symbols;
the complete submitted source equals the builder's returned program.
The two authored AMO cases have source identities matching the previous
accepted native-built observations. Their current-built ELFs have different
SHA-256 values; **not byte-identical ELF parity**. They have the same
actual linked result PC, and the current-built ELFs independently produce
the same actual result/returned-old-values using the exact earlier accepted
prototype WASM in Chromium:

| Complete source case | Current-build actual result | Actual returned old values | Linked result |
| --- | --- | --- | --- |
| AMO baseline COUNT 1, initial 0 | 2 | 0, 1 | 0x80000088 |
| ordinary COUNT 3, initial 7 edit | 13 | 7, 8, 9, 10, 11, 12 | 0x80000088 |
| authored single-hart LR/SC | 1 with SC status 0 | selected current stage6 single-hart only | 0x80000024 |

Both AMO runs execute actual per-hart instructions via the existing
prototype API, and each normal selected Step preserves peer architectural
snapshot; this is deterministic serialized functional execution,
not simultaneous hardware timing. The single-hart control executes only
on the actual selected main WASM. Both runtime byte pairs are verified
against their distinct accepted SHA-256 pins before use. The accepted
prototype binary remains unchanged and is not substituted for selected main.

See [machine-generated positive observations](current-positive-parity.json)
for actual command arguments, identities, result PCs, old-value sets and
browser version. Reproduce from a checkout of this branch with installed
Playwright Chromium, exact main and authored checkouts, and an already
built accepted prototype web directory matching the two recorded hash pins:

```sh
node docs/technical-prototypes/chapter10-multihart/check-current-positive-parity.mjs \
  /path/to/current-main /path/to/authored-chapter-x /path/to/accepted-prototype-web
```

The checker does not build or patch either runtime; no existing prior
prototype qualification or lifecycle evidence is rerun or replaced.

## Concrete dependencies for actual production integration

1. **Selected runtime decision remains required.** Main's selected
   stage6 glue/WASM exposes the single-hart API and no Chapter X hart-pair
   export; the accepted prototype exposes that interface but came from
   the older combined FP/LD source, not the selected cumulative stage6
   source. Replacing selected assets with that binary would discard
   cumulative scope. Preserve current main bytes, and independently
   select and qualify a cumulative multi-hart integration before claiming
   selected-runtime two-hart execution. Do not infer wide ISA, device,
   memory-ordering or physical-concurrency capability from this bridge.
2. **Shared project contract dependency.** The existing common typed
   `validateProject` rejects the genuine Chapter X explicit RV64IMA
   + Zicsr/Zifencei / LP64 target options (it currently accepts only
   RV64GC/LP64D); the current worker also rejects `data.project` for
   a bare-metal lesson. Today's explicit bare-metal helper successfully
   builds the exact two visible Chapter X files, but it is not the
   common typed multi-file project path. An architect-approved shared
   target/build option extension is needed to use the existing project
   editor, current-source linker, export/import, current-state and
   cancellation/offline contract without a parallel controller or silent
   ABI substitution. No such shared code changes are made here.
3. A/B can continue approved conceptual/authored scope, but the Chapter X
   actual reference, canonical offline packaging and integrated UI/runtime
   acceptance remain blocked on the preceding decisions and corresponding
   qualification. Prior #121 prototype proof remains useful and separate;
   no closure, release, merge or claim of selected two-hart parity.
