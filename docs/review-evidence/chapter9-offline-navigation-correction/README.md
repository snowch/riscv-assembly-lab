# Chapter IX cumulative offline navigation regression correction

Base: existing #101 head `99d0f155d8bb65126e282f550cdb566246682dc3`,
[full exact CI 47102396569](https://github.com/snowch/riscv-assembly-lab/actions/runs/47102396569).
The first browser shard reached the end of Chapter VIII and expected the old
first legacy route, instead of the now-correct canonical IX successor.
Other jobs were green. This is a test-only correction: preserve the complete
previous journey and next legacy assertion, traversing all six IX units
between them using the same installed, disconnected release.

The actual current saved release journey passed **1/1 (2.1m)**, through
Chapters I–IX and onward to addition-wraps. Checks include canonical IX
catalogue order and service-worker-controlled pages, current complete
compressed source and Debug affordance, all five complete external Linux
sources with download and no browser Run/Debug/Step/worker. Existing dedicated
IX offline current-source/actual execution/export/import tests remain
unchanged. No test skipped, removed or weakened; default native Playwright
inventory remains 874 tests in 86 files.

Package release identity d888966939a8fec2857eac689bd255c9db9cf3d5eeff8a1e0decf3db2afbba71
(441 payload paths/digests, prior exact product proof retained). No product,
runtime, release or generated site edits. Reproduction in the existing
default test harness from a built package:

```sh
TMPDIR=/dev/shm CI=true CHROMIUM_PATH=/usr/bin/chromium \
  node_modules/.bin/playwright test chapter-navigation.spec.js --project=desktop \
  --grep 'saved release keeps the canonical chapter' --workers=1
```

[Actual journey log](journey.log); raw SHA256 `407973a8c634c99533ce3b41119c094ebb8a414bed7677ae3774392b9cfc9730`, ANSI colour
and trailing whitespace normalization only. Local staging only until the
coordinated Chapter VIII maintenance merge and current-main restack. Full
exact-head CI and independent approval remain required.
