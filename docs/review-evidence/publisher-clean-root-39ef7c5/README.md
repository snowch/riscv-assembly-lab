# Exact clean-break publisher regression

Product draft #124: exact `39ef7c5ade148178bffb5528ed03d4e3d3ba3b46`.
No product site change; current Chapter II asset ID remains the same.
Actual live predecessor manifests were fetched read-only; the local prepared
publication retained the two verified modern immutable predecessor IDs,
removed legacy root alias metadata, and passed full current root/immutable
verification. This was a local prepare, not a deployed correction. The
remote Pages artifact download was unavailable (HTTP Forbidden); no artifact
inspection claimed. Root diagnostics instead come from actual public URLs,
the public manifest and exact local source of the obsolete alias overwrite.

Commands (from exact product worktree):

```sh
node --test tests/offline-release.test.js
npm run build && npm run check:assets
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
  PUBLISHED_COURSE_URL=https://snowch.github.io/riscv-assembly-lab/ \
  node tools/retain-for-publish.mjs
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --project=desktop --workers=1 --reporter=line tests/browser/update-course.spec.js
```

The two existing current update/recovery cases ran with the repository
Playwright config except no redundant webServer (tests run their own local
release fixture server). Both passed. The unit tests cover verified previous
immutable copies, no historical mutable alias fetch, and fail-closed checks
on corrupt root or immutable bytes. The independent Python readback of
both current copies and both retained manifests is in the verified log.
Independent review, full CI, guarded merge and actual root publication
verification remain mandatory.
