# Exact post-maintenance publication smoke staging — f58a0ce

Architecture-approved #124 exact head 39ef7c5ade148178bffb5528ed03d4e3d3ba3b46
merged as `f58a0cec68e8a27573f7d2e60c82dd5a83f24602`. The product trees are
identical; the current immutable asset ID intentionally remains
`9d2e8e9a3eba555ecb77068a82a6123d5166072dd05c073a63f905b85f6cb7f6`.
This evidence branch is not a product change or publication of the new merge.

Current exact merge local build, assets/checkpoint and replacement Node tests
passed. A read-only local publication preparation fetched actual prior
public manifests; the independent verifier checked every file of both
current copies (338 root +338 immutable), and both retained modern immutable
releases (338+339), no mismatch, no current legacyAssets. Local raw log and
exact prepared manifest are included.

**Actual published gate blocked:** public manifest still identifies previous
`607573215f69269adaf38b9ed37ee0d4fe2a34f2` with 143 explicit legacy alias
records. The main check/deploy
[46789447885](https://github.com/snowch/riscv-assembly-lab/actions/runs/46789447885)
is running. No current published root correction or smoke claim. The
verifier refuses to inspect/accept an older release even with same asset
ID. Prior actual 33-case Chapter II browser evidence remains valid for
that prior deployment only. Current update/offline/recovery actual local
fixture 2/2 passed on independently approved identical product tree;
see [maintenance evidence](https://github.com/snowch/riscv-assembly-lab/tree/18f8e69399c317a74d8659081ddbd7e7d50b35b1/docs/review-evidence/publisher-clean-root-39ef7c5).

## Next exact published replay

First run from this evidence directory:

```sh
python3 verify-publication.py https://snowch.github.io/riscv-assembly-lab/ > published-integrity.ndjson
```

This read-only check requires the exact merged SHA, no current legacyAssets,
identical current root/versioned manifests, all 676 current paths and both
retained modern immutable release sets. It emits actual per-file lengths
and SHA-256 and fails on any mismatch.

Copy the two spec files to tests/browser and the Playwright config to the
root of a clean worktree of f58a0cec. Run:

```sh
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-published-ch2.config.js --workers=1 --reporter=line
```

The 33 applicable live checks include actual fourteen-route changed-input
and result evidence, genuine repair, current stale/error/recovery, exact
complete-source export/import and actual saved-release offline exercise.
Only set proxy/CA variables when required by the environment. Current
update lifecycle can also be rechecked with the existing actual two-window
update/recovery browser fixture at exact main; because the asset identity
did not change, do not present a synthetic version jump as a live update.
Record actual public logs/screenshots and update #76 only after successful
exact readback and actions. No merge by implementation.

## Actual published result — 2026-12-02 UTC

The earlier blocker above was resolved by the successful main check/deploy
46789447885. Actual public **f58a0cec68e8a27573f7d2e60c82dd5a83f24602**
was observed before and after the tests, same asset identity as specified,
no legacyAssets. Full byte-length/SHA-256 verifier passed all 1,353 paths
(338 root, 338 current immutable, 338 + 339 retained immutable); no failure.
Root and current immutable manifests identical.

The actual live desktop/phone replay passed 33 tests, one deliberate
duplicate offline skip, zero failures (6.3 min). Every Chapter II route
was exercised, including real edited values, wrong/repair and stale/error
recovery, exact downloaded/imported source and real saved-release offline
navigation/execution. The offline run actually downloaded the release,
disconnected, opened all canonical Chapter I/II routes and representative
catalogue/other route, and ran the exact repaired digit program (t2=1).
No synthetic update or product change is claimed. The 24 logged measured
geometry rows all have 0 source/actions gap, 0 feedback gap and no
overflow. Raw verifier and browser logs, observed manifest, CI job
records, parsed geometry and 61 real screenshots are stored here.
