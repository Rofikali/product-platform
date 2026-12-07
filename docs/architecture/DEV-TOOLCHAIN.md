# DEP-03 — Development toolchain acceptance rehearsal

DEP-02 merged as PR #4, f4e2538c82ed5e1681d9a19ff0ee8b29cf12556b; run 47807547193 passed shared catalog, lockfile and synthetic UI links. Candidate latest versions observed there: TypeScript 7.0.2, Vitest 5.1.2, vue-tsc 3.4.1, Playwright and @playwright/test 1.65.2. These are not yet product-approved pins.

DEP-03 creates a temporary synthetic Vue/TS package, checks the frozen lockfile, checks a Vue single-file component, exercises typed unit logic and a local Vue runtime in Chromium. Node 24.23.0 and pnpm 12.26.0 remain the common rehearsal baseline. No imported product source, no secrets, no product modifications or deployment. Installation scripts remain disabled; explicit browser installation is a separate test prerequisite. TypeScript 7 is a major migration: a synthetic pass is not proof of Nuxt or product-wide type compatibility. Failure requires evidence-led correction or retaining the last compatible version, not weakening typechecking.

DEP-04 revised by owner: browser WASM without C/Rust/Cargo development. See [Browser WASM ADR](BROWSER-WASM.md). Native-toolchain standardization deferred.

TypeScript 7.0.2 failed vue-tsc 3.4.1 in run 47809336704: ERR_PACKAGE_PATH_NOT_EXPORTED for typescript/lib/tsc; pnpm also reported a peer mismatch. Retest with TypeScript 6.0.3 (existing Design pin), strict peer checks, and unchanged Vue typecheck. The first temporary resolution also auto-generated minimumReleaseAgeExclude entries for newly released Volar/Vue tooling; these are not approved production exceptions. Review them before any production lockfile adoption. No source pins changed.

DEP-03 merged PR #5, exact head 63110001c45fbca74cd4e1ab1bee9596edb6cd44; all four checks passed with TypeScript 6.0.3 and Chromium/Vitest smoke. Six temporary release-age exceptions remain unapproved for production.
