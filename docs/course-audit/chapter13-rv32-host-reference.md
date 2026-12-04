# 13.2 ordinary RV32 host-reference checkpoint (local opt-in)

Scope: existing Chapter XIII #114, #110 13.2 and #117 accepted technical checkpoint. This is a static external host transfer, not a browser RP2350 runtime or a synchronized browser project editor. The published catalogue remains unchanged. The optional decimal follow-up remains in its existing authored files/specification; it is not newly presented by this first reference. Broader common editor integration and independent chapter acceptance remain required.

## Real evidence, deliberately separated

* Existing pinned Pico SDK 2.3.1 / GCC 16.1.0 / picotool 2.3.1 normal ELF/UF2 build is recorded with immutable original provenance in the reference metadata. It was **not rerun** this session; no prebuilt binary is presented as current.
* New actual separate QEMU virt RV32 CPU-only checker with pinned GCC 16.1.0, QEMU 10.0.13: six ordinary exact numerical/ABI cases pass against current lab.S, once from working source and once after extracting the generated download archives. The four checker files stay separate from the five firmware files. Both source logs establish identical lab.S SHA-256; the checker ELF hashes are path-sensitive and are not claimed identical. See preserved actual stdout logs.
* Expected USB serial for the initial source is sum=0x00000006 + LF. **Physical NOT PERFORMED**; no board, flash, GPIO or serial observation claimed or required for this reference.

## Focused checks

`node tools/build-course.js --review-rv32-sum-host`, `node tools/build-site.mjs`: 83 lessons/19 modules; 354 verified release files, 55.5 MB. Default course regenerated as 82 lessons/18 modules; git diff --exit-code for site/index.html, site/course/catalog.json, site/lessons passed. No generated opt-in route staged.

Node manifest/numerical and canonical navigation: 3/3. Browser: 8/8 in 9.1s, light/dark at 360x800, 768x900, 1024x900, 1440x1000. Actual keyboard download of both ZIPs, compare all five firmware and four checker member bytes to expanded visible exact source, no Run/workbench, actual 360 width no horizontal overflow, initial action and recorded evidence visible at scrollY=0. 360 action top/bottom 442.92/489.66; evidence top/bottom 542.34/765.72, all x=14..346. See actual browser log and screenshots.

Exact-host command instructions use the existing acquisition script, pinned tools and fresh directories; separate checker prints current lab.S and ELF SHA-256 and returns actual status. Source export archives the five *current local* host files, not the original page download after editing. The case table uses ordinary in-range arrays and the zero-count no-read case.

No hosted CI or independent review on the local-only commit. Keep current remote PR head unchanged until coordinated accepted-predecessor integration; no catalogue activation, self-merge or expanded target claim.

## Accessible scoped reference on accepted Chapter X

The existing Chapter XIII draft is integrated with accepted X main 97441f96a098e554ec52b0300ab4a78470f437bb (prior retained reference 680e5cfc256e6b087e3baa5b651ceb7338409686). Resolve only the two generator/navigation conflicts by preserving accepted X in full and attaching the existing 13.2 opt-in group and static route. All originally tested ordinary 13.2 content, firmware and CPU-only checker sources, page component/styles and earlier raw numerical evidence are byte-identical; no new numerical or SDK build replay. No XI/XII code from an unmerged branch is brought into this draft.

Because accepted X changed shared course CSS and ZIP writer internals, revalidate impacted download/visibility/identity checks only: actual browser 8/8 in 8.7 seconds at 360/768/1024/1440 light/dark, keyboard downloads of both ZIPs byte-equal to all nine expanded source/checker members, no page overflow, initial action/recorded evidence in viewport. Geometry matches prior scoped evidence. The generated review page, exact current source/checker archives, eight captures and logs/checksums are now retained in ../review-evidence/chapter13-rv32-host-on-x/. The retained initial host evidence and actual CPU-only stdout remain in ../review-evidence/chapter13-rv32-host-local/. The exact archive hashes are source f526126a160aa2729187122971c05b1a6dac0318c5083b9c180d7134804eaf49 and checker 1f87f58ec2f3324c48956bc94b0083a89c4d8a99ac7764a51742c7aa7ab7c0c2.

Opt-in generation 119 lessons/22 modules; package 482 verified files, 62.6 MB. Default 118 lessons/21 modules: all generated lesson pages, course index and catalogue byte-identical to accepted main; no active 13.2 route. Focused Node 4/4 manifest, safe numerical arithmetic expectations and current canonical route/retirement assertions. Scope remains an optional static external-host transfer first reference, not final shared project editor/current-state integration or chapter delivery. No current SDK build or physical board/serial claim. Request scoped independent workflow/UX review only. Accepted XI/XII, decimal follow-up presentation, final full integrated CI/independent review/publication remain.
