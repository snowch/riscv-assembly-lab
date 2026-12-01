# Unit 3.7 datapath checkpoint

Product head: `880dd554ca605039bc0bbcbc255295654edce672` on draft PR #71. The complete program is at `site/lessons/single-cycle-datapath/lesson.s`. Capture browser runs on the built local canonical route `/lessons/single-cycle-datapath/`. The public release is a separate current-main deployment.

## Verification

- Chromium with real pinned browser assembly/link and xv6 execution. Eight viewport/theme pairs exercise ADD, LD, taken BEQ, fall-through BEQ, unsupported decode and the model-to-Step round trip. Test assertions compare the execution worker, full source, linked ELF digest, PC, all integer registers, breakpoints and pause identity before and after navigating the model. Only the deliberate Step advances the pause. Browser logs report gap and overflow in CSS pixels.
- Further browser cases change the LD offset in both directions, run an independent BNE repair, compare exact downloaded source, verify stale/error behavior and check isolated drafts. The packaged-RV64 offline case verifies a real BSS load with no invented initial file-backed reading. The cancellation/restore case uses real preparation, Undo restore and the browser's reduced-motion preference.
- Pinned runtime unit cases and independent native GNU/QEMU cases cover genuine linked instruction evidence, actual branch outcomes, edited offsets and wrong-path behavior. Native comparison converts the terminating xv6 ABI literal to Linux exit 93 in its harness.
- The compact 3.6 regression suite verifies actual linked readings and the four existing direct return-to-Step viewport/theme cases. No learner-facing 3.8 route or general new datapath UI is in this checkpoint.

## Reproduction

Build with `npm run build`. Run `node --test tests/datapath.test.js` and `node tools/check-datapath-reference.js` with native GNU RISC-V binutils and `qemu-riscv64` available. Set `DATAPATH_VIEWPORT_MATRIX=1` for the explicit matrix in `tests/browser/datapath-reference.spec.js`. Use the normal browser runner. Local capture selected system Chromium and dismissed the one-time runtime introduction for the normal origin. The separate offline origin exercised the real first-use introduction.

## Visual inspection

The browser screenshots show the wide SVG at 768, 1024 and 1440 CSS pixels and the stacked functional groups at 360. The desktop light and dark wide crops were inspected for readable labels, distinct active and inactive wires and separate feedback lanes. The contrast log records ratios for actual colors present in those captures. The complete source SHA-256 is `4ce483efdab0698970d060521ff4df5be299a752a5c1a14aa83cf6b88b62489f`.

The matrix log includes the initial failed reduced-motion assertion. The browser runner ignored its top-level fixture option. The sole change from `62c2cba9c7907b408f264565d0a31980eea190b0` is the test harness explicitly applying the browser media preference. All product code and built source are identical. The corrected test covered actual preparation cancellation, stale observation clearing, reduced-motion detection and animation-free model controls, Restore starter, Undo restore and a fresh actual Step.
