# Repository maintenance and canonical-source transition

Date: 2026-12-10. Owner asked where to work on future individual products. Recommended target, not a completed or approved canonical-source cutover: maintain the integrated web products in Product Platform, independently host/release each. Do not maintain duplicate active sources or silently change the release authority of an original repository. See issue #88.

## Ownership map

| Scope | Future primary working location after approval | Retained origin/other scope |
|---|---|---|
| IMGENGINE Free | apps/imgengine-free/ | Rofikali/imgengine; historical source, legacy Pro/Studio/native scope stays outside the monorepo |
| Language Platform writing/dictionary/offline/export | apps/language-platform/ | Rofikali/language-platform; preserve excluded research and history |
| Design Platform web editor | apps/design-platform/web/; fixtures under apps/design-platform/fixtures/ | Rofikali/design-platform; excluded native research remains outside |
| Product Portal | scripts/product-portal.mjs and shared CSS | No separate original |
| Shared web UI, browser WASM, storage, worker/image/file utilities | packages/ | Adopt through reviewed compatibility changes |
| Root build, dependencies, release policy | package.json, pnpm-workspace.yaml, pnpm-lock.yaml, scripts/, .github/workflows/ | One reviewed frozen dependency policy |
| Messy-File-Cleaner | Rofikali/Messy-File-Cleaner | Independent native project; no import |
| My-Retailer-Shop | Rofikali/My-Retailer-Shop | Independent retail/ERP project; no import |

Before formal cutover, original repositories keep their existing release authority. Product Platform is the actual integrated review candidate; scoped improvements here are allowed through existing exact reviewed adaptations. For an original-only release, apply fixes there under its own scope and intentionally reconcile relevant web changes into Product Platform with reviewed parity evidence. No two-way automatic sync or blind copying. After cutover, direct future included web product feature/fix PRs to Product Platform only; preserve originals as historical/reference or explicitly separately scoped legacy repos. No deletion, archiving, README mutation or release-source change in original repositories without specific approval.

## Actual drift observation

Read-only GitHub metadata 2026-12-10:
- IMGENGINE original advanced nine commits from 37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a to 2207b630d29f6776f911197842b9803e2e08077c, with 22 changed paths. The six non-Markdown frontend changes are privacy.vue, check-free-publication-ready.mjs, free-security-headers.mjs, local-resize.spec.ts, local-signature.spec.ts and static-payload.ts. The first changes the host disclosure from Pages to Workers Static Assets. This PR imports only that exact one-sentence already-public correction into the integrated candidate, preserves the exact archived original (9fa92f5167b94496bf5fc131a4d2cea1ef88ba10), and verifies the new blob (3c4389b7a06fbaba7e010f5e2773f2ed5267c058) and compiled privacy route. Historical migration pins unchanged. Remaining upstream changes, including mobile touch/hydration tests and original release-specific guards, require separate reconciliation; do not assume equivalence or copy provider-specific release logic blindly.
- Language original main 2f99f2bbbb708a2d116ca03bc0779addc294e037 and Design original main 07100cae537fd5aba05580dd128c44d9f22920e4 match imported source receipt commits at observation. No original writes.

## Actual maintenance constraint — not a general mutable workspace yet

Current verifyCanonicalRoot, originalAppInventory, copyCanonicalProduct, verifyPortfolio and three baseline verifiers require exact historical path sets and source blob hashes, except reviewed deterministic adaptations with original bytes archived. Direct arbitrary feature edits or new source paths will fail acceptance. Do not disable, rewrite receipts, or refresh historical source hashes to force green CI. Existing product:accept/build/check commands reconstruct historical source with original toolchains; they are useful parity diagnostics, not proof of a new canonical feature. product:unified runs actual integrated canonical source with the root pinned lock. Language asset registry/integrity and exact route closure must evolve deliberately; new pages/assets require explicit scope/tests.

## Recommended transition before normal ongoing development

1. Complete pending PRs and exact integrated main CI, preserve current baseline receipts, archive and source provenance; reconcile upstream included-scope drift and review rights/security evidence.
2. Obtain explicit owner approval identifying future authoritative repository for included scope, intended original-repo disposition, and separate original-only areas. Do not move deployment authority or archive originals yet.
3. Implement separate reviewed historical reconstruction versus mutable canonical tracked inventory. Pin original snapshots independently of live app bytes (existing Git commit/tree or immutable archived bytes); verify all 261 original records and scan receipts without rewriting them. Explicitly allow reviewed canonical file additions/changes/deletions under app boundaries, prohibit native/backend/secret paths, symlinks and unreviewed dependencies. Keep index/working-tree parity, path safety, separate asset/route policy, full current source and artifact scans, tests and rights evidence. Test change/add/delete positives, drift/tamper/escape negatives, dependency-lock upgrade procedure and exact legacy reconstruction. Do not equate original parity with current product behavior; execute the current canonical tests. Transition should be an independent PR with full CI and a rollback plan.
4. Verify release gates and obtain separate exact deployment/cutover authorization. Only after acceptance and verified rollout, record monorepo as future primary and stop duplicate edits. Optionally add original repository reference/archival notices with distinct owner approval. Preserve independent product release/version tracking and rollback.

## Day-to-day workflow inside Ubuntu/Linux container

From a fresh clean Product Platform checkout after reviewing the intended branch, use exact Node v24.23.0 and pnpm 12.26.0. No host-machine install, native compilation, paid service or automatic deploy. Example setup and current actual unified acceptance:

```sh
git clone https://github.com/Rofikali/product-platform.git
cd product-platform
git switch main
git pull --ff-only
git switch -c feat/imgengine-example
node --version
pnpm --version
pnpm install --frozen-lockfile --ignore-scripts
pnpm run product:root:verify
pnpm run product:list
```

The branch name is an example. Before editing an imported file, inspect current guard status; until mutable-source transition passes, use reviewed narrow reversible adaptations only. Edit affected source and tests in the indicated folder; stage reviewed changes, verify historical archives and current canonical source, run affected tests and full acceptance as applicable. The current pinned full candidate command is `pnpm run product:unified`, requiring browser and Office/PDF prerequisites; use a fresh workspace with no existing dist output. Then `pnpm run product:unified:verify` and `pnpm run product:preview` for the verified static loopback preview. Never expose the preview publicly or delete existing output automatically. Historical acceptance uses `pnpm run product:accept -- PRODUCT` with the product's original toolchain; use the unified candidate for current source. Local unit checks do not substitute for full multi-browser CI. Update AGENTS.md, README.md, skills.md, next.md and meaningful engineering handoff as needed, open PR, inspect patch and exact CI, merge only eligible changes; post-merge exact main CI and release gates remain separate. No version change, tag, deployment or original repo mutation implied by a feature merge.

For dependencies, use the root catalog and one lock with a separate reviewed upgrade: retain strict peers, release-age, no lifecycle scripts and audit/notice gates; don't introduce per-app locks or modify pinned verification manifests without actual tested reconciliation. For individual product deployment, keep separate Worker origins and explicit target approval, using the four-site publication runbook. Shared change requires affected products' regression acceptance. Track per-product changes/releases even when one Git repository is used.


## MONO-08A — independent historical recovery proof

Pin the already merged #91 commit 6bd6c0b50d96fccd258d5ec602ec7f49cfb4bf86 and tree 6c5846f6c7168319726c4b1fd9a2755e4ca1cb03; historical receipts, Language closure and source manifest must match their pinned Git blobs. Read the 261 admitted original records directly from immutable local Git objects (archived originals take precedence), validate path/mode/size/blob, recompute Design and IMGENGINE scan inventories including the historical test-count reconstruction, verify Language retained closure. Language's earlier 48-file scan digest remains a recorded receipt; the 43 retained rows cannot reconstruct the full scan. The standalone verifier neither reads live application files nor uses a remote repository. Run `node scripts/historical-source-snapshot.mjs` or `node --test scripts/historical-source-snapshot.test.mjs` in a full-history checkout; migration bootstrap already fetches full history. Test real recovery to an owned temporary directory plus unsafe tree, hash, mode, symlink and overwrite refusals. This is a preparation step: the existing current canonical guard, build paths and authority are unchanged. Future transition must use independent historical records and current tracked inventory with actual source tests; do not turn off existing checks until that path is proven.


## MONO-08B1 — independent current application inventory and real source scan

PR #92 and #93 merged 70a8077949e85264eb00c31b2483c93d1a5f4f54 and 742717c19e57a5abab257bdc5e4ac812d7a278c4. `node scripts/current-app-source.mjs --delta` reads only current tracked application paths and exact worktree/index bytes, enumerates added/modified/deleted paths against the merged #92 reference, and reports per-app count/size/digest. Bounded app directories, extensions, regular modes, no native/server/backend/secret/dotfile additions, nested locks or unknown scopes. Ignored/untracked files are not copied (nonignored untracked app paths fail); no security claim about ignored local files. Staged changes are representable but not yet admitted by existing canonical guards. Test real 259-file reference, synthetic staged edit/add/delete, unsafe paths/symlinks, working-tree drift and scan failure/mutation. Actual candidate scans exact current app copies with existing Gitleaks controls, reports sanitized metadata only, retains final artifact scan. This is an independent component, not a general mutable-source cutover; the actual build, historical guards, root dependency policy, original release authority and existing rights gates remain unchanged. New WASM binaries/WAT or path/dependency expansions require separate review. No provider calls or new paid/native work.


### MONO-08B2 — bind current application source to actual build and evidence (2026-12-10)

PR #94 merged f7bd3e50075fc9ac0a98590753bf968af459f7c2 after all four workflows and complete browser replay passed. Actual scanner passed 259 current app files (83 Design, 132 IMGENGINE, 44 Language) and 124 final static/config files with no findings reported; zero known audit advisories. Actual unified build now copies verified current tracked application snapshots instead of the historical-record-driven copy, while retaining every existing historical/canonical parity guard and root frozen profile. Verify copied source bytes/mode before build and after candidate/replay, compare live current inventory again, and bind per-app current inventory digests/counts/bytes into unified artifact and frozen replay receipts. Consolidated review independently matches the current checkout inventory; asset provenance distinguishes exact historical imported files from exact changed/new current direct files, never granting redistribution clearance. Language direct assets must match current source exactly and completely. Add regression checks for invalid summaries, changed copies, mismatched replay source and new/changed direct assets. No new dependency, native build, provider call or original repo mutation. This is build/evidence integration, not arbitrary feature enablement: historical guards still restrict current paths until independently tested replacement. Full fresh CI required; current source summary is unsigned metadata, not deployment authorization.


### MONO-08B3A — historical acceptance isolation (2026-12-10)

Separate actual original-toolchain acceptance from live application paths. The product-workspace historical check/build/accept commands and imported IMGENGINE/Design acceptance jobs now restore original app bytes directly from pinned historical Git objects via `stageHistoricalProduct`; they no longer call the current-source-dependent baseline verifiers or legacy copy helper. Preserve original tests, toolchains, dependency locks, scanner and existing export shape. Require full history for those jobs; trigger on historical verifier changes, fail on existing nonempty destinations. Actual current product build and release continue via product:unified with PR #95 source binding and current-source scan. No claim that legacy acceptance tests current changes. Current canonical admission guard remains until separately reviewed mutable-source activation; no source authority cutover, original repo write or deploy. Fresh full CI required.


### MONO-08B3B — reviewed mutable current application admission (2026-12-10)

Switch portfolio engineering status to public-monorepo-maintainable-workspace, not a release-authority cutover. Root dependency manifests, exact lock, 14 archived originals, immutable source receipts/closure/manifest and historical 261-record Git proof remain mandatory. Current app path/mode/index/working-tree/hash verification replaces fixed imported path/blob equality for live app admission. The actual unified build, frozen replay, release review and direct asset lineage bind the current source inventory; historical acceptance stages immutable original bytes separately. Historical adaptation tests now compare the pinned canonical reference rather than freezing live app files. Run actual current source scanner before unified application execution; full history for candidate/replay and expanded triggers cover shared packages, root/portfolio and historical source changes. Regression checks use an actual isolated full-history checkout with staged app modification, addition and deletion; historical evidence must remain identical; modified historical receipt or frozen app manifest must fail. No synthetic fixture is committed to active applications. Existing route, privacy, offline, accessibility, notice, dependency, final asset and publication gates stay active; actual new feature code still requires full CI. No C/Rust/native/backend/private transfer, provider calls, original repository edits or authority transfer. Ordered merge and fresh full CI required. Full-history checkout needed; historical check/build/accept commands are legacy diagnostics; current build uses product:unified. New paths or types outside the bounded policy, dependency changes and private source material require separate review before admission.


### MONO-08C1 — actual IMGENGINE current-source maintenance and upstream reconciliation (2026-12-10)

PR #95 merged 45a3a6fffe4bb40222decd1da874925f363dace1 after all four workflows and browser replay passed. Reconcile four exact already-public upstream IMGENGINE files from original main 2207b630d29f6776f911197842b9803e2e08077c into current apps/imgengine-free without altering historical receipts, archives, source pins, dependencies or original repositories. The new browser cases wait for Vue hydration before early actions, ensure slow-file selection actually enters Opening locally before replacement and use Chromium CDP real touch dispatch for mobile signature drawing while retaining desktop mouse coverage. Provider-neutral header error wording changes only diagnostics, not header policy. Prior privacy sentence reconciled in #92; standalone check-free-publication-ready.mjs is intentionally excluded because its provider-specific original release authority/guard does not match the monorepo pipeline (compiled host disclosure already asserted here). Historical original-toolchain tests remain historical; actual current unified candidate and all replay projects must pass with the four changed paths reflected in current-source inventory. No native work, private transfer, paid service, source authority change or deployment. Full ordered CI required before merge.
