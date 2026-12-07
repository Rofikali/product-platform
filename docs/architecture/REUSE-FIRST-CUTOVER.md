# MIG-05 — Reuse-first migration and private cutover roadmap

Read-only review on 2026-12-07. Destination remains public by owner decision; do not change visibility, publish source snapshots, or modify originals. Existing original repositories remain canonical. Seven shared packages exist, with image-worker integration (PR #20, 2/2 exact-head checks, run 47823285490, main efaf43a0d0af59e0e6ce76301eadeff299fb2af0). No apps imported.

## Reuse decisions

The 18-path reuse ledger binds observed implementation/test references to exact Git blob metadata, not copied source or approval. IMGENGINE already has physical-unit photo-sheet planning (150/300 DPI, 4096 edge, 10 million pixels, 64 copies), editor settings and worker ownership; existing image-to-PDF supports A4/Letter, eight images, 16 MiB encoded inputs, 16 million total pixels, 24 MiB output, and pdf-lib rendering and worker tests. Preserve these rather than implementing a second planner or PDF engine. Language Platform has local DOCX construction with Unicode/XML/CRC and bounded input tests; PDF is browser printing, not an independent PDF writer. Preserve plain static writing, dictionary and offline shell; do not force Vue rewrite. Design Platform has SVG/PNG renderer, typography/layout, document validation and export browser tests; retain versioned formats and reconcile the generated WASM boundary without C/Rust builds. Do not assume shared engines are replacements. Feature/test closure and source rights review remain pending.

## Execution order and acceptance gates

| ID | When | Deliverable | Acceptance |
|---|---|---|---|
| P0 | Public now | Reuse ledger and synchronized source pins | Metadata verifies, no copied app source |
| P1 | Owner makes destination private | Confirm visibility, access, collaborator scope, branch checks | Private confirmed independently; no assumption private means secure |
| P2 | Private | Resolve historical scanner findings, current scoped file scan, rights/notices review | Classify findings; rotate actual exposed credentials; exact selected content clean or documented resolution |
| P3 | Private | Close dependency graph, select all necessary app/test/asset/notice paths, pin commits | Reviewed per-path plan and evidence; no excluded native/history imports |
| P4 | Private | Local scoped transfer | Exact Git blob/mode parity, SHA-256 receipt, staged diff review; private recheck before push |
| P5 | Private | Import baseline PR and app-isolated builds | Preserve originals and original release evidence; no production deploy; retain test corpus |
| P6 | Private | Language Platform first acceptance | Writing/dictionary/Assamese, TXT/DOCX, browser print/PDF, offline and integrity, no research or microphone |
| P7 | Private | IMGENGINE Free acceptance | All 15 routes, image tools, DPI/photo sheet, local PDF, browser privacy, exact asset/notice checks |
| P8 | Private | Design Platform acceptance | Editor, versioned schema, import/save/reopen/export, typography/layout, native-build-free static output, truthful engine status |
| P9 | Private | Incremental adoption of shared packages | Compare exact outputs, behavior, accessibility, memory and performance against originals; adopt only when beneficial |
| P10 | Private | Product CI and independent static artifacts | Frozen shared lock, affected app graph, artifact hashes, separate Workers configs, no secrets in assets, applicable release/legal/security acceptance |
| P11 | Private source/public sites | Owner-approved deployment, smoke and rollback | Separate exact artifact approval, verify Free entitlements and routes, one product at a time; no paid services |
| P12 | After successful publication | Explicit canonical cutover and release tags | Owner approves; retain original repos/history and rollback refs; no automatic archive/delete |

P6–P8 acceptance order follows owner priority Language → IMGENGINE → Design; actual transfer may be one verified scoped batch because current transfer CLI promotes the apps directory as one unit. Do not represent separate import transactions as implemented. Public visibility of websites is independent of repository visibility. Existing GitHub app cannot inspect branch protection (403 from prior check); verify owner settings before disabling legacy checks. Private GitHub Actions usage/entitlements need review before large test runs. Existing Cloudflare deploy or original release approvals are not inherited.

Current tool boundary: GitHub connector can write text/tree/PRs but cannot run arbitrary authenticated local shell or retrieve all binary assets by raw text. Actual transfer uses the documented local Git/gh/Node/Gitleaks workflow with a reviewed external plan; if no compatible authenticated execution environment is available, hand off exact commands to owner/Codex rather than claim transfer. No approval may be manufactured. Four historical potential findings not cleared. No new speculative duplicate PDF/DOCX/DPI package work until reuse review completed.

Source baseline refresh: IMGENGINE 262ff02d5faad2f1b5ad48304776206279d50b86 → 37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a, tree 613e427176323bb4926424f9bf7012e48a339be9; three documentation-only commits, 10 Markdown blobs changed, zero candidate changes, unchanged paths/modes. Other source pins unchanged. Old plan digests invalidated; release approvals remain original exact-revision evidence.

Language-first P3 preparatory review: see [Language writing candidate closure](LANGUAGE-WRITING-CLOSURE.md). It records observed asset/test/tooling edges, not approval or complete dependency closure.

IMGENGINE P3 preparatory review: [Free candidate closure](IMGENGINE-FREE-CLOSURE.md); observed route, feature, test and release boundary evidence, not approval.

Design P3 preparatory review: [Design Platform candidate closure](DESIGN-PLATFORM-CLOSURE.md). Native-free validation and storage policy require separate acceptance; ledger is not import approval.
