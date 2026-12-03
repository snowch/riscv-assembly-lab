# Chapter VI 6.1 / 6.2 bounded artifact UX correction

Addresses independent CHANGES_REQUESTED [7358413980](https://github.com/snowch/riscv-assembly-lab/pull/93#issuecomment-7358413980) on ebf7026d92003a21465b49e1faf101dcb026c1e4, base 77915ffc8386e1ce5e24f1df84a3935e378e5079. Implementation-only local reference, no propagation or default activation.

- A compact lesson-specific cue now directs Assemble objects only, the actual undefined/defined pair, link, and (6.2) edited missing-name assembly and link. Removed generic Run cue/duplicated intro; the normal genuine Run to result remains. Build-only controls share the existing single adjacent toolbar; they are not a second controller or toolbar.
- Compact actual per-object ET_REL/name, named symbol state and actual binding, call relocation section-relative offset, allocated section name/type/size; actual linked ET_EXEC, entry and named allocated sections with linked addresses. NOBITS states no initialized file bytes, not observed loaded zeros. No invented symbol rows; actual edited missing call displays double_missing undefined in start.o and unchanged double_value defined in double.o. Full hashes, commands, raw unfiltered records remain in collapsed Details, tested by opening them. Existing full linked instructions, linker script and data label observations remain. Immediate real CPU result is shown once; detail with exact current SP is collapsed by default and accessible. Explicit artifact detail ID is unique instead of colliding with the generic project tool result selector.
- Initial 360×800: 6.1 Assemble ends y684.59, Link/Run end y728.59; 6.2 Assemble y708.39, Link/Run y752.39; scrollY zero and editor height 190 (complete editable scrollable source). All eight 6.2 viewport/theme profiles have initial actions fully visible, no horizontal overflow and exact source/action gap 0; normal Run result fully within viewport (360 result bottom y791.73). See raw log for each profile. Captures after normal Assemble and Link show task-relevant artifact rows; after edited assembly, genuine link error, repair and normal run show actual changed state.
- Original exact hash, same-capture relink, editable script, options/ZIP import/export, actual ELF download SHA, real result 42/10, stale clearing, source-file diagnostic repair and actual scratch before/after byte watch retained. Chapter V real multi-file lifecycle regression passed; default generator is 89 lessons/18 modules, generated files unchanged. Existing independently qualified native fixtures unchanged; not repeated for this visual correction.

Reproduce from this branch:
1. COURSE_CHAPTER6_PREVIEW=1 node tools/build-course.js
2. Copy local-playwright-config.js to repository root as .playwright-vi-artifact.config.js.
3. CHROMIUM_PATH=/usr/bin/chromium node node_modules/playwright/cli.js test --config=.playwright-vi-artifact.config.js --project=desktop --workers=1 --reporter=line
4. node tools/build-course.js restores default routes.

This is a narrow reference correction awaiting architect disposition, not chapter readiness. VI-specific packaged offline replay, remaining 6.3–6.8 integrations, integrated exact-head full CI and final independent review remain.

Final actual local reference: 4/4 pass (1.3m), eight viewport/theme profiles. Actual V lifecycle: 1/1 pass (39.5s); final reference ID change only affects explicit VI. Earlier detail test exposed existing duplicate ID; explicit correction followed by final full pass.
