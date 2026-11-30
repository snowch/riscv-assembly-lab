# 3.5 technical evidence only — cb658a6

Exact draft Chapter III implementation commit: `cb658a6e0a6803ba3bef48565b35b1b35c824c68`.
Main base: `27489088735ec828db4b186b80becb883bf86069`.

This is a test-only technical checkpoint, not a learner-facing unit or UX approval. The owner #76 UX hold remains binding. No routes, learner-facing patterns or navigation were added.

- `program.s`: exact approved complete xv6 starter fixture.
- `program.o` and `program.elf`: actual object captured before passing identical bytes to the linker, and linked executable from the same pinned build.
- `pinned-objdump.log`: GNU linked disassembly and GNU object instruction/relocation output for that actual object and source.
- `object-readelf.log`, `linked-readelf.log`: independent native GNU readelf 2.44 output. Check the actual .rela.text offset, symbol-table identity, symbol value and explicit addend, including the LO anchor.
- `targeted-xv6.log`: Node 24.22.3; five tests, 12 real xv6 stepped runs (six worked, four fresh, two wrong defined targets), shell completion, actual undefined-symbol linker failure, malformed metadata and unsupported mapping.
- `independent-qemu.log`: 24 independent native readelf object/linked comparisons and 12 independent QEMU 10.0.13 executions (two expected wrong-target exits). QEMU executes a separate test-only Linux assertion/exit epilogue with the same teaching instruction body and actual linked symbol addresses; it does not execute the xv6 program.
- `build-assets.log`: 86 existing lessons generated unchanged, 340 verified release files, 38 pinned assets and reproducible boot checkpoint.

Reproduce from the implementation commit using `node --test tests/pseudo-link.test.js`, `node tools/check-pseudo-link-reference.js` (requires native readelf and qemu-riscv64), `npm run build` and `npm run check:assets`. The independent native checker supports `--object-only` if QEMU is unavailable. No generic compressed, relaxed, multi-object or linker-format qualification is claimed.

- `full-node.log`: full Node regression and native background protocol, run on the same implementation content.
