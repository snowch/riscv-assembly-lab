# Chapter XI local-only 11.8 bounded conceptual translation cache

#104 11.8 scoped conceptual reference on existing #107 retained local chain after 09127e50. Reuses independently accepted pure module ([technical checkpoint 7330922062](https://github.com/snowch/riscv-assembly-lab/pull/107#issuecomment-7330922062)); SHA-256 `660c6df670928f50a1fae3a3685d71e3775cf0813eda42dbfccba1a00a5a24cd` identical at remote accepted 2ed79ced, retained source, generated opt-in route and verified release copy. No duplicate implementation. No actual privileged instruction, fault, arbitrary mapping, hardware timing/counter or permission demonstration. The model accepts only fixed authored ordinary mapped examples from the lesson configuration.

- Learner chooses one of seven fixed illustrative sequences: worked example; ASID-only; VPN-only same-page and other-page; both selectors; global model selection; LRU replacement. Next action explicitly names the fixed model operation, with Back and Reset reconstructing the same accepted timeline. Current hit/miss, model VA/PA, ASID, page table PPN, and counters are separate from the two-entry cache table ordered older to newer. Mapping-only edits and invalidation clear the prior access observation. Optional accessible table exposes all three current illustrative mappings. No CPU workbench or fake Run.
- The authored worked example and distinct ordinary pages/ASIDs demonstrate deterministic model translation, selected matching and LRU. The progressive explanation retains approved scope and limitations: model counters are not hardware measurements, architectural invalidation may be broader, and SFENCE.VMA is not a general data-cache flush.

## Opt-in reproduction

```sh
node tools/build-course.js --review-ascii --review-elf-stack --review-tlb
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium TLB_EVIDENCE=/tmp/tlb \
  npx playwright test --config=.playwright-tlb-reference.config.js
node tools/build-course.js
node --test --test-name-pattern=11.8 tests/chapter11-model.test.js tests/chapter11-tlb-reference.test.js
node --test tests/chapter-navigation.test.js
```

Standalone opt-in 83 lessons (only 11.8), prior 84 with 11.2/11.9 unchanged; combined 85 lessons (11.2/11.8/11.9), 356 verified files (55.6 MB). Default restored 82 lessons/18 modules, no XI route, existing generated pages/index/catalogue exactly unchanged. Source tree restored default; .build/site retains opt-in test preview.

5/5 scoped model/adapter Node tests, 1/1 default navigation PASS. 8/8 actual Chromium generated-route tests passed (15.4s), 360×800, 768×900, 1024×900, 1440×1000 both themes. Keyboard Next/Back/Reset and example selection, exact model observations/counters, all selector scenarios and LRU hit/eviction/history, accessible current mapping and explanations checked. At true 360 both themes: initial action/result/table bottom 571.94/626.66/742.16; worked and LRU 571.94/676.28/791.78 CSS px, zero overflow/scroll between repeated steps. Six narrow actual screenshots, geometry and Node results in [local evidence](../review-evidence/chapter11-tlb-local/); full screenshot matrix in /dev/shm/ch11-tlb-evidence.

No push, canonical activation, full hosted CI or final chapter acceptance. Independent scoped UX disposition, current accepted-base integration, full exact-head CI and remaining XI gates, including separately qualified actual SFENCE.VMA/runtime scope, remain pending. No actual out-of-scope operations performed.
