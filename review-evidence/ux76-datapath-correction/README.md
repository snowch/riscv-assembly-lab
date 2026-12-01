# Local 3.7 datapath reference correction

The product commit is `845358b828c66c1e1a07a3f25adb52791ad768df`, the six-file correction to the previously green and reviewed `5f84ae8f45fd193f9b5b230e1dfa990530076be6` on draft PR #71. It addresses the architect's comment 7307228958. Main `fffc1c617f7de00968538db6e8e81111dfeb3fe3` is an ancestor. The existing integrated Chapter II correction in this branch is `8db59fa21e8bb97f2a49c48c8efe00ab2fd66c85`; the new #94 head `879c936fd0e23abb2a577fbddca3543ede35a998` is outside this scoped checkpoint and still requires coordinated integration.

## Diagram and learner copy

The SVG uses repeated named signal ports to keep connections clear. Its next-PC section explicitly joins current PC and signed offset at the target adder. The comparator has a named two-value rs1/rs2 input and a separate condition-control wire into the mux. Both branch operands and the target computation stay active for taken and fall-through branches. Only the selected PC candidate and its route within the mux are highlighted. The mobile stacked groups use the same named inputs and explicitly state the selected candidate. The complete source remains unchanged.

The requested learner-observation paragraph and linked-initial-word wording are now in the authored and generated lesson. Real encoded words remain displayed in the read/decode stage. After a branch Step, opening the existing detailed register readings shows the real prior branch observation and distinct current pause. The current model is unavailable on the following unsupported instruction.

## Genuine verification

- The Chromium matrix at 360/768/1024/1440 CSS pixels and both themes verifies active ADD/LD wires from actual linked instructions, both branch inputs, candidate selection and separate control. At wide sizes the test also checks all rendered SVG text bounding boxes for overlap.
- The browser verifies exact current worker identity, ELF SHA, source, actual PC and all 32 integer register readings, breakpoints, run revision, and pause ID before and after model navigation for ADD and both branch paths. The actual branch target is `0x10030`; the fall-through PC is `0x10028` from branch PC `0x10024` with offset 12. Only actual Step moves the machine. Actual post-Step branch history and final register values are explicitly opened and captured.
- The remaining applicable browser cases exercise actual source edits and BNE repair, unsupported instructions, build errors, cancellation, stale and undo handling, reduced motion, export and saved-release offline execution with BSS.
- Native GNU/QEMU and pinned runtime tests verify the unchanged complete sources independently. Native fixtures use the disclosed Linux exit ABI conversion. The local release build verifies the complete packaged files.

The direct labeled diagram crops, actual live viewport screenshots and historical register captures are under `viewports/`. Raw local logs are under `logs/`. These are scoped implementation checks for the requested changes. Independent local 3.7 approval and integrated Chapter III review are pending.

## Reproduce

Build the packaged release with `npm run build`, then use `DATAPATH_VIEWPORT_MATRIX=1 npx playwright test tests/browser/datapath-reference.spec.js --project=desktop --workers=1`. The scoped local replay uses the repository configuration with a separate port and system Chromium. Run `node --test tests/chapter3-authored-content.test.js tests/chapter-navigation.test.js tests/datapath.test.js` and `node tools/check-datapath-reference.js` with native GNU/QEMU tools available.

All eleven browser cases passed, all six datapath-runtime tests passed, the eleven authored/catalogue tests passed and all twenty-four independent QEMU fixture comparisons passed. All eight viewport/theme geometry observations measured 0px editor/action gap, 0px adjacent feedback gap and zero horizontal page overflow. The contrast log records color ratios from actual dark/light diagram crops. The complete program source SHA-256 is `4ce483efdab0698970d060521ff4df5be299a752a5c1a14aa83cf6b88b62489f`.
