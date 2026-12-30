# Product Platform

## Photo sheets and shared navigation

Use [Photo Sheet placement and two-site release](docs/engineering/PHOTO-SHEET-WORKSPACE.md) for manual positioning, print checks, the public build adapter and recovery. Keep the two origins independent. Reserve writing cache v35 for the shared release.

## Shared workspace · UI review

See [IMGENGINE editing and growth](docs/engineering/IMGENGINE-EDITING-AND-GROWTH.md) for touch and mouse editing, exact fields, browser tests, search readiness and the future advertising decision.

Explore the [shared workspace](docs/engineering/SHARED-WORKSPACE.md) with a searchable Home, product menus, Gallery and Compact layouts, and a UI kit for the image and writing tools.

## IMGENGINE Free · Shop tools and release

For image tools, photo sheets and local PDF export, see the [IMGENGINE Free release guide](docs/engineering/IMGENGINE-FREE-RELEASE.md). It covers the app structure, shared computers, checks and rollback. Current Firefox photo-sheet test evidence is in [the handoff](docs/engineering/handoff/imgengine-firefox-sheet-placement-assertion.json).

## Language Platform · Assamese writing

**Language Studio** is the requested working product brand; the repository, app identifier and Worker remain `language-platform`. See [product strategy](docs/engineering/LANGUAGE-STUDIO-STRATEGY.md). The name has not been cleared as a trademark or domain.

**Writing is live on Cloudflare Workers Free.** [How to update, publish, verify and roll back the writing site](docs/engineering/LANGUAGE-WRITING-RELEASE.md). Merging a PR changes the source. Updating the existing Worker is a separate manual step. Documentation alone needs no deployment. The shared Home release for IMGENGINE Free and Language Platform uses the [manual two-site workflow](docs/engineering/TWO-SITE-CLOUDFLARE-RELEASE.md); the four always-on main checks and any emitted product acceptance checks must pass, issue #88 must be closed, and an owner must approve the GitHub environment before a one-site dispatch. A push to main never deploys automatically.

**Assamese speech-to-text is the first product goal.** Open the [local dictation guide](docs/engineering/LANGUAGE-ASSAMESE-DICTATION.md) to prepare the speech model and use the same document editor. Speak a short phrase or select a recording, correct the draft, then insert it into the document. English speech and other languages follow separate evaluation. The public writing package stays microphone-free.

For Cloudflare preparation, use the [static site review](docs/engineering/LANGUAGE-ASSAMESE-DICTATION.md#static-site-review). Build the writing site alone or try the separate Assamese speech package on port 8092. Downloads start only when you choose to load the speech model.

[Roadmap, user guide and release checklist](docs/engineering/LANGUAGE-PLATFORM-ROADMAP.md) · [Current source](apps/language-platform) · [Handoff](docs/engineering/handoff/language-writing-safety.json)

**Writing workspace UX candidate:** The editor leads the page, the live count sits beside it and counts Assamese grapheme clusters, and TXT download is easier to reach. Shared-device clearing is collapsed until needed. The one-tab, no-autosave model stays explicit. See the [UX handoff](docs/engineering/handoff/language-writing-workspace-ux.json); source checks and publication status are recorded separately.

### Voice-first Assamese dictation UX candidate · 2026-12-26

The local speech edition now has a proposed **Load model → Speak → Review and insert** first screen, with the document beneath it and additional writing tools collapsed. Review the [candidate handoff](docs/engineering/handoff/language-voice-first-workspace-ux.json). In the Ubuntu Docker workspace, open `http://127.0.0.1:8091/` for voice and `http://127.0.0.1:4173/` for the writing comparison. The speech preview binds to the container interface for Docker forwarding; the published host port stays restricted to 127.0.0.1. This is local-only, not a Worker update. On Windows Chrome, Record requests the Windows microphone. Using a phone microphone requires opening an HTTPS speech page on the phone and allowing mic access; the local 127.0.0.1 preview cannot be reached from a phone. The public writing package remains unchanged. Monetization is only a future hypothesis until usage and willingness to pay are measured; no ads or payment code is included.

### Near-live Assamese speech draft · local candidate 2026-12-27

While you keep recording, a completed phrase appears in the read-only draft after a short pause. The three-step strip highlights Load, Speak or Review as you move through them. A visible “Prefer to type?” link jumps to the same document while speech is idle. On mobile, the stage rail is compact and optional model-storage actions stay collapsed. The microphone detector now accepts quieter speech, and Stop transcribes the bounded recording once if no live phrase was emitted. Stop to edit the full draft; **Insert into document** is still a separate action. This is local phrase-by-phrase transcription, not word-by-word streaming. See the [live draft handoff](docs/engineering/handoff/language-live-assamese-draft.json). The public writing package remains microphone-free.

### Kotha-Lipi local studio UI · 2026-12-28

The separate voice edition now uses a Kotha-Lipi studio header and task navigation, puts the voice flow first, and pairs the document area with an Assamese matra and conjunct dock. The 14 quick signs and 11 conjuncts insert at the current editor selection and remain undoable. Three keyboard-accessible dock tabs now expose those characters, the existing session-only custom dictionary, and the existing full character palette. New line, Danda and history-synced Undo buttons edit the same document. Its 24-bar waveform reflects microphone levels sampled locally during capture. Open http://127.0.0.1:8091/ in Windows Chrome for review; http://127.0.0.1:4173/ remains the writing-only comparison. Ubuntu Docker static checks passed 13/13; Chromium checked 1440x900 and 390x844 layouts, navigation into collapsed sections, Arrow-key dock tabs, the moved dictionary and keyboard palette, New line/Danda/Undo actions, and the waveform callback with synthetic audio. This does not establish Assamese recognition quality. The public writing package and offline receipt remain unchanged. PR #292 merged this UI source, but the speech edition remains unpublished. PR #294 corrects its CI acceptance locators, restores the direct editor jump while speech is idle, constrains the keyboard-language select on narrow screens, and closes the labelled studio drawer before document edits; the existing phase logic hides the jump during capture and review. No new ads or public routes were added.
Enable **Roman suggestions** to choose Assamese words in the editor. Use the separate phrase preview for longer text. Review contact details, export your work, then choose **Finish customer** before handing a shared computer to someone else. The experimental dictionary requires independent language review. The optional offline cache holds application assets. No automatic draft storage, accounts or network inference.

Use **Guided documents** for school leave applications, business letters, public notices or SHG/VO meeting minutes. Change the interface language and document language independently. Fill the fields, preview the wording and insert it before export. [Guided writing handoff](docs/engineering/handoff/language-guided-documents.json).

To spell an unfamiliar word, open **Build a word by sound** in Roman tools. Try `k+Shati` for ক্ষতি, inspect the result, then choose **Insert built word**. [Guide and examples](docs/engineering/LANGUAGE-PLATFORM-ROADMAP.md#build-one-word-by-sound) · [Handoff](docs/engineering/handoff/language-phonetic-word.json).

Use the inline **Text formatting** toolbar beside Document text for bold, italic, underline, highlight, font and size; paragraph style and alignment; tables; and page breaks. Open **A4 layout & preview** for margins, headers, footers, page numbers, preview and exports. Formatting is part of the same undoable document layout and appears in editable project files, DOCX and PDF; TXT remains plain text. [Instructions and limits](docs/engineering/LANGUAGE-PLATFORM-ROADMAP.md#format-print-and-reopen-an-a4-document) · [Toolbar handoff](docs/engineering/handoff/language-document-toolbar.json).


### Accounting CI → Docker Desktop preview (2026-12-16)

Owner requests all automated tests in GitHub CI, Windows 11 Chrome manual acceptance from Ubuntu Docker Desktop. Follow [Docker preview runbook](docs/architecture/ACCOUNTING-PLATFORM-DOCKER-PREVIEW.md). Proposed workflow retains exact main static candidate and evidence after CI Docker loopback smoke; download only successful exact-main artifact and independently recorded CI packet digest, verify all bytes before serving, publish 127.0.0.1:4173 only. No local project install or automated test suite, no credential mounts, no production deployment. Preserve Codespaces as alternative and existing full-scope classifier. Check actual PR/main CI and physical Windows acceptance before calling complete. See [handoff](docs/engineering/handoff/acc-ci-docker-preview.json).


### ACC-28 — Accounting-only Codespaces build and verified reopen (2026-12-16)

Current owner workflow: clean committed main in GitHub Codespaces, Node 24.23.0 and pnpm 12.26.0, `bash scripts/accounting-candidate-codespaces.sh` (first setup may explicitly use `--install-browser-deps`), private port 4173. See [Accounting Codespaces runbook](docs/architecture/ACCOUNTING-PLATFORM-CODESPACES.md) for full commands; do not run unified products or install inside the Accounting app. New candidate `--reuse ABSOLUTE_RUN_DIR RECORDED_PACKET_SHA256` independently verifies previously recorded evidence packet SHA-256, exact current checkout, browser acceptance marker, separate inventory/template hashes and every static asset before serving; never reuses after commit change or mismatched evidence, never downloads models or reruns browser tests on reuse. Reuse is not a fresh test or signed approval. Retain digest separately from run output. No public forwarding or deployment; Codespaces usage can incur charges beyond allowance. Actual remote proxy and physical device not observed. Require fresh CI before merging the launcher change.

### Accounting language and export UX — 2026-12-15

Accounting cash-book review: English/Assamese field language changes displayed headings and generated basic-register labels. Reviewed source text is preserved. Per-page CSV/Excel/print PDF actions are visible under the extracted table, enabled after totals and source review; combined exports require both pages to reconcile.

### Accounting Codespaces recovery — 2026-12-15

Private Accounting preview: see [Codespaces setup and recovery](docs/architecture/ACCOUNTING-PLATFORM-CODESPACES.md). The candidate launcher supports explicit browser dependency installation and private port 4173; no public deployment.

### Cloudflare static hosting preparation · 2026-12-15

[Cloudflare Workers Free quick start](docs/engineering/FOUR-SITE-PUBLICATION-RUNBOOK.md) covers the three static web tools and portal. Run `node scripts/prepare-four-site-review.mjs --workers-dev ACCOUNT_SUBDOMAIN` from a clean, provisioned Linux checkout to prepare four independent targets without publishing. Accounting remains separate.

### Accounting-local CI

[Product-local CI decision](docs/architecture/ACCOUNTING-PLATFORM-CI-SCOPE.md): accounting-only changes use accounting runtime tests and lightweight portfolio/source checks; shared/root/unknown/routing changes retain full coverage. Existing named matrix checks may acknowledge unaffected scope without running legacy tests. No release authorization or branch-rule changes.


### Accounting development candidate (ACC-02–05)

[Candidate implementation and runbook](docs/architecture/ACCOUNTING-PLATFORM-CANDIDATE.md): authored Nuxt/Vue training application at `apps/accounting-platform`, initial config/journal and manual transaction view. Separate bounded source admission and isolated candidate build; canonical lock and release registry remain unchanged. No OCR or production readiness.


### Accounting Platform — source research and fixtures (ACC-01)

[Register sources and field traceability](docs/architecture/ACCOUNTING-PLATFORM-REGISTER-SOURCES.md), [workspace admission impact](docs/architecture/ACCOUNTING-PLATFORM-WORKSPACE-ADMISSION.md) and [synthetic SHG/VO fixtures](fixtures/accounting/README.md). The source-observed SHG cash book has cash and bank columns on both sides; VO official layout and local review remain pending. Run `node --test fixtures/accounting/fixtures.test.mjs` in Ubuntu; this checks fictional data, not production implementation.


## Planned fourth application — Accounting Platform (SHG / VO)

Owner decision 2026-12-12: build Accounting Platform directly in this monorepo. [Architecture and folder layout](docs/architecture/ACCOUNTING-PLATFORM.md), [accounting requirements and synthetic annual example](docs/architecture/ACCOUNTING-PLATFORM-DOMAIN.md), [OCR, security and release assurance](docs/architecture/ACCOUNTING-PLATFORM-ASSURANCE.md), and [ACC milestones](docs/engineering/ACCOUNTING-PLATFORM-ROADMAP.md). Browser-only, configuration-driven Assamese/English bookkeeping with verified image OCR, no backend or paid services. Proposed documentation scope only; not yet a workspace app, portal link, or production release target. Preserve the existing three apps and portal.


Maintainable web-only monorepo containing actual imported IMGENGINE Free, Language Platform and Design Platform applications, seven shared packages and a separate Product Portal. The reviewed current-source build and ordinary bounded application editing are active on main. The owner explicitly approved Product Platform as the primary development repository for the three included web scopes on 2026-12-10. Original repositories remain intact and retain their separate existing release authority; no publication is authorized. See [owner-approved development authority](docs/engineering/REPOSITORY-MAINTENANCE-AND-CUTOVER.md).

## Primary development locations and commands (2026-12-10)

| Product | Source |
|---|---|
| IMGENGINE Free | `apps/imgengine-free/` |
| Language Platform | `apps/language-platform/` |
| Design Platform | `apps/design-platform/web/`, `apps/design-platform/fixtures/` |
| Product Portal | `scripts/product-portal.mjs` and shared CSS |
| Shared web utilities | `packages/` |

Use a full-history clean Linux checkout, Node 24.23.0 and pnpm 12.26.0, and the reviewed frozen dependency policy. Stage intended current app edits before source checks; do not refresh immutable historical receipts.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run product:root:verify
node scripts/current-app-source.mjs --delta
node scripts/historical-source-snapshot.mjs
pnpm run product:unified
pnpm run product:unified:verify
```

The unified build requires the documented browser/Office/PDF prerequisites and a fresh output directory. Original-toolchain `product:accept` tests historical snapshots, not current features. For release preparation, see [four-site runbook](docs/engineering/FOUR-SITE-PUBLICATION-RUNBOOK.md), [independent versions](docs/engineering/PRODUCT-RELEASES.md) and [current maintenance/cutover](docs/engineering/REPOSITORY-MAINTENANCE-AND-CUTOVER.md). The active release gate is [issue #88](https://github.com/Rofikali/product-platform/issues/88). Deferred private/full-history transfer is separate (issue #39).

The rest of this document includes chronological historical migration checkpoints; early bootstrap/pre-import restrictions are historical where superseded by the explicitly owner-approved public web-only consolidation and merged current-source controls. Private or excluded source import remains unauthorized.

- [Migration runbook](docs/architecture/MIGRATION.md)
- [Source baseline](migration/sources.tsv)
- [Task registry](next.md)
- [Engineering instructions](AGENTS.md)

Initial proposed deployment scope: three independent assets-only static application websites and a separate Product Portal on Cloudflare Workers Free; no Pro/Studio, backend, native binaries or research deployment. Shared components are extracted only after import parity. No deployment is enabled here.

Dependency upgrade candidate: [standardization and acceptance gates](docs/architecture/DEPENDENCY-STANDARDIZATION.md). No production pins changed by the probe.

[Combined workspace rehearsal](docs/architecture/WORKSPACE-REHEARSAL.md): verify one catalog/lockfile without importing source.

[Development toolchain rehearsal](docs/architecture/DEV-TOOLCHAIN.md): isolated compiler, unit and browser verification.

**Current active scope:** HTML/CSS, JS/TS, Vue/Nuxt, pnpm and browser WASM only. C/Rust/Cargo/native builds deferred. [Browser WASM decision and migration boundary](docs/architecture/BROWSER-WASM.md). Existing source repositories preserved; whole-tree import suspended pending web-only scope.

[Web-only migration inventory](docs/architecture/WEB-MIGRATION-SCOPE.md): candidate paths, held dependencies and exclusions.

[Web dependency review](docs/architecture/WEB-DEPENDENCY-REVIEW.md): held-file dispositions, known dependencies and build gates.

[Scoped transfer mechanism](docs/architecture/SCOPED-TRANSFER.md): local reviewed web-only source transfer and integrity receipt.

Scoped transfer CLI includes synthetic end-to-end denial and integrity tests. Reviewed precompiled WASM may be considered without adding Rust/C build tools.

[Source readiness and migration blockers](docs/architecture/SOURCE-READINESS.md): current source pins, rights and security evidence, and the next real transfer gate.

[Shared browser WASM package](docs/architecture/SHARED-BROWSER-WASM.md): restricted integrity-verified runtime, no native toolchain.

[Shared design system](docs/architecture/SHARED-DESIGN-SYSTEM.md): scoped tokens, responsive CSS primitives, light/dark themes, no runtime dependencies.

[Shared Vue UI](docs/architecture/SHARED-UI.md): six typed source components built on the scoped CSS design system.

[Browser file screening](docs/architecture/BROWSER-FILE-VALIDATION.md): bounded format and MIME screening with typed rejections; full decoding remains a consumer responsibility.

[Actual shared pnpm workspace](docs/architecture/SHARED-WORKSPACE.md): four local packages, exact catalog, root lockfile and affected-package CI.

[Shared Web Worker execution](docs/architecture/SHARED-WEB-WORKERS.md): dedicated local jobs, cancellation, timeout and bounded concurrency.

[Shared browser storage](docs/architecture/SHARED-BROWSER-STORAGE.md): explicit versioned local JSON records with transactional budgets and deletion controls.

[Shared image tools](docs/architecture/SHARED-IMAGE-TOOLS.md): bounded browser-native image decoding, crop, resize, rotation and encoding.

[Image worker adapter and reuse-first checkpoint](docs/architecture/IMAGE-WORKER-ADAPTER.md): connect existing shared modules; prioritize actual source reuse over duplicate feature development.

[Reuse-first migration and private cutover roadmap](docs/architecture/REUSE-FIRST-CUTOVER.md): 18 source references and gated path to independent product acceptance and publication.

[Language writing candidate closure](docs/architecture/LANGUAGE-WRITING-CLOSURE.md): explicit public assets and existing writing test/tooling dependencies; inspection only.

[IMGENGINE Free candidate closure](docs/architecture/IMGENGINE-FREE-CLOSURE.md): 15 routes, browser-local feature reuse and build/test/release boundaries.

[Design Platform candidate closure](docs/architecture/DESIGN-PLATFORM-CLOSURE.md): native-free validation candidate, editor/export preservation and storage policy reconciliation.

[Security and rights evidence](docs/architecture/SECURITY-RIGHTS-REVIEW.md): exact source review references, unresolved findings and shared dependency audit.

[Signed local transfer guard](docs/architecture/SIGNED-TRANSFER-GUARD.md): detached owner signature, external review evidence, bounded transfer and explicit scanner policy.

[Local migration execution runbook](docs/architecture/MIGRATION-EXECUTION-RUNBOOK.md): non-authorizing draft generation, owner-only signing and receipt verification.

[Real scanner acceptance](docs/architecture/REAL-SCANNER-ACCEPTANCE.md): actual versioned scanner binary tests using synthetic positive and negative controls.

[Preapproval source scan](docs/architecture/PREAPPROVAL-SOURCE-SCAN.md): local current-content evidence before signing, with no source promotion.

[Product dependency reconciliation](docs/architecture/PRODUCT-DEPENDENCY-RECONCILIATION.md): original lock audits and temporary shared-workspace diagnostics, not approval.

[Dependency notice review](docs/architecture/DEPENDENCY-NOTICE-REVIEW.md): exact installed license/notice evidence and upstream review leads.

[Upstream notice review](docs/architecture/UPSTREAM-NOTICE-REVIEW.md): nine exact-version notice gap records and immutable upstream evidence.

Original dependency diagnostics now include sanitized per-advisory remediation leads, without changing canonical locks or approving publication.

Standalone Design security remediation rehearsal isolates dependency resolution from the combined workspace while retaining original direct versions; no canonical changes or app builds.

Compare standalone Design original and standardized direct pins and inspect sanitized residual dependency parent declarations before proposing any canonical change.

Design source drift detected after PR #35; [source readiness](docs/architecture/SOURCE-READINESS.md) records the stale baseline and required exact tree reconciliation. Existing audits are historical, not current source clearance.

Design baseline metadata refreshed after verified recursive drift; fresh exact-lock audits and changed held-path closure review remain required. No source transfer approval.

Refreshed candidate notice-gap binding checks the exact lock/inventory digest, all nine gap records and historical upstream evidence. No redistribution clearance.

Current migration checkpoint: PR #38 merged; all three original source heads matched recorded baselines on 2026-12-08. [Issue #39](https://github.com/Rofikali/product-platform/issues/39) tracks actual private review and transfer. No imported products or release authorization.

## Engineering continuity

[Engineering handoff standard](docs/engineering/ENGINEERING-HANDOFF.md) defines the onboarding order, documentation ownership, structured work records, CI gate and decision/evidence expectations. [Current migration checkpoint](docs/engineering/handoff/private-migration-checkpoint.json) identifies the verified baseline and real blocked work. Start with these and next.md rather than relying on conversation history.

## Current operating model — public, zero paid services

[Public Free operating mode](docs/architecture/PUBLIC-FREE-OPERATING-MODE.md) supersedes the immediate private migration plan. Product Platform is the shared engineering workspace; three original repositories remain independent canonical products. Public source consolidation is not authorized. Manual metadata check: node scripts/public-portfolio.mjs --live (authenticated gh); no source fetch or deployment.

[Independent product acceptance checkpoint](docs/engineering/PORTFOLIO-ACCEPTANCE.md): actual original CI evidence, exact Language gate states, IMGENGINE historical artifact identity and Design native-assisted static feasibility limitations.

[Superseding Design portfolio observation](docs/engineering/PORTFOLIO-ACCEPTANCE.md#2026-12-08--superseding-design-portfolio-observation): exact-main native-free static CI and candidate CSP passed; historical private-migration pins require explicit reconciliation, not automatic promotion.

Shared image processing hardening: direct transforms capture invocation-time pixel/byte limits, crop, geometry and encoder settings across asynchronous decode; regression CI required. See [image tools contract](docs/architecture/SHARED-IMAGE-TOOLS.md).

## Owner-approved public monorepo direction

[Public consolidation and first Language review set](docs/architecture/PUBLIC-MONOREPO-CONSOLIDATION.md). Actual source reuse is the priority; 19 exact Language paths are prepared for private review, not yet imported. Preserve original repositories and separate public promotion and deployment gates.

[Public snapshot transfer gate](docs/architecture/PUBLIC-MONOREPO-CONSOLIDATION.md#pub-mig-02--distinct-public-snapshot-and-receipt-gate): exact signed public intent, full Language closure, scanner/parity and previously registered owner fingerprint required; no application published yet.

Actual Language source diagnostic now runs the real scanner and selected existing writing tests in temporary Linux CI storage without publishing application files or findings. See PUB-MIG-03 in the public consolidation contract.

## Actual imported Language application

Existing Language writing source and tests are in `apps/language-platform/`. Run `cd apps/language-platform && node --test tests/*.test.js && node infra/http-smoke.mjs`. See PUB-MIG-04 in [public consolidation](docs/architecture/PUBLIC-MONOREPO-CONSOLIDATION.md). No production release authorization.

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

### MONO-05/06/07 — launcher data boundaries and operator origin validation (2026-12-10)

Show actual per-product browser data behavior directly on both launcher variants: IMGENGINE local processing/downloads, Language no automatic document/dictionary save and app-only offline cache, Design persistent local autosave with export-before-clearing guidance. Keep independent origins, no shared storage, noindex and existing no-referrer policy. Operator preparation refuses reserved fixture hostnames (including example.com/net/org and subdomains, .invalid, .example and .onion) while CI can continue staging reserved non-resolving fixture packages. Syntactic checks are not ownership, DNS or provider validation. Language rights source review: exact original revision 2f99f2bbbb708a2d116ca03bc0779addc294e037 has owner policy record blob 7adda672ef56967c8ef90f3cd332965e29d8afe4 and rights register blob 189a44f545ab19dbc8549912d3d9a6d5ac92500d. They record retained project-owned rights and owner-reported provenance, not independent legal clearance. Observed SVG cce63b10c07ea2185383d74a4c4c6df5c40ef725 contains simple inline shapes; transliteration 531c9354a2b522722aaa54ee9d46726d666ebf33 contains 15 built-in mappings; templates b89f87ad4db40347afaa95fedcfca1430ee14413 contains six generic scaffolds; DOCX writer 8f6ab7185134e0d93e97b41d4e1657b6c999a05a is described as original; keyboard 1fc27cb178f682c707fd175550b13a78ba3083f9 describes an experimental nonstandard palette. No external rights proof inferred; all exact rights rows remain pending. Full CI required; no deployment, dependency changes or native work.

### MONO-07 — explicit workers.dev target preparation (2026-12-10)

Actual review configs deliberately use disabled workers.dev routing and placeholder worker names. For the first zero-cost workers.dev hosting route, after the owner independently confirms their account subdomain and intended names, use the existing four-site preparation with an explicit four-origin file. Then run `node scripts/workers-dev-review.mjs stage ACCOUNT_SUBDOMAIN` and `node scripts/workers-dev-review.mjs verify ACCOUNT_SUBDOMAIN`. This creates a separate `dist/workers-dev-review/` candidate with exact copies of reviewed static assets, strict assets-only config, explicit names derived from the exact four HTTPS origins and `workers_dev: true`, `preview_urls: false`. Original review trees remain unchanged, all four names must use the same explicit account suffix, and the final four-site review record and per-package bytes are rechecked. This is **not** authorization to deploy; noindex does not make a reachable site private. No provider calls, network name availability check, credential handling, new dependency, paid service or deployment. Confirm rights, exact final CI, current Free account, names and operator approval before any public exposure. See official Cloudflare Workers static assets billing, Wrangler configuration and workers.dev routing documentation. Do not post account credentials or private evidence in the public repository. Full exact-head CI required.

### Integration reconciliation — launcher boundaries and workers.dev target (2026-12-10)

Preserve exact launcher data-boundary and operator fixture-rejection source/test blobs from PR #84 alongside the workers.dev target preparation in PR #85. Both parent histories retained. The actual combined head must pass fresh CI; neither previous branch's acceptance replaces it. No deployment, provider call or legal clearance.


### MONO-07 — workers.dev end-to-end operator and actual build verification (2026-12-10)

The optional `pnpm run product:release:prepare -- /absolute/path/to/origins.json --workers-dev ACCOUNT_SUBDOMAIN` validates all four explicit account origins before starting a build and appends exact workers.dev stage/verify commands. The no-option path is unchanged. Candidate CI uses an explicitly synthetic `pp-offline-ci-fixture` account string for offline static packaging only; the separate Chromium origin-isolation test retains `.invalid` origins. Operator preparation rejects the synthetic account. Never resolve or visit the synthetic workers.dev names, invoke Wrangler, upload target packages, or infer that names/account exist. All bytes and review receipts remain checked; noindex and publicationAuthorized=false remain, no new dependencies, native builds, provider calls, or paid services. Full exact-head CI and ordered parent merges required. Actual account entitlement, names, rights, physical acceptance and release authorization remain separate.


### MONO-07 — final workers.dev target HTTP and evidence retention (2026-12-10)

After target staging, `node scripts/workers-dev-review.mjs http-write ACCOUNT_SUBDOMAIN` and `http-verify ACCOUNT_SUBDOMAIN` exercise the actual final target copies, not just their pre-target provider packages. Reuse bounded in-memory snapshots, loopback-only HTTP and exact asset/header/metadata refusal checks. Bind deterministic HTTP evidence to the exact target receipt, compare the target receipt and all four trees again after verification, and refuse overwriting existing evidence. The optional operator preparation sequence now includes these two steps; CI retains only target receipt and HTTP metadata for three days, never deployable assets or credentials. Synthetic tamper tests and actual exact-head CI required. No DNS or Cloudflare requests, native builds, dependencies, paid services, release approval or provider simulation claims. Parent candidate jobs #85 148858671288 and #86 148860695923 passed; remaining browser replay results were pending at implementation. No actual Cloudflare account or rights acceptance inferred.


### CI recovery — bounded Playwright prerequisite installation (2026-12-10)

PR #86 merged at 11dce34f4fb4dedf5905091387db609a14b315c1 after all four workflows and all four candidate/replay jobs passed (run 48460890806). PR #87 candidate 148863114816, mobile Chromium 148864954649 and Firefox 148864954686 passed; WebKit 148864955157 failed before browser tests while downloading Ubuntu packages: `spawnSync pnpm ETIMEDOUT` for `exec playwright install --with-deps webkit`, inherited 300000 ms deadline. Give only Playwright OS/browser installation an explicit 900000 ms subprocess budget in both candidate and replay; retain the ordinary timeout, browser assertions, exact lock verification, runner-level limits, all engines and fail-closed exit behavior. Add deterministic engine/timeout regression. No retry masking, dependency changes, skipped tests, provider calls, deployment or paid service. Fresh full exact-head CI required; old successful jobs are historical. This mitigates the observed installation timeout, not every network failure.


### MONO-06/07 — complete final provider asset review coverage (2026-12-10)

Issue #88 remains the active public release gate. Prior PR #87 candidate recorded 114 unified application rights rows and five launcher rows, but 120 final staged files because Design adds a generated detached `_headers` policy. Reconcile every final provider path, byte length and SHA-256 against the exact pending unified review rows; admit only the independently verified Design `_headers` as a new generated provider-policy row, require all other assets unchanged, and require per-product rights row counts equal actual final target file counts. Preserve the original unified inventory and add `providerOnlyRights` in the final four-site review; exact target stage/verify now reject incomplete coverage. Report total final asset review rows, not clearance. Add negative tests for missing, extra, duplicate, changed and count-mismatch cases. No new dependency, application asset, provider call, native build, paid service or deployment. All rights rows remain pending; actual rights, security, physical-device and account acceptance are external gates. Full fresh CI and ordered parent merge required.


### MONO-07 — exact integrated main acceptance and controlled operations (2026-12-10)

Run the existing full actual candidate/replay workflow on every push to main as well as its current PR path triggers and manual dispatch. This closes issue #88's exact integrated source evidence gap; no changes to tests, dependencies, browser scope, runner limits, permissions, metadata-only uploads or deployment controls. Public standard Linux runners only; no schedule, paid services or automatic provider calls. Main push evidence must match the exact intended revision, not an earlier PR merge ref. See [four-site publication and rollback runbook](docs/engineering/FOUR-SITE-PUBLICATION-RUNBOOK.md) for independently verified prerequisites, exact local preparation, separately authorized provider operations, first-deployment rollback distinction, asset version skew and service-worker/data recovery. No provider call or actual approval performed; fresh PR CI and subsequent main push verification required. The current candidate noindex and review notices remain intact.


### MONO-06/07 — current exact final target credential-pattern scan (2026-12-10)

PR #87 merged f5190e1d37df46b22da0fbd4e42786e67386f998 after corrected run 48464239452 passed all candidate/replay lanes. PR #89 actual candidate verified 120/120 final asset review rows; full replay remains pending at observation. Reuse the existing checksum-verified Gitleaks 8.24.2 installer, real positive/negative controls and suppression-resistant scanner for all four actual final static trees plus their four Wrangler configs. Copy only verified target packages into a private owned temporary directory, match tree/config hashes before and after each scan, reverify original target receipt, record sanitized deterministic metadata only, fail closed on scanner unavailability/findings/mutation and delete only the owned temp. CI runs scan-write and scan-verify; local operator uses the same commands after verified scanner installation. No raw findings, raw source upload, historical scan, provider calls or legal/security clearance. Current clean result cannot resolve four historical findings. Full exact-head CI and parent merges required. No application, native, dependency or paid-service change.


### MONO-08 — future repository maintenance and observed IMGENGINE drift (2026-12-10)

Owner asks where to maintain future individual applications. Recommend Product Platform as sole primary for included IMGENGINE Free, Language and Design web scopes after explicit canonical-source cutover, separate hosting/releases; Messy-File-Cleaner and My-Retailer-Shop remain independent. Original repositories retain authority for existing releases and excluded scopes; no archive/deletion/automatic sync. See [maintenance and cutover runbook](docs/engineering/REPOSITORY-MAINTENANCE-AND-CUTOVER.md). Current exact 261 historical records/259 live canonical paths prohibit arbitrary edits/new paths without reviewed guard transition; original parity commands reconstruct historical files. Actual original IMGENGINE main advanced nine commits to 2207b630d29f6776f911197842b9803e2e08077c; Language and Design match imported pins. Reconcile the exact one-sentence Workers host disclosure (old blob 9fa92f5167b94496bf5fc131a4d2cea1ef88ba10, new 3c4389b7a06fbaba7e010f5e2773f2ed5267c058), archive original increasing count to fourteen, require deterministic transform and actual compiled privacy route assertion. Remaining five non-Markdown frontend changes need separate review; no automatic pin refresh or duplicate maintenance. Full CI, rights and actual provider acceptance required; no deployment, new dependencies, native work or paid services.


### MONO-08A — independent immutable historical-source recovery (2026-12-10)

PR #91 merged 6bd6c0b50d96fccd258d5ec602ec7f49cfb4bf86 after all four workflows and full browser matrix passed; actual scan reported no findings across 124 staged files/configs. Add an independent historical verifier against pinned local Git commit/tree, exact receipts and retained closure, reconstruct all 261 imported records without current app file reads or source fetch, recompute Design/IMGENGINE scan inventory digests, preserve Language's recorded 48-file scan evidence and verify retained 43-file closure. Migration bootstrap runs actual recovery plus negative tests; no current guard is weakened. Full Git history required; fail on missing objects rather than fetching or silently using live bytes. See [maintenance transition](docs/engineering/REPOSITORY-MAINTENANCE-AND-CUTOVER.md). No original repository change, source authority transfer, release approval, provider call, new dependency or paid service. Fresh CI required; mutable current inventory and actual current acceptance remain subsequent work.


### MONO-08B1 — independent current source inventory and scan (2026-12-10)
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


### MONO-10 — approved primary development authority (2026-12-10)

Owner expressly approved Product Platform as primary for IMGENGINE Free, Language Platform and Design Platform included web scope, preserving originals and excluded projects. Policy effective on reviewed merge. See docs/engineering/REPOSITORY-MAINTENANCE-AND-CUTOVER.md for verbatim decision, exact original-head recheck and rollback. No production deployment, release-authority transfer or original repository write authorized; remaining release gates under issue #88.


### MONO-11C preparation — exact-target manual acceptance preview (2026-12-10)

The existing product:preview command uses unified app output and generates a local portal; it does not serve the exact final prepared Workers target. Use `node scripts/workers-dev-local-preview.mjs check ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` to verify receipt-bound loopback HTTP bytes for all four prepared products, then `node scripts/workers-dev-local-preview.mjs serve ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` for manual local browser acceptance. Obtain the SHA from independently reviewed real target receipt, never simply trust a changed output. The new command verifies all target/config/static bytes, snapshots the exact public trees in memory, checks noindex, binds only 127.0.0.1:4100–4103 using the existing preview implementation, and does not build, mutate, deploy or contact the provider. Portal keeps actual target links; do not follow them before authorized live verification. Open app loopback addresses directly: portal 4100, IMGENGINE 4101, Language 4102, Design 4103. Use synthetic input only and close with Ctrl+C. Run the server and approved browser in the same Linux network namespace. A server bound to container 127.0.0.1 is not reachable through ordinary Docker port publishing to the container interface; do not change its bind address or expose a tunnel to bypass this. Use an approved browser in the same namespace, or arrange a separately reviewed local access method. Physical-device acceptance remains separate. Do not expose a public tunnel or LAN listener; separate physical device acceptance is still required and localhost on a separate phone is not the container. Local simulator headers/routing differ from the provider. CI checks actual offline fixture exact bytes, and tests reject changed target/receipt and prevent operator serving of fixture. No final owner rights/device/provider acceptance or release authority inferred. No new dependency, paid service or original repository modification.


### MONO-11 engineering — same-input IMGENGINE build drift observation (2026-12-11)

Exact #106 main 9104a39810d04261ca56416248c7676901da45e2 passed all four workflows and three replays, including exact 116 HTTP assets plus four hidden policies. Existing replay lanes independently rebuild IMGENGINE; previously their logs gave only aggregate tree digests. Capture bounded path/size/SHA-256 metadata from the candidate IMGENGINE static tree after acceptance, bind checkout, current app inventories, frozen lock and Node/pnpm, and compare each existing replay's rebuilt exact tree against it. Retain three per-browser observations with added/removed/modified path hashes and categories. No additional build job, package bytes in CI artifacts, normalization, identifier/CSP/cache changes or production behavior change. Different bytes are an observation, not a failing reproducibility gate, inferred causal diagnosis, or authorization to reuse earlier approvals. Same source and lock do not prove identical runner environment; replays test rebuilt output rather than exact exported candidate bytes. This measures IMGENGINE only; Design drift remains separately unmeasured for same-input replay. Retain metadata before normal three-day expiry. Existing full acceptance and rights/owner/provider gates unchanged. Fresh CI required.


### MONO-11C — exact preview lifecycle regression (2026-12-11)

PR #106 integrated main passed actual 116-asset local preview and all browser replays. The prior tests verified load/check and rejected fixture serving, but did not exercise successful operator serve and partial bind failure. Add real loopback integration tests for all four fixed port listeners, exact snapshot bodies, hidden policy denial, unchanged in-memory bytes after disk mutation, repeat shutdown and port reuse, and occupied third port rollback while preserving the existing listener. This validates local server lifecycle, not real device acceptance or provider routing. Clarify Docker network namespace: normal port publishing cannot reach a service bound solely to container loopback; do not widen the bind or use public tunnels. No runtime server behavior change, dependencies, extra build jobs, provider calls or publication. Stacked after same-input diagnostic PR #107; fresh exact-head CI required.


### MONO-11C — explicit exact-package IMGENGINE browser replay (2026-12-11)

Same-input PR #107 mobile comparison on synthetic PR checkout 3d47f256a112a3ad092cbdadc1cbb16e027fe99d verified 46 identical, 33 modified, one added and one removed file; categories HTML (16), route payload (15), Nuxt metadata (3) and generated CSP policy (1). This establishes actual non-identical builds, not the exact cause. Ordinary browser replay rebuilds, so provide a separate operator command `node scripts/actual-unified-workspace.mjs --exact-target-replay=desktop-chromium --account=ACCOUNT_SUBDOMAIN --receipt-sha256=EXACT_TARGET_RECEIPT_SHA256` (also mobile-chromium, desktop-firefox, desktop-webkit individually). Run from exact clean verified source in Linux with real prepared target retained, independently reviewed receipt digest and required browser/dependency prerequisites. Reject fixture, mixed flags, wrong checkout/account/receipt, changed asset bytes and existing copy output. Stage only verified IMGENGINE static bytes to isolated temporary workspace, install same frozen toolchain and selected browser, run original full selected static browser suite with existing test-only loopback server, revalidate copied tree and original target/source/lock after tests. No Nuxt generate, changed source, provider write, release tag, or new CI build job. Regression tests exercise argument admission, target copy and tamper rejection; actual operator browser run against real target remains pending, not claimed by CI. Browser installation may access package repositories; actual physical device and provider acceptance remain separate. Use synthetic data. This is an optional evidence path, not a new speculative release gate.


### MONO-11C — exercise exact package replay end to end (2026-12-11)

IMGENGINE's tracked tsconfig extends .nuxt/tsconfig.json; isolated exact-package browser replay must run `nuxt prepare` for test metadata before copying public assets. Assert no static output exists after prepare, then stage and verify exact bytes; no Nuxt generate. Add distinct `--exact-fixture-replay=desktop-chromium --receipt-sha256=...` mode restricted to the existing offline workers.dev fixture, with explicit offlineFixture marker in success output. Real operator mode still refuses fixture and requires explicit actual account/receipt/project. CI runs this same full exact-package command against the actual prepared offline fixture after local target scan/plans; no additional build job or provider contact. This adds an isolated dependency install and one Chromium test suite within the candidate job, not another generation. Full fresh CI, including the new command, required. Actual operator real target/physical device acceptance remains separate. No change to application source, dependency versions, production security headers or deployment authority.


### MONO-11C — durable exact-package browser observation (2026-12-11)

The exact-package replay previously logged success only. Retain a bounded write-once unsigned JSON receipt after the original selected suite completes and original/copied static bytes, checkout, source and lock are revalidated. Bind target receipt SHA-256, static tree, source inventory, frozen lock and policy, Node/pnpm, selected project, fixture/real distinction and explicit non-authorization. Reject existing evidence before expensive replay; do not overwrite earlier evidence. Actual fixture candidate uploads only the small JSON receipt (three-day retention) and logs its SHA-256. Operator keeps real target receipts locally with reviewed target evidence; no raw test input or browser traces. This is a record of execution, not an independent attestation, provider/physical-device acceptance or rights clearance. No new job, generation or dependency. Stacked on #109; full exact-head CI required.

Accounting development successor includes verified opening records, selectable financial year and derived monthly/annual reports. See [candidate architecture](docs/architecture/ACCOUNTING-PLATFORM-CANDIDATE.md); no production release or official register approval.

Accounting candidate successor adds append-only corrections, cash/bank reconciliation and reviewed period closing. See candidate architecture; still local memory-only training scope.

Accounting successor adds a configurable two-sided cash/bank register and local image intake/crop/rotation. See candidate architecture. OCR, official layouts and production release remain pending.

Accounting CI, reports, corrections/closing and two-sided register/image intake merged into main. Worker-based preparation and ephemeral original/preview digests are the next candidate; actual OCR remains pending. See candidate runbook.

Accounting candidate adds experimental same-origin Tesseract.js recognition with English/Assamese modes and editable unposted text draft. Actual CI and model licensing/accuracy acceptance are required; no automatic posting or release.

Local OCR #119 is integrated and verified for printed English with both local language models. ACC-09 successor adds configuration-driven reviewed labelled mapping and source-linked posting; automatic handwritten table extraction is still pending.

Accounting successor adds reviewed multi-row TSV mapping and atomic posting, CSV exports for seven financial reports and browser printing / Save as PDF. Automatic image table extraction, XLSX and official register verification remain pending.

#121 batch and CSV/print reports merged and verified. Accounting successor adds configured regular printed image-table extraction from local OCR word coordinates; actual image-to-journal regression pending. General handwriting/layout detection and XLSX remain open.

#122 configured printed image-to-journal extraction is merged and tested. ACC-11 successor introduces explicit local JSON backup and reviewed restoration through journal replay. No automated storage, authenticity or production readiness claim.

#123 local JSON backup and validated restoration merged. Native XLSX successor reuses CSV report projection with bounded typed cells and a pinned browser writer; verification pending. See accounting runbook.

#124 native XLSX exports merged and verified. ACC-11 successor admits optional reviewed single-slot IndexedDB storage through the shared package with guarded mutations; browser acceptance pending. No automatic persistence or offline guarantee.

ACC-11 offline successor introduces opt-in generated static asset/model cache, versioned integrity verification and offline OCR browser regression; pending exact-head CI and storage prerequisite. No production release.

Accounting candidate adds a test-only synthetic printed Assamese OCR benchmark with measured character/word errors, numeric exactness and recognition timing. No representative or handwriting accuracy claim; see the accounting architecture and roadmap.

### ACC-04/06/11 independent carry-forward — 2026-12-13
Isolate carry-forward from #129 onto verified main 1bfb1476d6b0ebf0c07312b2a0da81f932b106d1; #129 run 49076468070 passed its actual carry-forward download and 28/28 source/domain tests but overall failed at unrelated mixed-script OCR. New independent candidate retains exact carry-forward code and tests, with no OCR changes. Reconciled full-year close required; carry cash, bank, party loans/savings and own fund plus net result under provisional training policy; reject negative fund. Separate reviewed opening JSON, prior closed journal unchanged. Official allocation approval and exact-head independent CI remain required. No deployment.

Accounting storage, offline OCR and synthetic Assamese phrase benchmark are merged and verified. The Assamese-header table successor extends explicit short aliases and actual mixed-script table-to-journal regression; exact-head acceptance required. See accounting roadmap.

### ACC-09 integrated selected-cell OCR retry — 2026-12-13
#130 carry-forward merged 74fd4317bd6849a427900e5d79d12c9666f64ecb; all six main workflows passed. #128 Assamese-first run 49076654224 repeated date/reference recognition errors; selected-cell run 49077147400 recovered reference V102 and date digits `২০২৫০৪-০৬`, missing only a hyphen. Strict comparison failed, so no posting. Preserve original fixture hash 46323ad1b518fdfc081c9f23e251b34d4297356f3574fbdf2fcc4d3a21c89b46 and raw results. Integrate on current main, retaining carry-forward. Explicit user-selected cell retry uses bounded row/column regions, single-line local OCR, Assamese date digit/hyphen whitelist or English reference model, refuses stale or manually rearranged drafts, invalidates review. Date retry may format only eight observed digits in declared YYYY-MM-DD order with optional separators at canonical positions, valid Gregorian calendar date required; no digit guessing, raw candidate shown, invalid text left for review. Human review and exact normalized financial values remain mandatory. Original mixed-script exact-cell test now measures initial and targeted retry results, allowing only declared numeric-script/ISO formatting normalization. No arbitrary layout, handwriting, production or official format claim. Exact-head integrated CI pending.

Accounting successor extends the shared local image worker with reversible manual deskew, grayscale, contrast and fixed threshold, actual browser pixel/recognition tests and a synthetic degraded printed benchmark. Full affected CI required; no automatic deskew or handwriting claim.

Accounting successor adds an optional local OCR quality measurement panel comparing raw recognition with independent transcription, bounded CER/WER and ordered digit-run exactness. No storage or upload of evaluation data; representative accuracy and release acceptance remain pending.

Accounting quality measurement now explicitly flags unexpected digits even when the reference has none. This is a local review aid, not validation of financial amounts or representative OCR accuracy.

Accounting candidate enforces the existing 1,000-entry backup count ceiling at journal mutation boundaries, including reversals and batches. The UI exposes remaining capacity. No automatic archive or production-scale guarantee.

Accounting recovery now guards opening-party maps and carry-forward against the existing backup map ceiling; unsupported partial-year backup exports are refused explicitly. Previous closed journals remain intact.

Accounting adds explicit possible-duplicate review for manual and OCR batch drafts and shares a single journal traversal across the main projections. No automatic deletion, backup format change or production speed claim.

Accounting adds reviewed closed-year and next-year recovery packages with exact local transition validation and explicit restore selection. Existing standalone v1 backups remain unchanged. Capacity view shows correction headroom; no archive-based capacity bypass or production claim.

Accounting adds atomic reviewed reversal-plus-replacement for amount/voucher corrections, retaining original records, normal posting validations and existing standalone backup replay. No automatic historical editing.

Accounting adds account-level general-ledger projection, signed balance reconciliation, selected-account CSV/XLSX and printable reports. Existing posting and backup contracts unchanged.

Member/SHG subsidiary loan and savings ledgers now accompany the general ledger, with selected-party exports and control-account reconciliation regression.

Accounting adds reviewed interim cash/bank reconciliation at an inclusive cutoff, including mismatch export and independent closure controls; party report XLSX row capacity and UTF-8 CSV byte enforcement aligned with journal limits.

Accounting adds a limited evidence-backed deposit-in-transit bank worksheet with cutoff, reviewed exports and no journal or closing mutation.

Accounting improves journal balance replay by checking affected party accounts, preserves sparse opening maps and organisation identity on reapplication, and aligns opening-row capacity with existing backup bounds. A synthetic maximum-capacity equivalence and timing regression is included.

Accounting adds bounded batch staging and chunked backup restore, with conservative money-budget guard, sequential fallback, unchanged per-entry balance checks, and same-workload diagnostic timing. No journal limit or backup version change.

Accounting canonical admission preparation adds a strict additive lock-delta gate to isolated candidate CI. Existing root policy, lock, product inventory and release authority stay unchanged. Candidate lock evidence is not admission or production approval.

#145 observed actual existing dependency drift in IMGENGINE Free and Design Platform. The isolated candidate CI now uses explicitly diagnostic --report mode and retains the blocked delta with the generated lock; strict default compareAdmission still rejects changed/removed existing records. Unexpected lock layout, policy or tool drift still fails in both modes. Isolated CI success does not mean canonical admission. Root lock/profile and existing release inventory remain unchanged; canonical admission requires a separately reviewed compatible transition and complete existing-product acceptance.

Accounting canonical admission experiment preserves original peer-resolution contexts and tests a strictly additive candidate with frozen installation, audit and actual Accounting browser tests. Root lock and existing release configurations remain unchanged; full existing-product acceptance on the proposed lock is still mandatory before cutover.

Accounting preserved-lock integration now includes exact-head receipts and isolated existing-product acceptance on the same lock. This diagnostic mode does not produce release exports or alter root dependency authority. Ordinary Accounting-only changes retain their scoped CI.

Accounting adds explicit bank-to-cash withdrawals and bank-paid expense/charge classifications, preserving contra versus external-flow separation, reviewed posting, ledgers and backup replay. Training policy only.

Accounting adds two-direction bank timing reconciliation with independently evidenced full or partial uncleared deposits/withdrawals/bank expenses, exact adjustment, original versus outstanding amounts in reviewed exports and no journal mutation.

Accounting adds reviewed cash and bank savings repayments with exact party-liability checks, external-payment classification and bank timing eligibility. No new dependencies or official policy approval.

Accounting adds explicit bank-channel savings receipts, loan disbursements, principal recoveries and interest receipts. Liability, loan principal and income remain separate; existing review, ledger, reconciliation and recovery controls apply.

Accounting development candidate dependency acceptance is now pinned to exact reviewed hashes and toolchain. Candidate CI regenerates its isolated lock and rejects any mismatch before frozen installation. The canonical three-product root/release profile remains unchanged; root cutover is a separate transition.

The exact verified Accounting development lock and policy are now retained in Git under `migration/accounting-workspace-verified/`. Isolated builds verify and copy those bytes before frozen installation; routine builds no longer regenerate dependency resolutions. Dependency retrieval still requires available packages and audit services. Canonical root cutover remains separate.


### ACC-11/12 strict backup JSON — 2026-12-14
Backup import rejects repeated JSON object keys (including escaped-equivalent keys) before replay, for ordinary backups and both the outer and embedded year-end package records. A 16-level JSON nesting ceiling rejects excessive structures; existing valid version-1 backups are unchanged. Native JSON syntax validation, size limits and financial replay remain mandatory. This does not authenticate backup contents.


### ACC-11/12 exact backup monetary tokens — 2026-12-14
Backup v1 imports now require canonical unsigned integer JSON number tokens for version and paise, with the existing arithmetic ceiling. Fractional, exponent, negative-zero and oversized tokens fail before journal replay, even if JavaScript would round them to an accepted integer. Standard application-generated v1 exports remain compatible; hand-authored noncanonical number spellings are intentionally refused. Numeric-looking text references are unchanged. Backup structure does not authenticate financial facts.


### ACC-06/10 general journal report — 2026-12-14
General journal report: one immutable projected row per posted debit/credit line, with entry ID, line sequence, date, type, voucher, transaction party, account and account party, debit/credit, reversal link and correction reason. Opening balances excluded; no raw source image/text. CSV, typed XLSX and print use the same posted projection. At most 2,000 lines for the existing 1,000-entry limit; no aggregate gross total beyond existing arithmetic bounds. Provisional training report, not an independent audit or backup.


### ACC-06/10 cutoff financial statements — 2026-12-14
Inclusive cutoff financial statements: choose a date inside the current financial year; derive opening-plus-posted prefix trial balance, income/expenditure and financial position without editing the project, applying later reversals early, or implying closure. The separate CSV/XLSX report includes the cutoff in rows and filename. Printable section labels the date. Invalid dates refuse export. Prior annual reports remain unchanged. No official compliance or audit claim.


### ACC-03 configuration v2 and label migration — 2026-12-14
ACC-03 configuration v2: explicit version-1-to-version-2 migration adds fixed provisional bilingual transaction/account labels; current v2 JSON supplies those labels, compiler accepts only reviewed stable IDs, exact keys and bounded labels, refuses unknown versions or executable accessors, and returns immutable normalized v2. Existing v1 configuration remains readable without mutating input. UI and report exports use configured labels for selected language; stable posting IDs, OCR aliases, numeric amounts and backup schema unchanged. Assamese terms remain provisional pending local domain review. No claim of full UI translation or official register compliance.


### ACC-06/10 period movement report — 2026-12-14
ACC-06/10 inclusive period movement report: original opening plus posted prefix before the start versus inclusive end cutoff, signed debit-positive/credit-negative account balances and net changes, net income/expense and surplus for the interval, including reversals posted inside it. Explicit date bounds; no gross-flow or closure claim. Shared printable UI and cutoff-specific CSV/XLSX, tests for SHG/VO corrections, invalid ranges and actual browser exports. No journal or backup schema mutation.


### ACC-13 static hosting evidence — 2026-12-14
ACC-13 hosting preparation: after successful actual browser acceptance and unchanged isolated lock, inventory final static output including the generated offline worker and local OCR models. Verify bounded regular nonhidden paths, no source maps or symlinks, required assets, SHA-256 of every file, total, largest asset and checkout commit. Retain metadata in existing candidate evidence artifact. Optional ACCOUNTING_LOCAL_STATIC_EXPORT absolute new directory outside checkout and isolated workspace copies exact verified public bytes plus nonpublic inventory; never overwrite, upload, deploy or declare release approval. Cloudflare Workers Static Assets Free official limits checked 2026-12-14: 20,000 files/version, 25 MiB/file, static requests/storage free (https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ and https://developers.cloudflare.com/workers/platform/limits/). Dedicated origin required for root-scoped offline worker. Remaining: exact canonical admission/release policy, reviewed CSP and headers tested with local WASM/OCR, rights/notice leads, official format and independent bookkeeping review, physical device/print/export/backup acceptance, operator/privacy/support/provider account review and separate scoped authorization for public deployment. No production registry or provider modification.


### ACC-13 static security and provider preflight — 2026-12-14
ACC-13 candidate security/preflight: after generating the offline worker, generate Cloudflare _headers with restrictive same-origin CSP, per-build SHA-256 hashes for generated inline bootstrap scripts, WASM-only eval permission, inline styles only, local/blob image and connect sources, same-origin workers, frame/object/form restrictions, no-referrer, noindex, nosniff, denied permissions and no-cache. _headers is provider metadata, excluded from offline precache and not served by loopback test server; included in deployment-input inventory. Browser regression uses the actual header values on all static responses, checks no CSP violations and existing OCR, backup, export and offline acceptance. Add non-active wrangler.candidate.json outside public assets: no main, bindings, routes, public workers.dev or preview URLs, ./public and not_found_handling none (one root app; missing assets fail closed). No provider command or deployment authorized. Cloudflare official headers and configuration docs checked 2026-12-14: https://developers.cloudflare.com/workers/static-assets/headers/ and https://developers.cloudflare.com/workers/static-assets/binding/. Actual provider response, independent acceptance and release approval remain separate.


### ACC-13 portable candidate verification — 2026-12-14
ACC-13 portable candidate acceptance: independent static package verifier takes expected checkout and inventory SHA-256 from trusted external build evidence, not the candidate itself. Re-enumerates exported files and hashes, verifies count/size/required files, exact disabled Wrangler template, generated CSP hashes, and exact offline manifest excluding provider metadata and the worker itself. Rejects modified/missing/extra/symlinked assets, changed endpoints/bindings, false publication status and mismatched external identity. Every candidate build now exercises real export and independent verification in a separate disposable directory unless an explicit persistent local export path is supplied; CI retains verification metadata only, not the website bytes. Run `node scripts/accounting-candidate-static-verify.mjs /absolute/candidate-directory EXPECTED_CHECKOUT EXPECTED_INVENTORY_SHA256` with hashes from independently trusted CI. This is integrity verification, not a signed release, official accounting approval or provider deployment. #161 passed six exact-head workflows including ACCOUNTING_STATIC_HEADERS_BROWSER_PASS (49210591473 job 151389138485); merged c30dcfd01e4609a295bc8999f46320b23e9dcd6d, zero file difference; 29 files, 25244628 bytes, inventory 689561258d3d503256c435d496cd2b8aebeb5326c7c6e59fc4d79ef9af341f97. Successor verification pending. Full CI may be required for new release-verifier infrastructure paths.


### ACC-13 candidate notices and acceptance — 2026-12-14
ACC-13 candidate notices: visible English training limitations, factual privacy/data lifecycle, synthetic-only issue reporting and provisional Assamese summary. Browser checks expand notices and verify link without navigating externally. No invented operator identity, private support mailbox, approved legal terms, provider retention or effective date. Public issues must never contain private financial data, credentials or exploit details. Independent language, legal/privacy, accounting and licensing review and confirmed private support remain pending. Acceptance matrix in ACCOUNTING-PLATFORM-RELEASE-ACCEPTANCE.md distinguishes training preview from production. #162 merged 3be4e3cd5737a3c7feecf9d7d99cfa6c3ea4c5ce, six exact-head workflows and actual portable export verification (49211238402 job 151391199472): 29 files, 25244628 bytes, tested checkout 15b0e485843801f5054e4407ad8f4f3853018eda, inventory SHA256 8ae3ee258e238b0a0092c5980758eb4de9a34516e5db6d893ad67eaeea65761a. Zero file delta; exact-main artifact identity remains separate. No provider action.


### ACC-13 bundled and copied asset rights evidence — 2026-12-14
ACC-13 licensing evidence: enable Vite's actual browser bundle JSON license report in Accounting static output; reconcile reported package identities with frozen installed package notice evidence, explicitly distinguish the five first-party workspace packages, hash the copied Tesseract assets against their build manifest, retain installed conventional/alternative notice leads and complete report/lock hashes in the existing candidate evidence artifact. Vite report is shipped in static bytes; metadata is not a redistribution clearance. Upstream Tesseract data sources (https://github.com/naptha/tessdata/blob/gh-pages/README.md, https://github.com/tesseract-ocr/tessdata and https://github.com/tesseract-ocr/tessdata_best) describe original traineddata and integer conversion; upstream model data is Apache-2.0 while npm wrapper metadata may differ (eng 1.0.0 MIT). Do not synthesize copyright notices or infer that package MIT covers all underlying models. Exact provenance, copied package/worker/embedded dependencies and complete redistribution notices need independent review. No provider action. #163 six exact-head workflows passed, actual notices and portable package acceptance (49213519317 job 151398514112), merged 8ce638e03e5251cf5b1cdea9b514643935051055; 29 files 25249132 bytes on tested PR checkout 7d3449acca651d382c4d6f355e6f4c92abd9e376, inventory a36f0e8a436252e68220a53f425ea9f282d43217a59ff99b53e1e016ffabc456. New notice evidence CI pending. No additional feature work.


### ACC-13 verified local acceptance server — 2026-12-14
ACC-13 local physical acceptance handoff: verify exported candidate against independent expected checkout/inventory digest; serve only in-memory verified static assets with exact generated headers at 127.0.0.1. _headers and nonpublic metadata are never served; unknown assets 404, non-GET/HEAD rejected, no request-derived disk path, no upload or logging, no listener widening. Actual CI probes every served asset byte/hash, headers and fail-closed missing paths, plus synthetic negative tests. Not a Cloudflare emulator, production release or physical owner observation. Use from clean Ubuntu checkout: `node scripts/accounting-candidate-local-serve.mjs /absolute/candidate-directory EXPECTED_CHECKOUT EXPECTED_INVENTORY_SHA256 4173`; open http://127.0.0.1:4173 in an appropriate browser within the approved local environment. Container host/device access must be arranged separately without public exposure. Stop using Ctrl+C. Parent #164 exact-head license evidence pending; integrate parent first. #163 all six post-merge checks passed.


### Accounting direct image-to-field workflow
Supported printed tables can be recognized directly into editable, source-adjacent accounting fields. Edits revoke review; mapping and confirmed atomic posting remain required. Actual SHG/VO register format coverage remains separately verified. Initial PR #166 Accounting candidate CI passed (49217662374); engineering continuity failed solely because root README was missing from the diff (49217662336 job 151411749736). This documentation correction does not change application behavior or bypass CI.


### Basic Assamese cash book — 2026-12-15
Owner supplied two blank ASRLM cash-book samples 2026-12-15: জমা / খৰচ, logical headings তাৰিখ, বিৱৰণ, সাধাৰণ খতিয়ান পৃষ্ঠা নং, ৰচিদ নং, নগদ, বেংক, মুঠ. Basic register view uses actual posting date, reviewed transaction classification and party, existing folio/reference, typed cash/bank/total, and existing opening/closing balancing lines. Nineteen visible body rows per page, extra pages rather than truncation, separate receipt/payment selection and typed CSV/XLSX exports. Both physical monetary subdivisions are unlabeled in supplied samples; preserve a single logical amount rather than infer rupees/paise or any other meaning. Blank images are destination format evidence, not filled OCR fixtures. Existing supported printed source OCR -> editable fields -> reviewed atomic posting -> correct register side. No raw scans committed, exact original form reproduction, handwriting claim, automatic classification of arbitrary source formats or official endorsement. Actual filled anonymized source examples needed for broader OCR coverage. Parent #166 Accounting candidate passed initially, continuity failed missing root README, corrected at 77f5b79d32757a6eed581714c4ece87429da76b3; exact-head CI and ordered integration required. Successor browser test exercises actual synthetic OCR posting, both destination pages and payment CSV. No new dependency or deployment.


### ASRLM versioned owner-sample cash-book format — 2026-12-15
2026-12-15 owner supplied filled dummy ASRLM receipt/payment examples. Introduce versioned config/asrlm-basic.json, strict compiler, seven logical/nine physical columns and 19 body slots, exact notice, organisation/book titles, side labels and summary roles, DD/MM/YY within explicit 2000–2099 training scope. Output from existing posted register projection: brought-forward opening, transaction rows, exact receipt total / payment subtotal, closing and overall; typed CSV/XLSX seven logical amounts with configured titles. Inferred rupee/paise subdivisions supported from filled sample; require confirmation before official use. Configured OCR geometry requires manually cropped full 19-row body, excludes headings, explicit source side, rejects boundary-crossing words; editable unposted draft arithmetic check validates split amounts, dates, row totals, summary order and totals. No automatic journal posting, party inference or grant/donation/other/bank-interest classification. Test transcription of owner dummy examples (9 receipt transactions plus brought-forward, 10 payments; total 45200 INR, payments 22350, closing 22850) and synthetic word-box fixture; actual scan OCR accuracy not established. No raw images committed. #166 merged 9da7c34fd1d03258cf509e385ca1741655c3c2b3 after six head checks; merge includes 13 concurrent shared/doc file differences, so verify exact-main CI separately. New config source path deliberately admitted; full CI for scanner infrastructure. No official endorsement, dependencies or deployment.


### ASRLM reviewed source pair and acceptance — 2026-12-15
2026-12-15 ASRLM A-to-Z handoff: #170 six exact-head checks passed and merged 9681029bfb437237d281bc406d68a1267e689d06. Source review now supports OCR draft or explicit blank manual fallback from selected image, arithmetic plus cell-by-cell review, immutable one-page-per-side source copies, separate SHA-256 identity, date order and cross-page reconciliation, 9-column original text CSV, dedicated A4 portrait print for one or both reconciled source pages. Source copies are memory-only, no auto journal posting, clear on project changes, explicit removal before replacement. Sample diagnostic: local native Tesseract 5.5.0 with asm+eng PSM 11 on manually cropped uploaded WEBP converted to PNG returned 78 receipt and 101 payment words, missed/misread opening fields, references (R01 as RO1), dates, Assamese loan labels and grid artifacts. This is an independent diagnostic, not the shipped Tesseract.js 7 browser/WASM engine or accuracy score. Actual browser scan acceptance is still needed; no raw images in Git. Current app accepts PNG/JPEG, so convert WEBP locally before testing. Preserve headings, 19 slots, source text, blanks, rupee/paise columns (inferred from filled samples), brought-forward date and distinct summary roles; no inference of party ID, grant/donation/other/bank-interest ledger policy, opening balance scope, automatic posting, official approval or paid/provider changes. Source arithmetic matched in transcribed fixture (9+10 transaction rows, 45200 overall, 22350 payments, 22850 closing). New CI and physical print checks pending.


### Accounting private Codespaces preview — 2026-12-15
2026-12-15 Codespaces recovery: owner console reported untracked apps/accounting-platform/pnpm-lock.yaml, Node 24.22.2 instead of 24.23.0, pnpm already correct 12.26.0, then missing dist/unified-products after failed build. Preserve nested lock outside checkout, use exact pins and stop on failure; do not relax source/lock guards. #171 merged 497aa6214480c917ae4a182f0d2006b58eacb321 with all six exact-head and main checks passed. Add Accounting-only private Codespaces launcher and opt-in exact derived app.github.dev Host while binding loopback; default policy unchanged, no trust of proxy-supplied host headers. GitHub Ports visibility must be manually checked Private; only synthetic data, no public port or provider publication. Fresh local export and independent evidence; simulate host/method/path checks in existing test. Actual Codespaces proxy and physical user acceptance not exercised here. Full unified export still excludes Accounting; no dependency or lock changes.
See docs/architecture/ACCOUNTING-PLATFORM-CODESPACES.md.


### Accounting image-worker preview diagnostics — 2026-12-15
2026-12-15 owner screenshot shows loaded Accounting UI at 127.0.0.1:39257, image preparation `Worker job failed: WORKER_ERROR`, no OCR yet. Existing CI tested generated static output through a separate harness; actual local exported preview HTTP probe did not execute image worker. Add bounded same-origin HEAD diagnosis for trusted bundled worker URL only (HTTP status, JavaScript MIME, unreachable, or execution failure); no image bytes/filenames or raw browser errors sent or persisted. New actual exported-preview Chromium test loads document-sized synthetic PNG/JPEG, injects worker asset 404 and verifies diagnostic/retry without journal posting. Exact cause of owner's browser failure remains unconfirmed; use fresh verified port 4173, not transient/random test port, browser Console/Network sanitized worker request status and MIME if persistent. #172 merged c21d8b16c0f09860b7fc3ecb1bc29346d703f91a, six PR checks passed; main CI pending at observation. No CSP relaxation, shared worker changes, external requests, new dependencies or deployment. Actual owner browser and Codespaces transport still need verification.


### Direct ASRLM upload and field extraction — 2026-12-15
2026-12-15 owner verified image preparation on port 4173 at 1443×2048, but upload did not start OCR: existing generic input only called prepareImage, ASRLM flow required manual crop, recognition and extraction. Add prominent dedicated ASRLM upload with explicit side, sample-derived normalized body crop in config, sparse-text OCR and automatic editable 19×9 field draft; existing full-page preview can invoke same action, manually cropped body has one-action OCR/extraction. Boundary-crossing valid OCR words are explicitly unplaced and displayed rather than aborting entire draft or guessing placement. Strict extraction without callback remains unchanged. Crop is a preset for upright matching scans, not automatic line detection; check crop and every cell. No automatic posting or inferred party/classification, no external OCR, no new deps. Browser synthetic full-page test exercises direct upload and actual OCR fields; actual owner scan acceptance pending. #173 merged 2b3d27e8ac9798ee1d2345fcc45129cc203c2d41 after six head checks; main checks separately required. New PR CI pending.


### Simple ASRLM workspace — 2026-12-15
2026-12-15 owner screenshots verify actual OCR grid populated but duplicate image pickers, technical controls and zero posted-register balances cause confusion. #174 merged after six checks. Default UI now a focused three-step ASRLM source workspace: select side and upload once, review editable nine-column grid, retain/view/print/download source pages. One physical image picker in both modes. Advanced tools explicit opt-in switches that same picker to manual preparation, reveals existing OCR/financial controls without deleting them. Source review status remains separate from posted balances. Wider grid and exact configured document titles; no inference of OCR errors or automatic financial posting. Changing side clears unretained draft to prevent relabeling. Existing CI exercises advanced mode after reloads and default actual synthetic full-page OCR with one picker. Owner images showed OCR amount error at row 12 and unplaced grid marks; accuracy work remains separate. No dependencies, paid services or deployment.


### One-selection ASRLM paired upload — 2026-12-15
2026-12-15 owner asks one upload for both pages, no pre-upload side selector, exports directly below extracted data. Default picker now accepts one or two PNG/JPEG pages, processes sequentially with existing local worker and OCR, recognizes exact configured Assamese/English page title in sample-derived title band, keeps independent editable source drafts and preview digests, offers manual side only when uncertain; no file-order guesses. Reuses existing source review, retention, CSV, print/PDF and existing XLSX writer (source nine physical columns as text). Export controls below retained pages; no journal posting or new dependencies. #175 merged 81cf255d5231560ddc08019ed6f68e54b87a48a0 with six premerge workflows. New test uses actual OCR of synthetic title/body pairs in reverse order, existing advanced and source print tests retained, new actual source XLSX check. Real Assamese heading accuracy remains unverified; actual owner scans may require manual confirmation. One or two separate image files only; a combined image containing two pages not supported. No deployment.


### Paired ASRLM end-to-end acceptance — 2026-12-15
2026-12-15 paired workflow acceptance: #176 merged 3cbd95fbbd0531dde10c42d295c49a140899501b after six exact-head checks. Extend the existing default-mode synthetic paired OCR fixture through explicit correction, arithmetic checks, review invalidation, retention, combined CSV download (51 rows, exact values and receipt-first order), actual XLSX ZIP/sheet/string checks (no formulas/external links), and two-sheet print selection. Fixture starts with four recognized tokens per page; remaining synthetic cells are entered through normal user controls. This verifies integration, not full-page Assamese OCR accuracy or physical PDF layout. Keep existing advanced regressions. Add plain-language amount error guidance and explain exports immediately below retained pages. No new feature scope, dependency or provider action; real sample accuracy and independent physical acceptance remain pending.


### Unified single-pass ASRLM OCR — 2026-12-15
Owner approved one upload and no repeated recognition. Candidate uses one full-page local sparse-text OCR per upright page; project title and body from the same bounded TSV. Cache unresolved recognition in memory so manual side confirmation does not rerun OCR. Preserve source review, cash/bank reconciliation, distinct source hashes and existing PDF/CSV/XLSX; no posting, dependencies, storage or release changes. See docs/architecture/ACCOUNTING-PLATFORM-ASRLM-RUNBOOK.md for HLD/LLD, acceptance and risks. Exact-head CI and real scan acceptance pending; do not merge or claim accuracy before evidence.


### Manual AI transcription exchange — 2026-12-15

Optional synthetic cash-book transcription: upload the same dummy image, expand Optional: paste ChatGPT / Gemini transcription, copy the source-specific prompt, manually attach the image to your chosen chat, and paste raw JSON. Confirm replacement and import, resolve unclear cells, check totals and review before existing CSV/Excel/print PDF actions. No provider request is made by this site.


### Actionable OCR review — 2026-12-15

The Accounting review grid now proposes bounded separator corrections and highlights invalid or suspicious fields; compare against the source, explicitly confirm each suggestion, check totals and review before downloading.


### Local extraction recovery — 2026-12-15

Accounting extraction recovery: if local preparation fails, read the page-specific diagnostic and use Retry local extraction. If the image was prepared but OCR is unusable, manual entry can open the existing empty grid without rerunning OCR. Normal successful extraction remains automatic.


### Summary-order recovery — 2026-12-15

Accounting review now displays required summary sequence, missing/unmatched labels and direct navigation to affected cells. For a payment page, compare মুঠ খৰচ, হাতত থকা জমা and সৰ্বমুঠ in that order. Verified downloads remain gated by source review.


### Automatic grid preprocessing — 2026-12-15

Accounting now has experimental automatic table-line suppression before local OCR for calibrated upright ASRLM pages. It leaves the original review image unchanged, displays whether suppression ran, and allows comparison of the recognition-only image. No extra API, paid dependency or guaranteed handwritten accuracy.


### Targeted numeric OCR — 2026-12-15

Accounting now attempts bounded targeted rereads for malformed numeric/date cells after full-page OCR. Candidate readings are displayed separately and require explicit comparison with the source. No extra API or paid service.


### Targeted Assamese-aware particulars — 2026-12-15

After full-page and numeric OCR, Accounting can automatically reread up to three suspicious existing particulars cells. Alternatives require source comparison; no external AI, paid dependency or manual JSON in the normal path.


### OCR accuracy comparison — 2026-12-15

After checking totals and confirming the source, the OCR review panel can display and download aggregate recognition metrics against your reviewed transcription. Mutual blanks are excluded. This is not independent handwriting ground truth; use dummy samples.


### Combined image admission — 2026-12-15

One image can contain both upright cash-book pages side by side or stacked, with equal page sizes. The app splits the normalized image at its midpoint and recognizes each region; inspect both crops and full source. Unsupported layouts require separate images. Existing source exports include composite lineage. No provider integration or paid service.


### OCR performance and release evidence — 2026-12-15

Accounting performance acceptance candidate: measure all occupied synthetic printed cells across separate, horizontal and stacked page inputs; report stage timings locally, reuse one projected OCR result for both targeted passes. Current main at 003e7893a40723af90676d28577dca428f494587 passed six checks and generated 30 assets / 25,357,277 bytes. Publication remains blocked by owner acceptance and unresolved notice/provenance review.


### OCR upstream provenance — 2026-12-15

Accounting OCR provenance candidate: exact pinned upstream language-model identity checks for English and Assamese, local Apache-2.0 license and downloadable model manifest, build/static HTTP regression. PR #190 merged with six passing workflows; its synthetic printed benchmark matched 10/10 occupied cells in each of three layouts and four printed Assamese lines exactly. No representative handwriting or release clearance inferred.


### Accounting release evidence packet — 2026-12-15

Accounting release candidate now produces an aggregate accounting-release-evidence.json when the existing evidence directory is requested. It records exact artifact/lock/source hashes, synthetic OCR benchmark, local export/offline/security tests and unobserved owner acceptance gates; no raw document or financial records. PR #191 upstream-byte/notice tests passed; publication remains gated.


### Bank statement source workflow — 2026-12-16

Accounting now has a candidate pure bank-statement reconciliation foundation for reviewed structured Finacle-style transaction rows. It preserves original source order/lineage and produces chronological monthly bank movement drafts, without inferring cash-only records or posting. PDF rendering, bank OCR extraction and generated register UI/export integration remain pending.


### Finacle image extraction — 2026-12-16

Finacle image extraction candidate: choose bank statement source mode, upload one/two ordered PNG/JPEG pages, inspect and adjust table calibration, edit lines, reconcile printed bank balances, confirm review and export a selected activity month as a derived bank-only ASRLM draft. PDF input and automatic header balances remain pending; experimental layout/OCR accuracy unverified on actual scans.


### Finacle header balance suggestions — 2026-12-16

PR #194 merged after 14/14 checks. Successor candidate proposes explicitly labelled opening/closing Cr balances from cached local OCR text with source page attribution. Never auto-fill or infer missing header amounts from transactions; compare with original source, explicitly apply or manually enter, and invalidate reconciliation and export review on edits. Verify synthetic OCR, CSV, actual Excel ZIP/content and browser print handoff. Actual private scan, physical print and PDF input remain unverified; no new dependency or posting.


### Local PDF renderer evaluation — 2026-12-16

PR #195 merged `5ff0b62dc78d6c28564eef34a5d5e50bdb451c0b` after 14/14 checks; Accounting job 153124824641 verified explicit OCR header candidates, CSV, real Excel ZIP/content and browser print handoff. The isolated PDF evaluation pins pdfjs-dist 6.5.438 and Playwright 1.65.2, resolves a separate lock, installs frozen without scripts, audits and checks package/asset identity, and exercises synthetic raster PDFs with a same-origin worker and restrictive CSP. It never changes the app manifest or either accepted workspace lock, never uploads owner data, and is not runtime admission. Review exact evidence and notices, then separately admit the workspace lock and integrate PDF-to-image provenance, encrypted/complex scan rejection, resource cleanup and actual device/source review. See `scripts/accounting-candidate-pdf-eval.mjs` and `.github/workflows/accounting-pdf-evaluation.yml`. No release or provider authorization.


### PDF renderer evidence and workspace proposal — 2026-12-16

PR #196 initial head passed standalone PDF evaluation (run 49712744455, job 153136965201; no known vulnerabilities, 3,140,370 renderer bytes; artifact 16960681011, lock SHA-256 f062ee6f3b427f617ac4c0667236c2683660aec64a111a7a1c5225d7ccf18f88). Archive metadata digest fc7bed6f6daa6a218027ab5312b4a301db0c3bf91c0e34326cfa1943b42c165a observed, contents not independently opened. Full CI was 12/15: historical IMGENGINE Free audit reported moderate semver GHSA-rfgr-cjwv-66j6; issue #197 tracks remediation, no gate bypass. New temporary workspace proposal adds exact PDF.js only to a copied Accounting manifest, compares accepted lock importers/packages/snapshots and tool/policy sections, rejects drift, frozen-installs and audits candidate. Retain proposal/delta as non-release evidence; accepted lock and app unchanged. Fresh CI and independent workspace admission remain necessary before integrating PDF input.


### PDF lock preservation — 2026-12-16

PR #196 head baa486bf1641c319f308d957d19401231270aa34 standalone evaluation and comparator tests passed, but raw workspace resolution changed IMGENGINE/Design importer contexts and removed existing peer snapshots (job 153147480706; diagnostic artifact 16961369834). No existing package/snapshot block was changed; 13 new packages/snapshots were proposed. Preserve the already accepted unrelated importers and all existing resolution blocks, allowing only the exact Accounting PDF.js importer addition plus additive packages/snapshots. Reject conflicting block edits and unexpected importer drift; retain raw and preserved diagnostics separately. Final strict comparator, frozen install and audit must pass before admission. No accepted lock or runtime manifest change; issue #197 remains open, no bypass. Physical, encrypted/complex and real source acceptance remain pending.


### PDF source provenance foundation — 2026-12-16

Candidate adds a separate bounded PDF parent/page/raster identity contract (one/two ordered pages, exact SHA-256 values, raster bounds, duplicate rejection). ASRLM reviewed sources and Finacle statement projection accept optional validated PDF lineage, revalidate on reconciliation, retain PDF page identities in spreadsheet reports, and reject conflicting parent/page/split identities. Existing image-only behavior remains unchanged. Synthetic unit tests added; no live PDF input, no renderer admission or automatic posting. The renderer must actually hash the original PDF and derived PNGs before these contracts are used. Prior raw resolver removed exactly 15 peer snapshots. Do not label this domain foundation as working PDF upload.


### Historical IMGENGINE security overlay — 2026-12-16

Issue #197: historical source recovery remains immutable and verified against its original anchor and lock SHA-256 `90bf51af745ca94b2febe250d3ac3256df5ed131d3009dd171d695f7efff8b37`. The historical IMGENGINE acceptance runner applies an exact temporary lock overlay for GHSA-rfgr-cjwv-66j6: semver 7.8.5 → 7.8.6 (four references, one package integrity block, one snapshot), matching the current accepted root resolution. Effective lock SHA-256 `50c2c4f986494d15f476cff11d09ebcecf546e2be8d3770d4864040d5f92abf6` is bound to candidate receipts. Reject drift; no audit exemption, no skipped browser tests, no historical source mutation, no release approval. Fresh full frozen install, audit and browser CI required. The PDF preserved proposal independently passed twice at identical lock SHA-256 3182d79e750401622185d3713d1edc9a9263460d58ef3682e164ef78ee68c0d7; it remains not runtime admitted.


### ACC-12 — Direct Finacle PDF input candidate — 2026-12-16

PR #196 merged eee228dfbeae6e1f2c053491a5b45d0f8feeee39 after 15/15 checks; historical IMGENGINE issue #197 closed. Independently downloaded artifact 16961313118 (archive SHA-256 dcda695cb56b05931b239a07b317c4a6663b06a01dfd6af57f7c3b790a357d42), verified ZIP contents, lock, manifest, license and receipts. The successor candidate pins exact PDF lock Git blob bfed92d8f25c3ca27296c5acc46ce8557660b5a5, preserves predecessor lock/policy and root lock, verifies the exact runtime manifest and stages only two browser modules plus license. `src/pdf.ts` rasterizes one/two-page bounded PDF input using a same-origin module and worker, no viewer/actions/annotations, explicit rejection/cleanup, then feeds existing image OCR and bank-only reconciliation. Synthetic PDF browser test checks source SHA-256, OCR fragments, review and export; existing image path remains. No automatic posting, no owner scans, no native assets or production authorization. Fresh exact-head typecheck, audit, browser, notice, offline/static and full parity required. Handwritten ASRLM PDF input and representative private scans remain separate acceptance work.


### ACC-13 — ASRLM two-page PDF source candidate — 2026-12-16

Stacked on PR #198 exact head cc7224b9cb37a5874be107c4bd770bc0744618d9 while full parity remains running. Accounting isolated build/browser passed (job 153160040319); artifact 16963092305 independently downloaded and archive SHA-256 69e0b05ca09b9c1c32873999b989512f4715066744913bb9bf3a10eff5aee62a, all evidence hashes, exact lock and PDF asset inventory verified. `ACCOUNTING_FINACLE_PDF_INPUT_PASS` is present; 35 assets, 28,551,541 bytes. This successor adds one/two-page local PDF input to simple ASRLM cash-book upload, never mixes PDF/image inputs or existing drafts, retains parent/page/raster lineage and review gates, leaves advanced image path and existing image pair/composite path intact. New actual synthetic two-page raster PDF test includes excess-page rejection, OCR, reviewed pair, CSV/XLSX and print handoff. No claim of representative handwriting accuracy, physical print, release or owner acceptance. Verify successor exact head independently; merge #198 first, then retarget successor to main and verify scope before merge.


### ACC-14 — Offline two-page Finacle PDF acceptance — 2026-12-16

Stacked on #199 exact head 20c7088647c6468845d2794167f9d58a63f4fb23 without restarting the open predecessor CI. Adds actual browser regression using independent synthetic two-page raster bank PDF while disconnected after verified offline cache setup. Tests mixed-source rejection, both page OCR fragments, explicit cross-page date completion and running-balance reconciliation, review-gated CSV/XLSX/print, exact original/raster hashes in each print sheet, and unchanged static cache inventory (no private source/draft caching). Print stylesheet explicitly separates receipt and payment sections. No dependency or canonical root change. Physical print, real representative source and hostile-document acceptance remain unobserved; no publication authorized. Verify predecessor chain first, retarget and rerun exact successor CI before merge.


ACC-13 CI correction: job 153161959587 passed earlier bank PDF and image pair regressions but timed out before new ASRLM PDF upload because the advanced-only project reset button was hidden. The test now removes both retained pages using visible simple-mode controls and checks empty retained state; no application review or acceptance gate was relaxed. Fresh CI required.


### ACC-15/16 — Approved document-first export strategy (2026-12-16)

Owner approved PDF, PNG and JPEG as primary formats; remove Excel after verified lock retirement; retain CSV and JSON recovery in advanced data tools. Predecessor #199 and #200 exact heads passed 14/14 and actual ASRLM PDF and offline bank PDF markers; #198 still awaiting full parity. This successor introduces bounded local Canvas rendering from reviewed rows with A4-proportioned 2480 × 3508 pixel pages, local pinned Assamese font with OFL notice, explicit per-file download (avoids multi-download browser blocking), source provenance and review gate. CSV and temporary Excel hidden behind an opt-in data export toggle in simple view; old Excel runtime remains pending dependency retirement and existing verified regression compatibility. No claim of actual 300 DPI metadata, physical printing, handwriting accuracy, or size reduction until fresh build measurement. Next: retire Excel source/tests and exact successor lock, compare static inventories and loading; then optimize OCR/WASM assets without changing supported language coverage. No production deployment.


ACC-15/16 review hardening: discard prepared document images on source, reviewed bank report, month, review toggle or retained page changes; reject stale async results by generation, cap aggregate encoded images at 48 MiB, reject oversized headers, record exact font license/manifest and verify copied font inventory in retained evidence. Predecessors #198, #199, #200 merged with verified exact-head checks; main 1eb23e755c4760f5e1bbddd787e7607bafa2ea25. Image PR retargeted to main; fresh exact-head CI required.


### ACC-17 — Excel dependency retirement candidate — 2026-12-16

Owner-approved document-first workflow: remove Excel entirely, retain PDF/PNG/JPEG and advanced CSV/JSON. This successor removes Excel UI and dynamic runtime imports, preserves CSV/accounting/print/image assertions, and removes the exact `write-excel-file@4.1.8`, `archiver-node@8.0.9`, `fflate@0.8.4` package and snapshot blocks and one Accounting importer entry. All three are absent from canonical root; retain all shared dependency contexts. Preserve original PDF lock and manifest as immutable evidence; strict deterministic retirement plus root admission comparator, frozen install, audit, installed inventory and actual browser acceptance required. No paid service or production deployment. Compare accepted static inventories before claiming size savings.


### ACC-18/19 — Measured document-only baseline and conditional OCR runtime deduplication — 2026-12-16

Verified PR #201 artifact 16964282469 (archive SHA-256 0f65268dfe24dd3ec2bf69d6dd4742bf038e9abec4c3a93172acec2273a82c94, checkout 45f5f27a3622a4dcde791ec080aa5b552f865248) and #202 artifact 16964337467 (archive SHA-256 5c2fc315e9d3af2b672c8e0f1befd5b4c49d0f3c0c34415e521a3f276c29918e, checkout 6ca91bad54ff8b43c89574abb38a00def478e771): all ten recorded evidence hashes in each archive verified; exact image exports and Excel retirement markers present. Static inventories 38 assets/28,609,694 bytes vs 37 assets/28,530,734 bytes, reduction 78,960 bytes (0.276%). OCR 24,849,213 bytes, PDF 3,151,147 bytes. Three standalone WASM binaries total 8,575,228 bytes; do not assume they are redundant. Candidate omits each only when its exact complete base64 data-URI payload matches the original frozen binary; otherwise retains it. Preserve wrappers, all three capability variants, language models, notices, lock, and existing offline behavior. Fresh browser probes force all three exact core wrappers through actual Chromium OCR using test-only local API; normal app still selects capabilities automatically. Retained inventory verifies omission and actual browser never requests omitted binaries. No savings claimed until fresh artifact; no physical device or release approval. Stacked on #202 to preserve predecessor CI; merge #201 and #202 first.


### ACC-20/21/22 — Demand-loading and optional offline evidence (2026-12-16)

PR #204 merged `e0fb3bf499ce3ddb0534e16b83bb3ccee0fe9dee` after 3/3 workflows; preceding main #203 push 6/6 successful. Existing app already dynamically imports OCR and PDF and installs the complete offline cache only with explicit consent. Do not rewrite working loading architecture or drop fallback binaries without measured evidence. This successor adds local server response-body byte counts and elapsed times for clean startup, first synthetic OCR, repeat OCR with a new worker, and explicit offline preparation. Startup must make zero OCR/PDF asset requests; ordinary OCR must not load PDF assets. Browser routing disables HTTP cache, so repeat is not a real warm-cache benchmark; body bytes are not compressed wire bytes. Verify actual cached body sizes and show MiB in the offline status, not storage quota or financial data size. Retain the demand-loading marker and aggregate phase data in the exact static evidence packet. No new dependencies, cache policy or financial logic changes, no private scans or external network. Fresh CI required; actual mobile CPU/RAM and network testing remain separate. No deployment.


### ACC-25A — Bank offline document-image acceptance (2026-12-16)

Successor to demand-loading candidate #205. Extend the existing reconciled synthetic two-page Finacle offline PDF browser flow through actual receipt PNG and payment JPEG downloads, signature and 2480 × 3508 decoded size checks. Revoke review after each prepared image and assert download disappears and export controls disable; re-confirm explicitly before next output. Preserve offline static cache inventory and all source, bank arithmetic, print and CSV controls. No runtime/dependency change; evidence marker ACCOUNTING_BANK_OFFLINE_IMAGE_PASS required. Actual physical printing, visual glyph/layout and owner private-source acceptance remain unobserved. Stacked on #205: verify predecessor and retarget before merge. No publication.


### ACC-24A — Advisory ruled-document deskew (2026-12-16)

#205 merged `0922e93c1876681feb0bcd52caab787fcbfa993f` after six successful workflows; job 153179344583 measured 401,087 startup body bytes/620 ms, zero OCR/PDF requests, first OCR 8,457,145 bytes/840 ms, repeat 8,448,911 bytes/849 ms, offline cache 28,524,090 bytes/35 files. #206 merged `3ccfd83fbbec27b051eccb06eb1967ad0139ddf6` after four successful workflows; job 153179834802 emitted actual offline bank PNG/JPEG and review-revocation marker. Loopback routing disables HTTP cache; no real mobile or print evidence. New successor adds an advisory signed half-degree ruling-angle estimator on bounded normalized source pixels: 31 sampled columns, at least four separated thin groups, ambiguity/edge rejection. Only advanced full unrotated source; suggestion updates manual angle but never transforms image or changes source/preview digest until explicit Apply. Weak/ambiguous evidence leaves angle unchanged. Unit tests cover signed tilt, upright, blank, sparse/thick/out-of-range rulings and immutability; actual synthetic browser acceptance required. No perspective detection, automatic table geometry, handwriting accuracy claim, new dependency, native build, or deployment. Preserve manual fallback and financial review.


### ACC-23A — Paired degraded printed Assamese benchmark (2026-12-16)

Stacked on #207. Two synthetic Assamese cash-book phrases, known +6/-5 degree skew and lower contrast, same source identity before/after explicit deskew, contrast and threshold. Retain paired character/word edits, reference denominators, exact numeric match and elapsed milliseconds in technical evidence; never require improvement or misrepresent printed font as handwriting. No real records, new dependencies or financial changes. Existing clean printed baseline from #205/#206 was 0/33 character edits, 0/8 word edits, four exact numeric matches, not representative accuracy. Fresh CI required for new benchmark. Actual handwritten dummy-source acceptance, perspective and physical printing remain separate. Merge #207 first and retarget. No deployment.


### ACC-23B — Independent dummy-page reference benchmark (2026-12-16)

#207 merged `4fa6deaf11a59fadcccc9af34dae63b58a759d7f` after six successful workflows; candidate job 153181832335 emitted signed deskew domain and actual browser acceptance. This successor adds a local, source-bound independent reference JSON envelope (`asrlm-reference-v1`, side, original SHA-256, 19 × 9 physical cells), explicit same-source attestation, strict shape/size and unresolved-value rejection, and aggregate comparison against immutable first projected OCR. Reference text clears after successful measurement; aggregate remains transient and can be cleared. No source or editable cell mutation, review authorization, export or external network. Independence is user-attested, not certified. Browser test uses a synthetic printed fixture, checks mismatch rejection, actual metric equality, text clearing and unchanged review controls. No real financial data, representative handwriting claim, dependency change or publication. Stacked on #208; verify predecessor, retarget, and require exact-head CI before merge.


### ACC-29 — High-resolution scanned PDF recovery (2026-12-16)

Owner screenshot shows nearly blank bank PDF previews despite extraction complete. Private local PDF inspection established scanned JPEG images exceed 8M normalized output limit; no actual document, identifier, amounts or digest retained in public Git. Separate embedded image cap 16M pixels (~64 MB RGBA per image) from unchanged 8M output/4096-side/12 MiB limits and 30-second PDF deadline. Reject sparse output before OCR (at least two horizontal ink bands excluding bottom scanner footer); not proof of every object rendered. Actual synthetic portrait/landscape raster-only regression uses 12.6M/9.92M embedded JPEGs, verifies visible ink and bounded output and rejects footer-only page. No external OCR, dependency, lock, provider or financial policy change. #211 and #212 are merged in main, both six exact-head workflows successful; actual owner scan acceptance remains pending. Next: better table boundary calibration, visible bank-only ASRLM format, no fabricated cash/party classification. No publication.


### ACC-30 — Scanned Finacle layout and nine-column bank-only cash book (2026-12-16)

Owner clarified that bank statement is input and handwritten ASRLM cash-book form is target output, not a second statement or a ground-truth match of the same period. Real source and identifiers remain private. Add explicit scanned first-page/continuation geometry presets, conservative exact ordered four-header boundary suggestion, larger source previews and explicit reproject from existing TSV without OCR rerun. Add visible reviewed receipt/payment tables and use same nine physical columns (cash rupees/paise, bank rupees/paise) for PDF print and PNG/JPEG; preserve existing logical CSV/audit and original bank movements. Cash, folio, voucher remain blank, no invented accounting categories or posted entries. Output is bank-only monthly training draft; manual review/reconciliation and explicit source confirmation remain mandatory. Physical paper/handwriting, perspective correction and actual private scan accuracy not verified. Stacked on #213; merge predecessor first and require exact-head CI before merge.


### ACC-31 — Bank transaction source-line review (2026-12-16)

#213 and #214 verified merged into main; each six successful workflows. Latest browser job 153201294973 emitted ACCOUNTING_HIGH_RES_SCAN_PASS and ACCOUNTING_BANK_PHYSICAL_REGISTER_PASS. New successor preserves exact editable source-line ranges for assembled transactions (including cross-page date fragments), permits explicit insertion before a missing line in the original page order, and links assembly/running-balance failures to the relevant source line. Accept explicit separated ledger day/month/year fragments without borrowing a date or amount from another row; reject unresolved or conflicting values. Source line metadata is transient, no change to financial posting, review or export rules. Synthetic domain/browser regression required. No actual owner records, dependencies, paid services or deployment.


### ACC-32 — Monthly bank reconciliation and all-month print (2026-12-16)

Expose chronological observed activity months and exact opening/deposit/withdrawal/closing totals, with no certification of missing months or complete calendar coverage. After the same explicit whole-source review, print all activity months (at most 12 per action), each month receipt then payment using the nine physical columns, preserving PDF/image-batch source identities and bank-only limitations. Existing individual-month PDF/PNG/JPEG and logical CSV remain. Revoke review to remove print contents and disable exports; no automatic posting. Browser fixture exercises two distinct synthetic months, exact carry-through, four print sections and revocation; not physical print evidence. Stacked on #215; verify predecessor integration and retarget to main before merging. No actual account records, dependency, paid service or deployment.


### ACC-33 — Spatial Finacle header balance suggestions (2026-12-16)

Successor to #216. The prior #215/#216 offline browser failure was caused by the test reading the new combined page/line label as the old page-only cell; fixed on both branches without removing the two-page OCR assertion. New bounded geometry parser associates exact Opening/Closing Balance labels and adjacent explicit Cr amounts on the same printed baseline within the first-page header band, including side-by-side columns. Reject missing label/amount, distant or low-confidence words, wrong baseline, intervening text, invalid paise or non-credit marker; preserve existing textual suggestions and distinct conflicts for manual verification. No inferred balance, auto-accept, posting, private source material, dependency or deployment. Synthetic domain and actual two-column scanned-header browser acceptance required. Merge #215 into main, then retarget #216 to main before merging; retarget #217 only after #216 is integrated. Never merge successor into predecessor branch. Actual owner scan accuracy remains unobserved.


### ACC-34 — Reviewed local cash-book particulars (2026-12-16)

#217 integrated into main at 43fcbd458689611244a40e1285de949a14b8518a, all six exact-head workflows successful; candidate job 153207056313 emitted ACCOUNTING_BANK_SPATIAL_HEADER_PASS and full browser acceptance. New successor adds optional Assamese/English descriptive bank movement suggestions and bounded user-entered particulars. Every report appends the unchanged original narrative; audit, amounts, dates and bank-only unknown cash/folio/voucher fields remain unchanged. Interest label only when explicit narrative marker exists; no automatic economic classification or transfer/loan/savings inference. Changes revoke review and prepared images; source edits clear labels. Domain and browser acceptance required, no private records, dependency, provider or deployment change. Actual owner scan and physical print remain unverified.


### ACC-39 — Explicit bank-source guidance and visible particulars (2026-12-16)

Owner screenshot showed Finacle customer/header words and transaction fragments in the handwritten ASRLM input grid. The source is bank statement, target is Assamese cash-book draft. Add prominent direct bank-workflow button before upload, bounded conservative OCR bank-document marker warning before ASRLM grid projection, and explicit switch button that removes only the flagged draft and focuses the bank upload (original PDF/images must be selected again). No inferred amounts or automatic posting. Open optional bank particulars panel by default after successful reconciliation, with existing one-click suggestions and editable labels; preserve original narrative and explicit review. #218 is already on main b7a9bffd2ffbfd965bbc680b1fa5bddf3c6b639a, six exact-head workflows passed. Synthetic wrong-source domain/browser tests required; weak or unreadable markers may not be detected. No actual account identifiers, dependencies or deployment. #219 remains separate (actual PDF page count assertion failed); do not merge it without correction.


### ACC-37R — Isolated A4 bank print recovery (2026-12-16)

#220 is merged at 693f738f8d944583e30aa49a9c0f470d8c1a505e with six successful workflows. #219 actual PDF test failed: job 153210222395 produced four pages instead of two. Successor from current main preserves #220 and the original two-page assertion. Isolate all non-bank main children (including accounting summary heading), assign named portrait page at body/main level, remove screen margins and compact headings, use nine physical column widths. Keep actual generated PDF parse and log page sizes, text lengths and synthetic narrative-presence flags for diagnostics. No actual records. Fresh CI required; physical printer and long-document acceptance remain separate. Supersedes #219 only after successor exists; no bypass, new dependency or publication.


### Accounting Platform annual register candidate (ACC-40, 2026-12-17)
The bank-source workflow is extended on the ACC-40 candidate branch to support explicitly confirmed reporting dates and statement coverage, twelve months of date-based weekly receipt/payment sections, and bounded browser-local annual/selected-month PDF and selected-section PNG/JPEG output. This is a bank-derived draft, not complete verified cash accounting. See [Accounting roadmap](docs/engineering/ACCOUNTING-PLATFORM-ROADMAP.md), [application instructions](apps/accounting-platform/README.md), and [CI-to-Docker preview](docs/architecture/ACCOUNTING-PLATFORM-DOCKER-PREVIEW.md). Candidate exact-head CI, review and owner physical print remain required; no production release.


### ACC-41 — Verified cash supplements and contra entries (candidate, 2026-12-17)
PR #224 merged at 96c90a4bf1db84a2e839495a7de8d2a587384973 after six successful PR workflows. Job 154123261581 emitted ACCOUNTING_BANK_ANNUAL_PASS (actual 24-page synthetic A4 PDF) and ACCOUNTING_DOCKER_PREVIEW_PASS. ACC-41 extends the same non-posting annual draft with explicit full-year cash opening/closing balances, evidence references, ordered user-reviewed cash receipts/payments and source-index-bound contra pairs. Unknown bank classifications stay unknown; both transfer legs share C identity, one exact amount and reference, no invented income or expense. Cash reconciliation rejects mismatches, duplicate references/links, insufficient cash, invalid dates, and mismatched source/period. Combined totals remain blank when bank coverage is incomplete; no automatic posting. Edit/review revocation hides supplemented annual exports. The existing local PDF/PNG/JPEG path distinguishes supplemented drafts. Synthetic core/browser tests and ACCOUNTING_BANK_CASH_CONTRA_PASS are required; no claim of independent record completeness, journal/loan-ledger certification, production readiness or physical print. Practice-mode generator, meeting schedules, larger/digital PDF input and independent OCR acceptance remain separate milestones. See ACC-41 handoff and roadmap. Preserve existing exact-main CI/Docker loopback runbook and no paid services.


### ACC-42 — Independent practice cash-book generator (candidate, 2026-12-17)
ACC-41 PR #225 merged at 6fab9714891b31a682826b995e6c7594ce127bec after six exact-head workflows passed, including ACCOUNTING_BANK_CASH_CONTRA_PASS and actual selected-month PDF; all six main push workflows also passed. ACC-42 adds a separate sample-only workspace, not a bank-document or journal import mode. Configure SHG/VO, January/April year, 1–16 fictitious participants, weekly meeting weekday, savings, opening fictional own fund, one optional loan with six exact principal instalments and specified interest, monthly expenses and cash-to-bank contra. Use UTC calendar scheduling (52/53 actual weekdays), existing immutable integer-paise journal checks in an internal disposable project, and the compiled ASRLM column/row policy. Aggregate savings per simulated meeting in registers while retaining per-participant closing balances. Reject negative cash and invalid parameters. Return only sample reports and totals, not a Project, journal entries, import, backup or source identity. Mark each PDF/PNG/JPEG page SAMPLE / PRACTICE / NOT AN ACTUAL ACCOUNT RECORD; no access to existing bookkeeping controls in sample mode. Settings edits or exit revoke sample exports. Browser regression compares actual pre/post bookkeeping backup, parses the downloaded sample annual A4 PDF, verifies PNG and 19-slot layout. Require ACCOUNTING_PRACTICE_ISOLATION_PASS on exact candidate CI. This is a bounded synthetic scenario, not generalized loan servicing, government-approved form, actual account record or independent OCR/physical print evidence. No new dependencies, paid services or production deployment. Continue separate actual-source admission, meeting/calendar configuration, loan/member ledger workflow, larger PDF security and physical acceptance. Use existing exact-main CI → Ubuntu Docker loopback preview.


### ACC-43 — Positioned digital Finacle PDF extraction (candidate, 2026-12-17)
ACC-42 PR #226 merged at 9e3b1f5ed9c0556692aab7186c02b8a425426f68 after six successful PR workflows, actual sample annual PDF/PNG and unchanged project-backup regression (job 154135136810). ACC-43 uses the existing pinned PDF.js 6.5.438 worker to read bounded upright horizontal positioned text before OCR. An internal geometry adapter reuses the seven-column reconstruction and source-line assembler; its sentinel value is not OCR confidence. Require seven separately positioned explicit headers on one baseline per page, both printed labelled balances with no conflicts, no unplaced/overlapping body text, no duplicate rows and exactly reconciled chronological order. Any unsupported or inconsistent layer falls back to existing local Tesseract OCR for the whole batch; never silently correct amounts. Still rasterize locally for visual review and source fingerprint compatibility (no raster OCR when the digital candidate passes). Original PDF SHA-256 and page raster evidence stay intact. Reconciliation is not completeness or text-layer authenticity proof: compare every row to the visible source and explicitly review before export. Current one/two-page, 12 MiB, 4096 side/8M raster pixel, 30s PDF limits preserved. Candidate only, synthetic vector PDF and corrupted layer fallback tests require ACCOUNTING_FINACLE_DIGITAL_PDF_PASS. Complexity O(n²) bounded by 2,000 runs per page for ambiguity detection, O(n log n) sort, O(n) projection storage; no per-character geometry guesses. No new dependencies, no owner financial data in Git or public deployment. Next: independent OpenCV.js licensing/security/build/size and benchmark admission, stronger multi-line header/continuation geometry, recognition provenance, larger bounded PDF evaluation and physical review. Current stack remains PDF.js/Tesseract.js/WASM/TypeScript/Vue/Nuxt; defer PaddleOCR, ONNX Runtime, additional AI models, remote inference, GPU and paid APIs until separate approval. Local Docker Desktop Ubuntu 24.04 on Windows 11, existing exact-main candidate runbook; no Windows host dependency installs. Zero recurring service target excludes hardware, electricity and connectivity costs.


### ACC-45 — Bounded six-page bank PDF intake (candidate, 2026-12-17)
Baseline b26f736e77d0e426d2b184dd036e4fc898e9a06d, PR #227 merged with six PR and six exact-main workflows passed (main run 50005441900, job 154141676053). Independent of blocked OpenCV admission: bank PDF accepts one to six pages with existing 12 MiB original limit, 4,096-side/8M per-raster ceiling, 24M aggregate raster pixels, 24 MiB aggregate PNG and 24 MiB normalized preview bounds, 60s render deadline. Handwritten ASRLM PDF import remains one/two pages and 30s. Scope-specific provenance validator requires exact order, unique raster hashes and parent digest; bank digital fast path validates all pages or uses OCR for the whole batch. Sequential rendering clears the canvas and page resources; sequential OCR reuses existing bounded workflow; retained compressed files/previews have explicit aggregate caps. This is not a measured browser peak-memory guarantee. Keep all source hashes and explicit user review, reject seven pages, duplicates, overbudget batches, corrupt input; do not truncate or silently skip pages. Six-page synthetic vector PDF and three-page scanned PDF browser tests, strict two-page ASRLM regression, core aggregate and provenance validation. Require ACCOUNTING_BANK_BOUNDED_PDF_PASS and applicable exact-head workflows. Candidate only, no new dependency, external processing, AI models, paid service, real financial data or deployment. Larger than six pages and representative accuracy remain pending independently bounded evaluation. OpenCV PR #228 initial job 154143417966 failed strict CSP; preserve security, no unsafe-eval. Existing exact-main Docker loopback runbook remains valid after merge and successful main CI.


### ACC-46 — Reviewed actual meetings and participant cash activity (candidate, 2026-12-17)
ACC-45 PR #229 merged at d150824698b837d683fc5dcae0e05e962b76e1d1 after six exact-head checks, including six digital, three scanned and seven rejected pages (job 154147274479). ACC-46 adds optional source/period-bound meeting records to the existing verified full-year cash supplement: one per actual date, chronological, unique evidence reference, explicit attendance 1–10,000, limit 366. Optional participant ID (SHG member or VO group) and actual meeting date link on each cash movement; link must be an evidenced meeting on the movement date. Contra cannot carry participant/meeting attribution. Unique identified attendees cannot exceed recorded attendance. Summarize explicitly linked savings, unknown if no linked savings, and participant recorded cash savings/refunds/loan disbursements/principal/interest; unsplit instalments never allocated to principal or interest. These are activity totals, not complete member balances; no opening party assumptions, automatic posting, assumed weekly savings or practice contamination. Existing date-group weekly headings unchanged; linked participant/date printed in particulars. Review edits revoke exports. Core and Chromium tests verify evidence, link rejection, reconciliation and revocation; require ACCOUNTING_VERIFIED_MEETINGS_PASS. No dependencies or deployment. OpenCV #228 remains blocked by strict CSP; independent work continues. Physical print, configurable recurring meeting plans, full party ledgers and representative accuracy still pending.


### ACC-47 — Reviewed participant savings and loan balances (candidate, 2026-12-17)
ACC-46 PR #230 merged at 485460500de90dc2a8f92089a8ef2736de7931f8 after six exact-head workflows passed, including ACCOUNTING_VERIFIED_MEETINGS_PASS and Docker acceptance (job 154152590024). ACC-47 adds an optional participant ledger to the reviewed cash supplement. Require full confirmed bank coverage of the reporting year, complete reviewed participant roster (max 500), explicit opening and closing savings/loan amounts and independent evidence references, attributed cash movements, and exactly one user-reviewed classification with evidence for every in-year bank row except a confirmed contra. Bank amounts/dates remain source-derived; never classify a deposit automatically. Distinguish principal and interest; reject unsplit cash instalments, unlinked participant movements, wrong bank direction, duplicate references/links, negative end-of-day balances and closing mismatches. Interest does not reduce principal. Cash plus bank movements reconcile savings and loan balances independently without journal posting or audit claims. Same-day cross-channel order is unknown; only end-of-day balances checked. UI shows participant balances and evidence; annual PDF/PNG/JPEG particulars preserve bank source narrative with explicit participant classification and reference. Standalone participant-ledger download is not included. Editing revokes reviewed exports. Require ACCOUNTING_PARTY_LEDGER_PASS and all applicable workflows. No new dependencies, real account records, paid services or deployment. OpenCV #228 remains blocked by strict CSP; independent work proceeds. Separate physical/representative OCR acceptance, config-driven reporting policy and loan-specific multi-account schedules remain pending.


### ACC-48 — Participant reports and configuration-driven annual labels (candidate, 2026-12-17)
ACC-47 PR #231 merged at 0611c7d76ea23f7cc24124f52b380e546ca86d1f after six exact-head workflows passed, including ACCOUNTING_PARTY_LEDGER_PASS and Docker acceptance (job 154156225917). ACC-48 moves bilingual weekly labels/suffixes to config/asrlm-basic.json under annual, validates exact schema and fixed 1–7/8–14/15–21/22–28/29–31 date intervals, supports legacy configuration with defaults. No executable configuration or date-boundary change. Adds selected-participant standalone A4 raster PDF including balance summary, movement references and source SHA-256, and PNG/JPEG summary only. Requires the full-year reviewed ledger, revalidates evidence and closing balances, never exports unrelated participants; invalidation on edit/selection change/exit, no posting or independent certification. Existing bounded renderer limits apply; large reports may reject instead of truncating. Core and browser tests verify exact values, editable labels, actual selected PDF/PNG and revocation; require ACCOUNTING_PARTY_REPORT_PASS. No new dependencies, actual financial data, paid services or deployment. OpenCV remains blocked by strict CSP. Next independent benchmark and richer configuration/loan-specific ledger policy; physical owner acceptance remains unobserved.


### ACC-49 — Independent synthetic bank OCR degradation benchmark (candidate, 2026-12-17)
Baseline ACC-47 merge 0611c7d76ea23f7cc24124f52b380e546ca86d1f, six exact-main workflows passed (run 50011489107, job 154161968100). Independent of ACC-48 and blocked OpenCV admission. Exercise the actual existing browser bank upload/OCR on one independently rendered synthetic two-transaction bank table, original PNG and deterministic low-contrast JPEG / tilted noisy JPEG. Measure uncorrected fragment assembly, seven exact fields per expected/extra row, three exact numeric fields, complete exact rows, whether the assembled draft reconciles against independently known printed reference balances, elapsed time and source/reference hashes. No fuzzy matching, no silent correction, no review or posting, no minimum accuracy claim; failure to assemble counts as no exact fields and a reported assembly error. Preserve the diagnostic in the technical evidence packet (ACCOUNTING_BANK_OCR_BENCHMARK_PASS means measurement executed, not that all variants reconciled). No private statements, runtime code/dependencies, CSP changes, paid services or deployment. This small printed fixture does not establish representative bank accuracy, handwriting, Assamese-language bank OCR, peak process memory or owner physical acceptance. Expand independent synthetic corpus and memory measurements separately. ACC-48 participant exports remain independently gated.


ACC-49 integration note (2026-12-17): PR #233 passed six workflows on its original base; job 154167655147 measured original 14/14 fields, 6/6 numeric, 2/2 rows (1313 ms), low contrast and tilted/noisy each failed assembly (0/14 assembled field matches, 1308/1312 ms). These are diagnostic outcomes, not character-level OCR accuracy or an owner benchmark. PR #232 merged at 02eb2025f9e0c309b10a3d3a59f70aca96d87e27; replay the diagnostic on that exact base, retaining ACCOUNTING_PARTY_REPORT_PASS. Combined CI pending. No silent numeric repair or dependency change.


### Pinned historical IMGENGINE Vite overlay acceptance candidate — 2026-12-17
Issue #236 / proposal #238: exact previously audited artifact 17105072952 reproduced byte-for-byte in run 50053363078, retained-delta job 154305214256 (36 operations, 56 removed and 68 inserted blocks). Independent ZIP extraction and reconstructed Git blob IDs match: lock 2f54012c511eed2bbf34fd230ddb8704b1406044, manifest 94bead57453a5acc403dfa00c1e7904985381f0a. Pin the complete exact lock and manifest under engineering/security-overlays; validate original historical lock SHA-256 and manifest Git identity, effective SHA-256 and Git blob identities, manifest override-only changes, strict frozen install and post-build nonmutation. No registry lock re-resolution, no historical source mutation, no advisory waiver. Graph review: 603 → 609 package metadata records, Vite 8.3.6 → 8.3.7, Rolldown 1.2.16 → 1.2.19 with matching bindings and optional WASM dependency chain (@emnapi/core/runtime beta, @emnapi/wasi-threads, @napi-rs/wasm-runtime, @tybys/wasm-util, tslib); both semver 6.3.2 and 7.8.5 replaced by 7.8.6 via global override. These are real compatibility risks, not assumed harmless. Retain production dependency audit, unit, build and static checks and run all four historical browser lanes including desktop Chromium; exact overlay path changes trigger full coverage. Separate acceptance candidate only, no release or merge approval. Issue #236 stays open until actual complete exact-head CI, review and subsequent accounting stack integration; original repositories preserved.


### ACC-50 — Isolated practice component and browser memory diagnostic (candidate, 2026-12-17)
ACC-48 PR #232 merged at 02eb2025f9e0c309b10a3d3a59f70aca96d87e27, six PR and six main workflows passed. ACC-49 integrated PR #234 merged at 28b71eef873addc23c8ddb669a8c51305615c271 after six exact-head workflows (job 154195790784); superseded #233 was closed without deletion. Combined diagnostic: original 14/14 fields, 6/6 numeric, 2/2 rows (807 ms); low contrast (798 ms) and tilted/noisy (805 ms) failed assembly with conflicting continuation errors. Do not label these as character-level OCR scores. ACC-50 extracts the practice workspace to app/PracticeWorkspace.vue with its own fictitious state and export lifecycle; parent retains open/busy interlock and passes only format, not journal or source data. Original settings retained across close/reopen; generated reports/images invalidated, no bookkeeping mutation. App source decreases from 261798 to 252375 bytes (9423 bytes); child 10673 bytes. Exact source inventory admits only the new component; 256 KiB per-file and 1 MiB aggregate limits unchanged. Require ACCOUNTING_PRACTICE_COMPONENT_PASS alongside existing PDF/PNG and unchanged-backup check. Add Linux Chromium process RSS diagnostic during six-page digital and three-page scanned upload, sampling the CDP-reported process set through /proc status every 250 ms, with first/last/max sampled aggregate RSS and skipped sample count. Shared pages may be counted more than once; not true peak, unique physical memory, leak proof or optimization claim. Unsupported measurement explicitly unavailable; no fake values. Preserve diagnostic in existing evidence packet. No dependency, paid service, CSP or publication change. Further decomposition should preserve source allowlist, UI, review gates and synthetic tests; improve degraded OCR through explicitly measured independent proposals. OpenCV #228 stays blocked. Physical owner acceptance remains pending.


### ACC-51 — Explicit bank OCR row-angle compensation (stacked candidate, 2026-12-17)
ACC-49 main verified at 28b71eef873addc23c8ddb669a8c51305615c271. ACC-50 PR #235 accounting candidate passed (job 154199075412), including component lifecycle and sampled Chromium aggregate RSS: six digital pages max sampled 960204800 bytes (5 samples), three scanned pages max sampled 1093701632 bytes (15 samples); shared RSS may be double-counted and true peak is unknown. Full Product workspace acceptance failed on critical Vite advisory GHSA-p4f5-76q4-ffq7 in historical IMGENGINE Free (issue #236); no bypass or merge. ACC-51 depends on the exact ACC-50 head a581d355d63643965e0359ba7833e2be47ecb355, not yet accepted main. Add opt-in bank OCR row tilt from -3 to +3 degrees in 0.1 degree steps; adjust only vertical grouping coordinate by the centered tangent slope. Source image, TSV words, bounds and column assignments unchanged; digital PDF path stays at zero. Reprojection replaces selected page fragments and revokes review; reset to zero restores original grouping (not manual edits). No automatic angle choice or digit repair. Core synthetic 2-degree slope test, column-crossing and bounds rejection, browser trial on independently known 1.2-degree fixture, baseline comparison and reversible zero control; require ACCOUNTING_BANK_ROW_TILT_PASS diagnostic, not a claim that tilted or low-contrast OCR is fixed. No new dependencies or services, CSP changes, publishing or owner acceptance. Low contrast and image-space deskew/contrast preprocessing remain independent evaluation work. Keep PR stacked until #235 security gate is resolved, then verify against current main.


### ACC-52 — Optional bank OCR contrast/noise preprocessing (stacked candidate, 2026-12-17)
ACC-51 PR #237 passed all six exact-head workflows (job 154214227975), including row grouping and reversible zero. Known 1.2-degree tilt still yielded 0/14 exact assembled fields, 0/6 numeric and FINACLE_DATE, not a successful recovery. Predecessor #235 remains blocked by the full workspace critical Vite gate; separate security proposal #238 addresses issue #236 without waiving the audit. ACC-52 adds optional source-preserving grayscale quantile contrast and five-sample cross median + contrast. Restrict width/height to 4096, pixels to 8M, encoded retry to 12 MiB; reject insufficient dynamic range. Source Blob/preview/digest and original TSV retained, same dimensions and original column boundaries; explicit retry re-recognizes using the existing English Tesseract worker, replaces only selected-page editable fragments on success and invalidates review; failure retains previous fragments. Restore original OCR words using current boundaries, not previous manual edits; header suggestions remain from original. No automatic selection or numeric repair. Compare both degraded variants against unchanged baseline and retain processed hashes, exact assembled field/numeric counts, errors, reconciliation and timings in packet. Require ACCOUNTING_BANK_PREPROCESS_PASS diagnostic (execution only, not an accuracy guarantee). Main Vue source 256940 bytes before subsequent changes, below unchanged 256 KiB bound. No new runtime dependency, paid service, native development, CSP relaxation or publication. Stacked on #237; no merge until #235 full gate and current-main combined verification. Physical acceptance and true peak memory unmeasured.


### ACC-53 — Annual continuation integrity (candidate, 2026-12-17)
PR #240: shared annual renderer repeats nonfinancial weekly headings on continuation pages and keeps month-end summary rows together. Preserve every transaction and the 19-row form. Additional pages are intentional. Both-language and both-side boundary regression added; exact-head CI required. No posting, dependency, AI, cloud or publication change. Predecessor #235 and security issue #236 block main integration. See apps/accounting-platform/AGENTS.md and docs/engineering/handoff/acc-53-annual-continuation.json.


### ACC-54 — Source-linked repeated bank transaction review (candidate, 2026-12-17)
PR #241: exact repeated source facts are grouped in the reconciled Finacle projection; all source occurrences remain and are linked from the bilingual review panel. Repeated observations can be legitimate; no auto-delete or repair. Exact-head CI required; #235/#236 and predecessors block main integration. See apps/accounting-platform/AGENTS.md and docs/engineering/handoff/acc-54-bank-duplicate-review.json.


### ACC-55 — Explicit fitted image-space bank deskew (stacked candidate, 2026-12-17)
ACC-53 #240 and ACC-54 #241 now passed all six exact-head workflows; #235 and security issue #236 remain the integration gate. Based on ACC-54 046ac2900a52aeb4642588f062596ec91396cc79. Add opt-in deskew-and-contrast OCR using the existing signed row angle (nonzero, ±3 degrees maximum). Inverse bilinear sampling on a white fitted grayscale canvas retains the whole source extent at the same bounded dimensions, at some resolution cost; source bytes/preview unchanged. The new OCR words are in candidate coordinates; verify column alignment against original and recalibrate if needed. Successful retry resets row tilt to zero to prevent double compensation; original OCR restoration uses current boundaries/angle, not previous edits. Existing header candidates and financial review remain authoritative, no automatic repair or recognition selection. Core tests verify signed slope correction and input immutability; browser measures the independent tilted/noisy fixture against original, including exact field/numeric counts, reconciliation and digest, under ACCOUNTING_BANK_IMAGE_DESKEW_PASS (measurement only). O(width × height) time and memory; no new dependency, AI, native code, paid service, CSP change or deployment. Actual accuracy, physical acceptance and CI not yet established. OpenCV remains separately blocked.


### ACC-56 — Advisory OCR header column calibration (stacked candidate, 2026-12-17)
Based on ACC-55 candidate 3ad746654e413491aa961680fdf9731ba100f6ab (#242). Add a bounded geometry-only suggestion from one uniquely recognized, same-baseline exact sequence of seven Finacle labels, including split ledger/value date words. Derive normalized midpoint column edges and header bottom, require adequate spacing and noncrossing recognized body geometry with both dates, balance and narrative. Abstain for missing/ambiguous/overlapping headers or incompatible body; no inferred labels, no automatic transaction edits, no automatic use. Explicit selection updates calibration only, revokes review, and requires separate reprojection and source comparison. Digital path unchanged; original image and OCR words preserved. Core synthetic positive and negative cases and actual browser no-header abstention check. This is advisory OCR geometry, not physical grid or perspective detection, not proof of accurate or complete source capture. No new dependency, AI, paid service, CSP change or deployment. Exact-head CI and owner acceptance pending; security issue #236 continues to block integration.


### ACC-57 — Targeted original numeric-cell OCR review (stacked candidate, 2026-12-17)
Based on ACC-56 candidate d3a8e7cbf37d3245b27dbf14f57300adab4744f2 (#243). Extend existing OCR word grouping with tight source rectangles for occupied cells, rejecting overlap. Only original unchanged OCR page projection, existing observed money cells (withdrawal/deposit/balance) and original normalized image can be reread; no inferred blank regions, processed geometry or stale edited lines. Explicit button runs existing local English Tesseract worker with single-line mode and numeric/direction whitelist, existing timeout and cleanup. Retain source and all editable fragments, revoke prior review for an actual retry; show a distinct parseable raw candidate with original value and source line, requiring user to compare and manually enter a correction. Never append inferred Cr/Dr, auto-repair or post. Same monetary fact is not a distinct candidate. Core synthetic regression checks rectangle, staleness, blank, direction, multiline and amount constraints; browser verifies original source and line values remain unchanged (abstention permitted). Actual numeric recovery and representative OCR accuracy not established. No dependencies, AI, services, CSP relaxation or deployment. Existing security blocker #236 and predecessor gates remain mandatory.


### ACC-58 — Conservative recognition candidate comparison (stacked candidate, 2026-12-17)
ACC-56 #243 passed all six exact-head workflows. Based on ACC-57 74162f43c065d15b0872c7db3d8bbaad091a4de1 (#244). Compare the previous editable page transcription against each successful processed OCR retry before replacing editable fragments through the existing explicit retry action. Show fragment counts, syntactically valid occupied money counts, and up to eight changed cell examples only if unique complete ledger/value date and narrative anchors match positionally; otherwise abstain from pairing. No fuzzy matching, inferred fields, ranking, automatic repair, or claim that syntax implies accuracy. Previous editable state is not necessarily original OCR; source image and original OCR restoration remain unchanged, but prior manual edits are not restored by that action. Bounded pure comparator, source immutability and ambiguity regression, actual browser retry display assertions. No new dependencies, AI, network processing, CSP changes, posting or deployment. CI and representative accuracy pending. Existing #235/#236 gate remains.

ACC-57 browser correction: initial run 50048865720 passed domain tests but a neighboring input intercepted the reread button click (job 154289807080). Put reread buttons on their own full-width wrapping line inside the table cell. Preserve the genuine Playwright click and immutability assertions. Corrected exact-head verification required.


### ACC-59A — Bank review component and stylesheet separation (stacked candidate, 2026-12-17)
Based on ACC-58 2d5aaad3dfafb737620d1f8467fe6988b3f776a5 (#245). Move reconciled transaction table, monthly totals, duplicate source links, descriptive particulars and review attestation into BankReviewPanel.vue with typed readonly inputs and explicit focus/particulars/review events. Parent remains the sole owner of financial state, review invalidation, edits and export authorization. Move existing global CSS unchanged into app/accounting.css using the original SFC style source, preserving print selectors and styling order. app.vue UTF-8 size 261782 → 248949 bytes; component 5659 bytes and stylesheet 8204 bytes. Admit only these two named source paths; 256 KiB/file and 1 MiB aggregate limits unchanged. Preserve actual browser source-link, particulars and review-revocation tests and add explicit component presence assertion. No new dependency, AI, storage, service, CSP or posting changes. Exact-head CI pending; #235/#236 and predecessor gates remain. Next: extract bank intake/recognition state in small verified stages rather than increasing budgets.


### ACC-59B — Validated Finacle adapter configuration (stacked candidate, 2026-12-17)
Based on ACC-59A c6c66437b524ffd5970604e693d0e7e9d9ea05d6 (#246). Move the existing three scanned calibration presets, landscape selection ratio, OCR header labels and digital header aliases into config/bank-adapter.json. Compile once with exact schema, fixed seven semantic field IDs/order, bounded literal labels, globally unique aliases, strict integer normalized geometry, immutable results and no executable regex or dynamic code. App initial page layout, explicit preset selection, header advisory and digital exact-header matching consume the configuration; malformed unmatched debit/credit parentheses are no longer accepted as aliases. Preserve all reconciliation, financial semantics, source bounds and review gates. Only the existing Finacle adapter is supported; no claim of another bank format or universal parsing. New exact source path admitted without increasing budgets; core config tampering and parity tests, existing digital/scanned browser regressions retained. No dependencies, AI, CSP, posting, paid services or deployment. Exact-head CI pending; #235/#236 and predecessors remain blocked.


### ACC-60A — Bounded PDF raster sampling (stacked candidate, 2026-12-17)
Based on ACC-59B 466da200b95605e06fc3a7fa2991da63438bedad (#247). Replace the full-page getImageData allocation in the existing sparse/blank PDF raster check with 64-row readback strips. Preserve exact original x/y stride, alpha/color threshold, band counts, acceptance rule, raster dimensions, PNG identity, text extraction and page/byte budgets. At the supported maximum width, one temporary JS pixel buffer is at most 1,048,576 bytes rather than a full raster buffer of up to 32,000,000 bytes. This is a deterministic per-readback allocation bound, not a measured browser RSS or latency improvement. Existing browser high-resolution/sparse PDF regressions retained, new core parity tests cover odd sizes, strip edges, alpha, blank pages and invalid inputs. No new dependencies, AI, native code, paid service, CSP or deployment changes. Prior #247 accounting workflow reached browser evidence, then failed in the unrelated editor browser smoke (Chrome target timeout); existing historical IMGENGINE Vite advisory remains the primary integration gate. Exact-head verification pending; no merge or release authorization.


### ACC-60B — Local PDF phase timing (stacked candidate, 2026-12-17)
Based on ACC-60A c2a1f5eae9eaedb5742c4a1a8c1604758870144e (#248, six workflows passed, historical jobs intentionally skipped in accounting-only lane). Instrument successful PDF preparation with monotonic elapsed time, input bytes and per-page pixel/PNG sizes and text, render, sparse check, encode and hash timings. Diagnostic state lives only in current local bank draft and clears on removal; no source text, persistent telemetry, network or external service. Existing six-digital/three-scanned browser fixture measures actual renderer stages, exports validated CI evidence, and checks clear-on-removal. Timings exclude subsequent OCR, review and final teardown; rounded phases need not sum to total. No measured comparison against pre-ACC-60A version or claim of speedup. Existing limits and source identities unchanged. No dependency, AI, paid service, deployment or security gate changes. Exact-head CI pending; pinned overlay #249 full acceptance remains separate.


### ACC-61A — Eight-page bounded bank PDF candidate (2026-12-17)
Based on ACC-60B 3637359594853abc68ea61d3fbe519706d8dc41e (#250). Raise only bank PDF page count from six to eight; retain exact 12 MiB source, 24M aggregate raster pixels, 24 MiB aggregate PNG/preview, per-raster bounds, sequential rendering, 60s PDF deadline and unchanged 2-page ASRLM scope. No resolution reduction, budget increase, guessed missing data or partial acceptance. Eight pages are conditional on existing aggregate limits; larger aspect-ratio pages can fail. Preserve six digital/three actual scanned fixtures and add eight-page positioned digital PDF at a naturally narrower portrait aspect, nine-page rejection, over-budget eight-page rejection, unique raster evidence, review gate and complete source hash export. Core scope/budget parity tests. No claim of eight scanned-page OCR benchmark, arbitrary-size support or device memory guarantee. No dependencies, AI, paid service, CSP or deployment changes. Exact-head verification pending, pinned security overlay #249 still separate.


### ACC-62A — Direct monthly bank-only PDF download (candidate, 2026-12-17)
Stacked on ACC-61A #251; baseline 9b11264a7752a25338b93117cd3849dbcd9f1c11. The earlier eight-page test failure was a month-scope assertion: January CSV was incorrectly expected to contain August. The corrected test selects every activity month and checks the exact month filename, corresponding narrative, absence of other months' narratives and every parent/raster fingerprint. Its new CI must pass. ACC-62A adds a direct local A4 PDF download from the already reviewed selected-month bank draft, reusing the same nine-column sheets as PNG/JPEG and the existing bounded raster PDF renderer. Both receipt and payment sheets are included, with source fingerprints and explicit bank-only training designation; no print dialog, no annual coverage assertion, no inferred cash or posting. Cancellation/current-report identity prevents stale output; all existing review and renderer limits remain. If the renderer's row/page/byte bounds are exceeded, export rejects instead of omitting rows. Existing searchable Chromium print remains available; the direct PDF is rasterized, not searchable. Browser test parses actual PDF for A4 dimensions, both image pages and review revocation; require ACCOUNTING_BANK_MONTH_DIRECT_PDF_PASS and applicable exact-head CI. No new dependencies, AI, paid services, deployment or rights clearance. Security #236 and predecessor integration remain gated.


### Accounting integration candidate ACC-50–62 and security overlay — 2026-12-17
Main 28b71eef has exactly the same tree as accounting stack ancestor 2c8363d8. Integrate verified terminal accounting head 3d74c6c (#252, all six workflows including actual monthly A4 PDF and Docker loopback) and security overlay head b7a37c05 (#249, five workflows including all four browser lanes and zero reported advisories) on a main-targeted candidate, with both original heads retained as parents. Nonoverlapping overlay paths use exact original Git blobs; four overlapping root documentation files retain main plus both append-only histories. This is not merge/release authorization, rights clearance or proof of combined CI. Earlier stack failures include historical Vite advisory, unrelated Design smoke timeout and corrected month-scoped CSV/accessibility regression. Full-scope exact-head verification is mandatory; no classifier modification, skipped gates or production deployment. Keep #236 open until security review/integration succeeds; retain the original PRs and branches until verified integration. ACC-63A #253 remains separate. Actual device/print, representative handwriting and OpenCV CSP admission remain pending.


### Historical security overlay notice review — 2026-12-17
PR #255 first exact head ee56543c: notice workflow 50060611930/job 154330119060 passed with 25 package identities, 11 integrity-verified archives, all registry license declarations present. Conventional root notices missing for @napi-rs/wasm-runtime, @rolldown/binding-linux-x64-gnu and @rolldown/binding-wasm32-wasi. Evidence packet SHA-256 87817240daece2b53fc8a9825c79a5402ebc9f033cd9ca1630107f6430b03401. Engineering continuity failed because root documents were not updated; this correction retains the rule and changes no runtime, dependency, security gate or evidence code. Inspect actual license text and bundled third-party notices for the missing leads; other platform bindings are metadata-only. No redistribution clearance, no merge or publication approval. Preserve #236 and full combined #254 checks until resolved.


### ACC-63A — Named bank cash-book visual register and dated blue entries (candidate, 2026-12-17)
Baseline 3d74c6c4f4b45990016d7df199a038ef07620d95; PR #251 exact head 93a6e1ff and #252 exact head 3d74c6c each passed all six applicable workflows, including ACCOUNTING_BANK_EIGHT_PAGE_PASS and ACCOUNTING_BANK_MONTH_DIRECT_PDF_PASS, respectively. #251 measured eight unique raster hashes, 22,380,544 aggregate pixels and 561,833 encoded PNG bytes; nine pages and over-budget eight pages rejected. Add optional bounded organisation name to visual monthly/annual bank drafts, using existing selected SHG/VO profile, blank by default, never inferred from source. Name is transient, clears on new source/project/removal, invalid input blocks export, changes invalidate prepared images and report identity. No changes to financial amounts, source rows, accounting review, participant reports, practice mode, CSV or posted records. Preview, print and existing local raster PDF/PNG/JPEG sheets show supplied name; dated transaction cells use dark blue #153a83 while totals, headings and form grid remain neutral. No simulated signatures/approval. Existing page/row/byte limits retained; long names may require continuation pages rather than truncation. Browser regression checks printed name on both pages, actual raster PDF blue pixels, blank source reset, dated-vs-summary colors, annual preview name and existing 24-page/financial gates. Require ACCOUNTING_NAMED_BLUE_REGISTER_PASS and exact-head CI; no dependencies, new OCR/AI, paid service or deployment. Physical owner acceptance and integration security #236 remain gated.


### ACC-64A — Eight-page cash-supplemented register export (candidate, 2026-12-17)
Stacked on exact verified ACC-63A #253 (09544fc0, six workflows). An eight-page bank PDF with reviewed cash boundary evidence can produce 13 visual notes (3 status + parent fingerprint + 8 raster fingerprints + one opening/closing evidence note); existing 12-note guard rejected that otherwise valid report. Admit exactly 13 notes globally, retain all other existing text, geometry, per-sheet and output byte/page limits. Include the opening/closing evidence in corresponding annual browser-print pages, without changing journal amounts or review. Actual browser regression uses synthetic eight-page PDF and independently reviewed opening/closing cash, verifies all 24 print-register sections contain every source hash, boundary evidence occurs only on respective months, downloads and parses January and December A4 PDFs, and checks revocation. Physical pages may expand for wrapped notes; no missing rows, no forced 24 physical-page claim. Require ACCOUNTING_EIGHT_CASH_EXPORT_PASS and exact-head CI. No additional dependencies, AI, paid services, posting, real data, or deployment; main integration #254 and rights #236 remain gated.

### ACC-65A · Annual and monthly register PDF selection (candidate, 2026-12-18)

Based on ACC-64A #256 at b06551b3 with six successful workflows. See apps/accounting-platform/README.md and docs/engineering/handoff/acc-65a-register-selection.json. Preserve reviewed SHG/VO projections and every continuation. Both sides remain the default. Annual and selected-month PDF downloads can also target জমা or খৰচ. Check localized month names, side-specific reference headings, optional Assamese date and amount digits, cancellation and distinct annual filenames. Only generated visual cells may change. Keep source identity, unknown values, fixed resource limits and all review gates. Require ACCOUNTING_REGISTER_SELECTION_PASS, the eight-page cash boundary regression and exact commit CI. No new dependencies, posting or deployment. Integration and rights review under #236 remain separate.

### ACC-66A · Bank OCR review and missing page activity (candidate, 2026-12-18)

On ACC-65A #258, see apps/accounting-platform/README.md and docs/engineering/handoff/acc-66a-bank-observations.json. Preserve the initial placed fragments in memory. Show minimum Tesseract scores only on unchanged OCR cells. Never expose digital TSV sentinel scores as confidence. Shortcuts navigate to the five lowest date and money scores. Restore explicitly resets review. Independently verify statement net movement in paise and require a separate source check for pages with no represented transaction. Keep existing full review and all source limits. Require ACCOUNTING_BANK_OBSERVATIONS_PASS and all applicable GitHub workflows. No persistence, production release, model, dependency or hosting changes. Physical acceptance and #236 remain open.

### ACC-67A · Ruled annual and practice forms (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-67a-ruled-register.json. Match the owner example's bottom summary placement and grouped Cash and Bank headings in local annual and practice visual exports. Preserve 19 slots, typed monetary subdivisions, source lineage, practice warnings and all continuation parts. Never copy private examples into Git. Check real PNG border geometry with ACCOUNTING_RULED_REGISTER_PASS and retain annual PDF, cash boundary and practice regression checks. No new dependency, storage, deployment or posting changes. Physical print and representative scan acceptance remain open.

### ACC-67B · Weekly balance review and meeting calendar (candidate, 2026-12-18)

Based on #261 at 9f4d95e7. See apps/accounting-platform/README.md and docs/engineering/handoff/acc-67b-weekly-reconciliation.json. Preserve partial coverage and unknowns, separate bank and reviewed cash balances, and distinguish optional weekday plans from evidenced meetings. Monthly visual registers now share annual digit selection. Require ACCOUNTING_WEEKLY_REGISTER_PASS and all applicable CI on the candidate. No posting, persistence, dependencies or deployment. Integration and rights review under #236 and physical acceptance remain open.

### ACC-68B · Bilingual statement suggestions (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-68b-bank-purposes.json. Match the entire normalized narrative and correct bank direction. Unknown purposes retain neutral movement labels. Keep original text, cash, ledger mappings and source hashes unchanged. Check ACCOUNTING_BANK_PURPOSE_PASS and all applicable workflows on this commit. No dependencies, persistence, posting or deployment. Review #236 separately.

### ACC-50 through ACC-68B · Combined accounting and security review (2026-12-18)

This candidate preserves the accounting source from #262 and the historical dependency overlay and notice checks from #255. Run full GitHub Actions on the combined main-targeted PR. Inspect ACCOUNTING_BANK_PURPOSE_PASS, weekly balance checks, the ruled register, 24-page synthetic exports, Docker acceptance and all applicable product lanes. See docs/engineering/handoff/acc-50-68b-integration.json. Do not infer rights clearance or publication from CI. Missing package notice review remains open under #236. No deployment or automatic merge.

### ACC-69A · Check printed totals before cash-book review (candidate, 2026-12-18)

A missing credit and debit of the same amount can leave the bank balance unchanged. Compare the original statement's printed totals and counts against the assembled rows, then check each group of repeated entries. Keep unavailable figures blank. See the [accounting guide](apps/accounting-platform/README.md) and [engineering handoff](docs/engineering/handoff/acc-69a-statement-controls.json). The accounting workflow requires ACCOUNTING_BANK_CONTROLS_PASS. No new external services, deployment or automatic posting. Independent rights review remains open under #236.

### ACC-69B · Reporting year boundaries

The annual preview shows how many months are fully, partly or never covered by the statement and separates recorded activity from movements outside the selected year. A bank-only draft requires at least one overlapping day. Check ACCOUNTING_ANNUAL_SCOPE_PASS in addition to the statement checks above.

### ACC-70 · Statement header suggestions and row order (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-70-statement-extraction.json. A validated positioned PDF opens in review on upload. Retain explicit review of the source, printed controls and date range. Use only original header words for summary suggestions. Offer the opposite ledger order only after validating every row both ways. Require ACCOUNTING_BANK_HEADER_REVIEW_PASS and ACCOUNTING_BANK_ORDER_ASSIST_PASS alongside annual, OCR and Docker checks. No new service, model, persistence or deployment. Keep #236 open.

### ACC-71 · Monthly and weekly reconciliation PDFs (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-71-reconciliation-pdf.json. Preserve the annual registers. Separate A4 summaries show bank activity and optional verified cash. Exclude confirmed internal transfers from both sides of the combined view. Never fill in uncovered activity. Require ACCOUNTING_RECONCILIATION_PDF_PASS, source and browser regression tests, and Docker acceptance. No extra dependencies, storage, paid processing or deployment. Review #236 separately.

### ACC-72 · Search and review long bank statements (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-72-bank-review.json. Keep all original indices and reconcile the complete draft. Show 50 lines or transactions at a time, support bilingual search and one removal undo. Require ACCOUNTING_BANK_LARGE_REVIEW_PASS, full-month export under search, existing OCR review and Docker checks. No persistence, additional packages, journal or hosting changes. Review #236 remains open.

### ACC-73 · Find bank statement differences (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-73-bank-diagnostics.json. Compare adjacent observed balances in ledger order. Keep source line numbers across page breaks and link directly to the fields for review. Never correct an amount automatically. Require ACCOUNTING_BANK_BALANCE_GAPS_PASS, long statement, PDF, OCR and Docker checks. Keep #236 open.

### ACC-74 · Reuse the original upload and check scanned balances (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-74-single-selection.json. Keep the original selection in memory for an explicit switch to bank processing. Preserve PDF identity and existing bank work. Require ACCOUNTING_BANK_SINGLE_SELECTION_PASS and the existing review gates. Keep #236 open.

### ACC-75 · Estimate page tilt and undo an OCR retry (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-75-automatic-tilt.json. Estimate signed tilt from edge alignment only. Require explicit processing and compare every field. Keep one undo until the next edit or reconciliation. Require ACCOUNTING_BANK_ESTIMATED_TILT_PASS and all original comparison checks. Keep #236 open.

### ACC-76 · Compare a field with its source (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-76-source-detail.json. Bind each view to the original page and an immutable word box. Reread only an unchanged OCR projection. No automatic application. Require ACCOUNTING_BANK_SOURCE_DETAIL_PASS, tilt recovery, original and PDF checks. Keep #236 open.

### ACC-77 · Track and cancel bank processing (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-77-cancel-import.json. Show real page counters, cancel a partial batch without keeping accounting rows, and preserve existing lines when a retry stops. Prevent silent replacement. Require ACCOUNTING_BANK_CANCEL_PASS and the existing full review checks. Keep #236 open.

### ACC-78 · Fit the report to a complete printed year (candidate, 2026-12-18)

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-78-printed-reporting-year.json. Align the year only after explicit selection of a complete labelled January or April year. Retain independent review of coverage. Require ACCOUNTING_BANK_PRINTED_YEAR_PASS, previous continuation checks and Docker preview. Keep #236 open.

### Historical overlay notice evidence for #236 (2026-12-18)

The separate schema 2 evidence candidate checks all 25 archives with the existing registry, integrity and size restrictions. Five SHA-256 pinned release files cover the NAPI-RS 1.2.6 runtime manifest and project notice plus the Rolldown 1.2.19 manifest, project and third-party notices. Preserve archive gaps, registry revision comparisons and upstream source texts separately. No binary attribution or rights clearance follows automatically. See docs/engineering/handoff/imgengine-overlay-release-evidence.json. No product, dependency, lock or deployment changes.

### ACC-79 · Accounting integration and browser dependency review (2026-12-18)

See docs/engineering/handoff/acc-79-client-notice-review.json. Combine #274 with #264. Require all 25 archive checks, the historical IMGENGINE production audit and HISTORICAL_IMGENGINE_CLIENT_NOTICE_CHECK on each browser lane. Compare the client report and actual static inventory. Review public source and preview separately from permissions to distribute build tools or release any product. Keep the accounting app local and retain the existing scope classifier, deadlines and release controls.

### ACC-80 · Browser-local scan quality and technology decisions · 19 December 2026

See the [recognition guide](docs/architecture/ACCOUNTING-PLATFORM-RECOGNITION.md) and [handoff](docs/engineering/handoff/acc-80-shadow-retry.json). Use the explicit shadow retry on the original OCR source only. Verify ACCOUNTING_BANK_SHADOW_PASS, the unchanged annual register and offline checks, review revocation, undo and Docker preview. Keep the existing Vue, Nuxt, TypeScript and local WASM pipeline. OpenCV #228 remains isolated. No additional model, native build, hosting, external OCR or deployment.

### ACC-81 · Find bank edits across every source page · 19 December 2026

See apps/accounting-platform/README.md and docs/engineering/handoff/acc-81-bank-edit-summary.json. Keep change counts on the active draft, compare with the latest observations, keep manual lines separate and verify navigation across the 50-line display limit. Require ACCOUNTING_BANK_EDIT_SUMMARY_PASS and the complete statement checks. Never interpret a difference count as accuracy.

### ACC-82 · Annual practice pair · 19 December 2026

See docs/engineering/handoff/acc-82-synthetic-annual-pair.json and docs/architecture/ACCOUNTING-PLATFORM-RECOGNITION.md. Preserve the synthetic-only origin, fixed filenames, independent PDF inspection and hashes, private loopback preview and unchanged static inventory boundary. Never retain a user-selected file or an entire downloads directory.

### ACC-83 · Printed page order · 19 December 2026

Check the [annual example and print order](docs/architecture/ACCOUNTING-PLATFORM-RECOGNITION.md#check-the-order-of-printed-pages) and [handoff](docs/engineering/handoff/acc-83-physical-page-numbers.json). Require ACCOUNTING_PDF_NUMBERING_PASS on the selected revision. Count physical continuation pages and restart only for a new file. Keep source page references intact.


### Kotha-Lipi studio shell follow-up - local candidate 2026-12-29

The separate speech edition now has the dark studio header, task rail, script drawer, centered A4 writing surface, draggable and collapsible formatting palette, slash commands, keyboard modes, counts and zoom. Existing ONNX, microphone, draft insertion, DOCX, TXT, project-file and print handlers stay connected. See the [studio UX handoff](docs/engineering/handoff/kotha-lipi-studio-shell-ux.json) for scope and local review evidence. The document remains the current textarea and layout model. Text color is not in that schema. Local speech output requires an installed Assamese or Bengali voice; recognition is Assamese-only and file transcription accepts WAV. MP3 and bilingual recognition are not available. The preview remains noindex; canonical and language alternates need an approved voice origin. No remote fonts, ads or public route were added. Public writing files, cache and receipt are unchanged. PR #292 merged this source into main commit 2314011. Windows Chrome review remains pending; the PR page showed no reviews and 4/6 checks passed with two failures. Speech has not been published; do not upload it to the writing Worker.

### Kotha-Lipi responsive layout correction - local candidate 2026-12-29

The screenshot review exposed header overflow and a wrapped keyboard-language label. The responsive correction keeps the desktop header on one line, uses a two-row tablet header and a fixed mobile header, moves mode selection into the drawer on narrow screens, and places quick edits and Copy in the document tools. See the [layout-fix handoff](docs/engineering/handoff/kotha-lipi-studio-responsive-layout-fix.json).

### Kotha-Lipi narrow-screen and preview follow-up · candidate 2026-12-30

The exact drawer → conjunct insert → undo → redo → close → typing-mode switch → resize journey exposed a 32 px mobile header overflow. The speech edition now wraps the brand subtitle within the header and keeps the rail aligned to the measured header height at 320, 360 and 390 px. The live preview stays text-only for inserted edits and history changes and clears with the existing customer-reset handler. Focused dictation and static tests passed 13/13. A local Chromium smoke also passed the responsive sequence, text-safe preview, copy, TXT/DOCX download, print and customer reset. The full model-backed audio suite was not run because espeak-ng and SoX are absent in the container; no speech-accuracy claim follows. Windows Chrome review remains pending. PR #292 later merged this source into main commit 2314011. The public PR page showed no reviews and 4 of 6 checks passed; dictation browser acceptance and the Design historical snapshot job failed. Keep voice verification pending and speech publication separate from the writing Worker. See the [M0/M1 handoff](docs/engineering/handoff/language-studio-m0m1-20261230.json).
