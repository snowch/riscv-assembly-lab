# Actual Hello reference candidate (#75 / #76)

Draft PR #78, final implementation `937edd9f82396890faec56d0c8a6f28aecf8e569` (runtime and page changes at `4d0f138d90fa8e87d0ea4b51a9367d39b6eb4197`, followed by test-only readiness and real worker-recovery updates). Both builds have the same release content ID `2c6650f9ca405206c2a28b7f30fc7b9c47baab058244b7803c5893a0a1b7b22d`.

The actual candidate route uses the common editor, full-program assembler/linker/CPU session and single adjacent action/output. The old production template and controller remain in the repository; main is unchanged. The old real release is `27489088735ec828db4b186b80becb883bf86069`. Upgrade checks use genuine saved user state, not seeded output.

The earlier browser matrix exercised the same runtime bytes. The final exact release tests verify the actual route with complete source, no intro modal, edited exact stdout, completion, diagnostics, and source/action/output in the same viewport. Screenshots are native viewport captures, not mockups. The independent architect must still assess the visual hierarchy and parity; not an approval or merge request.

Final exact release: 14 targeted browser passes (8 viewport/theme interactions and 6 desktop/phone readiness, loop and worker-recovery cases; 8 duplicate matrix executions intentionally skipped). All eight matrix cases had zero source-to-action and action-panel-to-result gaps, zero page overflow, 14 (phone) / 18 (other widths) nonblank source lines initially, and real `Assembly works!\n` stdout plus visible action/source/output. Phone feedback scrolled 186 px; larger viewports required zero feedback scroll. The real old-to-new two-tab release upgrade passed: unrelated addition completion/draft preserved, Hello Undo restored old edited source, exact export and offline actual `Recovered old draft\n`.

Implementation-side visual inspection at 768×1024 and 360×800 found improved task focus and coherence but does not substitute for independent visual acceptance; the header still competes with content (and the 2.1 composition remains subject to architect review).
