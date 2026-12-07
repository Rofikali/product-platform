# ADR: staged monorepo migration (historical plan; superseded scope)

**Current owner scope:** C/Rust excluded from active work; full-tree import is suspended. See [Browser WASM ADR](BROWSER-WASM.md) for the required web-only migration and preserved original provenance. The historical procedure below is retained as evidence, not executable authorization.

Original decision: import the exact source trees under products/{imgengine,language-platform,design-platform} using non-squashed Git subtree merges. Preserve originals and main ancestry. No immediate directory refactor, workspace unification or deployment.

Baseline inspection (2026-12-07): destination main f76daa993afe753f5a79a470c507b45c6de017ef was public and contained README only. Source manifests are in migration/sources.tsv. Recursive Git tree inspection returned 973 IMGENGINE, 433 Language and 151 Design blobs (1,557 total), no current gitlinks or >25 MiB blobs; this is not a full historical, licensing or secret audit. IMGENGINE has .gitattributes and a sample environment file; Language has SOURCE-LICENSE.md. Review source-specific notices and rights; do not assume a licence from public visibility.

## Execution in Ubuntu/Codespaces

1. Owner changes destination visibility to PRIVATE (original repositories stay unchanged).
2. Review bootstrap PR and merge with a merge commit. Use a fresh full clone of destination, authenticate gh, install verified Git, git-subtree and Gitleaks v8 supporting the git subcommand. Configure commit identity locally. Do not use pasted API tokens.
3. From the destination main checkout: git switch -c migration/import-products
4. Run: bash scripts/import-products.sh --preflight
5. Review history scan findings, licences/provenance, historical submodules, external assets/LFS and sensitive data. Automated scanning is not proof of absence. Resolve findings or stop. Record sanitized evidence outside the imported tree; never include secrets.
6. Only after documented review: bash scripts/import-products.sh --import-reviewed
7. Inspect exact-tree and ancestry checks. Verify destination remains private. Push only the migration branch to origin (git push -u origin migration/import-products), then open a draft PR. Do not force push. Use a merge commit, not squash or rebase, after acceptance. Re-run parity on merged main before modifying imported product trees.

The script deliberately stops if source main advances. Refresh manifest and rerun review, never silently change the baseline. A failed partial local import must be investigated; start a new clean branch from bootstrap main instead of resetting or deleting work automatically. No original repository is written. Other branches, tags, GitHub metadata, release binaries, secrets and external artifacts are separate inventory/migration decisions.

## HLD and production boundaries

One Git repo, independent product build graphs and release gates. Retain existing build tools and lockfiles until parity; then reconcile compatible pnpm dependencies, shared UI/contracts (native workspace consolidation deferred) incrementally. Root workflows must be deliberately ported (nested .github workflows do not run).

| Product | Initial selected artifact path | Worker |
|---|---|---|
| IMGENGINE Free | products/imgengine/imgengine-saas/frontend/.output/public | imgengine |
| Language Platform | products/language-platform/public | language-platform |
| Design Platform | products/design-platform/web/.output/public (proposed, requires static/WASM build verification) | design-platform |

No Pro, Studio, server runtime, native .a/.so or research source deployment. Browser WASM is allowed only as a validated static asset. GitHub Actions builds and verifies exact approved artifacts; Wrangler deploys selected assets to separate Workers Free targets only after release authorization. Retain existing public URLs and deployments during migration. No billing changes. No production secrets in this bootstrap.

## Acceptance and rollback

Before cutover: prove independent original-equivalent builds, test browser/offline/export/security behavior, preserve licences, record SHA-256 artifact manifests, port root CI with dependency-aware gates, confirm provider configuration, verify rollback and owner release acceptance. Source migration alone does not authorize deployment. If migration fails, leave original repos and websites canonical; no destructive recovery. Archive originals only with separate cutover decision.
