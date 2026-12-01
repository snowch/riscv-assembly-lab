# Exact current-main desktop/offline checks and objective audit

Testing began at application heads #78 775b0f2, #94 ae8bf65, #71 48e53ac, on main 6524add (combined runtime #98). Existing browser checks run one worker, no timeout/assertion changes. Exact saved-release tests download a packaged release and switch browser context offline, then execute actual linked complete programs rather than a simulation of output.

- I: 7 passed including actual source transfer and import focus, saved release transfer/independent execution, unvisited folded source stepping offline, Pico scope and actual navigation/contrast.
- II: 2 passed (packaged navigation theme and unvisited folded source). One failed: the existing theme contrast regression used the obsolete hidden Debug control on the composed decimal-digit-counter. Raw failure captured in the log. Test-only correction on #94 uses approved visible Run to result and asserts actual count before keeping all contrast probes. The companion saved-release journey similarly needs actual result action and optional debugger breakpoint selection through existing Tools helpers; no assertions were removed.
- III: 5 passed for independently packaged offline R, I/S, B/J, U and object/linked 3.5 actual step checks. No new learner-facing pattern.

The retirement-readiness CSV is an evidence-only audit of all 60 legacy route proposal rows. No content, routes, tests or application files are removed by this evidence branch; no retirement has been approved. See retirement-audit.md.
