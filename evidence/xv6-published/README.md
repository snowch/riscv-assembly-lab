# Published xv6 checkpoint smoke — #67

Actual live site: https://snowch.github.io/riscv-assembly-lab/

- Deployed commit: 611448dfc68d740e924f370cbe8e200a67f76bd2
- Release: 81826f025d27507b671b21a0670e07ab76f0e6dd1004a0cda05f8d2e20732268
- Checkpoint: images/boot-checkpoint.bin, 419708 bytes; SHA-256 41def4bb3ddeebc6c435510bcd4435837fd7ba393324c538e7ef8f6d05bc3048 (verified downloaded bytes)
- Deploy workflow: https://github.com/snowch/riscv-assembly-lab/actions/runs/46372053372

Chromium accessed the actual published site through the configured environment proxy, not a local mirror. Final smoke script passed: edited online source printed its actual message; debugger stepped actual t0=3, t1=4, t2=7; deliberate checkpoint-download failure booted cold and executed; clean downloaded release executed edited source offline on a previously unvisited lesson. Serial output distinguishes checkpoint restoration from cold boot.

Archive includes actual screenshots at 360, 768 and 1440 pixels in both themes for online execution and debugging, offline/cold evidence, script, manifest, logs and observations. Initial direct Node fetch needed the environment proxy; first debugger attempt timed out because the runner introduction consent dialog appeared asynchronously. The diagnosis and corrected script are included. No product code change was required. No cycle accuracy or hardware timing claim.

Evidence-only branch; not a course change or independent approval.
