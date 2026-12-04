# Bounded single-hart result label correction

Reviewer [CHANGES_REQUESTED 7387009391](https://github.com/snowch/riscv-assembly-lab/pull/106#issuecomment-7387009391)
on exact green draft `b8a9d611e142e62271fca827d8e8f81e9107d1a3`.
Exact local tested correction `84a6f15cf32b7a8201b77c568d2ecfa11da5e191`.
Retain the remote green head until the architect-approved coherent
final integration; no separate push, new PR or increased runtime scope.

The adjacent single-hart results now label actual t4 and t5 literally,
and actual RAM separately. The detailed text explicitly interprets
SC status and loaded value **in the starter**, and states edited
source may use those registers differently. At earlier pauses the
register readings are raw. The task cue refers to the counter address,
not ownership of a word. No source/worker/runtime/build identity or
memory-observation redesign.

Exact positive local targeted UI test:
```sh
node tools/build-course.js --review-hartpair --review-reservation --review-reservation-diagnostic --review-lock-repair --review-ordering
COURSE_COMMIT=84a6f15cf32b7a8201b77c568d2ecfa11da5e191 node tools/build-site.mjs
python3 -m http.server 4698 --bind 127.0.0.1 --directory .build/site
# Separate shell:
LABEL_ONLY=1 BASE_URL=http://127.0.0.1:4698 CHROMIUM_PATH=$(command -v chromium) ARTIFACTS=/tmp/literal-labels node tools/check-hartpair-single-reference-browser.mjs
```

Actual four finite ordinary numerical executions passed: starter,
both true360 themes, raw t4=0/t5=1/RAM1; fresh initial7, t4=0/t5=8/RAM8;
and ordinary edited numeric assignment at the named checkpoint, no SC
executed, raw t4=0/t5=7/RAM7. Adjacent summary literal t4/t5, no
"SC status" claim, detailed text explicitly limited to starter; current
raw linked bytes preserved. The amended harness keeps all earlier
positive archive/offline/ordinary lock checks; the label-only path
avoids repeating independently accepted unchanged matrices. Zero
horizontal overflow, initial Run bottom <=732.33, normal result
Run bottom <=559.33 and all current observation rows <=788.71 at
true360. [Six current captures/log/checksums](../review-evidence/chapter10-single-literal-labels/).
Default generated 110/20 routes/catalogue unchanged; no Chapter X
activation.

Remote exact full CI 47156880421 and scoped review retained. Required
held 10.7 target disposition remains the chapter blocker. If the
architect explicitly wants a separately labeled conceptual illustration
of instruction fetch visibility without modifying or executing changed
instruction bytes, that is a possible safe alternative for discussion,
not an accepted substitute for the current required runtime activity.
No instruction modification, arbitrary/fault experiments or broad
activation; final integrated exact CI/independent approval remain.
