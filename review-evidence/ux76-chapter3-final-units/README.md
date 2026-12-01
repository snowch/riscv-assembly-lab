# Chapter III 3.8–3.9 bounded local UX checkpoint

Product commit: e6cb53ce0ec35b964821d552a49df86bf821235b (draft #71); previous Chapter III head 845358b. Local reference 3.7 independently accepted in #71 comment 7328314141, permits the specified 3.8–3.9 work. Branch uses the Chapter II stack already present at 8db59fa; the newer #94 integration is intentionally not included. This evidence does not grant final integrated chapter acceptance.

Raw browser captures and results are in viewports/ and logs/. Both units execute actual edited programs in Chromium with the production WASM worker (not screenshots of a simulated result). Matrices individually execute 360×800, 768×1024, 1024×900, 1440×1000 in both themes. Every case measures source/action gap 0 CSS px, action/feedback gap 0 CSS px, horizontal overflow 0. Their tests save full viewports and scoped detail captures separately; model-only captures may intentionally scroll to the model.

- 3.8: final nine cases pass (eight width/theme cases and edited-memory, BNE, exact source recovery). Actual ADD, LD, both BEQ paths, actual Step, model navigation, conceptual 4/5/3 periods; zero actual pause/source/register advancement on model-only controls. Unknown when edited programs could write memory, no actual hardware timing.
- 3.9: nine cases pass (eight width/theme cases and skipped Continue intervals/real fresh results/errors/drafts). Each matrix case records 13 genuine faulty and 13 repaired single steps including repeated PCs and -12/12 outcomes, blank initial predictions and explicit reveal of the actual linked instruction. No synthesized trace on Continue.
- Four additional genuine browser cases pass: both routes in a saved offline release, actual cancellation/recovery/folding/undo for each, complete edited source download and Playground import actual result 20.
- 25 Node tests and native QEMU cross-check of 24 datapath fixtures (10 expected wrong) and 16 loop fixtures (6 expected wrong) pass. Generation verifies 91 canonical lessons, 19 modules, 370 generated files.
- Browser command used the normal tests with one local Chromium desktop config, static site, and preexisting runner-intro acknowledged. Explicit viewport matrix tests set actual width/theme.
- Remaining: newer #94 coordinated integration, complete integrated chapter journey and exact full hosted CI plus independent exact-head UX/technical review. No publish or merge performed.

3.9 matrix preceded the final 3.8-only explanatory branch note; product paths for 3.9 are unchanged between that matrix and the product commit. Final 3.8 matrix included the note. Documentation updated afterward.
Additional current-head regressions: 3.6 actual runtime/source/ELF identity during model controls and 3.7 actual ADD, LD, both BEQ paths and model-to-Step standard pass.
Additional current-head saved release canonical navigation journey: 1/1 passes; actual offline Chapters I/II actions and complete navigation through all nine III routes to Addition. Full integrated chapter acceptance still pending newer #94.
