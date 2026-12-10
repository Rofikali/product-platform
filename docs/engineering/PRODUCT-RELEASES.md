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
