# Product-local CI — Accounting Platform fast lane

## Decision (2026-12-12)
Owner requests that Accounting Platform development not repeatedly execute IMGENGINE Free, Language Platform and Design Platform tests. PR #113 merged at bddd0d80ee3d5c632dc3f8dfe16137c2d91be6af; all six PR workflows passed. Accounting candidate source and static smoke already exist. This decision changes CI routing, not application correctness, release approval or repository rules.

## Scope selection
scripts/ci-product-scope.mjs classifies the complete NUL-separated, no-renames Git diff from the exact PR base / push-before SHA to the checked-out HEAD. Only explicitly admitted accounting application/fixture files and selected accounting build/browser scripts, with optional accounting documentation and root handoff updates, select accounting mode. At least one local change is necessary. Missing/non-ancestor base, empty diff, malformed/unknown paths, manual workflow, root manifest/lock, shared package, historical policy, release, guard or workflow changes select full. A rename across product boundaries selects full. Do not broaden scope by ignoring new paths; review admission and tests first.

| Lane | Accounting-only behavior | Full mode |
|---|---|---|
| Accounting candidate CI | Exact candidate source, real source scan, golden/config/journal tests, isolated lock/frozen install/audit, typecheck, static generation and Chromium | Same whenever triggered |
| Actual single-lock workspace candidate | Quick candidate source gate; no legacy build, Office setup, four-site packaging or frozen IMGENGINE browser replays | Existing full checks |
| Product workspace acceptance | Scope and short per-matrix acknowledgement, no old product builds/tests | Existing original-toolchain matrix |
| Shared workspace CI | Verify exact root and shared graph, no shared runtime package tests | Existing impact selection |
| Migration bootstrap | Exact current portfolio/source boundaries, no imported Language test run | Existing migration and Language checks |
| Engineering continuity | Handoff and accounting fixture tests; routing regression | Same |

Existing job/matrix names are retained: short acknowledgement steps can appear as successful jobs, but do NOT mean the unaffected product tests ran. Inspect step-level skip and scope output. No changes to branch rules or approval policy. Full checks remain on shared/root/routing changes and manual runs; the routing-policy PR itself therefore intentionally uses full coverage. Verify exact-head CI and an actual accounting-only follow-up PR's skipped steps before claiming time savings. Do not manufacture timings or claim skipped tests passed. Candidate install still resolves the isolated workspace dependency graph; it does not build/test legacy applications. Optimize further only after observing real bottlenecks.

## Validation
Run node --test scripts/ci-product-scope.test.mjs in Ubuntu. Covers exact path allowlists, mixed/shared/root changes, malformed input, real Git push/PR diff, missing SHA/manual event and cross-product rename. Inspect workflow job steps to verify candidate scanner and accounting browser smoke execute while legacy runtime steps are skipped. No provider/deployment action.
