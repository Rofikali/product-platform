# Independent product release management

2026-12-10 — planning only. No tags or releases created; existing published history not verified. The connector cannot enumerate tags/releases in this session. Before first actual release independently inspect GitHub tags/releases and Cloudflare deployments, including the retained original repositories; do not infer that no versions exist.

| Product | Proposed version only | Proposed namespaced tag |
|---|---|---|
| IMGENGINE Free | 1.0.0 | imgengine-free/v1.0.0 |
| Language Platform | 1.0.0 | language-platform/v1.0.0 |
| Design Platform | 1.0.0 | design-platform/v1.0.0 |
| Product Portal | 1.0.0 | product-portal/v1.0.0 |

Versions are independent proposals, not assigned published versions or package dependency changes. Amend only the affected product's proposal in a reviewed PR. Use MAJOR for incompatible user-facing contracts/data changes, MINOR for backward-compatible features, PATCH for backward-compatible fixes after a verified released baseline is established. Reconsider first stable version based on actual release history and owner decision.

## Unreleased change notes (not completed release notes)

- IMGENGINE Free: nine browser-local tools, static Workers hosting review, shared focus tokens, planned upstream hydration/stale-preview/mobile signature acceptance reconciliation in #98.
- Language Platform: retained writing/dictionary, document export, offline cache and shared focus adaptation; excluded experimental speech/native research.
- Design Platform: browser-local document editor, export, shared accessibility and local-storage disclosure; native development excluded.
- Product Portal: independent app navigation, separate origins, data disclosures and noindex review policy.

These describe candidate scope, not claims of production availability, rights clearance or full device acceptance. Update actual release notes for the exact approved candidate, including breaking changes, migration/rollback and known limitations. Review shared changes against every affected product; one repository does not force all four to publish together.

## Exact candidate planning

The workers.dev form of the full local preparation command writes and verifies the independent release plans automatically. With an already prepared output, verify only:
```sh
node scripts/independent-product-release.mjs verify ACCOUNT_SUBDOMAIN
```
For separately staged verified targets that do not yet contain release-plan output, the explicit `write` command creates it once; never overwrite existing metadata.

The resulting dist/independent-product-release-plans.json binds each proposal to the same checkout, lock, target configuration and static tree, complete pending rights-row count, and exact four-site review and version registry/notes hashes. The CI account fixture is explicitly marked and is never an actual destination. No Git or provider writes. Metadata is unsigned planning evidence, not an attestation or release approval.

For each intended actual release, independently verify existing version history, final notes, exact source and CI, rights/security, physical acceptance, account and provider settings, explicit version and deployment authorization. Release applications independently; portal last after verifying all three destinations. After verified publication, create only the authorized namespaced tag for the exact tested source and record provider deployment ID, previous active version, actual target/config/static hashes, timestamp and rollback evidence. Never reuse or force-move a published tag. Release failure or uncertain history blocks further publication; existing original-repo release authority remains unchanged until explicit cutover.


### MONO-09C — bounded read-only hosted package observation (2026-12-10)

After explicit authorized deployment of a single product, and only when public HTTPS verification is authorized, use `node scripts/hosted-target-verification.mjs ACCOUNT_SUBDOMAIN PRODUCT EXACT_TARGET_RECEIPT_SHA256 --confirm-public-https-read`. The receipt hash must come from the reviewed target evidence, not merely be regenerated from an untrusted changed output. Requires exact verified four-site local source/target receipt; refuses offline fixture and wrong product/account/name/hash. Canonical HTML routes follow configured auto-trailing-slash (Cloudflare official HTML handling and custom 404 docs); verify decoded static bodies by bounded streamed length/hash, configured security headers, denied metadata/missing routes and custom 404 bytes where configured. No redirects, credential submission or writes; max 256 requests, 10 seconds per request and 180 seconds aggregate. Cache behavior not equated to local simulator. Fail on mismatch and investigate; output sanitized point-in-time observation, not a provider deployment/version/account or browser/rights/physical acceptance attestation. CI tests mocked fetch only, no real provider calls; actual live verification remains separately authorized and is not run by preparation. Portal verification does not establish other apps' availability. No original repo write, native work, paid service, release tags or deployment. Official routing references: https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ and https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/ . Fresh full CI required.


### MONO-09D — bind independent release plans to exact technical evidence (2026-12-10)

PR #99 merged fbefe9d89a202761f710f39ce586564a46bbfd0b after all four workflows and replay lanes passed. Release planning now requires the exact stored local HTTP and final target scan receipts in addition to existing verified target/four-site review, registry and notes. Validate checkout and target receipt identity, all four product static/config digests, HTTP served/hidden file counts and byte bounds, scanner version/default rules/no suppressions, final scanned file counts and no-findings-reported status. Bind both receipt SHA-256 values and per-product technical coverage into deterministic proposals. Regression cases reject stale, mismatched, missing or inconsistent receipts, missing products, findings or changed rules. Stored JSON remains unsigned and consistency checking is not independent authenticity or a fresh scan; independently retain and compare CI metadata, rerun http-verify/scan-verify before actual owner approval. Existing CI and operator fixed sequence already produce and verify these receipts before planning; no new provider action or publication prerequisite beyond binding existing evidence. No original repo writes, tags, C/Rust, paid services or deployment. Full fresh CI and ordered merges required.


### MONO-10 — development authority only (2026-12-10)

Owner-approved Product Platform primary development authority for included web applications is recorded in the maintenance/cutover runbook, effective on reviewed merge. This does not approve actual publication, final version selection, release tags, original release-authority transfer, provider writes or original repository changes. Retain all exact technical and actual owner/security/rights/provider/device gates.
