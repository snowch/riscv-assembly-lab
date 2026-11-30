# Phase A published smoke runner

Product merge `c0d12db6cd4d50792afec82a07ee68488d0087e6`, independently approved #77. This evidence workspace contains only smoke tooling and verification records; the product code is the exact merged tree.

Run from an exact product checkout with Node dependencies installed. Set `SMOKE_REPO` to that checkout if the runner is stored elsewhere.

1. Build the exact product (`npm run build`) and retain `.build/site/release.json` as the expected manifest. The local exact build produced release `6985ae911e11613a361a04e8b75b790bb2cb7de731cb0ea03151e2dc8e8c9f1b` and 331 files.
2. Set `REFERENCE_BASE=https://snowch.github.io/riscv-assembly-lab/`, `REFERENCE_EVIDENCE` to the desired absolute evidence directory and `REFERENCE_EXPECTED_MANIFEST` to the exact local manifest. Run `python3 verify-release.py` from this runner directory. This verifies main commit, matching release ID and file list, public route meta identity, and every versioned payload length and digest.
3. Set `REFERENCE_RELEASE` to the exact verified release ID. Run `node prepare.mjs` with `SMOKE_REPO` pointing to the product checkout. It adapts only the approved browser suites' root-relative navigation paths to work under the deployed prefix, adds an actual release identity assertion on each route navigation, and blocks service workers in the opening suite so the deliberately delayed network-race tests can observe real WASM requests. The reference matrix and dedicated offline test retain actual service workers.
4. From the product checkout run `CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config .artifacts/published-reference/playwright.config.mjs --workers=3`, with the same `REFERENCE_BASE` and `REFERENCE_RELEASE`. Retain the full test output and unscaled viewport images from `.artifacts/`. Run the manifest verifier again afterward to confirm no deployment change during execution.

The matrix tests use the actual edited primary actions at 360×800, 768×1024, 1024×900 and 1440×1000 in light/dark, check geometry and simultaneous feedback/source/action visibility, and exercise wrong/repaired/stale/error/recovery. The dedicated offline test saves the exact release using the real UI, disconnects the context, and actually edits and runs all four reference routes. The opening-suite deliberate network request delay is a test mechanism; no fake execution output, injected teaching source or production change is introduced.

Local qualification uses the exact merged release served under the same application path on loopback. It is separate from actual public-release acceptance.

Local qualification passed: 24/24 browser tests using the full runner, all 331 local versioned payloads and four public-form local route hashes. The first local run had two deliberate network-race timeouts because the built release service worker intercepted the test request. The adapted opening-suite configuration allows those two tests to hold the actual WASM request; targeted retry passed both, and the entire final local runner passed. The product files and shipped tests are unchanged. The logs and extracted measurements in this preparation checkpoint are local loopback observations only.

## Published Phase A verification — 30 November 2026

The GitHub main [check and deploy run](https://github.com/snowch/riscv-assembly-lab/actions/runs/46499337728) succeeded for the exact product commit above (114 Node tests; 373 browser passes, 25 intentional skips). The live release matched the exact manifest and all 331 versioned payloads, root and four reference routes before browser execution.

The public browser suite covered all 24 distinct cases successfully: 23 passed in the first run; the combined phone case initially read the Hello World source before asynchronous loading had completed, then passed on an isolated retry after the evidence runner explicitly waited for the starter source. This was a test readiness correction, not a product fix. Both logs and original failure diagnostics are retained. The public suite verifies real edited results on all four references, including actual offline execution, wrong answers, repaired source, stale/error recovery and delayed-request races.

The extracted public measurements contain 102 geometry records, 70 direct action/result states and 38 action scroll records. Maximum absolute action gap: 0 CSS px; maximum measured result gap: 10 CSS px; horizontal overflow: 0; all 70 direct states show the action and actual outcome, with at least 278 CSS px of editor visible. The 191 screenshots are unscaled browser captures.

The owner's subsequent question about aesthetic quality prompted a separate, initial-scroll-position review, recorded in [Visual review](public/VISUAL_REVIEW.md). Functional smoke evidence is not a claim of whole-page visual acceptance. The architect should disposition the visual finding before wider application.

Post-browser verification confirmed the same exact release again, including all 331 payloads and route identities. The first post-browser HTTP attempt received a transient 503; the full retry succeeded. Both HTTP logs are retained.
