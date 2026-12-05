# RISC-V Assembly Lab

[Open the course](https://snowch.github.io/riscv-assembly-lab/) · [Start with Hello World](https://snowch.github.io/riscv-assembly-lab/lessons/hello-world/) · [Playground](https://snowch.github.io/riscv-assembly-lab/playground/)

A course in reading, writing and running RISC-V assembly, adapted with the author's permission from [Assembly Lab](https://snowch.github.io/assembly-lab/). One canonical progression spans fourteen chapters: 109 core lessons and nine optional host/board lessons. It covers the first complete xv6 program, data and arithmetic, control flow, memory, calls and ABI, toolchains, instruction families, operating-system concepts, scoped bare-metal work and mastery assessments.

Executable teaching units open their complete editable source, including setup, ordinary data and exit or result checkpoints; optional folding never replaces that source. Current observations come from actual qualified execution. Conceptual worksheets and recorded technical traces are clearly labelled rather than presented as live results.

## Independent playground

`/playground/` is a direct entry to the same workspace used in lessons, without lesson prompts. It shares `workbench-controller.js`, `workbench-markup.js`, the editor, debugger and execution worker with the lessons. It has no predictions, exercise gates or completion controls. Projects retain their source, type, starting registers, data bytes, memory view and highlighted register.

Create assembly fragments, freestanding C functions or complete assembly programs defining `_start`. Fragments/functions use the course's supplied entry and reporter; complete programs use their own source unchanged and do not invent a final register report. Their displayed last paused state is explicitly labelled. All register/memory/stack observations still come from the real CPU.

Named projects save separately in browser storage, with tab-only fallback and JSON export. Import validates JSON projects or previews `.s`, `.asm` and `.c` source before opening it as a new project. Per-project storage keys keep new projects from other tabs, and simultaneous edits preserve an additional recovery copy. Removal has Undo. The desktop splitter adjusts editor width, and the editor’s lower edge adjusts its height. On phones and desktops, the editor and compact observations stay visible while Tools exposes further inspection, setup and project controls. Fullscreen preserves the chosen editor size; Expand editor and Collapse editor work inside fullscreen too.

Program shows current source read-only, with supplied initialisation and capture/reporting/exit folded around the whole user fragment. Every assembly section comes from the actual source generator and reconstructs the complete source exactly. C functions remain separate from their supplied assembly caller; complete assembly programs appear unchanged. Machine instructions shows the last successful executable, with explicit scope, real addresses, source associations where available, the last paused PC and contained Jump to PC. Editing stops active execution; stale instructions and observations are labelled until a fresh build. Pinned and Changed register filters retain the observed comparison when the reading changes.

The structural execution route names the supplied setup, editable code and capture/reporting boundary. It links to actual Program source and states the debugger's interval; choosing All expands the listing, not the stepping interval. A paused PC outside the selected scope has an explicit recovery action. All retains assembly source-file/line associations and never invents C mappings. The labelled last-observation preview stays mounted as Tools views change. Example pins are explicit and persist per current project.

The complete-program guide introduces a real data object, helper call and explicit xv6 exit through a worked program and a fresh application. Both open independent projects and preserve the user's current source. The shared calculator uses compact operand conversions, retains the result when only its signed/unsigned reading changes, and labels both the retained pattern and reading-dependent mathematical results. Scratch width remains independent of the processor; its calculated RV64 W extension is distinguished from executing an instruction.

**Tools → Projects → Save a copy** opens a supported current source as an independent project in the same editor. Switching context ends the current execution. Return to lesson restores its own current draft. Typed multi-file lessons use the common source-project archive and their declared target profiles instead of silently changing targets. The course overview still provides direct access to the standalone workspace. Lesson footers no longer repeat a Playground link. Project files contain source/setup, not VM snapshots. This is an original interface built from this repository's components; no AArch64 Playground source or assets were imported.

## What runs

[Chapter XII](https://snowch.github.io/riscv-assembly-lab/#chapter-12) includes scoped, qualified bare-metal lessons with visible assembly/linker source, actual named observations and explicit limits. [Chapter XIII](https://snowch.github.io/riscv-assembly-lab/#chapter-13) provides optional host-build exercises and a [Raspberry Pi Pico 2 setup guide](https://snowch.github.io/riscv-assembly-lab/pico2/); it does not claim physical-board observations. The [optional external reading-total transfer](https://snowch.github.io/riscv-assembly-lab/using-the-workbench/#optional-baremetal-readings) retains complete archived source and linker and documents an external QEMU workflow, not a new browser target. The historical technical archive remains available separately.

The [Pico 2 lesson firmware index](https://snowch.github.io/riscv-assembly-lab/pico2/lesson-firmware.html) tracks a board activity for every canonical lesson. Where the shared source is supported, the same lesson editor runs the RV64 browser program and builds an actual RP2350 RV32 UF2. Board startup, write and exit support are supplied by the board build; the editable source and saved draft are unchanged. Chapter XIII also retains the pinned SDK host-build activities. Board execution is not emulated or physically verified by a successful build. Target-specific lessons need an explicitly scoped hardware comparison rather than an incompatible binary.

GNU `as` and `ld`, compiled to WebAssembly, produce real ELF64 executables. For xv6 lessons, the CPU boots a real kernel and executes each program in a fresh filesystem copy. The target is RV64GC / LP64D. C lessons use the pinned RV64 TinyCC compiler locally, then link and execute its actual object. Compiler output is disassembled by real GNU `objdump`; no invented C source-line mapping is shown.

- A locally bundled CodeMirror editor for assembly and C, with syntax highlighting, indentation, bracket matching, find and undo.
- One execution toolbar, a resizable code area, fullscreen workspace and tabbed register, memory, output, diagnostic and debugger views.
- **Build & Run**, **Start debugging**, **Start stepping**, **Step instruction**, **Continue** and **Stop**.
- Actual relevant register values, signed/unsigned/hex readings, bit views and byte-addressed data or stack views.
- Exact assembly-line and actual instruction-address breakpoints. Continue revisits selected loop breakpoints; C uses real addresses without invented source mappings.
- Pinned register comparisons, memory watches sampled at pauses and 64 observed stack bytes with exact symbol/address matches. Stack rows are not an inferred call stack.
- Instruction and source stepping, ordinary loop and ABI investigations, and explicitly labelled conceptual/historical contrasts. A source line can expand into several instructions.
- Separate authored activities, predictions where pedagogically appropriate, and distinct learner/reference assessment drafts with current results and rubric evidence.
- Source-line diagnostics, separate example/exercise drafts, completion marks and an explicit tab-only fallback when storage is unavailable.
- Phone/desktop layouts, light/dark/system themes, course navigation and source downloads.
- Complete assembly downloads and typed multi-file source archives including visible linker/options where applicable.

There is no compiler server, account, CDN dependency, SharedArrayBuffer or special hosting-header requirement. A release-scoped tool host prepares the assembler, linker, compiler and emulator once. Qualified executions use disposable browser workers and their declared target; xv6 runs use a fresh guest machine. Header Code runner controls preparation, memory release and the 5/15/30/60-minute idle preference (30 minutes by default). Calculator and Reference remain in the header. The first arithmetic examples focus on a few important instructions in complete source. The same editor supports longer assembly and C programs.

## Course and authoring

`content/chapter-*/` holds the canonical prose, code, objectives, fixtures and exercises; the original sixty authored lesson records remain in the separate technical corpus. `tools/build-course.js` validates it and generates the static course overview and the structured lesson pages. Module lists, routes and published counts are generated from actual data. The core complete-program lesson has learners write their own xv6 entry, message data, helper and exit. The course opens with the complete, editable xv6 Hello World program. The canonical starter is in `site/hello.s`.

The optional [Using the workbench](https://snowch.github.io/riscv-assembly-lab/using-the-workbench/) guide is generated from `content/guides/workbench.json` and displays Chapter II's complete add/subtract starter. It is linked from the home page, lesson controls and editor help, and stays outside lesson progression and completion. It includes the [conceptual Arm comparison](https://snowch.github.io/riscv-assembly-lab/using-the-workbench/#arm-comparison), the external reading-total transfer and the [own exported port debugger guidance](https://snowch.github.io/riscv-assembly-lab/using-the-workbench/#own-port-debugger).

The course reuses Assembly Lab’s predict/run/inspect/change method and local qualifications. RISC-V has no NZCV flags: carry, overflow checks, comparisons, 32-bit W extension, division edges and calling conventions are adapted to its architecture. The [optional independent record transfer](https://snowch.github.io/riscv-assembly-lab/playground/#optional-record-transfer) combines record layout, bit selection, counting and a scaling helper in complete visible source. No retired lesson route is a compatibility alias.

`docs/course-authoring.md` records the checked-fact contract. Separate drafting and independent technical/learner reviews are recorded under `docs/`. The source course’s content copyright is preserved; it is not silently relicensed as MIT.

## Develop and check

```sh
npm ci
npm run build:editor
npm run build:course
npm run serve
# http://localhost:4220
```

Run the same checks used by CI:

```sh
npm run build:editor
git diff --exit-code -- site/vendor/editor/ asset-manifest.json
npm run check:assets
npm run build:course
git diff --exit-code -- site/index.html site/lessons/ site/using-the-workbench/ site/playground/index.html site/course/catalog.json
npm test
# Install qemu-user for qemu-riscv64, or set RISCV_QEMU to its path.
npm run test:course
npx playwright install --with-deps chromium
npm run test:browser
```

`npm test` covers actual GNU/TinyCC compilation, byte and register captures, diagnostics, current source and qualified machine behavior. `test:course` retains the historical portable technical corpus with independent QEMU user-mode and actual xv6 ABI checks. Browser checks cover canonical navigation, current editor/actions, source downloads, persistence, offline installation and scoped actual results. CI runs the complete deterministic/native/corpus jobs and isolated browser shards, with a fail-closed aggregate.

Runtime source qualifications and distributed build/provenance records remain in the repository; scope is limited to the independently qualified target and activity, not general privileged-ISA compliance.

## Scope

Standard independent Playground and many canonical lessons run as xv6 user processes. Its `write = 16` and `exit = 2` are not Linux or RARS syscall numbers. The guest retains the 16 MiB debugger compatibility workaround. Default supplied assembly disables compressed encodings for simpler instruction paths; this choice is visible in full source.

Source is limited to 64 KiB; C prepared source to 7500 bytes and its object to 8192 bytes. Executables are at most 256 KiB, console output 64 KiB, builds 15 seconds and active runs 30 seconds; asset loading has a separate cancellable two-minute limit. Stepping is functional emulation, not hardware timing. A state report or passed finite test set is not a proof for every possible program. Guest filesystem changes are discarded. Console input is unavailable. The course can build firmware but cannot execute or verify it on an attached physical board.

Chapter VIII distinguishes conceptual binary representations from qualified actual F/D arithmetic, ABI and process-context activities. These selected results do not establish general extension, hardware or floating-point environment support. Later chapters distinguish typed scoped execution, conceptual models, recorded external evidence and optional host-build workflows; actual results are attributed only to their declared activity and source identity.

## Source and licences

[Distributed provenance and licences](site/NOTICE.md) records exact revisions, complete GNU/TinyCC sources, the patched CPU source, guest sources and all notices. `asset-manifest.json` pins distributed assets with SHA-256 checksums. GNU binutils is GPL-3.0-or-later; TinyCC is LGPL-2.1-or-later; CPU/xv6 and interface integration retain their stated MIT licences. Lesson prose/exercises adapted from Assembly Lab remain © 2026 Christopher Snow, all rights reserved, under [the content licence](content/LICENSE).

## Course status and offline use

App status checks small release metadata automatically. Online navigation uses published pages; an already open document keeps one coherent release. Save offline copy explicitly downloads and verifies the complete course, including tools, built-in Reference and Calculator. Wait for Downloaded and ready to use offline before disconnecting. A later Update offline copy retains completed files and the earlier working copy; Restart to update saves all controlled windows before activating the verified update. Reload latest course refreshes an online window without consenting to a full offline download. Failed saving or an active/paused run blocks restart. Drafts, predictions, projects, genuine earlier results and completion survive successful reload; reload never runs code automatically.

See [course style](docs/course-style.md), [runner lifecycle](docs/code-runner-design.md) and [offline/update design](docs/offline-update-design.md). All runtime assets are self-hosted. Optional external reference websites need internet access. Browser storage can be evicted; it is not a substitute for exported work.
