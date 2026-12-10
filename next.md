# Migration task registry

Status at bootstrap (2026-12-07): original repositories canonical, destination public at inspection. No source imported, no deployment.

| ID | Status | Acceptance |
|---|---|---|
| MIG-01 | Observed | Destination exists; private visibility still required |
| MIG-02 | Partial | Baseline tree inventory done; full history secret/LFS/licence review pending |
| MIG-03 | Prepared | Exact source commits and tree IDs pinned |
| MIG-04–07 | Scope revised, blocked | Allowlisted web-only migration and per-path parity; private visibility + rights/security gates |
| MIG-08 | Pending | Inventory branches, tags, releases, PRs, issues, assets and original workflow evidence |
| MIG-09 | Prepared | Bootstrap governance and read-only CI |
| MIG-10–11 | Pending | Independent web build parity and pnpm workspace; native integration deferred |
| MIG-12–13 | Pending | Evidence-based shared UI/utilities/engine extraction |
| MIG-14 | Pending | Root dependency-aware product workflows, required checks and isolation |
| MIG-15–17 | Pending | Three independently verified static candidates, release and security acceptance |
| MIG-18–20 | Blocked | Explicit cutover approval, canonical-source switch, retain/archive originals only after acceptance |

### Parallel preparatory task — DEP-01
Candidate dependency standardization probe: pnpm 12.26.0, Nuxt 4.7.1, Vue 3.5.47. See docs/architecture/DEPENDENCY-STANDARDIZATION.md. Existing source pins unchanged; resolution/frozen-install passed 3/3 (PR #3, run 47806820948). Product build acceptance and root workspace remain gated. Destination privacy and historical scan blockers are not cleared by this task.

### DEP-02 — Combined workspace rehearsal
Verified rehearsal: root catalog, override reconciliation, shared lockfile and synthetic UI linkage passed (PR #4, run 47807547193). See docs/architecture/WORKSPACE-REHEARSAL.md. Real builds and source migration remain blocked/pending.

### DEP-03 — Development toolchain rehearsal
Prepared synthetic TypeScript/Vue typecheck, Vitest and Chromium smoke with pinned candidate versions. Verified 4/4 checks; PR #5 merged. DEP-04 native-toolchain plan superseded by browser WASM-only owner decision.

TypeScript 7.0.2 failed vue-tsc 3.4.1 in run 47809336704: ERR_PACKAGE_PATH_NOT_EXPORTED for typescript/lib/tsc; pnpm also reported a peer mismatch. Retest with TypeScript 6.0.3 (existing Design pin), strict peer checks, and unchanged Vue typecheck. The first temporary resolution also auto-generated minimumReleaseAgeExclude entries for newly released Volar/Vue tooling; these are not approved production exceptions. Review them before any production lockfile adoption. No source pins changed.

### DEP-04 — Browser WASM (revised)
WAT assembly and Node/Chromium smoke passed (PR #6; run 47810576878; all three checks passed). C/Rust/Cargo/wasm-pack excluded; no native integration until explicit owner direction. Design existing Rust-generated WASM dependency requires verified replacement or prebuilt artifact; do not remove build hooks blindly. Full-tree import suspended; new web-only scope manifest required. See docs/architecture/BROWSER-WASM.md.

### MIG-04A — Web-only scope inventory
Verified exact metadata inventory (PR #7, run 47811709733); full-history PR #2 closed unmerged. Source import not authorized; dependency closure, rights/security and private destination remain gates. See docs/architecture/WEB-MIGRATION-SCOPE.md.

### MIG-04B — Web dependency review
Provisional dispositions for all 219 held entries, 11 observed edges, per-product build contracts verified (PR #8, run 47812794890). CI validates metadata coverage only. Actual dependency closure, security/rights, private transfer and application build tests remain pending. See docs/architecture/WEB-DEPENDENCY-REVIEW.md.

### MIG-04C — Scoped local transfer
Implemented and merged PR #9 (4/4 checks): fail-closed local transfer, exact blob and mode parity, SHA-256 receipt, synthetic CI. Actual reviewed plan, private destination, scoped security/rights and dependency closure remain required. No actual source transfer. See docs/architecture/SCOPED-TRANSFER.md.

### MIG-04D — Transfer CLI regression tests
Merged PR #10 (2/2 checks); added synthetic CLI integration scenarios for privacy changes, approval, stale source, tree membership, tampered bytes and scanner failure. Actual review and private transfer remain blocked. No live source retrieved.

### MIG-04E — Source baseline refresh and readiness
IMGENGINE advanced two documentation-only commits; active pins and per-file metadata refreshed. No candidate code changes. See docs/architecture/SOURCE-READINESS.md. Next gate is actual private scoped security/rights/dependency review and local transfer; do not generate more synthetic-only milestones to imply migration completion.

### WEB-01 — Shared browser WASM package
Merged PR #12 (2/2 checks, run 47815891116); new reusable WASM runtime and browser tests passed. No product adoption. Owner defers private visibility; source transfer gates remain unchanged. See docs/architecture/SHARED-BROWSER-WASM.md.

### WEB-02 — Shared design system
Implemented scoped CSS tokens, light/dark/auto themes, responsive primitives and Chromium acceptance checks. Merged PR #13 (2/2 checks, run 47816631525). No product adoption; private transfer remains gated.

### WEB-03 — Shared Vue UI
Implemented six source components with typed props/models/events, CSS integration and browser test harness. Merged PR #14 (2/2 checks, run 47817624519); typecheck and Chromium passed. Next: bounded browser file validation, then independent workspace registration and affected-package CI. No product adoption.

### WEB-04 — Browser file screening
Implemented initial bounded header screening for five image/PDF formats. Merged PR #15 (2/2 checks, run 47818369322); unit and Chromium passed. No parser/decoder or product integration; private transfer remains gated.

### WEB-04A — Actual shared workspace
Four packages registered with root catalog and local links; aggregate dependency-aware CI prepared. Merged PR #16 (8/8 checks, aggregate run 47819741073); frozen root lock and local links verified. No application transfer or deployment.

Root lock generation rejected six automatic release-age exceptions; strict policy enabled and vue-tsc 3.3.14 selected for retest. No exceptions approved.

Generated strict-age root lock candidate from run 47819480646; committed exact generated bytes for frozen install verification. Legacy checks retained pending branch-protection visibility (403).

### WEB-05 — Shared Web Worker execution
Implemented dedicated worker lifecycle, binary protocol, cancellation/timeout and bounded concurrency. Registered fifth package; merged PR #17 (2/2 checks, run 47820467349), unit and Chromium passed. Next: browser storage and bounded image processing. No product integration or transfer.

### WEB-06 — Shared browser storage
Implemented explicit versioned IndexedDB JSON records, bounded transactional writes, namespace and deletion. Sixth workspace package; merged PR #18 (2/2 checks, run 47821328289). Next: bounded browser image decoding/processing. No application adoption or transfer.

### WEB-07 — Shared image tools
Implemented bounded PNG/JPEG decode and PNG/JPEG/WebP encode, crop, resize, rotation and quality. Seventh package registered with file-validation dependency. Merged PR #19 (2/2 checks, run 47822535387). Next: worker-backed adapter and reuse assessment. No product adoption or transfer.

### WEB-07A — Image worker adapter
Implemented adapter using shared worker lifecycle and image transforms; merged PR #20 (2/2 checks, run 47823285490). Reuse-first checkpoint: inspect existing photo-sheet/PDF/document contracts instead of duplicating working features. Actual source transfer remains gated. No product adoption.

### MIG-05 — Reuse-first private cutover roadmap
18 existing feature/test references inspected and pinned; IMGENGINE documentation-only drift reconciled. P0 metadata CI passed (PR #21, 10/10). P1 privacy; P2 security/rights; P3 closure/plan; P4 local transfer; P5 baseline PR; P6–P8 Language/IMGENGINE/Design acceptance; P9 incremental shared adoption; P10 artifact and CI; P11 approved deployment; P12 explicit cutover. Do not duplicate existing features. See docs/architecture/REUSE-FIRST-CUTOVER.md. No actual transfer or release.

### MIG-05A — Language writing candidate closure
Reviewed explicit 18 public assets, 18 test files and 10 tooling files, with notice/config and observed dependency edges. Merged PR #22 (7/7 checks). No complete dynamic closure, scan, rights clearance, source transfer or application acceptance. Next: IMGENGINE Free route/build review and Design validation reconciliation.

### MIG-05B — IMGENGINE Free candidate closure
Recorded 15 routes, 104 candidate/75 held dispositions and 149 observed references; explicit legacy and release boundary reconciliation. Merged PR #23 (8/8 checks). No complete runtime closure, scan, rights clearance or transfer. Next: Design Platform validation/build review.

### MIG-05C — Design Platform candidate closure
Recorded 62 candidates/9 held, 72 observed references, native-free validation candidate and storage policy conflict. Merged PR #24 (9/9 checks). No product build, parity, scan, rights clearance or transfer. Next: MIG-06 security/licensing evidence preparation and MIG-07 transfer guard hardening.

### MIG-06 — Security and rights evidence
19 pinned references, four unresolved historical findings, expired exception not inherited, fresh root all-dependency audit and negative tests. Merged PR #25 (10/10 checks; root audit zero known advisories). No current product scoped scan, rights clearance or transfer. Next MIG-07 transfer guard hardening.

### MIG-07 — Signed transfer guard
Implemented external owner-key signature and evidence binding, seven-day validity, aggregate bounds, explicit scanner config and deny-path tests. Merged PR #26 (10/10; 14/14 synthetic CLI scenarios). No real key/approval or source transfer. Next MIG-08 private execution preparation.

### MIG-08 — Local migration execution preparation
Added non-authorizing explicit-selection draft helper, signed-plan local receipt verification, synthetic tests and Ubuntu execution runbook. Merged PR #27 (10/10; 23/23 migration tests). Actual private review, current scan, rights/closure, owner key and approval, transfer and integration remain pending. Next: resolve concrete review gaps; no repetitive paperwork milestones.

### MIG-09A — Actual scanner acceptance
Shared scanner adapter, official release checksum verification and real scanner synthetic controls. Merged PR #28 (4/4; five actual scanner controls). Actual product scan and historical credential remediation remain pending. No source transfer. Next: concrete selected-content and rights review, subject to existing gates.

### MIG-09B — Local preapproval source scan
Historical logs aggregate only; alerts endpoint unavailable; all three source pins match. Shared retrieval and local-only selected-content scan with external clean report, no source promotion. Merged PR #29 (4/4; 33/33 migration tests). Actual product scan, historical classification/remediation and rights/closure still pending. Next actual private review and exact dependency/licensing reconciliation.

### MIG-09C — Product dependency reconciliation
Original lock diagnostics and temporary combined workspace frozen install/license metadata inventory. Merged PR #30 (9/9; run 47983167672). Original Design 35 reported advisories; candidate zero, 479 package identities, nine missing conventional notice filenames. No actual app builds, source transfer, licensing or release clearance. Address concrete findings before acceptance.

### MIG-09D — Dependency notice reconciliation
Added exact installed notice hashes and per-package missing-notice/registry leads, plus regression tests. Merged PR #31 (4/4; 470 conventional, four README leads, five upstream-required). Review actual missing notices and eventual redistributed artifacts; no blanket clearance. Actual source review, historical remediation and private transfer remain pending.

### MIG-09E — Upstream notice review
Nine gap records, five exact-version text leads, two family-version leads, two incomplete texts. Merged PR #32 (9/9 workflows). No artifact-level licensing clearance. Next prioritize actual selected-source review and private transfer, plus decision on original Design vulnerabilities; do not manufacture completion.

### MIG-09F — Actionable original dependency advisory diagnostics
Prepared sanitized per-advisory identifiers, package identities, severity and version ranges for original nonempty locks; distinct package counts and existing threshold preserved. Merged PR #33 (4/4 jobs, run 47992590223): original Design 35 advisories across five packages, 1 critical/24 high/7 moderate/3 low; candidate zero. No remediation, original edits, transfer or release authorization. Next test a standalone dependency-only remediation candidate without altering canonical source.

### MIG-09G — Standalone Design remediation experiment
Prepared isolated fresh resolution retaining all six direct dependency pins, using reviewed pnpm 12.26.0 and node-forge 1.4.4 override. Strict peers/age, scripts disabled, frozen install, actual audit and five affected package version inventories. Merged PR #34 (5/5 jobs, run 47992910845). Original 35; standalone 24 (21 high, 3 moderate; no critical/low), tar and minimatch remain; combined zero. No original changes or app compatibility claim.

### MIG-09H — Standardized standalone resolution and parent leads
Compare isolated original-direct and reviewed standardized-direct pins under the same manager and override, record sanitized tar/minimatch parent manifest declarations, and verify actual fresh audit and frozen install. Merged PR #35 (6/6 jobs, run 47993370560). Both standalone variants 24 advisories; combined zero. Standardized standalone 473 identities vs 526 original-direct. No canonical changes, source transfer or release authorization.

### Active source drift — Design baseline blocked
Observed original Design main advanced from 5ff1cd427a0d9126d5f9e0c1c6c51d07d1d5795e to 89c108543b84eb54ef89f13220620d1982491cbc; compare lists 19 changed paths including web manifest, lock and editor browser test. Exact recursive comparison verified (PR #36, 3/3 jobs, run 47993895293): 19 changed paths, 3 held changes and 16 excluded; 151 to 154 entries. Keep old pins for historical evidence only until all active references and closure decisions are reconciled together. No actual migration while public. Next: verify new original security evidence and exact metadata, refresh all pins; proceed to real private review rather than new configuration experiments.

### Design baseline refresh — metadata and dependency re-audit
Prepared synchronized active metadata at 89c108543b84eb54ef89f13220620d1982491cbc / f2147df38ddaba52ebe38f2cb126a17b454d073f. Preserve 62 candidates and nine held paths; three changed held paths require actual closure review. Original #182 exact-head production JavaScript/Rust audit passed, not a strict Product Platform release clearance. Merged PR #37 (15 workflows/18 jobs, run 47994447139): original Design 7 (5 moderate, 2 low), both standalone variants 2 moderate minimatch, combined zero. Prior signed plans invalid; no source transfer, app build or deployment.

### Refreshed notice evidence binding
Compared all nine exact sanitized gap records from prior run 47983807746 and refreshed run 47994447139; records identical, lock/inventory digests differ. Merged PR #38 (8 workflows/11 jobs, run 47994811738): exact refreshed binding passed, all nine gap records matched; combined candidate zero advisories. Five exact-version, two family and two incomplete upstream notice leads remain review-only. Actual private source review and artifact redistribution evidence still required; no further repeated config-only experiments absent a concrete issue.

### Current critical path — P1–P4 (blocked)
Issue #39 tracks actual private destination, historical credential classification/remediation, exact selected-source review and signing/transfer. All three canonical heads match recorded pins at inspection on 2026-12-08. No additional speculative preparation milestone eligible absent changed evidence or a concrete defect. Owner decision remains deferred. Resume on actual private review evidence; then Language, IMGENGINE Free and Design acceptance in order. No release or cutover by implication.

### Engineering continuity mandate (owner direction 2026-12-08)
PR #40 merged a25eb9edd7dc7e5f19ed1303498ac6a49ae148f1 (2/2 workflows). New standard, structured blocked checkpoint, record verifier and regression CI merged in PR #41 (3/3 PR workflows and 3/3 integrated main workflows passed). All substantive work must remain reconstructable without chat history. No change to critical path issue #39; resume actual migration when owner-controlled evidence is available.

### Active decision — PUB-01 public-first portfolio (2026-12-08)
Owner declines private destination and paid GitHub plans. Private transfer lane issue #39 is deferred; no automatic source consolidation. Public shared workspace remains active, canonical original products continue independently with their own authorized changes and release gates. Prepared public portfolio configuration, import-boundary validation and manual live metadata check; PR #42 merged; all three PR and integrated main workflows passed. All three heads match current pins at inspection. Next: actual scoped canonical product acceptance (Language → IMGENGINE Free → Design), independent shared-package adoption only after parity, then individually approved Free static publication. A public consolidated monorepo requires separate explicit publication decision and reviewed security/rights/closure; no existing guard bypass. Do not invent speculative preparatory work.

### Independent product acceptance checkpoint (2026-12-08)
See docs/engineering/PORTFOLIO-ACCEPTANCE.md. Language 404/404, five named pending gates; IMGENGINE 12/12 current main, historical 80-file artifact still unapproved; Design prior static smoke passed with native-generated WASM, current native-free acceptance not established. Actual product-specific gates take priority; no original writes, no deployment, no repeated generic reviews. Next: resolve owner-controlled Language/IMGENGINE obligations, reconcile Design lane and scope a native-free profile. Documentation PR exact CI pending.

### Public portfolio — Design material source advancement (2026-12-08)
PR #43 integrated 3/3 workflows passed. Design main 07100cae537fd5aba05580dd128c44d9f22920e4 is 27 commits ahead of the private migration pin; #195/#198/#199/#200 merged, six exact-main jobs passed including native-free static acceptance. See [superseding observation](docs/engineering/PORTFOLIO-ACCEPTANCE.md#2026-12-08--superseding-design-portfolio-observation). Private transfer remains deferred; live drift guard must reject stale Design pin until full coupled inventory review. No partial pin update or source import. Independent Design privacy/storage and provider artifact/header acceptance remain next in its canonical lane; Language and IMGENGINE actual owner/release gates remain priorities. No new deployment, spending or native work. This documentation PR acceptance pending.

### WEB-07 follow-up — asynchronous image policy consistency (2026-12-08)

Actual shared-package defect: direct image transform read geometry/options again after async decode, allowing an in-flight output policy change. Capture invocation-time policy and independent crop values; browser regression covers changed crop/rotation/MIME and raised pixel budget. Exact-head and integrated CI pending. No changes to canonical products, private transfer, dependency pins or release authorization. Prior PR #44 merged at 6e868c107b9dc9d2d9b5936ccdaa585cacda6fdf; integrated workflows 48050330600, 48050330537 and 48050330454 passed.

### PUB-MIG-01 — public consolidation direction approved (2026-12-08)

Owner approved actual web-only monorepo consolidation. PR #45 merged at 41ee0f87d0c43cd9fa8d540b1140c3df96f0180d; exact-head three CI jobs passed. First Language 19-path runtime/license review set verified against live tree and connector blob identities; 88263 bytes. See [public migration contract](docs/architecture/PUBLIC-MONOREPO-CONSOLIDATION.md). Actual Gitleaks scan, historical finding remediation, rights/notice and dependency/test closure, distinct public promotion and exact signed authorization pending; no apps imported. Existing no-import and private-transfer guards remain active; next perform real local review rather than speculative shared packages. IMGENGINE Free then Design; original repos retained. No deployment.

### PUB-MIG-02 — public snapshot transfer controls (2026-12-08)

PR #46 integrated 3/3 workflows passed at 078d74f10f1b5bdc0cc11ddb6599b218055bcc2a. Implement distinct public CLI and signed receipt/index gate; require complete 48-record Language closure minimum, actual external review, trusted fingerprint (currently null), scanner and no overwrites. Existing private CLI unchanged. Synthetic acceptance pending exact CI; actual import still blocked on real reviewed evidence/key and local environment. Do not repeat preparation in lieu of actual scan.

### PUB-MIG-03 — actual Language source diagnostic

PR #47 integrated main 63b1e186da13e401ecfadd7aacd6f4d3104b5a08 passed three workflows (48053780069, 48053779978, 48053780095). Run real checksum-verified scanner on all 48 observed Language paths and original retained tests plus HTTP smoke in isolated temporary standard Linux runner. Exact-head results pending; no source import or owner key. Remaining mixed/research tests, root adaptation, rights and independent signing remain actual gates.

Initial exact-head diagnostic run 48054229823/job 147435448139: real scanner positive/negative fixtures passed, actual 48 selected paths/213796 bytes clean, inventory SHA-256 b6cd8a559a2584931a587b11292e93fcf74256a8d10e0a1ebbb9eb0141d9bd85. Original 16-file writing test process exited 0 but test-count parser failed on default reporter; HTTP smoke not reached. Explicit TAP reporter correction, rerun required. No source clearance or import inferred.

### PUB-MIG-04 — actual Language code import

PR #48 integrated 3/3 passed. 43 original Language files (159252 bytes) copied with verified Git blob/mode parity; import CI pending. Five mixed/root files retained in original only. Next: adapt omitted writing checks, reconcile offline/browser/Office acceptance; scan actual IMGENGINE Free and Design independently, resolve historical IMGENGINE findings and notices, reconcile Design drift. No deployment or original repository deletion.

PUB-MIG-06: actual Design baseline 84 exact already-public files (690521 bytes), independently matched source Git blob/mode/size before branch. Actual scanner clean twice (48056843232 and 48057379500), strict production audit zero on lock 9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0. Initial isolated diagnostic unit command failed; imported CI follows original canonical sequence (frozen install, Nuxt typecheck before Vitest), then static build, CSP, audit and browser regression. Do not merge until actual checks pass. Existing original web package/lock retained in isolated diagnostic, root unified dependency integration pending. Owner-authorized already-public snapshot scope only; exact scanned inventory and index enforced. Original SVG reference fixtures use local system fonts and simple generated geometry; no vendored dependency binaries, native code or general source relicensing. Preserve source provenance, original notice and rights obligations; no legal certification, deployment or automatic storage migration. IMGENGINE held because real scanner reported one generic-api-key finding in a test file; no suppression or raw value disclosed. Separate PR #50 remains diagnostic and blocked.

Imported Design first CI 48058044774/job 147448576145: exact parity, frozen install, typecheck, 287/287 original tests (26 files), 8/8 guard tests, scoped minimatch probe and 15-file static build (297877 bytes, no source maps) passed. CSP generation failed because browser installation was ordered after it; move CSP after original browser install and rerun all checks. No application code or lock changed.

PUB-MIG-07: actual IMGENGINE Free baseline 134 files (672690 bytes), 133 original exact blobs and one reviewed synthetic malformed-query test adaptation. Real Gitleaks confirmed single test UUID finding at exact known source blob, replaced only fixed synthetic query value with runtime-generated UUID retaining the rejection assertion, reran full scan clean (48058365179/job 147449679388; inventory c303abe28c69c19f0df5831b85d14a9bea0202a3acb50fff8beb141d085d7ac1), strict original-lock audit zero known production advisories, frozen install passed. Original isolated unit check failed before explicit static preparation; import workflow adds Nuxt prepare then retains selected original tests, guards, actual static artifact/notice generation and Chromium suite. 43 Language and 84 Design files retained; Design PR #51 merged ca41ec9e43a576e2cc677df8580c365c68e510a3 after 287+8 tests, static build, CSP and cross-browser acceptance. Exact source receipts enforce 261 selected paths; no C/Rust source/native compilation, credential history, backend or deployment. Original Adobe Core14 notice retained, PDF/font notice generation and artifact verification mandatory; no blanket relicensing or independent legal determination. Historical four potential IMGENGINE findings remain unresolved, deployment remains blocked. Original root and production release guards retained in canonical repositories; isolated original locks remain pending unified dependency reconciliation; desktop Chromium imported acceptance does not replace full multi-engine release matrix.

Imported IMGENGINE first CI 48059605736/job 147453934875: exact scan receipt parity, frozen install, Nuxt prepare, 148/148 original unit tests (22 files), 64/66 guard tests passed. Two concrete failures: stale opt-in parallel experiment expected 124 invocations despite explicit 89 Firefox and 89 WebKit shards plus two Chromium invocations (180); original matrix test expects a frontend directory basename. Correct the stale test title and count to 180, preserve exact shard assertions, verify original scanned bytes by reversible exact hash reconstruction, rescan all actual imported files before testing; isolate under frontend to preserve original path contract. No production behavior or dependency lock changed. Actual import has 132 byte-identical originals and two narrowly adapted tests.

## Central product workspace (MONO-01)

All three source baselines merged and integrated CI passed (Language #49, Design #51, IMGENGINE #52). Root product commands now run actual independently locked source from verified temporary copies, rather than exposing the original server/native package scripts. Run `node scripts/product-workspace.mjs list`, then `node scripts/product-workspace.mjs check PRODUCT`, `build PRODUCT` or `accept PRODUCT`. PRODUCT is language-platform, imgengine-free or design-platform. Use Node 24.23.0 for Language/IMGENGINE and Node 22.23.5 for Design. The exact original pnpm version is installed into an ephemeral directory without lifecycle scripts; frozen original locks and strict production audits retained. Builds export only audited static candidate files plus a digest record under `dist/PRODUCT/public` and `dist/PRODUCT/candidate.json` (refuses overwrites). No deployment. Design headers remain detached candidate diagnostics, not a production configuration. Source baselines remain unchanged.

Language acceptance runs the original already-scanned browser smoke blob (writing-only flag excludes its research invocation), original offline update lifecycle without legacy history migration, and LibreOffice synthetic roundtrip. Browser/Office tools must be installed locally first. IMGENGINE acceptance defaults to original four-project matrix, or explicit `--browser=desktop-chromium|mobile-chromium|desktop-firefox|desktop-webkit`. Design acceptance runs original native-free editor and cross-browser export. Explicit `--install-browsers` installs browser/system prerequisites (Linux, may require sudo); CI uses standard free public runners. Root CI runs Language and Design acceptance and mobile Chromium supplement; original desktop workflow remains. Remaining Firefox/WebKit IMGENGINE full matrix and history-based Language scope migration, single root dependency lock and shared package adoption remain separate work, not silently claimed. Different exact Node/pnpm profiles retained until a unified lock can be resolved and reverified. No source license change, historical credential remediation or public production authorization.

First root CI 48061457090/job 147460302737: Language 74/74 tests, shell integrity and HTTP smoke passed. Original browser harness accepts zero arguments or an explicit loopback-origin pair, not a writing-only flag. Retain its original scanned blob unchanged in root, remove only its final research invocation in the temporary stage and run zero arguments; all writing assertions remain. Root matrix now also executes all 89 individual Firefox and 89 WebKit tests using original one-test process isolation, plus mobile Chromium. Exercise real candidate export for Language. No deployment or release claim.

MONO-02: actual single-lock candidate using the three imported source trees (not only manifest rehearsal). Temporary unified pnpm 12.26.0 workspace with seven shared packages, Nuxt 4.7.1, Vue 3.5.47 and existing approved diagnostic dev targets; preserve both products' existing security overrides, strict peers/release age, no lifecycle scripts or new waiver. Freeze generated candidate lock, validate local workspace links and direct versions, strict all-dependency audit, installed notice inventory and actual web product unit/static build tests. Root and original apps remain unchanged. A successful candidate permits exact lock capture for separately reviewed adoption; failure blocks promotion. No production deployment or native build.

Actual common-lock run 48062521827/job 147464000923 passed: one 208699-byte lock, SHA-256 4aafbea209bddd9e476f19bd253000e05079b8891b7efa5b4a2586f8c957352b; 479 installed package identities, 470 conventional notices and nine missing conventional notices, all-dependency audit zero known low/moderate/high/critical findings; actual source unit/static builds passed for all three apps (18 Language, 81 IMGENGINE, 15 Design files). Capture exact lock as migration/unified-workspace-candidate/pnpm-lock.yaml, bind policy/manifest hashes and re-run frozen actual builds plus original IMGENGINE desktop Chromium and Design cross-browser parity. Root lock remains untouched; nine notice leads need review, full IMGENGINE new-lock browser matrix pending. Candidate cannot be represented as production-ready.

Captured common lock browser run 48063150909/job 147466154082 failed 15 existing IMGENGINE zero-storage assertions: observed local/session/IndexedDB counts [0,1,0] rather than [0,0,0]. Keep current production-source locks; no approval or changed assertion. Add a fresh synthetic loopback browser probe recording only framework-shaped storage key names and sanitized callsite (no values, no image data), then rerun original desktop tests unchanged. Design browser stage was not reached. Investigate and resolve exact dependency-induced behavior before any root lock adoption.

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

### MONO-06 — PDF worker and embedded font metric notice evidence (2026-12-10)

Correct an actual consolidated-evidence coverage gap: IMGENGINE's imported `prepare-free-static.mjs` already emits five exact PDF worker dependency notices, fourteen font metric notices and a copied Adobe Core14 attribution file. The main Vite Markdown parser previously ignored the appended headings and included the worker suffix in the final main notice hash. Separate the main and appended report sections, enforce the exact worker name/version/license inventory, reconcile worker identities with the frozen installed census, verify fourteen named metric notices and the exact imported Adobe attribution blob, and bind separate digests in consolidated evidence. Actual static files, PDF behavior and original notices remain unchanged. Synthetic tests cover missing/changed notices, identity, metric and attribution drift. The latest PR #71 candidate job 148834192395 passed 114-file asset inventory and archive 16358466336 independently matched SHA-256 3cc58cdd1b85a4eee73cc969c62fbbb05412ab9e0bc101febd3d93e39f0a46c2; main notice archive 16356599226 independently matched SHA-256 fa2a389d6acf14c4792fd5e64f75b0ce4023de8ce67b42754d28b174e0e4c54e. Those previous records are scoped evidence, not current-head proof or legal clearance. Fresh actual CI required. No dependency changes, native work, paid service or deployment.

### MONO-04 — canonical Language Platform shared focus and offline integrity (2026-12-10)

Derive the two existing focus-ring values from the shared design-system light/dark palette without adding an external stylesheet, network request or public file. Canonical `style.css` retains its original layout, palette and forced-colors rules except the two focus values. Increase the offline shell version v29 to v30 and regenerate the two changed cacheable asset digests in the integrity manifest; archive all three originals. Exact canonical transformations and existing full shell integrity, offline update, writing/Office acceptance remain required. Asset provenance explicitly distinguishes three canonical adapted files from the other exact historical public files, rejecting any unexpected byte change. Add actual light/dark computed focus checks in unified navigation. No user-data storage, lock change, native build, provider calls or release clearance. Fresh exact-head CI required.

### MONO-05/07 — actual static route and internal navigation acceptance (2026-12-10)

Require exact expected HTML route closure: fifteen IMGENGINE pages, one Language page and one Design page; distinguish explicit generated fallback documents from navigable routes. In unified Chromium acceptance, visit each expected route on its separate loopback origin, require successful HTTP response, CSP/noindex, document title and main heading, check internal navigation targets and same-page fragments against the verified static snapshot, never open mailto links, and reject unknown/API/config routes. Existing network isolation and browser error checks remain mandatory. This is actual local route evidence, not Cloudflare edge behavior or production approval. No app source changes, external network requests, native build or new dependencies. Fresh exact-head CI required.

### MONO-05/07 — explicit-origin hosted portal review (2026-12-10)

The existing loopback launcher remains unchanged by default. Add hosted review rendering with exactly four distinct canonical HTTPS DNS origins (portal plus three independent products), supplied through an explicit JSON file, no path/query/credentials/port, and no implicit production address. Run `node scripts/hosted-portal-review.mjs stage /path/to/origins.json` after verified provider staging; `node scripts/hosted-portal-review.mjs verify` recomputes exact static bytes, configuration and provider receipt binding. Output `dist/hosted-portal-review` contains a five-file static portal, review-only assets config with workers.dev/preview disabled and metadata receipt. CI uses `.invalid` fixture origins only; no network or upload of generated public files. Noindex retained, no release permission. Separate origins preserve service-worker and storage isolation; real names, DNS, provider settings and publication remain separate owner decisions.

### MONO-07 — four-site exact HTTP and one-command local review preparation (2026-12-10)

Extend exact staged HTTP verification to the hosted launcher: verify its bound receipt, serve all four public files byte-for-byte, protect its policy/configuration/receipt and missing paths, then recheck the original receipt. CI uses only reserved fixture origins. Add `pnpm run product:release:prepare -- /absolute/path/to/origins.json` as a fail-closed local operator sequence for a clean checkout with no existing dist and pinned Node v24.23.0. The explicit four-origin JSON belongs outside the repository. Existing local outputs are never removed automatically. This runs the actual frozen dependency build, local browser candidate, consolidated rights evidence and hosted package staging; it does not run the entire independent frozen browser replay matrix, contact Cloudflare, authorize publication or execute deployment. Use Linux/container environment with required browser/Office prerequisites. No dependency changes, no artifact binaries uploaded, no paid service. Exact-head CI required.

### MONO-07 — hosted launcher real-browser origin isolation (2026-12-10)

Build the exact four provider review packages in a disposable scratch directory from the verified unified export. Serve only those in-memory snapshots over loopback and intercept the four reserved HTTPS `.invalid` fixture origins inside an isolated Chromium context; refuse any unexpected request. Click each actual hosted launcher destination and verify exact navigation, noindex/CSP, responsive launcher, empty referrer and isolated synthetic sessionStorage marker. No DNS lookup or provider request, no service worker registration in this test context, no user content. Recompute all package receipts after browser exercise and remove only the owned scratch directory. Add explicit command delimiter handling to the operator entrypoint. These are simulated HTTPS-origin browser checks, not actual provider or physical device acceptance. Fresh exact-head CI required.

### MONO-04 — shared action sizing in actual IMGENGINE and Design editors (2026-12-10)

Extend existing deterministic archived-source adaptations: IMGENGINE primary/secondary actions use `--pp-control-min` with the existing 2.75rem fallback, and Design directional movement controls now use the same 2.75rem minimum instead of 34px. Actual canonical Design blob fd7151ed3d19539ff0b8b8ecee1076c0781f7967 is pinned by exact-source tests. Preserve all original archived files, lock, routes and application logic. Unified Chromium acceptance checks real PDF creation button and Design Move up button computed minimum height and rendered height after adding synthetic text. This is targeted accessibility improvement, not universal WCAG certification. Full original and unified CI required. No provider calls, native code, new dependencies or release.

### Integration reconciliation — hosted origin and shared editor controls (2026-12-10)

Preserve both independently implemented branches by merging hosted-origin head 104befee20e89d263202e776f8beb111bfe859c8 into shared-control head b55a077fd2b742396e35eadf544a87c85c2dee04. Retain exact shared editor source/test blobs and both hosted package and browser acceptance implementations, append all governance records without dropping either history. Prior candidate jobs 148846096358 and 148846215044 passed four-site HTTP and shared control verification respectively. These are prior-head results only; fresh combined-head CI and ordered parent merges remain required. No deployment or dependency changes.

### MONO-06 — actual Design local-data disclosure (2026-12-10)

Add an accessible, native same-page details disclosure in the maintained Design editor, accurately distinguishing browser autosave (including background images), exported files, shared-device risks, and browser-settings removal guidance. No deletion control or automatic deletion is introduced; users must preserve any wanted design before clearing site data. Candidate behavior notice only, not final legal terms. Keep the exact original archived page and extend its reversible deterministic adaptation, pin canonical blob a9da448cc7620fa8aebdce37d1ed3ccee75c212b, and test opening/closing the disclosure with a synthetic autosaved design without altering saved bytes or navigating away. Existing original and unified acceptance mandatory. No new storage, dependency, paid service or publication. Fresh combined-head CI required.

### MONO-07 — fixed origin input and exact four-site review closure (2026-12-10)

Snapshot validated origin JSON before the long build into an owned temporary directory; use that immutable input for hosted launcher generation and confirm the final receipt matches the initial mapping. Clean only the owned temporary input directory. Add exact four-site final review record binding recomputed application release and rights records and the hosted launcher receipt, all four origins and provider static hashes, plus five pending launcher asset rights rows. Keep noindex, publicationAuthorized=false, no DNS/provider calls and no legal approval inference. CI retains metadata-only final review, with synthetic and real exact-head acceptance required. No new dependencies or native builds.

### MONO-04 — direct canvas and tools navigation (2026-12-10)

Add two native in-page editor shortcuts with shared 44px minimum height and focus tokens, focusable named destinations on the existing canvas and tools, and wrapped responsive layout. Native anchors do not replace, reset, export or save the design. Preserve print hiding of the topbar and exact reversible canonical source adaptation; pin canonical blob d141f3326799015fe1c89c49592a1ff67f8daf26. Verify real Chromium keyboard activation, fragment/focus destinations, rendered size and unchanged synthetic autosave; full original and unified acceptance required. No new storage, dependencies, native build, paid services or publication.
