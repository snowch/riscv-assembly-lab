# Chapter II observation refinements

Course head d2b7911e47f58b8363bbcd39322b99aaef981e3c on main
611448dfc68d740e924f370cbe8e200a67f76bd2. This is the intermediate
review response for units 2.10 and 2.12 in draft PR #69.

The captures show the multiplication panel at 360, 768, 1024 and 1440
CSS pixels in both themes, including immediately before and after MULHU
and at inspect_result. The mobile shortcut moves keyboard focus to the
product panel. The final register readings appear after that panel.
Continue leaves unstepped halves empty while showing the final live
registers. Editing source and Stop clear the product captures.

The JAL screenshots show the revised past-tense note before and after
the actual captured link. The exercise and instruction bytes are unchanged.
The QEMU and xv6 logs cover genuine instructions and observed register
values for both units.

[Architect review](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7274804650)
· [Exact-head CI](https://github.com/snowch/riscv-assembly-lab/actions/runs/46396931283)

Verify the archive with `sha256sum -c SHA256SUMS`.
