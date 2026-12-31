# Language Studio - M0 baseline, M1 strategy, M2 architecture and M3 interface

As of 31 December 2026
Milestones: M0 baseline is on main through #296 (no review recorded); M1 specification is on main through #299 (three checks passed; no review recorded); M2 architecture baseline reached main through #298/#299; proposed Nuxt successor PR #301 merged to main at 6bc64ca8 (three checks passed; no review recorded); M3 interface source in PR #302 was tested at 332a681 (Language product and dictation checks pass; Design, four IMGENGINE Free lanes and aggregate candidate fail; review pending)
Repository: Rofikali/product-platform
Application identifier: language-platform

"Language Studio" is the requested working product brand, not trademark or domain clearance. Keep repository, package, app path, Worker and release identity as product-platform/language-platform unless separately approved. This plan is not release authority.

## GitHub integration checkpoint - 31 December 2026

PR #296 merged to main at f8d38c0 with three checks passed and no review recorded. PR #297 merged only into its old M0 feature branch. PR #298 then merged the M2 baseline into the M1 feature branch at fdad5a1, and PR #299 merged that combined M1/M2 baseline to main at f91e0ca9a9673d572635ddc048f21314eb32304a; #299 had three checks passed and no review recorded. Nuxt successor PR #301 merged to main at 6bc64ca8fd5c6bc34e859b0cc14058550e87ee2c with three checks passed and no review recorded. The main-based M3 source candidate in PR #302 was tested at 332a681; Language product, verify, shared-workspace, documentation, scope and dictation checks passed; the Design lane, four IMGENGINE Free lanes and aggregate candidate failed. The exact dictation workflow's fixed 24-clip FLEURS smoke recorded 123/431 word errors and 248/2791 character errors, without an approved quality threshold. GitHub records no review. See the [integration handoff](handoff/language-studio-pr-integration-20261231.json) for the earlier topology observation and the [M3 handoff](handoff/language-studio-m3-interface-20261231.json) for current work.

## Executive direction

Build an Assamese-first writing workspace for people who need useful documents in Assamese and English. Typing is one part of the workflow. The product already has an editor, transliteration suggestions, a small dictionary, templates, search, formatting, history, exports and a separately assembled local speech edition.

The dated public-source review below shows capable input tools and document editors already exist. Test around document tasks, privacy boundaries, exports, shared-device handover and evaluated Assamese speech, not a claim that Assamese typing or browser-local processing is unique.

Ordinary writing remains free and needs no mandatory login. Ads, subscriptions, payments, analytics and server-side document storage are not approved for the MVP. There is no evidence for market size, adoption, conversion or revenue forecasts.

## M0 rebaseline - current main e762aaa (30 December 2026)

This current-source audit supersedes the earlier snapshot below. It is a discovery report, not a release or migration approval.

### Exit criteria

| Criterion | Result | Evidence and limit |
|---|---|---|
| Existing behaviour understood | Verified for inventoried and tested workflows | Feature map, static contracts, 107 tests, HTTP checks, responsive Chromium smoke and synthetic service-worker lifecycle. Cross-browser and assistive-technology acceptance remain open. |
| Important user work protected | Verified in the design and synthetic lifecycle | One editable document, explicit exports, no automatic document persistence, explicit session reset, shell-only offline cache, and no mixing cache generations. Real-device recovery and user comprehension remain untested. |
| Migration risks documented | Verified | Static architecture, dependency boundary, CI, voice separation, exports, offline, accessibility and field-evidence risks are recorded below. |
| No major unknown silently ignored | Verified as a discovery record | Open CI, user, speech, device, rights, print, brand and financial evidence is listed explicitly. |

M0 is complete as a documented baseline with open risks. This is not launch readiness and does not say every release check passes.

### Git and repository

- Current remote main: e762aaa82ad91d985cb2288a48ec91a399da0b35, merge of PR #294. The dedicated refresh worktree started clean at this commit; commands ran in the existing Ubuntu Docker container.
- PR #294 merged, but its public merge page reports 7 of 13 checks passed. Language, dictation, documentation, scope, shared-workspace and verify passed; Design and four IMGENGINE Free audit lanes failed, as did aggregate candidate. Merge status does not make those checks green or establish independent review.
- Historical source snapshot verification passed for 261 immutable records. This is historical recovery evidence, not product acceptance.
- PR #295 is separate dependency-overlay work and does not clear PR #294 audit failures.
- No application, dependency, Worker, release, credential or production setting changed.

### Feature inventory and architecture

| Capability | Current implementation | Boundary / limit |
|---|---|---|
| Writing | Static HTML/CSS/JS; one editable document; in-tab history and live counts | No account, server document store or autosave |
| Assamese and English input | Character palette, physical keyboard, Roman suggestions, transliteration, Unicode inspection | Experimental dictionary is not language-quality proof |
| Dictionary and phrase | Built-in and session-only Roman mappings; preview before insertion | No automatic persistence; user reviews spelling and meaning |
| Documents | Generic templates, guided documents, exact find/replace, formatting, A4 layout and preview | Examples are not official or legal forms |
| Export | TXT, DOCX, browser print/PDF and bounded editable project file | Cross-reader pagination and physical print not independently accepted |
| Optional offline | Manifest, explicit static inventory, v39 service-worker cache and SHA-256 receipt | Caches app files only; does not recover an open-tab draft |
| Kotha-Lipi | Separate local speech edition with isolated model/runtime, bounded capture, review and explicit insertion | Voice origin unpublished; UI/synthetic checks do not prove Assamese recognition quality |

Inventory: 18 public writing assets, 15 offline cache paths, 20 writing test files and two dictation test files. The app manifest declares no direct packages or scripts. Root workspace pins Node 24.23.0 and pnpm 12.26.0 and includes a broad shared development graph; the writing app does not use a framework runtime. Keep voice and writing release boundaries separate.

The container had Node 24.23.0, no pnpm on PATH and no root/app node_modules. No install or dependency resolution was attempted. This records manifest/lock boundaries, not a fresh advisory scan or model-license/redistribution clearance.

### Baseline evidence

Inside Ubuntu 24.04 with Node 24.23.0:

- Writing and dictation tests: 107/107 passed.
- Shell integrity, HTTP policy smoke, writing closure, engineering continuity and historical snapshot passed.
- Chromium 159.0.8154.6 ran the synthetic same-origin service-worker lifecycle. Failed precache and digest mismatch were rejected; old clients stayed usable; cache eviction refused newer bytes; removal recovered online; unrelated cache was preserved; offline reload worked; no synthetic document marker entered shell cache. This is not deployed upgrade/rollback or physical-device evidence.
- Writing UI at 320, 390 and 1280 CSS-pixel widths had no horizontal overflow. A preliminary 8-control missing-name heuristic was a false positive: it checked only ARIA/title and missed visible text. Source review found visible button text on each. No missing name is established by that probe; there was no screen-reader or full accessibility audit.
- Model-backed dictation CI was not rerun. No real microphone, Assamese speaker study, Windows owner review, Firefox/WebKit, Android/iOS, physical printer or hosted PWA update is claimed.

### Performance and UX baseline

| Measure | Observation | Limit |
|---|---|---|
| Browser | Chromium 159.0.8154.6, loopback, 1280 x 700, no throttling | One local container sample |
| Navigation | responseStart 231.3 ms; DOMContentLoaded 630.5 ms; load 680.8 ms | Browser startup/profile and local server affect result |
| Initial load | navigation transferSize 53,027 bytes; 15 resource entries; encoded resources 136,855 bytes | Not hosted/CDN compressed transfer |
| Static writing package | 192,832 bytes, 18 registered files; largest 52,727 bytes | Not model bytes or runtime memory |
| Responsive layout | No horizontal overflow at 320, 390 and 1280 px | Not readability, keyboard, zoom, contrast or AT acceptance |
| PWA | Synthetic update, install failure, digest mismatch, eviction and offline reload passed | Not installed profile, deployed rollback or physical device |

### Risk register

| ID | Risk | Evidence / response | Status |
|---|---|---|---|
| LS-01 | Need/differentiation unvalidated | Desk research is not user-task evidence; M1 needs consenting tasks and same-task comparisons | Open |
| LS-02 | Assamese speech quality/device fit unknown | CI/UI are not held-out speakers; evaluate dialect, names, numerals, corrections and device cost | Open |
| LS-03 | Merged source has incomplete CI | PR #294 merged with 7/13 checks; Design and four IMGENGINE audit lanes failed | Open |
| LS-04 | Export/print varies across readers | Run named-reader and physical-print checks | Open |
| LS-05 | Offline mistaken for draft recovery | Cache is assets only; no autosave; validate disclosure and recovery understanding | Open |
| LS-06 | Brand conflict | No trademark/domain clearance; retain working name and technical identifiers | Open |
| LS-07 | Monetization harms trust or lacks economics | No usage/cost/WTP evidence; no ads or payment before evidence and owner review | Open |
| LS-08 | Accessibility/mobile task quality incomplete | Narrow layout smoke only; keyboard, zoom, screen-reader and device review remain | Open |
| LS-09 | Framework migration breaks contracts/expands dependencies | No measured need; keep static baseline pending a bounded parity case | Controlled |
| LS-10 | Container differs from hosted CI | Local checks do not clear exact-main GitHub lanes | Open |
| LS-11 | Dependency and rights assurance incomplete | No local pnpm audit; model/runtime notice and redistribution review separate | Open |

### Migration feasibility and product identity

No app migration is required for M1. Static HTML/CSS/JS fits the observed workflows and preserves the public contract. Nuxt migration is technically possible but not justified; it adds dependency, build, offline, integrity, CI and release-boundary work.

If evidence establishes a need, first inventory parity; preserve the single document source, 18-file/15-path contract, v39 until reviewed cache transition, export/no-autosave behavior and voice isolation; prove the candidate with browser and exact-release checks; review dependency and rights impact before staging source/lock changes. No migration code is in this M0.

Language Studio remains the working product brand; Kotha-Lipi names the separate Assamese speech studio. Keep product-platform/language-platform repository, app, Worker and release identifiers. Trademark, domain, user comprehension and public voice-origin approval are unverified.
## M0 - prior baseline snapshot (historical, 2314011)

### Git, merge and release

Remote main at review time was 23140114b7ea517862d9ec4ccdbb2667dc285876, a merge of [PR #292](https://github.com/Rofikali/product-platform/pull/292). It brought the Kotha-Lipi voice workspace into main.

The public PR page showed no reviews and 4 of 6 checks passed. Visible failures were the Design Platform historical original-toolchain acceptance and the Assamese dictation browser acceptance step "Check WAV, fake microphone, static WASM parity and optional cache." Public check details did not expose the underlying logs during this review. Do not describe the merge as fully verified. Local tests do not clear those external failures.

The later exact-head PR #294 logs corrected the Design diagnosis: its 32 !== 0 assertion is the strict dependency-audit threshold for combined moderate/high/critical findings, not a browser snapshot mismatch. Its 287 Design unit tests and static build passed before that audit gate. At pre-merge head 69416e0, the dedicated dictation, Language, documentation, scope, shared-workspace and verify jobs passed; Design and all four IMGENGINE Free audit lanes failed. PR #294 later merged as e762aaa; its public merge page reports 7 of 13 checks passed. The current M0 rebaseline above records this status; merging did not clear failed checks or establish independent review.

The first writing Worker release remains writing v34 from 9915ec1, per the release guide. The voice edition has no approved production origin or upload path. Closed issue #88 has its recorded two-site scope and does not approve a separate voice origin.

### Workspace and toolchain

- Root workspace includes language, design and IMGENGINE apps and reviewed shared packages.
- Root metadata pins Node 24.23.0 and pnpm 12.26.0. Pinned Node exists in the active Ubuntu container; pnpm was not on PATH. No packages were installed.
- apps/language-platform/package.json has the app identifier and package-manager declaration but no app dependency list or scripts. The writing edition is static HTML/CSS/JavaScript. Nuxt is used elsewhere; it is not this app's architecture.
- Active container: language-platform-voice-ux-preview, host mapping 127.0.0.1:8091. The user's dpcler commands were typos for docker. The provided 4173 writing-preview container was exited. No container was created or replaced.

### Existing features

| Area | Files | Responsibility and evidence |
|---|---|---|
| Writing shell | public/index.html, style.css, app.js | Workspace, language controls, editor, documents, formatting, status, reset and exports |
| Language and text | keyboard.js, text.js, transliteration.js | Character insertion, Unicode edits/inspection, transliteration and suggestions |
| Documents | documents.js, document-templates.js, document-search.js | Generic templates, preview/insertion, literal search and replace |
| Export | docx-export.js and layout code | DOCX, TXT, print/PDF and editable project behavior |
| Offline shell | offline.js, offline-policy.js, shell-integrity.js, static-assets.js, sw.js, manifest and headers | Explicit assets, cache and integrity-bound shell; preserve 18 files and 15 offline paths; source cache v39 |
| Local voice | infra/dictation/ | Separate UI, pinned model/runtime, bounded capture, review, explicit insert and evaluation |

There are 20 writing test files and two dictation test files. This is inventory, not full product acceptance.

### Verification performed on current main source

Inside the existing Ubuntu container, using Node 24.23.0:

- All 20 tests/*.test.js plus infra/dictation/dictation.test.mjs and infra/dictation/static.test.mjs passed 107/107.
- node scripts/verify-language-writing-closure.mjs passed.
- node scripts/engineering-continuity.mjs passed with 248 structured records.
- Static test reported 18 writing files, 192,832 bytes and receipt d6591beb62aca750c484f3a859b7739412c5c6b5ec94aa1042ab957b3129e138.
- CI's model-backed browser acceptance was not run locally. Its workflow generates Assamese audio, prepares pinned model/runtime files, installs espeak-ng and sox in CI, then tests real WASM inference through Chromium. That CI script failed on PR #292. No tools were installed here.
- The UI-only Chromium smoke and limits are in the [30 December handoff](handoff/kotha-lipi-mobile-preview-20261230.json). It does not establish model accuracy, real microphone, Windows Chrome, device performance or accessibility compliance.
- No performance benchmark, physical-device test, user interview, reader/print study or real-speaker quality study was done in this M0/M1 pass.

## Product identity, users and position

| Layer | Decision |
|---|---|
| Working product brand | Language Studio |
| Repository/app identifier | product-platform / language-platform |
| Primary workspace | Writing Workspace |
| First languages | Assamese and English |
| Public writing edition | Language Platform Free; keep Worker/release identity |
| Speech edition | Kotha-Lipi; separate origin remains unapproved |

Target users are hypotheses: students and teachers writing notes/applications/notices; writers, journalists and creators editing mixed-language drafts; shops and small businesses preparing short documents; community organizations and local offices preparing notices/meeting records; general Assamese/English users who want browser writing without account setup.

Existing templates and tests show capability, not demand. SHG/VO examples are generic, not official.

Positioning hypothesis: an Assamese-first browser writing workspace that takes a user from input to a checked, editable and printable document, with clear storage/offline behavior and optional isolated local speech. Document workflow, explicit insertion, no mandatory account, shared-device handover and local speech are not yet proven differentiators.

## M1 - public competitor review (accessed 2026-12-30)

These are vendor descriptions, not independent hands-on tests.

| Product | Published evidence | Category/limit |
|---|---|---|
| [Google Gboard](https://support.google.com/gboard/answer/6380730?hl=en-GB) | Lists Assamese, Assamese Latin and Assamese transliteration | Mobile input; not document editing |
| [Microsoft SwiftKey](https://support.microsoft.com/en-au/swiftkey-keyboard/what-languages-are-currently-supported-for-microsoft-swiftkey-keyboard) | Lists Assamese variants for Android; iOS list differs | Mobile keyboard; not document studio |
| [Google Input Tools](https://www.google.com/inputtools/help/languages.html) | Current list includes Bengali transliteration; no Assamese match found | This does not imply Google products lack Assamese; Gboard lists it |
| [Google Docs](https://www.about.google/intl/en/docs/about/) and [offline help](https://support.google.com/docs/answer/6388102?hl=en) | Personal option shown as free. Offline setup needs Chrome/Edge, non-private browsing, extension and prior setup/file selection | Full editor/collaboration, different cloud workflow |
| [Docs voice typing](https://support.google.com/docs/answer/4492226?hl=en-GB) | Published language list reviewed did not include Assamese; page says browser controls speech processing | List absence is date-bound; not on-device privacy evidence |
| [Word for the web](https://www.microsoft.com/en-us/microsoft-365/word) and [save help](https://support.microsoft.com/en-gb/word/save-a-copy-of-a-word-for-the-web-doc-in-the-cloud) | Microsoft describes free web use and OneDrive saving | Broad editor/collaboration with cloud storage |
| [Bhasini Assamese typing](https://bhasini.com/assamese-typing/) | Advertises phonetic/InScript input and Word/text/web export | Direct competitor; browser/privacy behavior not independently verified |
| [LanguageTyping](https://www.languagetyping.com/assamese) and [Lipikaar](https://www.lipikaar.com/online-editor/assamese-typing/) | Describe browser phonetic or rule-based Assamese typing | Direct typing comparisons; not independently tested |

The ecosystem already has Assamese input tools. "First" or "only Assamese typing app" is unsupported. Bhasini.com currently advertises browser operation and voice typing; its page does not establish offline behavior or an independent privacy audit. Local processing is not a proven differentiator. A document-focused workflow remains a hypothesis for same-task testing.

No user interviews, competitor parity benchmark, market-size source, adoption data or willingness-to-pay evidence was collected. Do not estimate TAM, market share, conversion or revenue. Vendor claims and language lists can change.

### Discovery acceptance

Use consent and synthetic content. Keep personal documents, audio, names and account details out of public evidence.

1. Ask users to complete an ordinary Assamese/English task, a structured document task and an export/shared-device handover task in their normal tool and the candidate.
2. Record completion, time bands, correction/rework count, export result and confusion. Do not record document text or audio.
3. Compare alternatives on the same synthetic task; do not infer quality from marketing pages.
4. Have fluent Assamese reviewers assess spelling, names, numerals, dialect and mixed language separately from UI usability.
5. Claim an advantage only after repeatable task evidence and matching quality checks.

## M1 specification and market evidence refresh (31 December 2026)

### Product vision and brand architecture

**Vision:** Help Assamese-first users write, review, format and export everyday Assamese/English documents from a browser. Local Assamese dictation is the first speech priority; its draft remains isolated, reviewable and explicitly inserted.

| Brand layer | M1 decision | Evidence / constraint |
|---|---|---|
| Product family | Language Studio (working name) | No trademark or domain clearance |
| Writing edition | Language Platform Free | Existing public writing Worker and identity remain unchanged |
| Speech edition | Kotha-Lipi Voice Studio | Separate local model/microphone boundary; public origin and release are unapproved |
| Technical identifiers | product-platform / language-platform | Keep package, app and Worker identifiers stable |

This is a product-family decision, not permission to combine origins or publish the voice edition.

### Market and competitor research

Accessed 31 December 2026. This is public desk research from product/vendor pages, not a hands-on benchmark or independent quality/privacy audit.

| Product / evidence | What the source says | Strategic implication |
|---|---|---|
| [Google Gboard language list](https://support.google.com/gboard/answer/6380730?hl=en-GB) | Lists Assamese, Assamese Latin and Assamese transliteration | Assamese keyboard support is established; do not claim first or only |
| [Microsoft SwiftKey supported languages](https://support.microsoft.com/en-us/swiftkey-keyboard/what-languages-are-currently-supported-for-microsoft-swiftkey-keyboard) | Android list includes Assamese and Assamese (English); iOS list shown on that page includes Assamese (English) | Mobile input is a strong substitute; actual layouts may vary by app/device |
| [Google Input Tools list](https://www.google.co.in/inputtools/help/languages.html) | Current published list includes Bengali transliteration and keyboards; the page has no Assamese entry | This is one product page only; Gboard separately lists Assamese |
| [Google Docs voice typing](https://support.google.com/docs/answer/4492226) | Current list includes Bengali (India), not Assamese; Google says the browser controls speech processing | Supports a cautious gap statement for that published list, not a claim about all Google products or processing location |
| [Google Docs offline help](https://support.google.com/docs/answer/6388102?hl=en) | Offline use requires prior online setup, Chrome/Edge, non-private browsing and the Docs Offline extension; selected/recent files are available offline | Cloud collaboration and offline documents are a different workflow from an app-only shell cache |
| [Microsoft free web apps](https://www.microsoft.com/en-us/microsoft-365/free-office-online-for-the-web) and [Word save behavior](https://support.microsoft.com/en-gb/word/save-a-copy-of-a-word-for-the-web-doc-in-the-cloud) | Free Word web access requires a Microsoft account; Word for the web autosaves to OneDrive and supports downloadable copies | Capable document substitute with account/cloud persistence |
| [Bhasini.com](https://bhasini.com/) | Vendor advertises Assamese phonetic/InScript typing, script conversion, Word export, browser operation and voice typing | Direct typing and speech competitor; its claims are not independent privacy or accuracy evidence |

No competitor was tested on the same task. No market-size, share, adoption, retention, conversion or willingness-to-pay estimate is supported. Absence from a published language list is date-bound and is not proof that a company has no other supported product.

### User segments and problem hypotheses

These are hypotheses informed by the app's current document workflows, not validated customer findings.

| Segment | Job to do | Problem hypothesis | Validation signal | Priority |
|---|---|---|---|---|
| Students and teachers | Draft notes, applications and class notices in Assamese/English | Keyboard switching, Unicode edits and document formatting take too many steps | Complete a short application and export it with few corrections | 1 |
| Writers, journalists and bilingual creators | Compose and revise mixed-language drafts | Input suggestions and formatting may interrupt writing | Complete a mixed-script draft, revise it and recover from undo | 2 |
| Shops and small services | Prepare short notices, letters and reusable text | Existing office tools may feel too broad for simple documents | Create a notice from a generic template and export it | 3 |
| Community groups and local offices | Prepare meeting minutes and public notices | Repeated structure may require manual formatting | Fill a generic minutes template, review wording and print it | 4 |
| Shared-device and mobile-first writers | Finish a document without leaving the next user their draft | Cloud accounts/autosave may not fit a shared-device workflow | Explain storage/reset correctly and complete explicit handover | 5 |

M1 does not claim these users prefer the product. Confirm or reject the hypotheses with consent-based, synthetic-content tasks before making demand or differentiation claims.

### Prioritization and MVP boundary

| Priority | Capability | M1 scope | Release condition |
|---|---|---|---|
| P0 | Safe Assamese/English writing and document/export workflow | Preserve the public writing edition, one document source, explicit insertion/export, reset and no-autosave behavior | Exact checks, product acceptance and approved existing-Worker path |
| P0 strategy / separate edition | Assamese local speech-to-text | First speech language; model remains local; draft is review-only until explicit insertion | Rights/model review, exact model-backed browser acceptance, held-out Assamese-speaker/device evaluation, independent quality threshold and separate owner publication approval |
| P1 | English speech | Follow Assamese evaluation, using its own model, tokenizer and quality criteria | Independent language/device/rights evaluation |
| P2 | Additional languages | No committed scope | Per-language evidence and approval |
| Deferred | Login, cloud documents, sync, remote AI/audio, analytics, ads, payments, subscription | Out of MVP | Separate user-value, privacy/security, business and owner decision |

The public MVP remains the writing edition. Kotha-Lipi is the highest-priority product candidate but remains a separate unpublished evaluation edition until its gates pass.

### Product requirements and acceptance criteria

These are specification criteria; rows marked pending are not passed product tests.

| ID | Priority | Requirement | Acceptance criterion | Evidence status |
|---|---|---|---|---|
| LS-R01 | P0 | Start writing without account creation | A first-time visitor can focus the single editor and enter text without an account or setup flow | Existing behavior; browser/device review open |
| LS-R02 | P0 | Preserve Assamese Unicode and mixed-script edits | Regression corpus covers conjuncts/marks; insert, undo/redo, copy and TXT round-trip preserve exact code points | Unit evidence exists; independent Assamese review open |
| LS-R03 | P0 | Keep interface, keyboard and document language independent | Changing each selector leaves existing document text unchanged and updates only its named state | Existing tests; exact current browser coverage required for changes |
| LS-R04 | P0 | Make suggestions and templates reviewable | Candidate/template preview is visible before insertion; explicit insert changes the editor through the same history; cancel leaves editor unchanged | Existing guided/dictionary tests; language review open |
| LS-R05 | P0 | Export honestly | TXT is plain text; DOCX/project files follow documented schemas/limits; print uses A4 controls; compare named readers and physical print before claiming parity | Unit/export evidence exists; physical reader/print evidence open |
| LS-R06 | P0 | Protect shared-device handover | Finish requires explicit confirmation and clears the defined in-tab editor, dictionary, history and drafts; tests verify post-reset state | Existing reset tests; real user comprehension/device erasure are not implied |
| LS-R07 | P0 | Keep privacy and persistence boundaries visible | No automatic document persistence or document-content network request; UI says app-shell offline is not draft recovery | Static/source checks exist; hosted and physical review open |
| LS-R08 | P0 | Keep optional offline cache generation-safe | Only listed same-origin shell assets are cached; integrity mismatch and missing entries fail closed; offline reload uses one generation | Current synthetic Chromium lifecycle passes; installed-profile/hosted tests open |
| LS-R09 | P0 strategy / separate edition | Make Assamese speech a review-first local workflow | Permission is explicit; recording stops on stop/cancel/reset; output is read-only until review; explicit insert changes the same editor and is undoable | Model-backed CI must pass; held-out speaker/device and release evidence open |
| LS-R10 | P0 | Establish Assamese speech quality before claims | Before evaluation, Assamese reviewers set written thresholds; report held-out speaker, dialect, mixed-language, names/numerals, WER/CER, correction time, latency and device; block quality claims if threshold fails | Study not run; threshold and corpus must be approved before evaluation |
| LS-R11 | P0 | Make tasks usable by keyboard, zoom and assistive tech | Keyboard-only flows, visible focus, 200% zoom/reflow and at least one screen reader are recorded at desktop and narrow viewport; no WCAG conformance claim without full audit | Not run in M0 |
| LS-R12 | P0 | Keep public writing and voice origins independent | Voice assets/model/audio do not enter the writing 18-file/15-path package, writing Worker or writing service worker | Current source boundary verified; voice publication remains separately gated |

### Initial financial scenarios

Keep ordinary writing at zero price. These are formula scenarios only; no forecast is stated because actual costs, audience, repeat use and willingness to pay are unknown.

| Scenario | Revenue formula | Cost/result treatment | Stage |
|---|---|---|---|
| Free public writing | Revenue = 0 | Operating result = 0 minus actual hosting, domain, support, maintenance and owner labor | Current MVP policy |
| Voluntary support | Donors x measured average contribution | Subtract refunds, processor fees, tax, hosting, support and owner labor | Hypothesis; no payment code |
| Institutional support/license | Signed institutions x contracted price | Subtract onboarding, training, legal, support, service and labor costs | Future discovery only; no contracts |
| Break-even | Net contribution >= fixed cost + variable support/labor | Use actual records and explicit labor value | Cannot calculate yet |

Inputs currently unknown: eligible users, repeat-use rate, donor rate, average contribution, institution count/price, hosting/domain cost, support time, taxes/refunds and owner labor. Record source/date/confidence for each when obtained. Do not use invented market size or conversion inputs.

### M1 exit review

| Exit criterion | Result |
|---|---|
| Product scope clear | Yes: public writing MVP and separate unpublished Assamese voice candidate |
| MVP separated from future features | Yes: English/more languages, sync, account, cloud storage and monetization are deferred |
| Research claims have evidence | Yes for the listed public competitor capabilities, with direct links and dated limitations |
| Assumptions labelled | Yes: segments, problems and differentiation are hypotheses, not demand findings |
| Requirements have acceptance criteria | Yes: LS-R01 to LS-R12; current evidence gaps are marked separately |

M1 is verified as a product strategy/specification baseline. Primary user validation, speech-quality targets/corpus, and financial inputs remain open risks for subsequent acceptance; this milestone does not claim product-market fit or launch approval.

## MVP and architecture

MVP acceptance:

- Start Assamese or English writing without an account; changing interface language never silently replaces document text.
- Assamese input/transliteration is explicit, reversible and tested with conjuncts and combining marks.
- Templates provide editable previews and are labelled generic, not official/legal.
- DOCX, TXT, print/PDF and editable-project claims match tested behavior and limits.
- Customer reset is explicit; no automatic document persistence.
- Offline claims cover tested shell behavior only, not saved drafts.
- Voice is optional and isolated. Speech stays review-only until explicit insertion; cancel and handover clear state.
- No remote audio/document inference, analytics, ads, payment or subscription in MVP.

| Priority | Capability | Gate |
|---|---|---|
| P0 | Writing, Unicode, history and shared-device reset | Existing tests, browser checks, independent language review |
| P0 | Common documents and exports | Wording review, real readers and physical print |
| P0 strategy / separate edition | Assamese local speech | Resolve model-backed browser checks; require consenting speakers, rights and device evidence before publication |
| P2 | English/more languages | Per-language model, rights, reviewers, tests and privacy evidence |
| Deferred | Sync, accounts, cloud drafts, ads, subscription, payments, AI | Separate owner/business/privacy/security decision |

Architecture decisions:
- Keep static HTML/CSS/JavaScript as the writing baseline. It has no app backend or server document store.
- Keep the explicit 18-file/15-path contract and v39 cache. Public edits need a higher generation and regenerated integrity.
- Keep infra/dictation separate with pinned local model/runtime assets and microphone permission. Do not share writing origin, headers, service worker or release package.
- Nuxt 4 is not the current app architecture. IMGENGINE Free pins Nuxt 4.6.4, which is a workspace reference but not Language Platform admission or parity evidence. M2 now records a proposed static Nuxt successor, component boundaries and acceptance path; implementation remains deferred until a measured need, reviewed successor policy, dependency review and exact parity gates are satisfied.
- Keep documents session-only; do not add generic storage, login or autosave. Prefer existing modules and browser APIs.
- Keep "Language Studio" a working brand; do not change Worker, route or package identity in its name.

Security/accessibility:
- Do not log document text, dictionary entries, recordings, filenames or identifiers.
- Microphone is opt-in; test track cleanup after stop, cancel, page hide and reset.
- Browser-local processing does not prove device erasure or remove ordinary hosting metadata.
- Semantic controls/tests are not WCAG 2.2 AA certification. Test keyboard, screen reader, contrast, zoom, reduced motion, mobile keyboard and devices.
- Review dictionary, sample text, fonts and model/runtime notices before release.

## Threat model (scope, not an audit)

| Asset | Threat | Existing control | Residual evidence gap |
|---|---|---|---|
| Editor text and custom dictionary | Accidental network transfer or cross-customer recovery | Browser-side processing, no autosave, explicit Finish customer reset and tests | Hosting metadata remains; clipboard/downloads/browser history are device-owned |
| Static app shell | Modified or mixed cached bytes | Explicit asset list, versioned cache and SHA-256 shell manifest | Real installed-browser upgrade/recovery still needs manual testing |
| Model/runtime | Substituted bytes or unreviewed redistribution | Pinned hashes and model/runtime validation in the isolated speech edition | Independent rights/notice review and public distribution are not complete |
| Microphone/audio | Capture continues or audio survives handover | Opt-in capture, bounded buffers, explicit stop/cancel/reset paths and automated tests | Real-device cleanup and held-out-speaker tests are pending |
| Imported/exported documents | Oversized or malformed content stresses parsers or produces invalid files | Existing count/byte limits, parsers and export regression tests | This baseline is not a full hostile-file or cross-reader security assessment |

Do not treat Worker isolation, browser-local code or a passing unit test as a security boundary. No independent security audit was performed in this M0/M1 pass.

## ADRs

These are bounded current-state decisions. Revisit them only when evidence or an approved scope changes.

### ADR-LS-01 - Working brand, stable identifiers

- Context: The requested customer-facing name is Language Studio; production assets and operator notices currently use Language Platform Free.
- Options: Rename all technical identifiers; change customer-facing copy now; record a working brand and preserve current identifiers.
- Decision: Record Language Studio as the working brand and keep language-platform, Worker and release identifiers.
- Reasons: Avoid package/routing/release churn and avoid implying legal clearance.
- Consequences: Public copy and product shell changes need a separately reviewed branding candidate.
- Reversal: Owner-provided trademark/domain review or an explicit identifier migration plan.

### ADR-LS-02 - Keep the static writing architecture

The requirement-to-component map, current boundaries and migration gates are in [the M2 architecture record](../architecture/LANGUAGE-STUDIO-M2-ARCHITECTURE.md).

- Context: The existing app is a plain static browser product with an exact asset/integrity contract; the requested Nuxt architecture would change it.
- Options: Rewrite now; add a parallel Nuxt app; retain static modules and evaluate only a proven need.
- Decision: Retain the static app and do not start a Nuxt migration.
- Reasons: Existing capabilities and tests work in the current architecture; no measured problem justifies dependency, offline, CI and release expansion.
- Consequences: Continue static browser modules; keep root workspace and lock unchanged.
- Reversal: A reviewed successor policy, parity plan, dependency impact review and exact CI acceptance.

### ADR-LS-03 - Isolate voice

- Context: Speech requires model bytes and microphone access while the writing edition has an approved microphone-free contract.
- Options: Put speech in the writing Worker; remote speech service; isolated local speech edition.
- Decision: Keep local inference and voice assets in the separate speech edition; require review and explicit insertion.
- Reasons: Preserve writing privacy and release behavior and avoid remote audio processing.
- Consequences: Voice needs separate origin, rights, device and release approval. Synthetic audio does not establish language quality.
- Reversal: A separately reviewed provider/privacy decision and owner-approved release scope.

### ADR-LS-04 - No automatic document persistence

- Context: Ordinary writing must work without accounts, and shared-device reset is explicit.
- Options: Autosave documents to generic browser storage; server-side account drafts; session-only editor and explicit export.
- Decision: Keep current session-only writing; no login or document autosave.
- Reasons: Preserve the approved privacy boundary and avoid an unreviewed data lifecycle.
- Consequences: Tell users to export work; app-shell offline support does not recover drafts.
- Reversal: A separate data-retention, storage-security and customer-control policy.

## Test strategy and quality gates

| Layer | Existing evidence | Remaining gate |
|---|---|---|
| Unit | 107 Language writing and dictation tests passed locally on current main | Add tests beside existing assertions when changing behavior; do not relax Unicode/export checks |
| Integration | Editor, transliteration, documents, search, history, export, cache and static-file tests exist | Check cross-feature edits and explicit reset in current browsers |
| Browser E2E | Prior UI-only Chromium smoke is in the dated handoff; PR #292 model browser check failed | Reproduce exact CI failure and pass model/WASM/fake-microphone acceptance |
| Browser/device | Chromium is installed in the container | Windows Chrome owner review, Firefox/WebKit, Android, iOS, real microphones and physical print remain separate |
| Security/privacy | Static integrity, file limits, no autosave and microphone-path tests exist | No full security audit, hostile-file assessment, assistive-technology review or hosted-header review is claimed |
| Performance | Static size plus one local Chromium navigation/layout sample recorded in M0 rebaseline | No memory, model-load, physical mobile, hosted CDN or field telemetry baseline exists |
| Release | Writing release guide and issue #88 controls exist | Exact PR/main checks, review, target confirmation and approved release path; no deployment here |

## Business model and financial model

Ordinary writing stays useful at zero price. Evaluate monetization only after return use and value are observed.

| Option | Hypothesis | Costs/risks | Status |
|---|---|---|---|
| Free writing | Low barrier | Hosting/domain, maintenance, support, owner labor | Required |
| Voluntary contributions | Support without blocking writing | Processor fees, refunds, tax/accounting, abuse, support | Hypothesis; no payment code |
| One-time template packs | Repeat document workflows | Rights, quality, maintenance, payment, support | Deferred |
| Institutional licensing | Schools/orgs with repeat workflows | Procurement, training, privacy/security, service obligations | Hypothesis; no contracts/interviews |
| Ads | Fund free access | Provider data flow, disclosure, distraction, trust | Deferred; no ad code |
| Subscription | Recurring revenue | Login/billing/support conflict with no-login MVP | Out of scope |

No numeric forecast is responsible without traffic, retention, willingness-to-pay, hosting/domain, processor, refunds, tax, support and labor inputs. Use these scenarios after inputs exist:

- Conservative: no monetization; gross revenue = 0; operating result = negative actual fixed, support and labor costs.
- Base: voluntary contributions; gross = measured donor count times measured average contribution, minus actual fees, refunds, tax and service/support/labor costs.
- Optimistic: only after evidence/approval, combine signed institution contracts and one-time packs; calculate actual cost deductions before profit.
- Break-even: operating contribution covers fixed costs plus variable support and labor.

This is a formula model, not a forecast. Record each input's source, date, confidence and sensitivity. No paid service is approved.

### Financial definitions

Use actual records when available:

- Gross revenue = collected payments before refunds.
- Net revenue = gross revenue minus refunds, payment fees and applicable taxes/withholding.
- Contribution = net revenue minus variable hosting, model delivery, support and service costs.
- Operating result = contribution minus fixed costs and explicitly valued owner labor.
- Break-even occurs when contribution covers fixed costs plus variable support and labor.

No figures are filled until owner-supplied costs or measured sales exist.
## Metrics and risks

With consent and synthetic content, consider task completion, correction count, time, export success and reset understanding. Speech measures may include word/character error, correction time, names/numerals, dialect/mixed language, load time, memory and cancellation. Do not collect document text, dictionaries or recordings for analytics; none is approved.

| ID | Risk | Probability | Impact | Mitigation/evidence | Status |
|---|---|---|---|---|---|
| LS-01 | Needs/differentiation unvalidated | Unknown | High | Consenting tasks and same-task competitor test | Open |
| LS-02 | Speech quality/device fit inadequate | High until measured | High | Resolve browser check; held-out speakers, Android/Windows | Open |
| LS-03 | PR #294 merged with incomplete aggregate CI | Observed | High | Keep all check status visible; require exact evidence and independent review | Open |
| LS-04 | Export/print varies by font, reader, printer | Medium | High | Cross-reader and physical print | Open |
| LS-05 | Offline shell mistaken for document recovery | Medium | High | No-autosave disclosure; disconnected restart/upgrade | Open |
| LS-06 | Brand conflict/legal issue | Unknown | Medium | Trademark/domain review before final branding | Open |
| LS-07 | Monetization erodes value/trust | Unknown | High | Actual cost/value evidence; no code before gate | Open |
| LS-08 | Accessibility/mobile keyboard gaps | Medium | High | Keyboard, AT and device review | Open |
| LS-09 | Nuxt breaks contract or expands dependencies | Medium | High | Keep static baseline; reviewed successor/parity plan | Controlled |
| LS-10 | Container cannot reproduce CI browser environment | Observed | High | Exact workflow evidence; no false local pass | Open |

Probability labels are qualitative, not market statistics. Unknown means no assessment evidence.

## Milestones

| Milestone | Status | Evidence/exit work |
|---|---|---|
| M0 Discovery/baseline | VERIFIED - rebaselined at e762aaa | Source, static contract, tests, local Chromium lifecycle, current CI status and release boundary recorded; open evidence is explicit |
| M1 Strategy/specification | VERIFIED as desk/spec; hypotheses and evidence gaps explicit | Current competitor claims linked; product scope, priorities, requirement criteria and formula scenarios recorded; primary user, speech-threshold and actual-cost evidence remains open |
| M2 Architecture foundation | ARCHITECTURE VERIFIED; PR ACCEPTANCE PENDING | Requirement-to-module map, trust boundaries and migration gates documented; no app/dependency change; Nuxt scaffold deferred by active policy |
| M3 Interface | VERIFICATION_PENDING; BLOCKED BY CROSS-PRODUCT CI/REVIEW | PR #302 source head 332a681. Language product, dictation, documentation, scope, shared-workspace and verify pass; Design, four IMGENGINE Free lanes and aggregate candidate fail. Local model-backed workflow and static integrity pass. Fixed FLEURS smoke: 123/431 word errors, 248/2791 character errors; no accepted product quality threshold. Independent review, speaker, device and assistive-technology acceptance remain open |
| M4 Writing Workspace | VERIFICATION_PENDING | Features/tests exist; language/browser/device acceptance remains |
| M5 Dictionary/Document Studio | VERIFICATION_PENDING | Features exist; rights, wording, reader and print acceptance remain |
| M6 Voice Studio | VERIFICATION_PENDING | Exact PR #302 model-backed dictation and static package checks pass. The 24-clip FLEURS smoke measured 123/431 word errors and 248/2791 character errors; no accepted product threshold, consenting-speaker trial, real-microphone or device evidence exists |
| M7 PWA/offline/performance | VERIFICATION_PENDING | Integrity and synthetic Chromium update/eviction/offline reload pass; installed-profile and physical-device behavior remain |
| M8 Quality/security | VERIFICATION_PENDING | 107 local tests and synthetic offline lifecycle pass; current main merge has incomplete CI; device/security evidence remains |
| M9 MVP readiness | NOT_STARTED | Exact checks, review, user/device, rights/privacy/release evidence |
| M10 Version 1.0 | NOT_STARTED | Evidence-backed additions only |
| M11 Growth | NOT_STARTED | No analytics/language expansion before privacy/evaluation |
| M12 Monetization | NOT_STARTED | No code/service before evidence and owner approval |

## Next actions

1. PR #301 is merged to main with three checks passed and no review recorded. Keep Nuxt implementation deferred under active policy.
2. PR #302 is main-based and its model-backed dictation check passed. Resolve the failed Design/IMGENGINE and aggregate checks under their exact owner policies and obtain independent review before any merge; do not suppress these lanes.
3. Keep user, held-out Assamese speaker, screen-reader, physical-device, external-reader and physical-print studies open; local Chrome evidence does not close them.
4. Continue M4 only after M3 has reviewable exact checks; preserve writing v39, 18 assets/15 cache paths and separate voice package.

## Evidence links

- [Language Platform roadmap](LANGUAGE-PLATFORM-ROADMAP.md)
- [Dictation and separate-origin guide](LANGUAGE-ASSAMESE-DICTATION.md)
- [Writing release/recovery](LANGUAGE-WRITING-RELEASE.md)
- [M2 architecture and proposed Nuxt successor](../architecture/LANGUAGE-STUDIO-M2-ARCHITECTURE.md)  |  [M2 handoff](handoff/language-studio-m2-architecture-20261231.json)  |  [Nuxt successor proposal handoff](handoff/language-studio-nuxt-successor-proposal-20261231.json)
- [M3 interface candidate handoff](handoff/language-studio-m3-interface-20261231.json)
- [M1 specification](handoff/language-studio-m1-spec-20261231.json)  |  [M0 rebaseline](handoff/language-studio-m0-rebaseline-20261230.json)
- [PR #292](https://github.com/Rofikali/product-platform/pull/292) and [checks](https://github.com/Rofikali/product-platform/pull/292/checks)
