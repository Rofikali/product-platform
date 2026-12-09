# Global engineering instructions

This is a staged migration candidate. Do not treat it as canonical until cutover is explicitly accepted. Follow nested product instructions after import, resolve conflicts explicitly, and do not rewrite imported source history.

Use specification-led, harness-driven, dependency-aware engineering. Keep changes bounded, review exact-head evidence, and update README.md, AGENTS.md, skills.md, next.md and applicable architecture/security/release records for substantive changes. Reuse existing documents instead of duplicating them.

Never push to an original source repository, force-push, squash/rebase the history-import PR, archive originals, change visibility, configure billing, create production credentials or deploy as part of source import. The destination must be private before import publication. Security findings block import; do not suppress them without documented review. Preserve source licence notices and provenance; no blanket relicensing. No source-code or secrets in logs or evidence reports.

Keep initial static products independent: IMGENGINE Free, Language Platform and Design Platform. Pro/Studio and research are not production scope. No C/Rust/Cargo/native compiler or FFI development or build/test jobs now. Browser WASM remains allowed through WAT or reviewed prebuilt artifacts; do not build native code to generate WASM. Preserve existing originals; no full subtree import under the narrowed active scope. No paid services without owner authorization. CI must fail closed on unknown dependency impact. Original workflow definitions under product directories are inert until deliberately ported to root workflows.

Use exact tested stable dependency pins and preserve current product release evidence. While the destination is public, only already-public dependency configuration files may be probed transiently; do not import source/history. Never treat candidate dependency resolution as full product acceptance.

Shared workspace experiments while public must use only already-public configuration copies and synthetic fixtures; no source import, no application scripts or deploy. Unknown dependency-policy conflicts must stop the rehearsal.

Do not relax typechecking or browser assertions to adopt newer versions. Synthetic toolchain tests are not product acceptance.

Owner scope supersedes older native plans: see docs/architecture/BROWSER-WASM.md. Stop any whole-tree import; prepare an allowlisted web-only migration with explicit parity and retained original provenance.

Use the web-only metadata inventory as a review input, never as import authorization. Preserve held dependencies until reconciled; verify selected blob parity and source provenance after authorized transfer.

Do not treat held-file dispositions as approved imports. Preserve semantic test assertions, exact release authorization and truthful engine status when adapting obsolete hooks.

Never auto-generate reviewed transfer approval or push imported files from public destination. Use the scoped local transfer only after actual review and recheck privacy before push.

Treat precompiled WASM (including Rust-origin binaries) as third-party executable dependencies; inspect licence, provenance, exact hash, JS glue, CSP, bounds and browser acceptance. No Rust build authorization inferred from WASM use. Check source tree membership at transfer time, not only local inventory.

Reconcile source-head drift by exact recursive tree comparison; refresh all active source pins and invalidate old transfer plans together. Historical build evidence remains attached to its original commit. Do not create repeated synthetic milestones in lieu of actual blocked application transfer.

Owner defers private visibility change. New non-sensitive reusable web packages can be authored independently; no imported product sources or actual transfer while public. WASM loader is not a general sandbox; pin reviewed modules and require execution bounds and product acceptance before integration.

Shared UI must be opt-in, semantic, keyboard-accessible and responsive; keep product branding separate and use browser evidence for contrast, focus and mobile layout. No external fonts or new runtime dependencies without review. Do not claim complete accessibility compliance from component checks.

Shared Vue components must preserve native HTML semantics, default non-submit buttons, explicit accessible names, truthful status and controlled dialog state. File selection must not read/upload or claim validation; validate at the consumer boundary. Plain-static consumers do not need Vue.

Browser file selection is not validation. Enforce count and encoded byte limits before reads, explicit per-tool allowlists, bounded header screening, actual decoder/parser validation and decoded resource limits. Never treat filenames, MIME or magic bytes alone as proof of safe content. Do not log filenames or contents.

Keep shared package graph, manifests, catalog and committed lockfile synchronized. Use frozen installs with lifecycle scripts disabled and strict peers; unknown path impact runs all checks. Preserve stable always-triggered aggregate CI and explicit reverse-dependency verification; do not infer product build acceptance.

Worker jobs must use trusted same-origin static modules, explicit bounded input/output contracts, finite concurrency, timeout/abort, deterministic cleanup and sanitized errors. Worker isolation is not a hostile-code sandbox or hard memory limit; consumers enforce internal allocations and decoded resource budgets.

Browser storage is explicit opt-in only, not automatic file persistence. Keep per-product namespace, versioned JSON records, transactional count and UTF-8 budgets, schema validation, deletion and user-controlled export. Never persist raw images/PDFs, binary base64, credentials or sensitive content through generic JSON. IndexedDB is not an access-control boundary or guaranteed durable store; preserve memory-only IMGENGINE Free file handling.

Image processing must screen encoded input, verify header dimensions before decode and decoded dimensions afterward, enforce output pixel/byte limits, report actual encoder MIME, release bitmap/canvas resources, and preserve memory-only image handling. Do not claim hard decoder memory bounds or DPI/target-size guarantees without evidence.

Prefer migrating existing verified product functionality to reimplementing it. Shared packages are candidates for incremental adoption after parity; avoid speculative duplicate photo-sheet/PDF/document implementations. Preserve public-transfer gate, source provenance and actual rights/security review. Worker adapters must bound binary framing and explicitly verify real worker behavior.

Follow P0–P12 in REUSE-FIRST-CUTOVER.md; do not treat reuse inventory as transfer approval. Preserve working existing feature implementations and test contracts. Verify private destination, rights/security and dependency closure before local transfer; no native build or production release by implication. Owner-led product acceptance order Language Platform, IMGENGINE Free, Design Platform.

Keep Language Platform's explicit 18-asset static registry and 15-path offline integrity contract. Preserve writing assertions while separating excluded research-only tests and tooling; rebind original rights and release references. Observed closure ledgers do not authorize source transfer.

IMGENGINE Free migration must preserve all 15 routes, existing target-size/DPI/PDF functionality, static-only generation, Free-specific tests, notices and signed exact-artifact release gates. Reconcile legacy homepage/API tests and root pins without weakening checks. Metadata review is not transfer authorization.

Design migration must preserve active v1–5/v7/v8 contracts, staged v6 distinction, existing validation/geometry/export corpus and truthful engine status. Do not claim WASM parity from TypeScript tests; no native build. Resolve existing automatic storage versus opt-in policy explicitly, preserve recovery and portable export, never silently delete or migrate saves.

Security/rights evidence is not approval. Preserve unresolved historical finding status until private classification/remediation, do not inherit expired exceptions, distinguish actual root audit from product release audit, and retain applicable third-party notices and exact artifact authorization. Audit failures fail closed; never log raw credential or registry reports.

Never create or substitute a real owner approval key or sign on the owner's behalf. Verify detached exact-plan Ed25519 signature using independently trusted fingerprint, evidence hashes, destination and expiry before transfer. Signature does not establish factual review. Use pinned scanner with explicit config/ignore controls and bounded selection; never bypass privacy, rights or security gates.

Use MIG-08 runbook and explicit selection draft helper; never generate real approval, select all candidates automatically, or stage external keys/evidence. Verify receipt against exact signed plan before any baseline commit, inspect index bytes/modes and recheck privacy before authorized push. No additional paperwork-only milestones to imply actual migration.

Transfer scanner changes must preserve shared production adapter and real clean/positive/override controls. Never log synthetic markers or actual credentials; upstream checksum is not independent provenance and scanner acceptance is not product clearance.

Collect current selected-content scan evidence before signing via local-only preapproval review, not a public CI source fetch. Preserve historical findings separately; never treat an unsigned clean scan report as clearance. Reuse transfer tree/blob/scanner checks and keep actual transfer private gate intact.

Product dependency diagnostics must verify exact source configuration bytes, avoid application source and lifecycle scripts, retain strict release age/peer controls, report actual advisory counts and distinguish installed license metadata from redistributed notice clearance.

Dependency notice diagnostics must bind exact package identities and notice file hashes to the candidate lock digest; registry metadata and README headings are leads, not license clearance. No automatic license exception or actual product publication without redistributed artifact review.

Bind upstream notice leads to exact revisions, distinguish package from family version, and preserve conflicting notices for review. No blanket clearance from MIT declarations, gitHead, or version tags; actual redistribution and binary obligations remain separate.

For original lock diagnostics, emit only bounded advisory identifiers, package identities, severity and version ranges. Do not log raw registry reports, finding paths, URLs or descriptions. Distinguish advisory counts from distinct packages; a proposed range is not a verified fix. Never modify original source pins or weaken release gates implicitly.

Design standalone remediation rehearsal must retain exact original direct pins and test fresh dependency resolution with the reviewed node-forge 1.4.4 override; no forced major transitive upgrade, lifecycle scripts or original repo modification. Compare observed Linux versions and fresh advisory counts; a clean diagnostic does not establish app compatibility or release acceptance.

For residual Design advisories compare isolated original-direct and reviewed standardized-direct resolutions, with identical manager/override policy. Parent manifest declarations are leads, not verified resolved graph edges; do not log raw manifests or force incompatible transitive major overrides. No application import or release.

Observed Design source drift (89c108543b84eb54ef89f13220620d1982491cbc) changes dependency and browser-test evidence. Do not treat prior Design baseline as current; exact recursive metadata reconciliation and simultaneous active pin/closure review required before transfer. Existing selected-source live-head guard remains mandatory. Keep prior audit evidence historical; no blind adoption of canonical native hooks or overrides.

Design active metadata refresh to 89c108543b84eb54ef89f13220620d1982491cbc retains the canonical parent-scoped tar override only in isolated diagnostics. Do not introduce it into production without actual native-free product compatibility and strict release audit. Re-review the three changed held paths; historical notices and audits remain bound to old locks.

Bind installed notice-gap evidence to the exact candidate lock and inventory digest. A changed lock, inventory or upstream identity coverage must stop the diagnostic for explicit re-review; never silently carry notice clearance forward. No new application source or release approval.

PR #38 verified; the next executable migration gate is tracked by issue #39. Do not create repetitive preparation PRs when the actual private review, owner evidence or transfer authorization is unavailable. Report blocked status and precise owner actions; resume on new evidence or a concrete defect. No agent-generated owner signature, visibility change, or public source transfer.

Owner mandate (2026-12-08): document substantive completed, ongoing and planned engineering work for future agents and engineers. Follow docs/engineering/ENGINEERING-HANDOFF.md and structured handoff records; update root documents and a new evidence record for implementation PRs, preserve historical evidence, explicitly distinguish plans, verified outcomes and blockers. Do not log sensitive material or fabricate test results; this mandate does not override source-transfer or release gates.

Owner decision 2026-12-08: keep Product Platform public and zero-paid-service. Active mode is federated public portfolio (docs/architecture/PUBLIC-FREE-OPERATING-MODE.md); private transfer deferred, not a prerequisite for separately scoped canonical product work. No public product source import or signed-guard bypass; public consolidation requires a separate reviewed publication decision and implementation. No paid service or automatic cross-repo writes; preserve independent product release gates. Do not repeatedly ask for privacy while this decision stands.

Independent product continuation uses docs/engineering/PORTFOLIO-ACCEPTANCE.md as a dated evidence index, never authorization. Preserve canonical stop conditions, exact source/artifact binding and truthful native-free status. Do not repeat previously accepted reviews without material change; do not trigger native CI from Product Platform or infer original product approval from portfolio CI.

Design canonical main observed at 07100cae537fd5aba05580dd128c44d9f22920e4 with native-free static candidate CI passed. Distinguish current public portfolio observations from deferred private migration pins; do not relax live drift detection or partially refresh coupled inventories. Preserve diagnostic-not-approved status and actual validation engine; no legacy native work, source transfer or deployment inferred.

For async browser image jobs, capture normalized resource budgets and geometry/encoder fields before the first await, including independent crop coordinates. Never re-read mutable caller options after asynchronous screening/decode; maintain real-browser mutation regression and existing worker bounds.

Owner explicitly approves public web-only consolidation on 2026-12-08, conditional on security, rights and dependency checks. Follow PUBLIC-MONOREPO-CONSOLIDATION.md. Existing private transfer and tracked-path no-import gates remain unchanged until a separately reviewed public promotion implementation and exact source evidence are ready. Do not publish unreviewed source even on a branch, create owner signatures, or infer deployment consent.

Public snapshot promotion uses scripts/public-transfer.mjs only with actual external reviewed evidence, real scanner and independently trusted owner fingerprint registered in a prior reviewed PR. Public status may change only with exact signed verified snapshot receipt; preserve private guard, no automatic push, release or owner-key fabrication.

PUB-MIG-03 permits bounded read-only CI diagnostic on exact already-public Language closure only, with sanitized output, no source artifacts, no inherited credentials in tests and cleanup. Historical secrets and private approval evidence stay external; no implied import authorization.

PUB-MIG-04: owner-authorized already-public Language baseline only; exact 43 scanned source paths and Git bytes/modes permitted under narrow public Language receipt. This supersedes extra agent-authored signature requirement only for this snapshot; never fabricate a signature or waive private/sensitive source review or deployment approval. Preserve original source license/canonical rights references and immutable baseline.

PUB-MIG-06: actual Design baseline 84 exact already-public files (690521 bytes), independently matched source Git blob/mode/size before branch. Actual scanner clean twice (48056843232 and 48057379500), strict production audit zero on lock 9136f46d247936140771ff38b9b12cc35070c8739a7be8424293ed44ca93e0a0. Initial isolated diagnostic unit command failed; imported CI follows original canonical sequence (frozen install, Nuxt typecheck before Vitest), then static build, CSP, audit and browser regression. Do not merge until actual checks pass. Existing original web package/lock retained in isolated diagnostic, root unified dependency integration pending. Owner-authorized already-public snapshot scope only; exact scanned inventory and index enforced. Original SVG reference fixtures use local system fonts and simple generated geometry; no vendored dependency binaries, native code or general source relicensing. Preserve source provenance, original notice and rights obligations; no legal certification, deployment or automatic storage migration. IMGENGINE held because real scanner reported one generic-api-key finding in a test file; no suppression or raw value disclosed. Separate PR #50 remains diagnostic and blocked.

PUB-MIG-07: actual IMGENGINE Free baseline 134 files (672690 bytes), 133 original exact blobs and one reviewed synthetic malformed-query test adaptation. Real Gitleaks confirmed single test UUID finding at exact known source blob, replaced only fixed synthetic query value with runtime-generated UUID retaining the rejection assertion, reran full scan clean (48058365179/job 147449679388; inventory c303abe28c69c19f0df5831b85d14a9bea0202a3acb50fff8beb141d085d7ac1), strict original-lock audit zero known production advisories, frozen install passed. Original isolated unit check failed before explicit static preparation; import workflow adds Nuxt prepare then retains selected original tests, guards, actual static artifact/notice generation and Chromium suite. 43 Language and 84 Design files retained; Design PR #51 merged ca41ec9e43a576e2cc677df8580c365c68e510a3 after 287+8 tests, static build, CSP and cross-browser acceptance. Exact source receipts enforce 261 selected paths; no C/Rust source/native compilation, credential history, backend or deployment. Original Adobe Core14 notice retained, PDF/font notice generation and artifact verification mandatory; no blanket relicensing or independent legal determination. Historical four potential IMGENGINE findings remain unresolved, deployment remains blocked. Original root and production release guards retained in canonical repositories; isolated original locks remain pending unified dependency reconciliation; desktop Chromium imported acceptance does not replace full multi-engine release matrix.

## Central product workspace (MONO-01)

All three source baselines merged and integrated CI passed (Language #49, Design #51, IMGENGINE #52). Root product commands now run actual independently locked source from verified temporary copies, rather than exposing the original server/native package scripts. Run `node scripts/product-workspace.mjs list`, then `node scripts/product-workspace.mjs check PRODUCT`, `build PRODUCT` or `accept PRODUCT`. PRODUCT is language-platform, imgengine-free or design-platform. Use Node 24.23.0 for Language/IMGENGINE and Node 22.23.5 for Design. The exact original pnpm version is installed into an ephemeral directory without lifecycle scripts; frozen original locks and strict production audits retained. Builds export only audited static candidate files plus a digest record under `dist/PRODUCT/public` and `dist/PRODUCT/candidate.json` (refuses overwrites). No deployment. Design headers remain detached candidate diagnostics, not a production configuration. Source baselines remain unchanged.

Language acceptance runs the original already-scanned browser smoke blob (writing-only flag excludes its research invocation), original offline update lifecycle without legacy history migration, and LibreOffice synthetic roundtrip. Browser/Office tools must be installed locally first. IMGENGINE acceptance defaults to original four-project matrix, or explicit `--browser=desktop-chromium|mobile-chromium|desktop-firefox|desktop-webkit`. Design acceptance runs original native-free editor and cross-browser export. Explicit `--install-browsers` installs browser/system prerequisites (Linux, may require sudo); CI uses standard free public runners. Root CI runs Language and Design acceptance and mobile Chromium supplement; original desktop workflow remains. Remaining Firefox/WebKit IMGENGINE full matrix and history-based Language scope migration, single root dependency lock and shared package adoption remain separate work, not silently claimed. Different exact Node/pnpm profiles retained until a unified lock can be resolved and reverified. No source license change, historical credential remediation or public production authorization.

### Static candidate integrity — MONO-06 independent work (2026-12-09)

Actual root acceptance can export the same tested output with `--export-candidate`, and `node scripts/product-workspace.mjs verify PRODUCT` recomputes the bounded tree digest and checks a strict local candidate receipt. All five existing product acceptance jobs now export and verify their exact accepted output instead of rebuilding Language separately. Reject nested forbidden paths, source maps, oversized/deep trees, symlinks, unexpected receipt entries and changed bytes; preserve Design CSP as detached digest-bound evidence, not active provider configuration. Receipt records checkout commit, original lock digest, build/accept mode and requested browser; it is not a signature or release authorization. No app, dependency lock, paid service, deployment or original repository change. Exact CI pending; unified lock adoption remains separate.

Design candidate export: browser acceptance rebuilds the static site. Generate the detached CSP only after the last browser harness completes; bind its exact bytes in the receipt and reject altered header files. The detached file is not deployed or treated as provider enforcement. Earlier PR job results on a prior head are historical, not exact-head approval.
