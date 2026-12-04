# Course design contract — #76

Binding owner UX correction (30 November 2026): action and actual evidence belong beside code. [#79 clean-break delivery](https://github.com/snowch/riscv-assembly-lab/issues/79) supersedes legacy compatibility and sequential dependencies. No wider UI rollout before independent reference approval; independent curriculum and runtime qualification may proceed without overlapping shared files. No incomplete or UX-failing chapter merge.

## Reference shell
One editable complete source, one real action row. The narrow DOM order is concise objective/context and relevant compact model → concise task → filename/focus/Tools header → source → action/status → nearest actual observation; optional tools and additional explanation follow. Wide layout places observed evidence beside source. No sticky overlay, hidden wrappers, duplicate focusable toolbar, or CSS reordering that breaks keyboard order. Common configuration chooses output-only, result-checkpoint or instruction-step semantics, not a different UI per lesson. The result action resolves a named linked checkpoint and genuinely pauses before exit; invalid or unreachable checkpoints report diagnostics or honest status. Live values clear on stale edit/cancel/finish. Actual stdout is separate from paused registers and mathematical models.

2.1 uses a compact two-nibble scratch strip, distinct accessible toggles and short readings; scratch never changes code or CPU. The default complete example runs to inspect_result. Full hex, unsigned and low-byte readings come from the real pause. For example and exercise the same Run to result targets the linked checkpoint, independent of manual-debug-only breakpoint selection in Tools; keep fresh cases beside the editor. 2.2 and ADD require their actual instruction-step evidence: the changed signed/hex pair or observed ADD equation first, full register details disclosed below. Hello World uses the output-only form; same editor/draft/runner behavior must be preserved. The actual #78 common output-only controller is the canonical implementation: one current common draft/undo schema, no first-run modal, genuine exact current stdout and completion, error/cancel/stale handling, current reading snapshot, export/import and fresh-release offline. Retire the obsolete Hello controller/template code; no old-profile migration or upgrade acceptance requirement.

## Evidence and gates
Measure DOM adjacency (≤16px between relevant source/action and action/result edges; Hello footer counts as part of source), header ≤56px normally, at least 10–12 legible lines where practical, target 220–360px short editor, no clipping/overflow, accessible controls and logical keyboard ordering. At 360x800, 768x1024, 1024 and 1440 in both themes, capture real viewport initial/edit/action/result/error/recovery/fold states and actual machine/console evidence. Execute an edit and actual learner-visible action at each width and theme, not a resized result from a different viewport; assert the action, task-specific real result and a portion of source are concurrently visible with no test-side post-result scroll. Record learner scroll and feedback scroll; repeated steps must not require a round trip. Test exact source, restore/undo, persistence, export/import, cancellation, offline. No green-CI waiver. Independent architect reviews hierarchy and task completion, not just screenshots resized to thumbnails. Any new interaction needs approved wireframe/action-evidence contract; no unapproved propagation.

## Coverage
[Objective/route ledger](course-audit/ux-route-ledger.csv) tracks each existing main/draft objective and its canonical replacement or architect-approved retirement. Keep required coverage until replaced, then remove superseded fragments, routes, links and cached assets from the generated course. No legacy URL/draft preservation gate. Audit all current canonical routes and phase-specific evidence; no fixed status from shared CSS alone. A owns shared shell/generator integration; B may supply chapter content/config and technical tests independently; C owns isolated runtime qualification.

Stage B current storage: one common source/undo record per lesson and activity, including deliberately empty drafts. Current reading snapshots keep real historical output labeled earlier; verify actual current reset/undo, draft persistence, recovery races and fresh release offline. Old controller/schema adapters and upgrade-only tests are retired under #79.

### Bounded composition refinement (architect #76, 30 Nov 2026)
The reference introduction is opt-in only until independent COMPOSITION_CHECKPOINT review: aligned explanation and compact model (max 360 CSS px) at widths ≥768, concise stacked context on phone, then a single first action and the actual editor. Additional scratch practice and independent exercise entry follow the first executable task. Retain keyboard-accessible scratch state, all teaching details and shared navigation semantics. Initial viewport measures at scroll=0 target the complete editor header and ≥3 nonblank readable source lines at 768×1024, 1024×900 and 1440×1000; ≥1 at 360×800 or a specifically reviewed deviation. Keep the earlier actual action/feedback geometry and state checks. Do not propagate until the architect independently accepts the composition reference.

Stage B output-only controller: common `referenceShell: "output"` prevents first-use modal, marks practical completion only on a genuine finished event with exact current-build stdout `Assembly works!\n`, and distinguishes a current success from historical completion after edit/failure/stop/nonmatching run/restart. Name and reveal the actual Build and execution messages disclosure; starter-conditional instructions link to existing Restore/Undo and the next edit appears after the starter run. Preserve actual current draft and observed result on cancellation or recovery. Other lessons and independent projects retain their genuine execution behavior. No broader rollout before independent composition approval.

### Chapter I reference reuse (#78 / #79)
The bounded composition reference was independently accepted for Chapter I/II reuse ([architect checkpoint](https://github.com/snowch/riscv-assembly-lab/pull/78#issuecomment-7295541047)); this does not approve subsequent exact integration heads. The 1.2, 1.3, 1.4 and 1.6 step lessons retain linked/source detail and use the common adjacent action plus compact real PC, last captured step and register change summary. 1.7 uses the same real linked checkpoint as the result reference; the complete draft, optional manual debugger, cases, hints and independent broken-sum draft remain. The 1.8 transfer remains a transfer activity, not a duplicate runner. Verify route-level initial viewport, actual edited execution, result, error/stop/restore and transfer before requesting integrated approval; no legacy migration gate.

Chapter I independent first-use correction (#78, CHANGES_REQUESTED at 8f7621a): define registers/PC and the pseudo-instruction expansion before their first observation task. The opening live observation prioritizes the actual current changed register, distinguishing the executed instruction from the next instruction and linked bytes. Actual previous register contents remain in an optional disclosure in the existing detailed observation, from consecutive confirmed single-step snapshots; they are neither assumed zero nor assumed operands. Preserve initialization, actual execution, stale clearing and same-source folding. No new model or runtime pattern.

Opening actual feedback distinguishes an observed destination write from a changed register: a recognized linked integer instruction that writes the same tracked value still has a current result, marked unchanged. Changed-register evidence and actual prior/current readings remain separate; unsupported, branch, store, and x0 cases retain honest generic state. No extra inspector.

### Chapter II reference reuse
The already-approved integer arithmetic, bit, branch, jump and loop activities use the same adjacent source/action/actual live summary as the opening reference. The normal worked activity starts at its specified linked instruction; the independent result-only drafts use actual Run to result, while branch/loop/step-specific drafts keep their genuine stepping task. Manual breakpoint selection remains in Tools. Expanded operand, register, path, jump, product and quotient/remainder details remain the existing real observations; the editor never reorders behind a result panel. The digit-counter task uses complete editable source and a real checkpoint, not an automatic correctness claim. Do not infer results from expected values. This coherent batch is a pending integrated review, not permission to propagate novel UX.

### Chapter III bounded field selection reuse
The approved 3.1 linked field-selection contract and its I/S, B/J and U extensions use the same reference toolbar and live observation as Chapters I/II. All worked and independent encoding drafts start at an actual linked instruction and retain genuine Step instruction. Fields are explanations of actual bytes: selecting them is read-only. Compact result is actual current destination or actual branch next PC; the existing detailed inspector retains exact prior readings, actual field bits/bytes and calculated candidates distinct from execution. New 3.5–3.9 model controls remain staged until the applicable local reference gates and integrated acceptance.

The Chapter III compact executed row includes the actual word captured for that step, distinct from the next/current PC and its linked word. This is the same linked-byte decode used in the detailed observer, not a source-derived encoding or new panel.

### Chapter III 3.5 object/linked local reference candidate
Retain the approved adjacent action and actual live result. The selected LI/LA/CALL statement displays actual mapped linked rows and optional same-build object offsets/words/relocations/symbols; identify object evidence as not running. Calculation from linked high/low words is distinct from independently linked symbol and genuine step result. Selection never executes or edits. Clear on source change, stop, finish or new build. This is not acceptance to propagate new object or trace interactions.

## Chapter III local model gate (3.6)
After independently accepted 3.5, the 3.6 candidate retains the approved adjacent shared shell and full editable source. Model-only stage navigation uses actual linked bytes and current paused operands, clearly labelled prediction. The actual worker Step trace and consecutive pause identity alone permit reporting an observed instruction change/next PC. Unsupported words and stale/finished state cannot show a live prediction. Independent local model approval is still required; no broader propagation is implied.


### Chapter III 3.8–3.9 scoped candidate checkpoint

The 3.7 local model was independently accepted in [#71](https://github.com/snowch/riscv-assembly-lab/pull/71#issuecomment-7328314141). Reuse its linked-word prediction and actual paused observation, not physical timing semantics. 3.8's model-only period selection and labelled conceptual latches never execute or alter source; real Step remains separate. Unknown operands/data remain unknown. 3.9 starts with unfilled learner predictions; explicit answer reveal decodes actual linked words, not source regex. Actual chronological rows require consecutive captured paused steps and preserve repeated PCs; any unseen interval is marked unobserved, never reconstructed. Current source remains complete; stale model/trace clears and completed historical trace is labelled. These specified local candidates do not constitute independent acceptance or permission for wider propagation.

Chapter IV canonical activation follows the independently approved #44
reference and architect #73/7339860063. Use complete visible programs,
the existing adjacent actual result/Step shell, and only captured current
bytes/registers. A text distinction after 4.4's normal-data and guarded
repair activities separates alignment, object bounds and accessibility;
it is not a predicted fault or new experiment. The actual inaccessible-page
investigation is a required later 11.7 activity, not accepted or retired by
IV. No duplicate canonical route or old-route alias; preserve the approved
objective mappings and technical fixtures in the ledger. Keep independent
current-head chapter review and published replacement verification.

For current Chapter IV named memory evidence (#86): use actual linked
file-backed writable section, ELF symbol identity and explicit object size
or conservative next-label/section-end bound, in addition to the actual
paused byte capture. A zero-size assembly label does not declare the size
of a semantic object: identify untyped or capped windows as linked byte
windows, never count an adjacent labelled guard as part of an array. If
the extent is ambiguous, withhold the named model and preserve the actual
generic debugger readings. Do not infer edited bounds from starter source
or use observation/window metadata to authorize execution memory accesses.

## Final canonical course and optional transfers

After the independently accepted Chapter XIV integration, one canonical ordered course (118 numbered lessons intended), existing standalone Playground and guide(s), no superseded learner fragments or old-module links. The [route/objective disposition](course-audit/final-clean-break-disposition.md) and [exact UX ledger](course-audit/ux-route-ledger.csv) retain all required coverage and approved reduced historical-fault scope; original 60 records remain technical corpus. Current authored complete-source execution, real result, diagnostics and export/import/offline remain the same common surface; see [actual shared reuse/limits](course-audit/shared-workbench-reuse.md).

Optional record-mask/count/scale transfer is complete visible XV6-style Playground source; optional archived bare-metal threshold/decimal transfer is external exact-source/linker only, with expected vs recorded/current evidence distinguished; Arm comparison is non-executable; XIII guide remains optional and physical untested. Own XIV 14.6 external exported ELF uses a local debugger at the actual named result; UART is progress only. These do not create new numbered modules, fake execution controls or wider target capability. Final actual viewport/accessibility, route/source/links/navigation/offline verification, exact full CI, independent integrated review and published smoke required.

## Compact global tool status (#136)

Follow Pico Embedded Systems Lab's Offline icon-overlay reference. Existing
global status-bearing controls keep their single-line name and normal hit
area, with one 15 × 15 CSS-pixel badge at the icon's lower right (right -5px,
bottom -3px, 2px surface border, 11px glyph). Use green tick #176b5b for
ready, blue activity #175cd3 for preparing/busy (static with reduced motion),
grey minus #52616b for not initialised, red exclamation #b42318 for genuine
runner/unavailable failures; white glyphs carry meaning independent of
colour. Retain update availability as an explicit arrow, not a ready tick.
The badge is decorative; the existing button exposes full accessible status
and opens keyboard-/touch-accessible details. Announce availability changes
without repeatedly announcing every execution phase.

Runner availability comes from prepared tools and ownership, not program
results: normal exit, ordinary assembler/program diagnostics and stopping a
prepared run return to ready; freeing the host or stopping preparation makes
it not initialised. A paused program still reserves the runner and stays busy
globally; its pause and step state remain explicit beside the editor. Offline
state comes from the verified saved release, not connectivity. Do not add
other global controls, second-line status text, fixed-width header columns,
or remove local diagnostics. Verify actual status transitions and stable,
unclipped responsive layout at 320/360/390, tablet and desktop widths, 200%
zoom and both themes; preserve the existing independent exact-head review gate.
