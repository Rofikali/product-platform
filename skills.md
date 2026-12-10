# Engineering skills and verification

- Git: pinned source commits, non-squashed subtree imports, exact tree comparison, ancestry checks and object integrity. Never claim branch/tag/issue/release migration from main-only ancestry.
- Security: private destination, historical secret scanning with redacted output, LFS/submodule/large-object review, licence and provenance review, least-privilege credentials.
- Build: retain each original toolchain and lockfile initially; establish independent reproducible builds before reconciling pnpm workspaces.
- Release: exact source and artifact evidence, independent static asset allowlists, browser acceptance, manual release authorization, rollback. No production deployment from migration branches.
- Finance/management: use free-tier infrastructure subject to limits; retain product-specific cost centres and release ownership. Record evidence, hypotheses, unresolved risks and measurable improvements.

Dependency standardization: inspect upstream stable versions, migrate package-manager configuration, preserve security overrides, regenerate and verify lockfiles, then run independent product builds and browser/security acceptance before adoption. Do not introduce frameworks just to align versions.

Workspace reconciliation: root catalogs and overrides, explicit conflict resolution, frozen shared lockfile, workspace link verification, independent build and security acceptance.

Verify compiler and test-runner major upgrades with synthetic checks, then actual affected application builds and browser tests; preserve minimum supported native toolchain separately.

Browser WASM: WAT or reviewed prebuilt modules, validate bytes/imports/exports, bounded execution, integrity, browser tests and fallback. No C/Rust/Cargo or native CI in current scope.

Scoped migration: classify exact path/mode/blob records, verify pinned tree parity, review dependency closure and security/licences, then import only authorized paths.

Dependency closure: account for source imports, generated modules, test fixtures, notices, configuration and release metadata; verify actual behavior before marking a migration complete.

Verify scoped Git blob object IDs, SHA-256, mode, exact path inventory, local scan and approval evidence; keep receipt distinct from release approval.

Test transfer orchestration end-to-end with synthetic command doubles and verify cleanup on denial; do not conflate command doubles with live integration.

Source baseline maintenance: compare exact path/mode/blob identity, classify changed paths, refresh active manifests together, preserve historical CI evidence, and explicitly invalidate stale approval digests.

Reusable WASM boundary: same-origin bounded fetch, exact digest and ABI checks before compilation, explicit instantiation, reviewed execution limits, Node and real browser tests.

Design system engineering: semantic CSS tokens, native controls, logical sizing, theme isolation, text and focus contrast, keyboard and responsive browser tests.

Shared UI verification: Vue SFC typechecking, compiled real-browser interaction, native modal focus and Escape, model and file event assertions, responsive layout, product-specific integration later.

File boundary: all-or-nothing budget preflight, bounded header reads, explicit type policy, typed errors, independent semantic validation and decode limits, native browser File tests.

Actual pnpm workspace: catalog pins, workspace:* links, reviewed frozen lockfile, reverse dependency closure and fail-closed change selection; one install/browser setup per affected run.

Browser worker lifecycle: dedicated module workers, owned transferable buffers, saturation denial, abort/timeout cleanup, real browser infinite-task termination and recovery verification.

Local storage boundary: explicit IndexedDB opening, versioned records, atomic readwrite budget checks, typed failure, close/versionchange, namespace deletion, reload and concurrent browser tests.

Image pipeline: bounded PNG/JPEG metadata inspection, browser decode, exact crop/resize/orthogonal geometry, alpha handling, output MIME/size checks, pixel-level Chromium tests and reverse-dependency CI.

Reuse-first migration: inspect existing feature contracts, preserve behavior and provenance, extract only measured common code; worker adapter uses bounded versioned binary envelope and real browser output parity.

Private migration execution: review existing feature/test metadata, refresh exact pins, resolve rights/security, close dependency graph, verified local transfer receipt, baseline parity, incremental extraction, independent static artifacts and approved cutover.

Writing-release migration review: asset registry parity, observed import/test graph, offline integrity generation, research-test separation, exact source notices and owner review.

IMGENGINE Free migration: route mapping, browser-worker dependency tracing, legacy test separation, Nuxt static artifact/CSP/notice verification, exact signed release evidence rebinding.

Design migration: schema-aware validator boundary, generated-WASM provenance and ABI review, native-free parity, static Nuxt build, real editor/cross-browser export, storage consent and recovery.

Supply-chain review: exact source evidence references, historical versus current audit distinction, strict sanitized vulnerability counts, owner rights declaration versus independent clearance, no inherited exceptions.

Transfer approval verification: external trust anchor, exact-byte signature, evidence digest binding, expiry and destination, scanner policy isolation, pre-fetch size bounds and synthetic negative-path tests.

Local migration execution: explicit path selection, metadata-bound pending drafts, owner-only Ed25519 signing, signed-plan receipt comparison, local snapshot parity and staged-index review.

Scanner acceptance: versioned binary checksum verification, actual synthetic positive/negative controls, explicit config isolation and no target-size skipping, sanitized failure and cleanup.

Preapproval source security review: exact external selection, private temporary staging, shared bounded Git blob retrieval, scan before signing, hash-bound external clean report, no source promotion.

Product dependency reconciliation: exact original lock audits, temporary combined workspace, strict pinned catalog/override controls, frozen install and Linux installed notice inventory.

Notice review: hash installed regular notice files, classify alternative/README leads, validate exact-version registry metadata, retain actual artifact-level attribution and source-obligation review.

Upstream notice reconciliation: immutable manifest/notice blob identity, exact version and package-family distinction, installed README parity, conflicting and incomplete notice handling.

Advisory triage: distinguish registry metadata severity counts, advisory records and unique affected packages; allowlist bounded identities and version ranges, reject malformed positive reports, validate remediation against actual canonical dependency graph and product tests.

Security remediation experiment: hold original direct versions constant, isolate the reviewed override and package-manager policy, freshly resolve and frozen-install without lifecycle hooks, inspect affected package versions, compare fresh audit, then require independent app acceptance before adoption.

Residual dependency analysis: compare isolated direct-pin variants, retain exact lock digests, inspect installed parent dependency declarations (not resolved edge proof), distinguish observed package identities from advisory metadata, and require real product compatibility before promotion.

Source drift reconciliation: verify pinned old recursive tree against committed inventory, compare complete untruncated new metadata including added/removed/mode/blob changes, classify by scope, refresh active pins together only after review; no source import or stale security evidence reuse.

Synchronize source inventories, summary, held/reuse/closure/security references and dependency probes atomically using verified recursive tree delta; preserve prior observations as historical and re-audit new exact lock under strict publication threshold.

Notice evidence refresh: compare sanitized gap records across actual CI runs, preserve historical upstream ledger, bind exact new lock/inventory digests and verify missing notice identity/README parity at runtime; require review on drift.

Blocked-work management: verify source heads and exact CI, distinguish dependency diagnostics from application acceptance, consolidate owner-controlled gates into a single actionable issue, and avoid repeated speculative work. Never post credentials or private review evidence in public issues.

Engineering continuity: document baseline, objective, bounded changes, decisions/alternatives, verification evidence, risks, rollback and owner/acceptance of next actions; use structured handoff records and exact CI evidence. Preserve history, avoid duplicate documentation, keep sensitive records external and never confuse documentation structure validation with factual approval.

Public portfolio operations: distinguish free hosting from private feature/compute limits, use standard Linux runners with bounded CI, inspect actual account entitlements before publication, preserve independent canonical release gates and require explicit review for source drift. Validate tracked public portfolio boundaries; manual live metadata check only, no automatic source imports or cross-repo writes.

Portfolio acceptance: inspect actual exact-main CI and release report, separate historical artifact/source evidence from current authorization, classify intentionally skipped jobs, verify source delta, distinguish native-assisted static feasibility from native-free compatibility. Route next actions to canonical product governance.

Portfolio drift triage: compare canonical commits, inspect exact-main workflow jobs and sanitized artifact evidence; supersede dated public observations while retaining deferred migration pins until full recursive metadata and closure reconciliation. Separate native-free static profile from legacy WASM builds and detached CSP candidate from provider-enforced release headers.

Async policy consistency: exercise caller mutation immediately after invoking a browser transform, verify original crop pixels, dimensions and MIME, and assert an originally over-budget output is still rejected after caller raises its limit. Do not claim hostile-JS isolation.

Public consolidation: start with exact live tree and explicit runtime review set, bind path/mode/blob to inventory and closure, use local preapproval scanner outside checkout, complete rights and test/tooling closure, then require separately reviewed public transfer controls and exact signed approval. Preserve original source and no native builds or paid services.

Public baseline verification: distinguish signed public purpose from private transfer, validate complete Language closure, perform fresh local selected-content scan and source parity, verify previously registered fingerprint, exact receipt and staged blob/mode. CI cannot prove factual review or prevent initial public exposure.

Actual public-source diagnostic: verify exact live Git identities, scan temporary selected bytes with suppression-resistant pinned Gitleaks, run explicitly selected existing tests with sanitized environment/output and verify snapshot again. Never upload source or private findings; distinguish actual diagnostic from approval.

Actual Language baseline: copy exact already-public Git blobs from clean 48-file diagnostic; verify 43 selected paths and staged byte/mode parity, run 74 retained writing tests and HTTP smoke. Preserve original rights and no native/research/deployment dependency transfer.

PUB-MIG-06: actual Design baseline 84 exact already-public files (690521 bytes), independently matched source Git blob/mode/size before branch. Actual scanner clean twice (48056843232 and 48057379500), strict production audit zero on lock 9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0. Initial isolated diagnostic unit command failed; imported CI follows original canonical sequence (frozen install, Nuxt typecheck before Vitest), then static build, CSP, audit and browser regression. Do not merge until actual checks pass. Existing original web package/lock retained in isolated diagnostic, root unified dependency integration pending. Owner-authorized already-public snapshot scope only; exact scanned inventory and index enforced. Original SVG reference fixtures use local system fonts and simple generated geometry; no vendored dependency binaries, native code or general source relicensing. Preserve source provenance, original notice and rights obligations; no legal certification, deployment or automatic storage migration. IMGENGINE held because real scanner reported one generic-api-key finding in a test file; no suppression or raw value disclosed. Separate PR #50 remains diagnostic and blocked.

PUB-MIG-07: actual IMGENGINE Free baseline 134 files (672690 bytes), 133 original exact blobs and one reviewed synthetic malformed-query test adaptation. Real Gitleaks confirmed single test UUID finding at exact known source blob, replaced only fixed synthetic query value with runtime-generated UUID retaining the rejection assertion, reran full scan clean (48058365179/job 147449679388; inventory c303abe28c69c19f0df5831b85d14a9bea0202a3acb50fff8beb141d085d7ac1), strict original-lock audit zero known production advisories, frozen install passed. Original isolated unit check failed before explicit static preparation; import workflow adds Nuxt prepare then retains selected original tests, guards, actual static artifact/notice generation and Chromium suite. 43 Language and 84 Design files retained; Design PR #51 merged ca41ec9e43a576e2cc677df8580c365c68e510a3 after 287+8 tests, static build, CSP and cross-browser acceptance. Exact source receipts enforce 261 selected paths; no C/Rust source/native compilation, credential history, backend or deployment. Original Adobe Core14 notice retained, PDF/font notice generation and artifact verification mandatory; no blanket relicensing or independent legal determination. Historical four potential IMGENGINE findings remain unresolved, deployment remains blocked. Original root and production release guards retained in canonical repositories; isolated original locks remain pending unified dependency reconciliation; desktop Chromium imported acceptance does not replace full multi-engine release matrix.

## Central product workspace (MONO-01)

All three source baselines merged and integrated CI passed (Language #49, Design #51, IMGENGINE #52). Root product commands now run actual independently locked source from verified temporary copies, rather than exposing the original server/native package scripts. Run `node scripts/product-workspace.mjs list`, then `node scripts/product-workspace.mjs check PRODUCT`, `build PRODUCT` or `accept PRODUCT`. PRODUCT is language-platform, imgengine-free or design-platform. Use Node 24.23.0 for Language/IMGENGINE and Node 22.23.5 for Design. The exact original pnpm version is installed into an ephemeral directory without lifecycle scripts; frozen original locks and strict production audits retained. Builds export only audited static candidate files plus a digest record under `dist/PRODUCT/public` and `dist/PRODUCT/candidate.json` (refuses overwrites). No deployment. Design headers remain detached candidate diagnostics, not a production configuration. Source baselines remain unchanged.

Language acceptance runs the original already-scanned browser smoke blob (writing-only flag excludes its research invocation), original offline update lifecycle without legacy history migration, and LibreOffice synthetic roundtrip. Browser/Office tools must be installed locally first. IMGENGINE acceptance defaults to original four-project matrix, or explicit `--browser=desktop-chromium|mobile-chromium|desktop-firefox|desktop-webkit`. Design acceptance runs original native-free editor and cross-browser export. Explicit `--install-browsers` installs browser/system prerequisites (Linux, may require sudo); CI uses standard free public runners. Root CI runs Language and Design acceptance and mobile Chromium supplement; original desktop workflow remains. Remaining Firefox/WebKit IMGENGINE full matrix and history-based Language scope migration, single root dependency lock and shared package adoption remain separate work, not silently claimed. Different exact Node/pnpm profiles retained until a unified lock can be resolved and reverified. No source license change, historical credential remediation or public production authorization.

MONO-02: actual single-lock candidate using the three imported source trees (not only manifest rehearsal). Temporary unified pnpm 12.26.0 workspace with seven shared packages, Nuxt 4.7.1, Vue 3.5.47 and existing approved diagnostic dev targets; preserve both products' existing security overrides, strict peers/release age, no lifecycle scripts or new waiver. Freeze generated candidate lock, validate local workspace links and direct versions, strict all-dependency audit, installed notice inventory and actual web product unit/static build tests. Root and original apps remain unchanged. A successful candidate permits exact lock capture for separately reviewed adoption; failure blocks promotion. No production deployment or native build.

### MONO-02 — mixed-version compatibility experiment (2026-12-09)

Run 48258511707/job 148146128334 reproduced 15 unchanged IMGENGINE privacy assertions: synthetic sessionStorage key `vue-router:scroll`, counts [0,1]; installed Vue Router 5.6.1 contains the key and property assignment. Strict all-dependency audit zero, all three builds passed; Design browser stage not reached. Retain the failed homogeneous captured lock as historical evidence. Test one temporary mixed-version lock: IMGENGINE Nuxt/schema 4.6.4 and its original Vue Router 5.4.0 via Nuxt-version-scoped override only after verifying the registry-declared dependency range; Design Nuxt 4.7.1 and shared Vue 3.5.47 retained as candidates. Fresh resolution then frozen install, strict audit/notice inventory, exact installed version checks, actual source tests/builds and unchanged browser assertions. No baseline, root lock, original repositories, storage assertion or production deployment changes. Nine previous notice leads and full browser parity remain pending. Exact mixed-lock CI is required; no claim of remediation or approval before evidence.

### MONO-02 — registry range diagnostic correction (2026-12-09)

Run 48259244025/job 148148599691 failed before mixed-lock resolution. The pnpm range query did not establish membership; this is not proof of incompatibility. Use npm's registry range selection and exact version query, record the declared range, match count and decision, and verify installed Nuxt metadata. A missing match remains a hard failure. Retain the original privacy tests, captured lock, security checks and independent product locks. Fresh exact-head acceptance required.

### MONO-02 — mixed-lock IMGENGINE parity verified; Design harness integration (2026-12-09)

Run 48275056057/job 148202530913: Nuxt 4.6.4 declares router ^5.4.0, exact 5.4.0 accepted; mixed lock 279450 bytes SHA-256 caed6a727b7663851b8201716dea8a31406136f1080c0590edbe843d35cf18ef, 543 package identities, 12 notice leads, zero known advisories. All three unit/static builds passed, IMGENGINE 148 unit and 89 desktop browser tests passed, zero session/local storage in synthetic probe; Design 287 unit tests passed. Design browser harness stopped because temporary manifests stripped build:static; canonical wrapper deliberately enforces original lock/toolchain. Supply only native-free `nuxt generate` entrypoint in temporary Design manifest, retain original browser assertions and verify frozen lock, manifests, policy, absence of native adapter and source maps after each build. Generate detached CSP after the final tested output. Fresh CI required; no original source or production lock change, no native builds, no deployment. Full browser matrix and notice review still pending.

### Static candidate integrity — MONO-06 independent work (2026-12-09)

Actual root acceptance can export the same tested output with `--export-candidate`, and `node scripts/product-workspace.mjs verify PRODUCT` recomputes the bounded tree digest and checks a strict local candidate receipt. All five existing product acceptance jobs now export and verify their exact accepted output instead of rebuilding Language separately. Reject nested forbidden paths, source maps, oversized/deep trees, symlinks, unexpected receipt entries and changed bytes; preserve Design CSP as detached digest-bound evidence, not active provider configuration. Receipt records checkout commit, original lock digest, build/accept mode and requested browser; it is not a signature or release authorization. No app, dependency lock, paid service, deployment or original repository change. Exact CI pending; unified lock adoption remains separate.

Design candidate export: browser acceptance rebuilds the static site. Generate the detached CSP only after the last browser harness completes; bind its exact bytes in the receipt and reject altered header files. The detached file is not deployed or treated as provider enforcement. Earlier PR job results on a prior head are historical, not exact-head approval.

### MONO-02 to MONO-03 — exact mixed lock capture (2026-12-09)

PR #54 merged at fce78834476483f4a82db6452641c88fb5fce107 after 4/4 exact-head workflows passed. Run 48276085505/job 148206103721 passed all three builds, 148 IMGENGINE unit tests, 89 desktop Chromium tests, zero-storage probe, 287 Design unit tests, editor and Chromium/Firefox/WebKit export and CSP acceptance. Capture only the tested mixed lock and digest receipt as a three-day CI artifact after successful checks. No application source, native work or deployment. Frozen replay and full IMGENGINE browser coverage still required before root lock adoption. PR #55 integrates #54 and independently verifies static candidates. Notice review remains outstanding.

### MONO-03 — frozen mixed-lock replay and full IMGENGINE matrix (2026-12-09)

Stacked on #55 without restarting its acceptance: download only the exact same-run successful lock/receipt, verify checkout, Node/pnpm, policy and all four manifest digests plus lock length/SHA-256, and install frozen without resolution. Fresh strict audit and actual IMGENGINE static build/unit checks, then original mobile Chromium, isolated Firefox and isolated WebKit browser matrix in three separate standard Linux jobs. Preserve all assertions, per-test isolation and original source/lock; reject malformed/altered receipts and unexpected browser selection. No deployment or release approval. Exact CI pending; prior desktop/Design browser evidence remains scoped to its tested candidate.

### MONO-03C — exact verified lock intake (2026-12-09)

PR #55 merged 3509ba3d1f68f7ba42025b01714dc9cc9d0622d4, six workflows and all five independent-lock product acceptance jobs passed. PR #56 merged 5e98405de9468c7e87e2b52755534871bd0dbd2a, four workflows passed; run 48278234429 verified identical mixed-lock SHA-256 caed6a727b7663851b8201716dea8a31406136f1080c0590edbe843d35cf18ef in all three frozen replay lanes. Downloaded artifact 16270424530 independently matched archive, 279450-byte lock and receipt hashes. Pin exact verified evidence and retrieve only dependency metadata from the prior run with read-only permissions and fixed digest; bounded four-part transfer for committing durable lock bytes separately. No app source, secret values, environment output or fresh resolution. Temporary intake expires with its source artifact; remove transport workflow after durable commit. This is not production lock adoption or licensing clearance. Twelve notice leads remain open.

Permanent exact mixed lock: four-part intake run 48291696300 passed; reconstructed blob 5fbcc279f27c4110aca0bcbbba146b80ea034a72 exactly matches the independently downloaded ZIP's lock bytes. Store under migration/mixed-lock-verified/pnpm-lock.yaml, require pinned SHA-256/size/policy/manifests, and use only frozen install for both candidate and replay. Remove temporary intake script and workflow; no dependence on expiring earlier artifact or new resolution. Original independent locks/root lock untouched, actual frozen verification of durable input pending.

### MONO-04/05 — local product launcher with shared design system (2026-12-09)

Build a standalone local-review portal from the real shared CSS package, `node scripts/product-portal.mjs` (Node 24.23.0), output `dist/product-portal`. Three explicit loopback destinations on 4101/4102/4103; product previews must be independently started. No iframe, shared storage, JavaScript, analytics, external fonts, public destinations or deployment. Preserve separate origins and source baselines. Regression checks deterministic output, exact CSS and link allowlist; actual browser/device and product launch integration remain pending. This is the first real shared CSS consumer, not wholesale adoption by the imported apps or production navigation approval.

### MONO-05 — functional local product preview (2026-12-09)

PR #57 and #58 merged after 4/4 exact-head workflows each. For actual local preview, first export accepted artifacts using root product acceptance with `--export-candidate` and each pinned Node profile. Then `node scripts/product-preview.mjs serve all` opens the generated shared portal at http://127.0.0.1:4100/ and actual product previews on 4101–4103. Individual `serve PRODUCT` and `check PRODUCT` supported. Only verified accepted candidate bytes, separate loopback origins, strict host and route admission, no public listener, no metadata serving, original Language raw request policy, IMGENGINE exact compiled CSP, Design detached accepted CSP, no storage changes or provider deploy. Local snapshot is bounded by artifact limits; this is a diagnostic server, not production hosting. CI smoke now exercises actual exported candidates. Browser end-to-end portal navigation and physical device review remain distinct.

### MONO-03D — operational unified static build/export (2026-12-09)

Use Node 24.23.0 and `node scripts/actual-unified-workspace.mjs --export-products` to install the exact permanently pinned mixed lock once, audit, build and test all three actual web products, run original desktop IMGENGINE/Design browser checks plus retained Language writing, offline-update and Office checks, and export bounded candidates under `dist/unified-products`. Linux browser and LibreOffice/poppler/fonts prerequisites required. `node scripts/unified-product-export.mjs` verifies all three static digests, detached Design CSP, lock/policy/manifest identity and scoped evidence. CI uses this actual operator command and retains the existing full frozen browser replay. Export receipt scopes IMGENGINE desktop to this exact output; separately replayed browser builds do not prove byte-identical artifacts. No root/original lock overwrite, no native build, no production authorization. This is the operational single-lock candidate path; canonical root adoption remains a reviewed migration, not inferred from these tests.

### MONO-05/06 — unified export navigation and exact notice leads (2026-12-09)

Explicit `node scripts/product-preview.mjs serve all --unified` uses verified `dist/unified-products` only, no fallback to other artifacts. Verify the actual in-memory snapshot bytes as well as on-disk inventory. Unified CI opens all three real products through the shared portal in Chromium at 360px, checks response policy and local network scope, and closes all loopback listeners. This is navigation smoke, not a new full browser/accessibility acceptance claim. Exact 543-package notice census with 531 conventional notices and 12 missing-conventional leads from run 48292115649/job 148261999076 bound to permanent lock; future identity drift fails closed. Review and actual redistributed obligations remain outstanding; no blanket clearance. No app source or canonical lock mutation, no C/Rust or deployment. Fresh CI required.

### MONO-06 — exact upstream notice evidence for all twelve leads (2026-12-09)

Reuse nine immutable historical upstream source records and add three exact-version leads: @polka/url 1.0.0-next.29 and sirv 3.0.2, matching package manifests and root MIT text plus package README; Rolldown Linux binding 1.2.19, matching family version and root/third-party license texts. Verified public upstream commit and blob identities; new read-only CI checks all twelve record identities, manifest versions and notice blobs with bounded public fetches and no raw text logs. No proof of npm tarball provenance, binary redistribution terms or artifact-level clearance. Prior is-reference/tr46 incomplete notices remain unresolved, as do actual redistributed identities and copyright obligations. No original application or lock change. Fresh exact CI required.

Upstream evidence CI run 48296727127/job 148278007067 stopped at a syntax error in the new synthetic test declaration (`lockSha256` initializer). Corrected the initializer only; all negative assertions and exact upstream checks retained. Earlier failure is not evidence of license clearance or of an upstream mismatch. Fresh exact-head CI required.

Upstream evidence run 48297111062/job 148279353355: synthetic tests 2/2 passed, Cloudflare exact upstream record verified, then the validator rejected the legitimate scoped manifest `npm/@esbuild/linux-x64/package.json`. Accept a bounded literal @scope path segment only; continue rejecting traversal, percent encodings, URL delimiters and empty segments. Added positive scoped-package and negative alias tests. No notice checks bypassed. Fresh CI required.

### MONO-07 — offline Cloudflare Workers Static Assets packaging (2026-12-09)

From verified unified output, run `node scripts/cloudflare-static-preflight.mjs stage` then `node scripts/cloudflare-static-preflight.mjs verify`. Stage all three independent origins under `dist/cloudflare-review/`, retain exact static bytes, apply Design's detached tested CSP as `_headers` with explicit noindex, validate Free asset bounds and provider header limits, bind source receipt and resulting hashes. Generate assets-only `wrangler.json` per product, no runtime entrypoint, binding, routes, credentials, public workers.dev or preview URLs. Candidate names are proposals only, not checked or reserved. Use 404-page only when actual 404.html exists, otherwise none; no catch-all SPA fallback or public deployment. Cloudflare docs reviewed 2026-12-09: https://developers.cloudflare.com/workers/static-assets/ ; https://developers.cloudflare.com/workers/static-assets/headers/ ; https://developers.cloudflare.com/workers/platform/limits/ . Offline config checks are not Wrangler/provider acceptance. No paid services, no publication; actual redistribution, provider account verification, routing/CSP acceptance and exact authorization remain gates. Fresh CI pending.

### MONO-06 — bundled browser dependency evidence (2026-12-09)

PR #61 merged 82fcfc8312877c5942743d57927a3de70a755a49 after all five workflows passed, including unchanged WebKit retry. PR #63 candidate job 148281473352 passed offline provider package stage/verify for all three actual products. Add Vite 8.4.1 bundled-license evidence: use existing IMGENGINE Markdown notice output and enable JSON notice output in temporary Design candidate config only; read final exported report bytes, bind exact static digests, reconcile exact reported identities to installed package census, and retain bounded metadata-only CI artifact. No application source/lock mutation, no raw notice text logs, no publication. Vite's build.license is chunk-module evidence (https://vite.dev/config/build-options#build-license), not full attribution; CSS/copied assets/generated or vendored code/fonts/data and Language direct static source require separate review. Absence from report cannot classify a dependency as build-only. Fresh exact-head CI required; unresolved actual redistribution obligations remain.

### MONO-06/07 — exact release asset lineage (2026-12-09)

PR #62 and #63 merged (7da5e662bd49269640aaa9be6e6947872e196202 and 1b3eae0d3fabd8a65a03f3c55f25616d8ac8050e) after 5/5 and 4/4 workflows respectively. Add per-file provenance metadata for actual verified unified assets and bind it to the offline provider receipt. Every Language public file must match the complete imported public source path and Git blob; IMGENGINE/Design direct public matches are distinguished from generated/unmapped files, CSP and license reports. Do not infer ownership, complete dependency attribution or redistribution clearance from a match or category. Store bounded metadata only in a three-day CI artifact; no public application archive, account changes, native work or deployment. Commands `node scripts/release-asset-provenance.mjs write` and `node scripts/release-asset-provenance.mjs verify` require existing verified unified/provider outputs. Exact CI pending.

### MONO-04 — first shared design-system integration into an actual imported editor (2026-12-09)

PR #64 merged at 4d9974076ef9ffc97415076c3265ad28ef8aeb60 after 4/4 exact-head workflows. PR #65 candidate run 48299725992/job 148288471950 verified all 18 Language direct files exactly, Design 15 generated/unmapped + 1 generated report, IMGENGINE 78 generated/unmapped + 1 security policy + 1 report. Implement actual Design editor shared CSS focus-token adoption in temporary unified export staging only: exact imported page blob, three reversible replacements, existing root-linked @product-platform/design-system/tokens.css, explicit light theme, same 3px outline and unchanged other source bytes. Keep all original Design unit/browser tests and add real computed-style/focus-visible assertion during unified navigation. No dependency resolution or manifest changes, no original source mutation, no full shared UI adoption claim. Canonical source migration remains separate. Fresh CI pending.

### MONO-03 — durable exact workspace profile and root operator commands (2026-12-09)

PR #65 merged 21d8e4cfb28e8ce9c49b29bb4c994cf73fb3eb5c after 4/4 workflows. Store the exact four verified mixed manifests and JSON-encoded workspace policy under migration/mixed-lock-verified/workspace-profile.json; bind their serialized hashes to existing permanent pin, assert root dependency and engineering target consistency, then materialize only inside disposable build staging. Remove redundant rejected homogeneous-profile reconstruction and live registry version queries; retain exact installed Nuxt dependency range and router version assertions, frozen lock, fresh audit, notice and full browser checks. Root `pnpm run product:profile:verify`, `pnpm run product:unified`, `pnpm run product:unified:verify`, `pnpm run product:preview`, `pnpm run product:provider:stage`, `pnpm run product:provider:verify` expose existing reviewed workflow. No new dependency resolution, canonical root lock replacement, original app modification or deployment. Fresh exact-head CI required; this is durable candidate profile cutover, not final canonical migration.

### MONO-03 — canonical root workspace cutover (2026-12-09)

PR #66 merged 167f26ab811dc38f1981ba9404d0cb1f2a6252ae after all four workflows passed. PR #67 actual candidate 48302450167/job 148298023024 passed durable profile input checks, actual build/export, shared focus and asset provenance. This cutover proposes the exact verified mixed lock at root `pnpm-lock.yaml`, the pinned root workspace policy and three canonical application manifests. Root installs use one frozen lock; the seven prior root and app manifest/lock/policy blobs are retained under `migration/original-workspace/`, never resolved or changed. All 261 historical source records remain verified against original bytes, with 259 canonical app files (three nested dependency files removed, one Language manifest added). Existing isolated acceptance reconstructs exact historical files in disposable directories from verified current/archived paths; canonical unified acceptance copies only tracked packages and verified source bytes, not installed node_modules. Root installed checks verify Nuxt 4.6.4/4.7.1, shared Vue and IMGENGINE router 5.4.0. Run `pnpm run product:root:verify` and `pnpm install --frozen-lockfile --ignore-scripts` in Linux. No new dependency resolution, native compilation, external repository change or deployment. Exact-head CI and review required before merge; retain original branch history and rollback via revert if incompatible. Provider and redistribution clearance remain open.

Canonical root initial run: migration bootstrap and shared workspace CI passed, including actual frozen root install and CANONICAL_ROOT_INSTALL_PASS (148304012564). Legacy standalone imported IMGENGINE/Design jobs failed because their direct cp still copied canonical manifests without old locks (48304157557/48304157337). Correct both staging paths to reconstruct exact historical blobs with copyOriginalProduct before original pnpm installation; scan restored exact IMGENGINE 134-file source instead of the changed live manifest. No tests or audit requirements removed. PR #67 independent WebKit shard 54/89 navigation timeout in run 48302449916; requested failed-job retry, original test unchanged. Fresh CI required.

### MONO-04 — canonical Design shared focus and browser license report (2026-12-09)

PR #67 merged. PR #68 corrected standalone IMGENGINE/Design acceptance workflows both passed, as did the canonical root installed dependency checks, migration bootstrap, shared security and engineering continuity. Promote the previously verified Design focus adaptation to the actual canonical `apps/design-platform/web/pages/index.vue` (exact adapted Git blob 7306828d0b40f4180bc2c11b75da0cbc7e649318) and browser license configuration to `nuxt.config.ts`. Archive two exact originals, increasing the archive from seven to nine; retain all 261 historical source records and 259 canonical app paths. Verify the two exact reversible transformations against archived bytes before building. Unified candidate staging now copies canonical tracked app files, not reconstructed originals plus temporary source overlays; independent legacy acceptance still restores exact original files. No dependency changes, no native compilation, no new paid services, no publication. Fresh full CI and source adaptation review required; canonical Design changes are not a general shared-package migration or redistribution clearance.

### MONO-06/07 — consolidated release review (2026-12-09)

PR #68 merged 4a0202a43bccd094d0d7fc3a0cdeb3c515e89d8d after 8/8 exact-head workflows. From a clean checkout with fresh `pnpm run product:unified` output, `pnpm run product:release:review` stages offline provider packages, recomputes asset provenance and produces `dist/release-review.json`; `pnpm run product:release:verify` recomputes and compares all evidence. Reject stale checkout, changed report bytes, mismatched artifact/provenance/receipt hashes and existing outputs rather than deleting them. Re-parse actual bundled license output; retained installed notice presence is build-time evidence only. CI emits bounded metadata-only review artifact, no deployment or actual public application archive. All owner rights, final exact CI, physical-device, Cloudflare account and explicit publication gates remain. The report cannot authorize deployment. Fresh exact-head CI required.

### MONO-06 — actual asset format and rights inventory (2026-12-10)

PR #69 merged at 2b3e16583187b03fcff8e4070e73fdb0d0639b44 and #70 at 0b2d237a0a2ebd217472c921dfcc5af60a02de9b after six exact-head workflows each. Run 48306585531/job 148312454227 verified consolidated review, zero known advisories, 16 IMGENGINE and 14 Design Vite-reported identities with zero recorded text gaps, and all three frozen replay lanes passed. After the consolidated review, `node scripts/asset-rights-inventory.mjs write` and `node scripts/asset-rights-inventory.mjs verify` recheck exact asset bytes and bound review, classify selected signatures and extensions, and emit per-file pending rights tasks for fonts, WASM, images, data, documents, code and unclassified files. No content or notice text uploaded; only bounded metadata. Signature matching is not validation or licensing clearance. No new dependencies, native build or provider calls. Fresh exact-head CI required.

### MONO-07 — staged provider package local HTTP verification (2026-12-10)

After `node scripts/cloudflare-static-preflight.mjs stage`, run `node scripts/provider-package-http.mjs`. Reuse the exact verified in-memory snapshot and header admission; serve each actual staged file over an ephemeral loopback HTTP server, compare bytes and SHA-256, require candidate CSP/noindex/nosniff/no-store, deny metadata and missing paths, reject POST, and verify package receipts before and after. Tests cover exact synthetic assets and unsupported file rejection; actual candidate CI required. This exercises local diagnostic HTTP behavior, not Cloudflare route normalization, edge caching, actual account settings, Wrangler or provider acceptance. No provider calls, production listener, native work, dependencies or deployment.

### MONO-04 — canonical IMGENGINE shared focus (2026-12-10)

Adopt the existing shared design-system dark focus token in the actual IMGENGINE app shell with an explicit opt-in theme and a direct tracked workspace CSS import. Preserve the existing background, typography, controls, 3px outline geometry, browser-local behavior and all dependency versions. Archive original app.vue blob 42ade704e152c14d9ef02ad8523380ec15851f33; canonical validation checks the exact three reversible replacements and all historical source records. Add actual keyboard focus/computed style check on the skip link in unified Chromium navigation. All previous original and unified acceptance remains mandatory. No new dependency resolution, native build, external repository changes or deployment. Fresh exact-head CI required.
