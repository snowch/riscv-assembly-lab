# Chapter 9.1 local mixed-width reference (review prerequisite)

Scope: #99 / #101 and the bounded #105 technical checkpoint. The shared production
workbench, worker, GNU linked listing and actual paused state are used without a
second execution path. The reference is absent from normal catalogue generation
and publication. The local marker is retired by normal generation.

Local review sequence:

```sh
node tools/build-course.js --review-mixed-width
node tools/build-site.mjs
npx playwright test --config=.playwright-mixed-width-reference.config.js
node tools/build-course.js
```

Inspect the current linked mnemonic, bytes and width, source line, PC and sequential
boundary; actual previous/current PC evidence requires consecutive worker pauses
and a matching trace. Register readings come from the current paused state.
The address checker inspects only the linked listing and does not request a
breakpoint or set/execute a CPU address. Teaching examples remain complete source
and ordinary arithmetic; the assembly immediate repair is a normal encoding
diagnostic, not a runtime fault demonstration.

The final chapter still requires independent local reference acceptance,
cumulative runtime qualification for selected C and the actual intended Zbb/V
activities, full integrated exact-head CI, independent review and publication.
This reference does not independently activate or qualify the full extensions.

## Canonical integration supersedes the opt-in status above

Following #101 comment 7377255494, the ordinary generator now includes
9.1 and all five external-only IX lessons in canonical navigation. No local
marker or alternate catalogue is needed. The reference review configuration
continues to select the now-canonical browser suite for the four-size
matrix, and that suite is included in the full native CI inventory.
Use `npm run build` for the full candidate package; no opt-in switches.
