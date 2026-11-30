# Chapter III unit 3.8 model and runtime qualification

Exact product commit `5c2db693c311c981d5e605defcd321175e89184d` on the existing draft #71. This qualification was started on main base `27489088735ec828db4b186b80becb883bf86069`; the architect merged Phase A #77 to main during the run. The final Chapter III integration will incorporate the approved chapter retrofits.

The [3.8 specification](https://github.com/snowch/riscv-assembly-lab/issues/70#issuecomment-7280308621) requires the same complete 3.7 program, captured here as `starter.s`.

- `node --test tests/multicycle-model.test.js tests/datapath.test.js` exercises the pure 4/5/3 period schedules, delayed architectural commit, unknown declarations, supported/unsupported decode, identical branch cycle counts and all four clock-period comparisons. Actual linked instructions and genuine guest steps compare model final predictions with observed register and PC changes; the test checks the actual machine remains paused with the identical register file while computing model periods. The 3.8 cases include two worked paths and all four fresh repairs and corresponding wrong-condition runs. The combined suite executes 26 actual xv6 runs, including the 16 earlier 3.7 cases.
- `node tools/check-datapath-reference.js` with QEMU on PATH or `RISCV_QEMU` set executes 24 distinct complete teaching bodies with a disclosed Linux assertion/exit epilogue. Ten wrong-path exits are expected. Local versions: Node 24.22.3 and QEMU 10.0.13.
- The model uses initial declaration data only when supplied for the calculated address; missing or mismatched declaration remains unknown. No physical time, pipeline, bus or measured hardware latches are asserted.
- `full-node.log` records the full Node and native background protocol regression. Build and assets evidence records the unchanged 86 generated lesson pages and 341 verified files.

Verify `SHA256SUMS` within this directory. Learner-facing timeline, route, actual evaluation from the browser and integrated UX acceptance remain pending.
