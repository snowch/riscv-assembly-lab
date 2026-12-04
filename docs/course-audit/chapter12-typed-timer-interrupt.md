# Chapter XII ordinary typed timer handler and counter — local technical foundation

Scope: #108 decision 7394742145, retained #111 technical parent
`08d1db1f054f35224f09867cc6a416aff7e837fe`. This is technical-only opt-in
support on the existing shared typed project and selected one-hart worker,
not learner reference activation or independent UX acceptance. The selected
runtime is unchanged (actual WASM SHA
`0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc`).

The exact authored complete source and visible linker are scoped to
ordinary positive 12.6 (t0/t1 pairs 0x1234/0x5678, 7/9, -1/0) and 12.7
(COUNT 0/1/3/5/9), with DELTA 1000/10000/100000. All combinations in
that finite Run contract were qualified. Only line-ending/trailing whitespace
normalization and those explicit parameters select the supported run.
Other edits remain editable, buildable and exportable; they are not executed
under this reference, and no source is substituted. No deliberate corrupted
restore or non-progress example is executed. The revised conceptual and
independent positive task requirements remain in #108.

The actual linked ELF binds unique handler/result/park/return instructions
and the linked 4096-byte aligned stack extent for the exact submitted
project. Existing worker current identity is extended with
`timerInterruptIdentity`: run ID, ELF SHA, submitted typed project SHA,
operation. Existing bounded worker execution records actual arrivals at the
linked handler (and the 12.6 saved-frame/return points) without inventing a
learner pause. Only at an actual linked result does
`state.timerInterruptObservation` expose result registers and the actual
current handler observations. Other pauses have no current-result fields.

12.6: record actual handler entry registers/SP, then the four actually
saved stack words only if the actual frame matches the verified linked
stack boundary. The existing ordinary return instruction is observed by
one real step from its linked PC, then actual resumed PC/registers. The
cause and interrupted PC are actual s1/s2 values written by the authored
handler: no arbitrary CSR reads or generic memory/watch reads. Actual
compare readback is restricted to the documented fixed register.

12.7: actual handler-entry arrivals and prior s0 samples, result s0/s1/s2
and SP, actual qualified UART bytes. A zero count skips timer programming:
no compare/disarm reading is claimed in that case. The normal result may
precede the last emitted UART byte. At actual park the existing bounded
1000-cycle observation checks for another actual handler arrival while
draining real serial output; no broader timing/IRQ guarantee. Any actual
extra entry stops the ordinary run rather than showing fabricated success.
The park observation is linked to the current result's identity and pause;
without that result it is unavailable. For positive counts it reports
actual compare readback and the bounded post-disarm handler observation,
not an unbounded guarantee. Zero count has only the bounded park check.

## Evidence

[Raw Node and Chromium logs/checksums](../review-evidence/chapter12-timer-interrupt-typed-local/).
Node linked all 24 authorized combinations, checked actual source/linker and
stack/result/handler binding, and checked deliberately benign unsupported
COUNT2 build-only (no CPU execution). The genuine Chromium test used the
same selected engine and current visible source archive:
- Nine ordinary trap cases (three sentinel pairs at each of three DELTAs):
  observed one actual entry, timer cause 0x8000000000000007, actual mepc and
  resumed PC equal, all four actual saved words match incoming registers,
  actual pre-return/resumed/result scratch registers and stack restored.
  Actual compare readback after ordinary disarm is max unsigned 64-bit.
  Actual linked PCs vary by source; raw evidence records each one.
- Fifteen counter cases (five counts at each of three DELTAs): actual
  handler arrivals 0/1/3/5/9, actual prior s0 samples, s0=s1=s2=COUNT,
  actual result SP matches linked stack top, exact final UART bytes
  0/2/6/10/18 from the complete current project. Positive cases have actual
  compare readback max unsigned 64-bit and no additional entry in the
  bounded 1000-cycle park observation. Zero case has no timer compare
  readback. The checkpoint can precede its final newline, which is only
  shown once actually emitted after Continue.
- Distinct actual current run/ELF/project identities, actual source-file
  hashes and source archive rebuild, actual non-result pause with no
  result fields. Node 1 test and Chromium 1 test (24 ordinary cases) pass.

Physical timer frequency, real-time guarantees, debugger time policy
outside these observations, arbitrary device/CSR access and nonpositive
paths are not qualified. No runtime asset, curriculum route/catalogue,
shared renderer or controller is changed here. No repeated 12.5 test in
this run. A owns the common current-state renderer/reference composition,
the separately gated novel 12.6 trap UX, actual cancellation/restore and
offline behavior, integrated full exact-head CI and independent acceptance.
