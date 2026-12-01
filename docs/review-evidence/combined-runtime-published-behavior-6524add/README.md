# Published #98 behavior-specific regression smoke

This is technical evidence only for the architect's
[behavior-specific published gate](https://github.com/snowch/riscv-assembly-lab/pull/98#issuecomment-7300164024).
It supplements the prior generic deployment smoke, rather than changing the
runtime, curriculum, or learner interface. The public standalone Playground is
used as provided; each fixture is imported as a complete editable program via
the actual project import flow. No hidden source, wrapper, reporter, test-only
worker, or draft #102 FPR API is used.

- Merged main: `6524addde99b0098876df803287ec0cf4dd1af27`.
- Published immutable release:
  `b4e7706ffd97799c9f5442bf48e24f6ac177d3e1325263df12da36fecbf67cf8`.
- Selected runtime WASM:
  `cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`.
- Checkpoint:
  `c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`.

The checker verifies the immutable published release's ten runtime,
checkpoint, worker, kernel/disk and binutils asset lengths and SHA-256 values
against the deployed manifest, plus the browser app's exact release identity.
The fixture `fp-add.s` extracts the accepted `single_add_exact` operations
(case 20) from `tests/fixtures/runtime-fp-representation/program.s` into a
complete standalone visible program: 1.5 + 2.25 = 3.75, with FADD.S result moved
via explicit FMV.X.D to t1 and FSW/LW to t2. The accepted fixture's expectation
generator independently gives t1 = 0xffffffff40700000, t2 =
0x0000000040700000, and zero flags (t3) and rounding-mode CSR (t5). The second
fixture is the original `tests/fixtures/runtime-misaligned-ld/program.s` with
only offset `8` changed to `4`; ascending bytes at offset 4 correspond to
0x0c0b0a0908070605, with actual alignment remainder 4.

The checker sets a breakpoint on the visible instruction after each repaired
operation, checks the actual pause, reads actual rendered hexadecimal GPRs,
matches the linked instruction address to the observed PC and source line in
the real machine listing, Continues to actual completion, and retains the
serial shell return. The captured serial starts at the restored shell rather
than cold boot and includes no user trap. The exact imported source,
SHA-256, observed PC and hexadecimal values, actual linked listing row, and
serial are in `observations.json`; screenshots show the actual paused
Playground with source and registers. The replay script uses only the live
public release; no localhost or candidate worktree assets are served.

Run from a main checkout with Playwright installed:
```sh
node docs/review-evidence/combined-runtime-published-behavior-6524add/smoke.mjs
```

This script intentionally requires the exact deployment listed above; if main
has deployed a new release, it will reject instead of silently attributing
later execution to #98. `CHROMIUM_PATH` defaults to `/usr/bin/chromium`.
Observe status in `observations.json`; no broad FP/context/ABI support or
learner route activation is claimed. Independent scoped published acceptance
remains the architect's decision.

## Actual results (2026-12-01 UTC)

All four executions passed, online and after the actual app reported
"Up to date. Downloaded and ready to use offline." The latter runs used a
new page in the same downloaded-release browser context with network
disabled. Re-imported complete programs and linked breakpoint setup were
performed through the actual public Playground in both modes.

| Mode | Fixture | Real linked PC | Observed result |
| --- | --- | --- | --- |
| Online | FP | 0x10044 | t1 0xffffffff40700000, t2 0x0000000040700000, t3/t5 0 |
| Online | LD | 0x1001c | t2 0x0c0b0a0908070605, t3 4 |
| Offline | FP | 0x10044 | same four actual registers |
| Offline | LD | 0x1001c | same two actual registers |

All runs paused at complete editable source line 19 (linked `li a0,0` after
the operation), restored the genuine xv6 checkpoint and reached the real
shell return. The executed command, exact token and serial return are in
the raw observations. Exit status of the Playwright replay was 0.
