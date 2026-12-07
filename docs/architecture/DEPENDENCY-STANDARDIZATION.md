# Dependency standardization — candidate baseline

Owner direction: keep technology versions current and compatible across products. Pin exact tested releases; never float production installations to latest. Candidate targets dated 2026-12-07: pnpm 12.26.0 (upstream release), Nuxt 4.7.1, Vue 3.5.47. Verify exact npm registry availability; source snapshots may have different latest tags. See https://pnpm.io/blog/releases/12.27.0 and https://pnpm.io/migration and https://pnpm.io/migration-v11.

Current main pins: IMGENGINE pnpm 10.34.9 / Nuxt 4.6.4 / Vue 3.5.44; Language pnpm 10.32.0 (no production Vue/Nuxt); Design pnpm 10.11.0 / Nuxt 4.6.4 / Vue 3.5.45. Preserve current source releases and original lockfiles until a candidate is verified. Design already has upstream dependency PRs #184 (Nuxt), #180 (Vue) and #183 (Vitest); coordinate rather than duplicate or merge blindly. IMGENGINE Free-only acceptance remains in force.

pnpm v10 to v12 requires migration of package.json#pnpm settings, .npmrc non-registry settings if present, and install-script controls. The probe preserves existing allowBuilds and non-Vue overrides, aligns Vue/Nuxt family pins only where already present, and rejects unreviewed configuration. It operates on temporary copies of already-public pinned package manifests and lockfiles, not product source or history. No source or history imported while destination is public. No product build scripts executed, no deploy, no credentials, no writes to original repositories. Candidate resolution and frozen install without scripts are only first gates; even passing does not demonstrate application compatibility.

Next gates: reconcile registry candidates, install-script policies, Node LTS compatibility, pnpm overrides, TypeScript/Vitest/Playwright/security advisories, Rust/wasm toolchain requirements. Verify independent source builds, typecheck, unit and browser suites, artifact scope, supply chain and existing exact-release evidence. Only then create reviewed source or integrated-workspace upgrade PRs, preserve notices, and pin root catalogs after actual import. Do not add Vue/Nuxt to Language merely for uniformity. Retain Ubuntu 24.04 common LTS environment until an OS upgrade is independently justified. Production releases remain independent. No automatic major dependency merges or paid infrastructure.

Existing history migration remains blocked by public visibility and unresolved scanner findings. This probe does not weaken that gate.

## Registry evidence

Run 47806656850 observed npm latest and latest-12 = 12.26.0; next-12 = 12.27.0. Use promoted stable 12.26.0 for the initial baseline; upstream 12.27.0 remains an unpromoted candidate. Nuxt latest = 4.7.1 and Vue latest = 3.5.47. First probe stopped after tool installation at the version check; the next attempt checks the executable outside the original manifest before testing the modified candidate. No lockfile acceptance yet.

DEP-01 result: PR #3 merged; run 47806820948 passed all three candidate dependency resolution and frozen installations. Next gate: combined workspace rehearsal (DEP-02). No actual application builds or source upgrades yet.
