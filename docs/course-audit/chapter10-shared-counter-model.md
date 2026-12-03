# Local 10.1 direct conceptual model, separate from actual harts

#103 10.1 explicit direct H0/H1 read/write interaction, in existing #106 local-only retained chain after 5f642938. No runtime, common controller, actual observer, source or target change. The previously independently scoped normal 10.1 practical remains intact. Open the collapsed **Conceptual event order — not real hart trace** immediately after the existing complete workbench; it is below the actual result so the initial approved source/action/observed-result composition stays unchanged. The actual source and live pause are not read or changed by this model.

- Choose initial 0, 7 or −1; direct keyboard/touch buttons H0 read, H1 read, H0 write, H1 write. Each hart samples the model's shared word once; its write adds one to that saved value, independently of any later shared value. One read precedes one write. Compact current model counter, per-hart old/pending-or-written values, chosen order text. Back replays the event sequence without the last action. Reset restores the selected initial; changing initial clears the sequence. A completed model order table compares both serial orders against read/read/write/write, all using 64-bit modulo arithmetic with signed decimal display.
- Both serial orders yield +2 (2,9,1) and both reads before either write yield +1 (1,8,0). This is a bounded conceptual arithmetic model, not a real hart trace or physical timing; it does not claim every unprotected execution loses an update.

## Reproduction and exact scoped checks

```sh
node tools/build-course.js --review-hartpair --review-reservation --review-ordering --review-lock-repair
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium SHARED_COUNTER_EVIDENCE=/tmp/hartpair-model \
  npx playwright test --config=.playwright-hartpair-conceptual.config.js
node tools/build-course.js
node --test tests/chapter10-model.test.js tests/chapter10-shared-counter-production.test.js tests/chapter-navigation.test.js
```

8/8 Node focused tests passed: all six legal read/write orders for all three initial values, compare authored table, history replay/back/reset, unavailable events and default catalogue navigation. 8/8 actual Chromium tests passed at 360×800, 768×900, 1024×900, 1440×1000, each light/dark (24.8s). Each checks approved initial wording/complete source and genuine normal Run result (shared counter 1, both done words 1), then independently operates the conceptual model using keyboard buttons, both serial orders, deliberate model interleaving, fresh values 7/−1, Back/Reset and exact comparison table. The actual source, paused live rows and result remain identical after model actions and closing disclosure.

At true 360px both themes, actual initial Run bottom **657.92**, post-Run action **484.92**, actual rows ≤**741.19**, hart picker **792.03** CSS px; unchanged scoped result and no overflow. After one scroll to the separate open model, action bottom **341.50**, result **395.89**, hart table **544.98** CSS px, all within the viewport. All four viewport profiles assert no horizontal overflow and complete visible action/result/table. Six compact narrow captures plus raw geometry/Node log in [local evidence](../review-evidence/chapter10-shared-counter-model-local/); full matrix in /dev/shm/hartpair-conceptual-evidence.

Combined opt-in 106 lessons / 440 verified files (60.2 MB); no new route, no change in canonical default generation (99 lessons; tracked generated catalogue/index/routes byte-identical). Source tree restored default, .build/site retains combined opt-in evidence. No push, restack, activation or exact hosted CI. Independent scoped review of this interaction and existing other local Chapter X reference additions, #101 accepted-base coordinated restack and full current exact CI remain. No broader runtime claim or implementation outside approved positive/pure scope.
