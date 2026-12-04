# Local 11.3 ordinary actual user write/return reference

Retained chain `61527b9ffbc43b5ca5df3e595f1b916339f2143d`
(includes the earlier 11.2/11.8/11.9 local references).
Actual tested code product `c70b1483c71c25426a8ba5e3db4734fc9de28153`;
exact local truthful catalogue and case-scope product
`92b64727b201b89655f66b507827c06c79ab953e`.
[#126 scoped historical technical acceptance 7337426730](https://github.com/snowch/riscv-assembly-lab/issues/126#issuecomment-7337426730)
retained separately, not claimed as current production kernel trace.
No remote push, route activation, merge or independent approval.

## Actual scope

The exact complete authored source `ecall-write.s` remains unchanged,
expanded/editable in the existing common editor. Ordinary Run pauses at
the actual linked inspect_result. Start debugging pauses at actual
linked call_write; Step uses the existing real user instruction stepping
path, returns to actual linked after_write, then Continue pauses at
inspect_result. The exact linked call instruction is validated as a four-byte
ECALL, with actual distinct linked call, return and result addresses.
At the call the displayed a0/a1/a2/a7 are current actual registers; at
return and result a0 and s0 are actual readings. No arbitrary memory
inspection, additional privilege capability or kernel trace implementation.
Actual decoded stdout comes from the worker stream, never from expected
source or a string assembled from the returned count. Source/build/actual
run/pause/PC and source/ELF SHA-256 bind the observations; Stop, Finish or
source edit clears current readings. Source and actual ELF download use
the existing shared controls.

The ordinary authored activity covers the valid stdout descriptor 1,
messages/lengths 3,2,0,1, and a smaller **requested length** 1 (not a
claim of a short return against a longer request). No invalid descriptor
or fault path was exercised. The retained historical scope/fixtures
outside these ordinary cases are unchanged, not activated in this UI.
The visible catalogue, conceptual flow and detailed panel explicitly
state intermediate kernel PC/privilege/CSR observations unavailable.
There is no fake S checkpoint or inference of scause/sepc/PID.
The current selected runtime does not provide the independently
qualified production browser kernel observation interface for this scope;
historical technical evidence is not substituted for current trace.

## Exact actual evidence

```sh
node tools/build-course.js --review-ascii --review-elf-stack --review-ecall-write --review-tlb
COURSE_COMMIT=92b64727b201b89655f66b507827c06c79ab953e node tools/build-site.mjs
python3 -m http.server 4694 --bind 127.0.0.1 --directory .build/site
# separate shell:
CHROMIUM_PATH=$(command -v chromium) ARTIFACTS=/tmp/write-proof node tools/check-chapter11-ecall-write-browser.mjs
node --test tests/chapter11-{ascii-output,elf-stack,ecall-write}-binding.test.js
```

Complete positive local harness exit0 on actual unchanged tested code:
both true360×800 light/dark initial, call/Step/return/inspect_result
and normal Run; actual call PC 0x10014 → actual return PC 0x10018,
actual a0 return3, actual result PC0x1001c with a0/s0=3 and decoded
"Hi\n"; fresh message/length2 actual 2/"A\n", length0 actual 0/empty,
requested length1 actual 1/"H". Actual downloaded ELF SHA-256 matches
current linked worker evidence; downloaded complete source equals edit.
Actual paused edit clears stale, fresh rerun2, Stop/Finish clears.
Zero horizontal overflow; initial Run bottom645.93, current result rows
bottom789.30, adjacent Run bottom559.93. Eleven screenshots (initial,
call, return, result, normal Run both themes and offline) retained with
exact logs/checksums. Current immutable exact-product offline fresh2 and
Finish replay; actual retained 11.2 marker and 11.9 ordinary output
regression plus truthful catalogue and scoped visible DOM checks.
Node 6/6 including retained bindings. Local opt-in catalogue 86/19;
default older-base generated pages/catalogue 82/18 byte-identical.
No current-main integration or full hosted CI yet.

Remaining: qualified selected current production kernel observation
interface and independent technical/UX disposition; coherent current-main
shared controller/runtime integration after coordinated gates, full exact
CI and independent acceptance. No claim of full 11.3 or Chapter XI READY.
