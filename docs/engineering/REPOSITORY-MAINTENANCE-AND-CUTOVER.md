# Repository maintenance and canonical-source transition

Date: 2026-12-10. Owner explicitly approved primary development authority for Product Platform's three included web applications; this reviewed policy becomes effective on merge. The decision does not change original repository release authority, approve publication, or authorize original repository writes. See issue #88 and the owner decision below.

## Ownership map

| Scope | Primary working location | Retained origin/other scope |
|---|---|---|
| IMGENGINE Free | apps/imgengine-free/ | Rofikali/imgengine; historical source, legacy Pro/Studio/native scope stays outside the monorepo |
| Language Platform writing/dictionary/offline/export | apps/language-platform/ | Rofikali/language-platform; preserve excluded research and history |
| Design Platform web editor | apps/design-platform/web/; fixtures under apps/design-platform/fixtures/ | Rofikali/design-platform; excluded native research remains outside |
| Product Portal | scripts/product-portal.mjs and shared CSS | No separate original |
| Shared web UI, browser WASM, storage, worker/image/file utilities | packages/ | Adopt through reviewed compatibility changes |
| Root build, dependencies, release policy | package.json, pnpm-workspace.yaml, pnpm-lock.yaml, scripts/, .github/workflows/ | One reviewed frozen dependency policy |
| Messy-File-Cleaner | Rofikali/Messy-File-Cleaner | Independent native project; no import |
| My-Retailer-Shop | Rofikali/My-Retailer-Shop | Independent retail/ERP project; no import |

Direct future included web product feature/fix/test/documentation PRs to Product Platform. Preserve original repositories as historical/reference and separately scoped legacy repositories; they retain existing release authority unless separately approved. If an original-only release requires a relevant correction, stop and obtain an explicit decision rather than silently maintaining duplicate active source. No two-way automatic sync or blind copying. No deletion, archiving, README mutation, visibility change or release-source change in original repositories without specific approval.

## Actual drift observation

Read-only GitHub metadata 2026-12-10:
- IMGENGINE original advanced nine commits from 37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a to 2207b630d29f6776f911197842b9803e2e08077c, with 22 changed paths. The six non-Markdown frontend changes are privacy.vue, check-free-publication-ready.mjs, free-security-headers.mjs, local-resize.spec.ts, local-signature.spec.ts and static-payload.ts. The first changes the host disclosure from Pages to Workers Static Assets. This PR imports only that exact one-sentence already-public correction into the integrated candidate, preserves the exact archived original (9fa92f5167b94496bf5fc131a4d2cea1ef88ba10), and verifies the new blob (3c4389b7a06fbaba7e010f5e2773f2ed5267c058) and compiled privacy route. Historical migration pins unchanged. Remaining upstream changes, including mobile touch/hydration tests and original release-specific guards, require separate reconciliation; do not assume equivalence or copy provider-specific release logic blindly.
- Language original main 2f99f2bbbb708a2d116ca03bc0779addc294e037 and Design original main 07100cae537fd5aba05580dd128c44d9f22920e4 match imported source receipt commits at observation. No original writes.

## Current maintenance controls — reviewed mutable development active

The merged #97 maintainable workspace admits reviewed additions, modifications and deletions in bounded current app paths, verifies current staged bytes/modes and independently recovers historical source. Exact root dependency pins, 14 archives and immutable receipts remain required. Current path extensions and boundaries are deliberately restricted; new scope or dependencies require separate review. Do not rewrite receipts to force CI. product:accept/build/check use historical original toolchains, not proof of a new current feature. product:unified runs actual current app source with the root frozen lock. Language asset registry/integrity and exact route closure must evolve deliberately; new pages/assets require explicit scope/tests.

## Development authority and production release — separate decisions

1. Historical recovery, mutable current source, independent release planning and release-engineering PRs are merged; retain exact integrated CI, archives, provenance and existing security/rights gates.
2. Owner approval of included primary development authority is recorded below. Reviewed merge activates the policy. No deployment or original release authority change follows from this decision.
3. Preserve independent historical reconstruction and current staged app validation. Keep all 261 original records, root frozen policy, bounded source scope, current scans and full actual tests. No arbitrary new paths, dependencies, private transfer or native/backend expansion.
4. Separately complete actual release history, rights/security, device/operator/account acceptance, exact intended main build and real target preparation. Obtain explicit per-product deployment and original release-authority decisions before rollout or tag creation. Original repository changes require distinct approval.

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

The branch name is an example. The mutable-source engineering transition has passed. Use reviewed bounded app changes and stage intended edits before current-source checks; preserve root dependency policy and historical evidence. Edit affected source and tests in the indicated folder; stage reviewed changes, verify historical archives and current canonical source, run affected tests and full acceptance as applicable. The current pinned full candidate command is `pnpm run product:unified`, requiring browser and Office/PDF prerequisites; use a fresh workspace with no existing dist output. Then `pnpm run product:unified:verify` and `pnpm run product:preview` for the verified static loopback preview. Never expose the preview publicly or delete existing output automatically. Historical acceptance uses `pnpm run product:accept -- PRODUCT` with the product's original toolchain; use the unified candidate for current source. Local unit checks do not substitute for full multi-browser CI. Update AGENTS.md, README.md, skills.md, next.md and meaningful engineering handoff as needed, open PR, inspect patch and exact CI, merge only eligible changes; post-merge exact main CI and release gates remain separate. No version change, tag, deployment or original repo mutation implied by a feature merge.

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


### MONO-09A — independent product version proposals and exact release plans (2026-12-10)

Introduce four independent proposed stable versions (1.0.0 each, not actual published versions) and namespaced Git tag patterns in `engineering/product-release-plans.json`, draft per-product change notes in [Product Releases](docs/engineering/PRODUCT-RELEASES.md), deterministic `scripts/independent-product-release.mjs write|verify ACCOUNT_SUBDOMAIN` bound to verified four-site/Workers target receipts, exact checkout/lock/config/static hashes, complete pending asset rights rows, registry and notes hashes. Actual CI generates and verifies fixture-only metadata; no provider or Git tag writes. Existing tag/release history could not be enumerated through connector, so previousPublishedVersion remains null/unknown and releaseHistoryVerified=false; do not infer absence. Independent final version choice and verified actual release history, exact CI, rights, device/account/provider/owner approvals and verified rollout precede tag creation. Portal requires verified app destinations. No package/dependency change, native work, original repo mutation or source authority cutover. Full fresh CI and ordered merges required.


### MONO-08C2 — Design reload acceptance race investigation (2026-12-10)

Post-merge original Design static acceptance run 48472350062 job 148899463172 failed at original editor-browser-smoke.mjs:964 (`Autosave did not restore added elements: 2 elements`). The same legacy suite passed on #96 PR. Requested rerun of that exact failed main job; outcome pending, not classified as proven flaky or actual data loss. Code inspection identified a plausible race: sequential text then count queries may span old document and prerendered starter while async background-image validation delays restoration. Strengthen **current** Design browser test to capture exact persisted unique IDs before reload, require changed document timeOrigin, Vue mount, explicit restored status, expected text/count and exact rendered ID set in a single bounded observation. This does not relax expected content/count, modify runtime persistence, or rewrite historical source; genuine missing IDs or restoration failure still fails. Actual current full CI must pass, and original-toolchain rerun is tracked independently. No source authority, original repo writes, provider calls, new dependencies or paid services.


### MONO-09B — align operator preparation with current CI evidence (2026-12-10)

The fixed local review command now requires independently checksum-verified Gitleaks 8.24.2 on PATH, runs actual scanner positive/negative controls and current app scan before executing the unified build, then for explicit workers.dev targets writes/verifies final-target scan and independent exact-target release proposals in the same fail-fast sequence. Retain the prior clean checkout/no existing dist and reserved fixture rejection. No added external provider request, automatic deploy, tag, or paid service; dependency installation can access the network. Full CI still mandatory; without workers.dev selection final Worker target scan and version plan are not produced. Updated exact sequence tests, publication runbook and product release guide. No overwrite or claim of publication. Actual real operator run remains pending account confirmation and authorization for subsequent deployment.


### MONO-09C — bounded read-only hosted package observation (2026-12-10)

After explicit authorized deployment of a single product, and only when public HTTPS verification is authorized, use `node scripts/hosted-target-verification.mjs ACCOUNT_SUBDOMAIN PRODUCT EXACT_TARGET_RECEIPT_SHA256 --confirm-public-https-read`. The receipt hash must come from the reviewed target evidence, not merely be regenerated from an untrusted changed output. Requires exact verified four-site local source/target receipt; refuses offline fixture and wrong product/account/name/hash. Canonical HTML routes follow configured auto-trailing-slash (Cloudflare official HTML handling and custom 404 docs); verify decoded static bodies by bounded streamed length/hash, configured security headers, denied metadata/missing routes and custom 404 bytes where configured. No redirects, credential submission or writes; max 256 requests, 10 seconds per request and 180 seconds aggregate. Cache behavior not equated to local simulator. Fail on mismatch and investigate; output sanitized point-in-time observation, not a provider deployment/version/account or browser/rights/physical acceptance attestation. CI tests mocked fetch only, no real provider calls; actual live verification remains separately authorized and is not run by preparation. Portal verification does not establish other apps' availability. No original repo write, native work, paid service, release tags or deployment. Official routing references: https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ and https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/ . Fresh full CI required.


### MONO-09D — bind independent release plans to exact technical evidence (2026-12-10)

PR #99 merged fbefe9d89a202761f710f39ce586564a46bbfd0b after all four workflows and replay lanes passed. Release planning now requires the exact stored local HTTP and final target scan receipts in addition to existing verified target/four-site review, registry and notes. Validate checkout and target receipt identity, all four product static/config digests, HTTP served/hidden file counts and byte bounds, scanner version/default rules/no suppressions, final scanned file counts and no-findings-reported status. Bind both receipt SHA-256 values and per-product technical coverage into deterministic proposals. Regression cases reject stale, mismatched, missing or inconsistent receipts, missing products, findings or changed rules. Stored JSON remains unsigned and consistency checking is not independent authenticity or a fresh scan; independently retain and compare CI metadata, rerun http-verify/scan-verify before actual owner approval. Existing CI and operator fixed sequence already produce and verify these receipts before planning; no new provider action or publication prerequisite beyond binding existing evidence. No original repo writes, tags, C/Rust, paid services or deployment. Full fresh CI and ordered merges required.


## Verified engineering checkpoint and owner decision packet — 2026-12-10

- #102 merged ab7d873e99a69004c2e592e8dc1ac042b9d088ea after all four workflows and three replays passed. #103 merged 57f27459139e6ac8fb1c285a2fa6e5032d528ad4 after the official Gitleaks HTTP 403 rerun and all four workflows/three replays passed. The prior exact #101 integrated main push passed all four workflows; #103 exact new main verification still required. No source or provider authority changed by those merges.
- Read-only original main comparison at this checkpoint: IMGENGINE remains nine commits ahead of original import at 2207b630d29f6776f911197842b9803e2e08077c (22 changed paths); Language at 2f99f2bbbb708a2d116ca03bc0779addc294e037 and Design at 07100cae537fd5aba05580dd128c44d9f22920e4 remain equal to their import heads. Of six IMGENGINE non-Markdown frontend changes, five now have exact current/upstream blob identity:

| Path relative to app | Verified identical blob |
|---|---|
| free-static/pages/privacy.vue | 3c4389b7a06fbaba7e010f5e2773f2ed5267c058 |
| scripts/free-security-headers.mjs | f64b5b3de4a246d266c4178a64fc956e5da4fd96 |
| tests/browser/local-resize.spec.ts | 7d693dbe32befea957b4cedf62cb123ead4704ec |
| tests/browser/local-signature.spec.ts | 0acf9f96c1d473c1c8e65a2a0f7020e86d81eece |
| tests/browser/static-payload.ts | 5223686064d7f24d546a5e6b021c527370408608 |

The sixth, original scripts/check-free-publication-ready.mjs, remains intentionally excluded from active monorepo authority; current scripts/static-route-acceptance.mjs verifies the exact intended compiled hosting disclosure. Original documentation/release records remain in their original repository. This is scoped drift reconciliation, not whole-tree parity or evidence of release history; recheck heads before cutover.

### Owner decision and outstanding release decisions

1. **Included web source authority: approved on 2026-12-10.** Product Platform is primary for future included web app edits on reviewed policy merge. Originals and excluded projects remain intact, no archive/delete/visibility change. This does not approve deployment or original repository modifications.
2. **Existing releases:** independently verify original and monorepo tags/releases and actual provider deployments; record safe evidence references and approve actual independent version choices. Proposed 1.0.0 is not a claimed prior release.
3. **Security and rights:** privately classify four historical scan findings and rotate/revoke any genuine exposure; review exact source, fonts, PDF/dependency notices, data/asset rights. Do not post secrets or private evidence in this public repository. Record sanitized references, unresolved issues and reviewer outcome only.
4. **Actual operator/account/device acceptance:** confirm current operator/support/privacy/legal position, Free account/access/MFA/spending controls, four actual Worker names and origin mapping, and satisfactory exact integrated device/print/PDF/keyboard/assistive/offline/autosave tests. Do not reuse original-device evidence as exact integrated acceptance.
5. **Deployment and release:** after exact intended main push and real local preparation, approve per-product version, source, target/config/static hashes and rollout/rollback. Portal last after real application origins work. Public HTTPS observation is not provider account/version verification; record those separately. No tags until actual verified publication and separate authorization.

Except for approved included development authority, these remain outstanding decisions, not new speculative engineering gates. Record factual evidence through existing issue #88; keep private material external. Do not infer release clearance from engineering go-ahead. Formal original-repo disposition and release authority remain unchanged until specifically approved.


## MONO-10 — explicit owner approval of primary development authority (2026-12-10)

Owner statement (provided in this conversation, recorded verbatim, not an electronic signature or proof of legal identity):

> I approve Product Platform as the primary development repository for IMGENGINE Free, Language Platform and Design Platform's included web scope. Preserve the original repositories and excluded projects. Continue engineering and release preparation without assuming production deployment authorization.

Implementation baseline: merged #104 `f2e9880da503b119eecbc097d29b7eff0ff67ff0`. Rechecked original main heads read-only immediately before recording decision: IMGENGINE `2207b630d29f6776f911197842b9803e2e08077c`, Language `2f99f2bbbb708a2d116ca03bc0779addc294e037`, Design `07100cae537fd5aba05580dd128c44d9f22920e4`, all unchanged from previous scoped drift observation. Exact #103 main `57f27459139e6ac8fb1c285a2fa6e5032d528ad4` passed all four workflows and all three replays (48476200628). Exact #104 integrated candidate run 48485682658 pending at decision recording. This record changes governance, not application bytes, root dependency policy, historical receipts, original release authority or provider state.

Effective on reviewed merge of this policy: Product Platform is primary development repository for the included web scopes listed above. No duplicate active-source editing or automated synchronization; use reviewed scoped PRs. Retain original repositories, excluded native/Pro/Studio/research projects, Messy-File-Cleaner and My-Retailer-Shop intact. If a conflict or independent original-only fix arises, record it and seek separate direction. Rollback of the authority decision requires a distinct owner decision and reviewed policy change; never force-push, delete or alter originals to reverse this policy.

Still not authorized: production deployment, provider/account/billing modifications, release tags, original repo modifications/archive/visibility or release-authority transfer, additional private/full-history source transfer, paid services, native development. Current technical checks, unresolved historical credential remediation, actual redistribution rights, exact integrated device acceptance, operator/account/provider acceptance and actual version history remain mandatory. The general development approval is not legal or release clearance.


### MONO-11C preparation — exact-target manual acceptance preview (2026-12-10)

The existing product:preview command uses unified app output and generates a local portal; it does not serve the exact final prepared Workers target. Use `node scripts/workers-dev-local-preview.mjs check ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` to verify receipt-bound loopback HTTP bytes for all four prepared products, then `node scripts/workers-dev-local-preview.mjs serve ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` for manual local browser acceptance. Obtain the SHA from independently reviewed real target receipt, never simply trust a changed output. The new command verifies all target/config/static bytes, snapshots the exact public trees in memory, checks noindex, binds only 127.0.0.1:4100–4103 using the existing preview implementation, and does not build, mutate, deploy or contact the provider. Portal keeps actual target links; do not follow them before authorized live verification. Open app loopback addresses directly: portal 4100, IMGENGINE 4101, Language 4102, Design 4103. Use synthetic input only and close with Ctrl+C. Run the server and approved browser in the same Linux network namespace. A server bound to container 127.0.0.1 is not reachable through ordinary Docker port publishing to the container interface; do not change its bind address or expose a tunnel to bypass this. Use an approved browser in the same namespace, or arrange a separately reviewed local access method. Physical-device acceptance remains separate. Do not expose a public tunnel or LAN listener; separate physical device acceptance is still required and localhost on a separate phone is not the container. Local simulator headers/routing differ from the provider. CI checks actual offline fixture exact bytes, and tests reject changed target/receipt and prevent operator serving of fixture. No final owner rights/device/provider acceptance or release authority inferred. No new dependency, paid service or original repository modification.


### MONO-11C — exact preview lifecycle regression (2026-12-11)

PR #106 integrated main passed actual 116-asset local preview and all browser replays. The prior tests verified load/check and rejected fixture serving, but did not exercise successful operator serve and partial bind failure. Add real loopback integration tests for all four fixed port listeners, exact snapshot bodies, hidden policy denial, unchanged in-memory bytes after disk mutation, repeat shutdown and port reuse, and occupied third port rollback while preserving the existing listener. This validates local server lifecycle, not real device acceptance or provider routing. Clarify Docker network namespace: normal port publishing cannot reach a service bound solely to container loopback; do not widen the bind or use public tunnels. No runtime server behavior change, dependencies, extra build jobs, provider calls or publication. Stacked after same-input diagnostic PR #107; fresh exact-head CI required.
