# MIG-04B — Held-file review and web build contract

PR #7 merged at 941cfaf842efbb142be0d588465ac0eb66a03f22; inventory run 47811709733 passed. Whole-tree import PR #2 closed unmerged; its historical findings remain unresolved.

All 219 held records are now provisionally assigned an action, preserving exact paths/blob IDs. The classification is a policy-based triage, not a completed source-level dependency graph or authorization. CI verifies exhaustive coverage and the identities of 11 directly inspected dependency edges. Actual dependency closure must be established with reviewed imports, static build and tests after the privacy/security/rights gates. No source contents imported or app scripts executed.

- preserve-original-evidence: 61
- rebind-release-contract: 40
- defer-legacy: 15
- adapt-build-config: 19
- retain-review-web-check: 49
- adapt-static-config: 2
- adapt-web-check: 3
- defer-research: 26
- replace-wasm-boundary: 4

## Concrete source findings

- IMGENGINE: the original pages/index.vue references the server-render component; nuxt.config.ts replaces this route for Free and limits prerendering to 15 routes (10 tool/home + 5 information). Retain existing Free landing and route checks, adapt the old index rather than import server runtime. prepare-free-static requires the Adobe Core14 notice and generated dependency notices. check-free-publication-ready references the original release manifest relative to its repository root: rebind and re-accept, never reuse old artifact approval for changed source. Preserve static CSP, local tool checks and no API proxy.
- Language: infra/check.mjs requires original docs and hardcodes pnpm 10.32.0; it verifies public inventory, headers, noindex, microphone/camera restrictions, file limits and shell integrity. Keep those properties and replace obsolete governance/pin checks with the new exact contract. tests/core.test.js combines writing with speech research; split tests by active scope, preserve writing assertions. writing-release-scope.test.js currently reads excluded research to prove it exists; replace that assertion with absence from the published artifact, not weaker release checks. Keep source rights notice. Preserve release denial and current endpoint settings until authorization.
- Design: current validation module imports an untracked generated adapter; three paths are document validation, v7 typography and v8 layout. Existing TS normalizers are available. Keep the 2,000,000 UTF-8 byte limit, invalid JSON/domain failure, schema-specific rejection, normalization and fixtures. Editor browser checks require generated JS/WASM and explicit WASM status. Rework those checks to assert actual selected engine and equivalent validated behavior, never falsely report WASM. Preserve malformed-input and unchanged-document assertions; remove native hooks only after equivalent checks pass. Use WAT modules separately only where justified.

Build contract candidates are in migration/scope/build-contracts.json. Paths are proposed target paths, not deployed directories. No changes to original repositories, release artifacts or Cloudflare. Historical security and scoped current-content checks, rights review and private destination still block actual transfer.

Next: owner-private destination and reviewed source transfer remain prerequisites. Prepare source-specific closed candidate sets and validate them in a private, ephemeral checkout; review existing release and test dependencies before transforming. Do not treat this metadata PR as application build acceptance.
