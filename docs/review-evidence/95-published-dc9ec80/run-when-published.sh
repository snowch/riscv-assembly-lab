#!/usr/bin/env bash
# Read-only smoke against actual public exact release; refuses to run before deployment.
set -euo pipefail
cd "$(dirname "$0")"
repo=snowch/riscv-assembly-lab
run=47045071853
main=dc9ec80ba99a2899e52d07faa987cc7ee5fc3651
base=https://snowch.github.io/riscv-assembly-lab/
gh run view "$run" -R "$repo" --json jobs,status,conclusion,headSha > hosted-main-run.json
python - "$main" <<'PY'
import json,sys
r=json.load(open("hosted-main-run.json"))
assert r["status"]=="completed" and r["conclusion"]=="success" and r["headSha"]==sys.argv[1], "BLOCKED: exact hosted deploy not yet successful"
assert len(r["jobs"])==11 and all(x["conclusion"]=="success" for x in r["jobs"]), "BLOCKED: incomplete/failed main jobs"
PY
check=$(gh run view "$run" -R "$repo" --json jobs --jq '.jobs[]|select(.name=="check")|.databaseId')
pkg=$(gh run view "$run" -R "$repo" --json jobs --jq '.jobs[]|select(.name=="Package exact tested main release")|.databaseId')
gh run view "$run" -R "$repo" --job "$check" --log > hosted-check-full.log
gh run view "$run" -R "$repo" --job "$pkg" --log > hosted-package-full.log
grep '"listed":844' hosted-check-full.log | tail -1 > hosted-aggregate.log
grep "Exact checked-out SHA $main" hosted-package-full.log | head -1 > hosted-package-identity.log
release=$(sed -n 's/.* release \([a-f0-9]\{64\}\) package files .*/\1/p' hosted-package-identity.log)
test -n "$release"
python verify-current-publication.py "$base" "$release" >published-integrity.jsonl 2>published-integrity.stderr
CHAPTER_SMOKE_BASE="$base" CHAPTER_SMOKE_RELEASE="$release" CHAPTER_SMOKE_PROXY="${HTTPS_PROXY:-}" CHROMIUM_PATH=/usr/bin/chromium TMPDIR=/dev/shm node node_modules/playwright/cli.js test --config=.playwright-published.config.js --workers=1 --reporter=line >published-browser.log 2>&1
tail -2 published-browser.log
