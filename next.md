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
