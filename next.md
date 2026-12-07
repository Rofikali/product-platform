# Migration task registry

2026-12-07: private destination verified. Original repositories canonical; no source import or deployment.

| ID | Status | Acceptance |
|---|---|---|
| MIG-01 | Complete | Destination private verified |
| MIG-02 | Blocked | Historical scanner reported 4 potential IMGENGINE findings; classify and resolve; other histories and rights review pending |
| MIG-03 | Complete | Three source main/tree identifiers verified unchanged |
| MIG-04–07 | Prepared, blocked | All source history gates, then non-squashed subtree import and exact parity |
| MIG-08 | Partial | First-page branch/open PR/issue/release inventory; tags inaccessible; preserve original metadata |
| MIG-09 | Bootstrap merged | Read-only CI and governance |
| MIG-10–11 | Pending | Independent build parity, toolchain reconciliation, workspace decision |
| MIG-12–13 | Pending | Evidence-based shared UI/utilities/engine extraction |
| MIG-14 | Pending | Root dependency-aware product workflows, required checks and isolation |
| MIG-15–17 | Pending | Three independently verified static candidates, release and security acceptance |
| MIG-18–20 | Blocked | Explicit cutover approval, canonical-source switch, retain/archive originals only after acceptance |

See docs/architecture/HISTORY-PREFLIGHT.md for evidence. Do not mark migration complete from a scanner run alone.
