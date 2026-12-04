# Chapter XI local-only positive arithmetic 11.6

#104 approved conceptual model scope, existing #107 retained local chain after d30975e1. Fixed ordinary examples only. Uses the authored virtual page, root and next PPNs and descriptive leaf labels; the source specification remains untouched. This model performs integer arithmetic on the three fixed mapped examples only, no actual guest address, access, page table edit, hardware state or permission check. No arbitrary VA/mapping/access input or privileged instruction. No fault or invalid-address activity is exposed or tested in this bounded reference.

- Fixed worked and same-page start/end selections. Next reveals fields, then each level 2/1/0 row, with calculated entry address, PPN, table/leaf type and final model physical address. Back replays the prior reveal, Reset restores the selected example. Decimal byte offset and hex readings are explicit. Static leaf labels and the 4 KiB-only limitation are in the progressive explanation; the model is not a memory-access or permission test.
- Optional independent prediction asks for the three indices, offset and physical address before revealing. Predictions are comparisons against the fixed model arithmetic only; they never influence an address, mapping, or result.

## Reproduction

```sh
node tools/build-course.js --review-ascii --review-elf-stack --review-ecall-write --review-tlb --review-sv39-positive
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium SV39_EVIDENCE=/tmp/sv39-positive \
  npx playwright test --config=.playwright-sv39-positive.config.js
node tools/build-course.js
node --test tests/chapter11-sv39-positive-reference.test.js tests/chapter-navigation.test.js
```

3/3 scoped Node/navigation PASS. Actual generated-route Chromium **8/8 PASS** at 360×800, 768×900, 1024×900 and 1440×1000, light/dark (11.0s). Actual DOM checks all three fixed cases, three table levels, field/result and Back/Reset, keyboard reveal/actions and separate independent prediction. No CPU workbench. At 360 both themes, action/result/table bottoms 500.55/586.66/726.38 CSS px throughout each worked step and fresh completed examples; no overflow or repeated scroll. Six narrow captures and exact scoped geometry/Node log in [local evidence](../review-evidence/chapter11-sv39-positive-local/); full local matrix in /dev/shm/sv39-positive-evidence.

Separate `--review-sv39-positive` opt-in 83 lessons, only 11.6 in XI; prior flags unchanged 86 (11.2/11.3/11.8/11.9); combined 87 canonical order, 366 verified files (55.9 MB). Default 82/18 restored and existing generated routes/index/catalogue byte-identical; .build/site retains opt-in package.

No push, remote change, activation, exact hosted CI or final chapter acceptance. Independent scoped 11.6 positive UX disposition, current accepted-base restack and remaining separately scoped XI requirements, full exact CI/review pending. Not an unqualified actual Sv39 or page protection claim.
