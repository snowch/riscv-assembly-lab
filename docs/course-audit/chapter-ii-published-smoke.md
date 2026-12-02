# Chapter II actual published smoke — 2 December 2026

- Architect approval: [#94 exact 879c936](https://github.com/snowch/riscv-assembly-lab/pull/94#issuecomment-7329868287).
- Guarded merge: `607573215f69269adaf38b9ed37ee0d4fe2a34f2`.
- [Exact hosted main CI and Pages deployment](https://github.com/snowch/riscv-assembly-lab/actions/runs/46773811647): success.
- Actual public release manifest: `9d2e8e9a3eba555ecb77068a82a6123d5166072dd05c073a63f905b85f6cb7f6` with exact merged commit.
- Actual public browser suite: 33 passed, 1 intentional duplicate offline skip. All fourteen canonical routes at desktop/phone; changed real inputs, genuine wrong/repair, stale/error, complete source export/import original result 21 and edited 15, actual saved-release navigation and repaired digit source imported/executed offline with result 1.
- 28 lesson HTML/source and 8 selected shared/runtime files match exact public immutable release bytes and SHA-256. [Actual evidence, replay and screenshots](https://github.com/snowch/riscv-assembly-lab/tree/6744473013e56e529d0577c0a12340ade6b5a1c3/docs/review-evidence/chapter-ii-6075732).

## Separate clean-break publisher finding

The four failed direct-root hash checks (catalogue, lesson JS, runtime JS and WASM) match the manifest's declared `legacyAssets` byte/hash values, not the current manifest records. 143 historical alias records remain; 29 collide with different current bytes. The current learner HTML and worker execution use immutable versioned files, and actual browser/offline smoke passed. The old publisher intentionally overwrites current root files to keep pre-manifest pages open. #79 retires those obsolete compatibility aliases. This maintenance removes only that path and preserves verified prior modern immutable releases for the current update/offline lifecycle, adding complete current root/immutable verification before upload. No current lesson, controller, runtime or offline UI change. Independent maintenance review and post-merge smoke are still required. Do not claim the old direct-root bytes matched the current manifest.
