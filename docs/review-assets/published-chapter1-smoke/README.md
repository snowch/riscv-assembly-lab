# Published Chapter I smoke evidence — #55

Evidence-only record, not a course change or independent acceptance decision. This branch is not intended for merge. The original archive from the implementer's [published smoke handoff](https://github.com/snowch/riscv-assembly-lab/issues/55#issuecomment-7267797871) was copied unchanged on 2026-11-30; no successful test was rerun to generate this transfer.

- Actual tested URL: https://snowch.github.io/riscv-assembly-lab/
- Actual smoke window: 2026-11-30 03:19:58–03:24:46 UTC.
- Deployed main: 2a0418f54b8ddcdd1e9117372f79ce0e03be7f9a ([main check/deploy](https://github.com/snowch/riscv-assembly-lab/actions/runs/46342771426)).
- Actual release ID: 2bc2a9ab3a20883e2a540e1ac53bc12b6e4ed249a4ff4db5acc20835a4f770f3 (271 files, 51,850,683 bytes).
- [Original evidence archive](riscv-published-chapter1-smoke-2a0418f.zip), [SHA256](SHA256SUMS): 63b71c249a6cedb71ca180716b7dc39e17f618ae8b6d744de2051faf16e44a6d.
- ZIP contains 25 actual PNG screenshots (22 fresh desktop/phone journey results and 3 offline results), two temporary adapted Playwright specs, both actual test logs, configuration, live release manifest and verified immutable 68-lesson catalogue. No mock output or new run.
- Two online fully executed eight-unit journeys and one real saved-release/offline run passed. Actual emitted machine state/source/download/import observations, no artificial learner results. The exact release meta was checked at every lesson route. Offline edited Hello World finished with the expected output and all chapter routes were reachable. 15 sampled immutable files and stable HTML routes matched manifest hashes; unversioned fallback catalogue was a retained earlier asset, not the current release catalogue.
- The architect retains independent review and #55 closure authority. Hardware operation and actual novice learning outcomes are not established by this evidence.

To reproduce, use the checked-in test helpers/reference source from the deployed main and the included temporary test adaptations targeting the public URL. The archive is the original evidence, not a standalone install of the course or Playwright.
