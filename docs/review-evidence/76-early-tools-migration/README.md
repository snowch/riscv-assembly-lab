# #76 remaining early-route test-only integration

Current acceptance base 45484dc09a5756c35274136181a7acd2e7d28fe2. Four test commits to integrate:
- 1759125108bd88319a6bdf79943b942c4bc11f08
- 533f740d52de1c4de19cfa4f5bec99b9999c3bfd
- 25208d2da8f70ab0f5345bc0b06ac83a78ad58d0
- 53cccd4d08e2ae427e2aa3fc6eb4d6e37d705877

Test-only scope: calculator shortcuts, calculator, instruction-reference,
fullscreen-editor-size, workbench-guide, workspace-fallback, workspace-layout.
No product modifications on these commits. A's separately coordinated
product commits 7bf6bcb2741131dd810ec700ab4562d94eea574e,
49359e019a6aaeb00b4e72c534dcbe08e186a0a0,
3e69ae9f9da88b3d7793c8291cffdb1141410a38 were cherry-picked only in
the isolated test worktree for actual regression execution. Final tested
isolated head 53cccd4d08e2ae427e2aa3fc6eb4d6e37d705877.

Test identities retained for both desktop and phone, including historical
addition names; no retired-route navigation. Canonical add-subtract has
explicit source inputs and no legacy prediction form; paused dialog tests
preserve actual operands, selected breakpoint, exact PC, draft and viewport,
and actual t2 before Finish. add-inside-processor preserves actual pre-init
register value instead of assuming hidden initialization, then observes
7, 5, 12 from explicit source steps. read-bits exercises real full-source draft
switch/restore/current-case guidance. Canonical compact 22px source rows
remain aligned; 44px touch-row check retained on existing Playground.
Canonical full program is the editable source; expanded workspace help
returns focus there instead of opening hidden duplicate. Standalone fragment
Playground still checks actual complete-program panel and focus. Guide
retains exact canonical source and saved draft, completion and preview,
popup with unchanged paused execution, and both theme/viewport checks.

Initial 28 actual checks: 24 passed, four failures identified canonical
reference filter and hidden duplicate helper focus. Initial layout: 2/4
passed; canonical auto-close requires actual Tools setup after pause.
Integrated all-seven run: 32/38 passed; six failures concerned metadata
deleting optional guide link, compact row height, and actual arbitrary
pre-init register value. Corrected six actual retries 6/6 passed (25.4s).
Collective targeted coverage 38/38 across both layouts on corrected
scope; no whole-suite/independent review or publication claim.
Raw logs retained unchanged, including failures. Actual independent test
server ports 4391/4393, system Chromium, TMPDIR=/dev/shm.
