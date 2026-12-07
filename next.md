# Migration task registry

Status at bootstrap (2026-12-07): original repositories canonical, destination public at inspection. No source imported, no deployment.

| ID | Status | Acceptance |
|---|---|---|
| MIG-01 | Observed | Destination exists; private visibility still required |
| MIG-02 | Partial | Baseline tree inventory done; full history secret/LFS/licence review pending |
| MIG-03 | Prepared | Exact source commits and tree IDs pinned |
| MIG-04–07 | Prepared, blocked | Local non-squashed subtree import and exact parity verification; private visibility + review gates |
| MIG-08 | Pending | Inventory branches, tags, releases, PRs, issues, assets and original workflow evidence |
| MIG-09 | Prepared | Bootstrap governance and read-only CI |
| MIG-10–11 | Pending | Independent build parity, toolchain reconciliation, workspace decision |
| MIG-12–13 | Pending | Evidence-based shared UI/utilities/engine extraction |
| MIG-14 | Pending | Root dependency-aware product workflows, required checks and isolation |
| MIG-15–17 | Pending | Three independently verified static candidates, release and security acceptance |
| MIG-18–20 | Blocked | Explicit cutover approval, canonical-source switch, retain/archive originals only after acceptance |

### Parallel preparatory task — DEP-01
Candidate dependency standardization probe: pnpm 12.26.0, Nuxt 4.7.1, Vue 3.5.47. See docs/architecture/DEPENDENCY-STANDARDIZATION.md. Existing source pins unchanged; resolution/frozen-install passed 3/3 (PR #3, run 47806820948). Product build acceptance and root workspace remain gated. Destination privacy and historical scan blockers are not cleared by this task.

### DEP-02 — Combined workspace rehearsal
Verified rehearsal: root catalog, override reconciliation, shared lockfile and synthetic UI linkage passed (PR #4, run 47807547193). See docs/architecture/WORKSPACE-REHEARSAL.md. Real builds and source migration remain blocked/pending.

### DEP-03 — Development toolchain rehearsal
Prepared synthetic TypeScript/Vue typecheck, Vitest and Chromium smoke with pinned candidate versions. Exact CI evidence pending. DEP-04 Rust/WASM remains next.

TypeScript 7.0.2 failed vue-tsc 3.4.1 in run 47809336704: ERR_PACKAGE_PATH_NOT_EXPORTED for typescript/lib/tsc; pnpm also reported a peer mismatch. Retest with TypeScript 6.0.3 (existing Design pin), strict peer checks, and unchanged Vue typecheck. The first temporary resolution also auto-generated minimumReleaseAgeExclude entries for newly released Volar/Vue tooling; these are not approved production exceptions. Review them before any production lockfile adoption. No source pins changed.
