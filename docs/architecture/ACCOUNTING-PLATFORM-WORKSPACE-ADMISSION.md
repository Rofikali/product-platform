# ACC-02 — admission impact inventory, observed 2026-12-12

Baseline e606fae22429b54e7290a1ab13f195b714734428 (PR #111 merge). Existing PR CI 48947151223, 48947151292, 48947151301 and main push 48947282642, 48947282660, 48947282655, 48947282661 all reported success. No production authorization. This inventory is actionable preflight, not an app admission.

| Existing boundary | Actual observed requirement / required next change |
|---|---|
| scripts/current-app-source.mjs | appIds exact three, root/path allowlists, tracked-index and untracked guard; distinguish new-product admission from historical imported source, never remove checks; add regression for unknown paths and bounded exact new scope |
| scripts/current-app-source.test.mjs | unknown apps rejected; retain adversarial path and historical checks |
| scripts/public-portfolio.mjs | verifies exact imported app IDs; keep original portfolio/import invariant independent from newly authored source |
| scripts/canonical-root-workspace.mjs | binds root manifests, lock and immutable original archive; retain exact historical receipts and create reviewed current workspace revision |
| scripts/durable-workspace-profile.mjs | four exact manifests and explicit three-app policy + archived lock digest; historical profile remains immutable; implement separate current successor policy and reverify actual lock |
| scripts/actual-unified-workspace.mjs | explicit three product paths; add independently accepted build lane only with explicit registry changes, no mutation of existing artifact/release scope |
| scripts/verify-shared-workspace.mjs | exact package directory/graph, workspace links, catalog; every new shared package requires graph/root manifest/lock and test coverage |
| scripts/check-shared-workspace.sh / workspace-impact.mjs | explicit package checks and reverse dependencies, unknown runs all; add accounting checks once admitted, never silently ignore |
| provider, preview, portal and release scripts | inventory actual callers and separate source/build admission from existing four-site provider/release target; do not add fifth site automatically |

## Reuse interface evidence
- file-validation/index.d.ts: screenFiles with count/encoded byte limits, header only; consumer actual decode required.
- image-tools/index.d.ts: inspectImageHeader PNG/JPEG, planTransform, transformImage with crop/rotation/format and resource options. Does not expose deskew, contrast, threshold, table detection; research separately. Output WebP capability is not evidence of input support.
- web-workers/index.d.ts: createWorkerExecutor(path, bounded concurrency/timeout/input/output); ArrayBuffer framing; close/AbortSignal. OCR adapter must prove compatible protocol; no hard sandbox claim.
- browser-storage/index.d.ts: ProductNamespace currently exactly three products, not accounting. Do not cast or extend silently; memory default; dedicated sensitive-storage review.
- browser-wasm/index.d.ts: digest/exports/maxBytes verification; same-origin fetch timeout. Tesseract glue compatibility and model loading unproven.
- ui/package.json: Vue 3.5.47 peer, design-system dependency. design-system exports tokens/styles. Inspect components and accessibility parity when building UI.

## Minimal implementation sequence
1. Map all affected registry/call sites in Ubuntu container with git grep; keep immutable imported historical profile and receipts untouched. Review scope and update active policy separately.
2. Add bounded new authored app path and minimal Nuxt SPA (no OCR/DB/server) with exact approved catalog dependencies. Generate new root lock using pinned pnpm with lifecycle scripts disabled; strict peers and audit, preserve current overrides and old lock evidence. Do not hand-edit digest or pretend candidate lock passed.
3. Add app-specific source inventory, CI build/typecheck/unit and browser smoke, validate existing app replays and exact-main. Keep deployment/portal registry unchanged. Review PR against admission and old invariant tests.
4. Once admitted, implement ACC-03/04 configuration and posting core; fixture prototypes in fixtures/accounting are test inputs only, not product packages or a workaround for path restrictions.

Reason not to scaffold app directly during ACC-01: existing exact allowlists and lock-profile constraints would reject it; changing them without actual frozen install, integrated browser acceptance and review is unsafe. No lock/workflow changes required to existing product release; separate fixture-only CI below.
