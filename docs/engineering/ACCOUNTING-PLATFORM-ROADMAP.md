# Accounting Platform — milestones, acceptance and agent handoff


### ACC-28 — Accounting-only Codespaces build and verified reopen (2026-12-16)

Current owner workflow: clean committed main in GitHub Codespaces, Node 24.23.0 and pnpm 12.26.0, `bash scripts/accounting-candidate-codespaces.sh` (first setup may explicitly use `--install-browser-deps`), private port 4173. See [Accounting Codespaces runbook](docs/architecture/ACCOUNTING-PLATFORM-CODESPACES.md) for full commands; do not run unified products or install inside the Accounting app. New candidate `--reuse ABSOLUTE_RUN_DIR RECORDED_PACKET_SHA256` independently verifies previously recorded evidence packet SHA-256, exact current checkout, browser acceptance marker, separate inventory/template hashes and every static asset before serving; never reuses after commit change or mismatched evidence, never downloads models or reruns browser tests on reuse. Reuse is not a fresh test or signed approval. Retain digest separately from run output. No public forwarding or deployment; Codespaces usage can incur charges beyond allowance. Actual remote proxy and physical device not observed. Require fresh CI before merging the launcher change.

### Accounting language and export UX — 2026-12-15

Owner screenshots showed Assamese form headings after returning to English and no visible download controls under the OCR grid. Scope: fix presentation mapping, keep source values unchanged, show disabled/enabled existing export controls and add browser regressions. Follow-up: structured local import of externally generated synthetic transcription only after schema and provenance review; no 100% recognition claim or provider integration.

Admission owner direction 2026-12-12: develop within Product Platform, not independent repository. Documentation only now. Existing three product and portal release work remains independent. Start from current main, inspect root AGENTS.md, README.md, skills.md, next.md, engineering handoff and architecture documents. Do not assume historical CI is current.

| ID | Scope / deliverable | Observable acceptance |
|---|---|---|
| ACC-00 | Product charter, architecture, governance and admission plan | Reviewed documentation PR, exact-head applicable CI |
| ACC-01 | Discovery and official domain requirements | Dated source/register matrix, synthetic examples, field/approval policy and accountant/bookkeeper review; unresolved claims marked |
| ACC-02 | Workspace admission and minimal SPA | Explicit app path/CI/registry policy, pinned root catalog/lock, actual static build and existing products unaffected; no release inclusion |
| ACC-03 | Config framework | Versioned schemas, stable IDs, alias mapping and dynamic form/table/export contract, invalid config rejection |
| ACC-04 | Accounting core | Pure TS posting, money, journal, ledger, period tests, golden reconciliation |
| ACC-05 | SHG and VO manual books | Manual entry and review, member/SHG separation, cash/bank/joma/khoros/savings/loans, synthetic year totals |
| ACC-06 | Financial reports | Trial balance, receipts/payments, income/expenditure, balance sheet, incomplete period and two-sided print reports |
| ACC-07 | Image intake | Reuse verified file/image/worker packages; bounded crop/rotate/enhance and table selection; actual browser checks |
| ACC-08 | OCR research/integration | License/hash/model review, offline asm/eng recognition, table extraction benchmarks and human-review gating |
| ACC-09 | Review/post workflow | Original/candidate side-by-side, typed correction, duplicate/provenance/verified posting tests |
| ACC-10 | Exports | PDF/print/CSV/XLSX/JSON candidates, Assamese glyphs, spreadsheet safety, exact financial totals |
| ACC-11 | Storage/offline | Memory default; opt-in adapter only if policy approves, schema/migrations, backup/restore, data loss warnings |
| ACC-12 | Security/performance/accessibility | Threat model, bounded resources, no outbound financial data, cross-browser/device and accessibility acceptance |
| ACC-13 | Release readiness | Verified official formats, independent accounting and real operator/device acceptance, rights/privacy/provider and exact artifact evidence |
| ACC-14 | Publication | Separate owner approval and independent static provider release/rollback verification |
| ACC-15 | Future research | CLF, handwriting models, GPU/WASM acceleration only separately scoped |

Initial milestone registry (historical baseline): see the dated checkpoints below for implemented candidate scope and remaining acceptance gates. ACC-01 official compliance evidence can be collected while synthetic domain work proceeds, but do not present provisional templates as official. Do not turn missing evidence into repetitive docs PRs. Each substantive work unit updates applicable source, tests, root guidance and handoff JSON per ENGINEERING-HANDOFF.md. Review L1 implementation through L7 system strategy plus accounting, security, networking, product and Linux perspectives; no credential claims. When owner says go ahead, complete multiple eligible bounded milestones in dependency order, no arbitrary PR-count cap; stop at genuine approval/evidence blockers. No automatic merge without required checks, no weakening CI. Roll back by reverting bounded PR, not rewriting history. Keep existing original repositories untouched.

## Next agent
Inspect live main and open PRs; read the three ACCOUNTING-PLATFORM architecture docs. Verify official ASRLM material and example availability; produce traceable field matrix, review accounting assumptions and inspect existing shared APIs. Plan minimal app admission against tracked-path and exact root release/build policies before adding code. No dependency changes until reviewed; no production deployment.

## Successor checkpoint — 2026-12-12
ACC-00 and ACC-01 research/fixtures merged; official local review remains pending. ACC-02 initial candidate merged via #113; canonical root admission remains pending. ACC-03 first configuration compiler exists; full schemas/migrations pending. ACC-04–06 successor adds financial-year/opening entry, report projections and browser tests; exact-head verification pending. ACC-07–15 remain pending. CI routing PR #114 is the prerequisite for product-local fast lane. Do not infer official compliance or production acceptance.

### ACC-04–06 correction lifecycle checkpoint
Append-only full reversal, independent cash/bank reconciliation and reviewed period closure implemented on accounting/reconciliation-corrections; acceptance pending. Full official layouts, ledger/export configuration, source review, next-year carry-forward and OCR remain outstanding. Do not equate local close with regulatory audit.

### ACC-03/05/07 register and image intake checkpoint
Two-sided configured register and local PNG/JPEG intake/crop/rotation are implemented on accounting/register-image-intake; exact-head CI pending. Official format review, dynamic schema migration, OCR worker/model, image enhancement and source-linked verified extraction remain open. No deployment authorization.

### ACC-07 integrated checkpoint
#114, #116 and #117 merged into main; all respective PR workflows passed, and #117 accounting run 48978766993 passed 16/16 source/domain tests, scan, audit, typecheck, static build and Chromium. Worker-based preparation and ephemeral hashes are proposed in successor; exact-head verification pending. ACC-08 official Tesseract.js self-hosting research recorded; actual OCR model/dependency admission and recognition remain pending.

### ACC-08 recognition candidate checkpoint
#118 merged and verified all six main checks. Pinned local OCR assets, English/Assamese/both selection, text recognition and unposted draft review are implemented on accounting/local-ocr-candidate; exact-head CI pending. Initial smoke requires both local models to load and printed English text to match, not Assamese or handwriting accuracy. ACC-09 automatic table extraction/source-linked transaction candidates, independent rights review, model hash approval and canonical root lock adoption remain pending. No deployment.

### ACC-08/09 checkpoint
#119 merged and all six main checks passed, including actual English printed recognition with both local models loaded. ACC-08 handwriting/Assamese accuracy and independent licensing/model acceptance remain open. ACC-09 initial explicit labelled single-transaction mapper and source-linked verified posting implemented on accounting/ocr-field-mapping; CI pending. Automatic row/table extraction, broader duplicate review and official format validation remain pending. Next ACC-10 report exports and ACC-11 controlled local storage after field and accounting validation.

### ACC-09/10 batch and export checkpoint
#120 merged and all six main checks passed. New successor adds bounded TSV batch mapping, atomic reviewed posting, seven CSV report exports and browser print/PDF pathway. Exact-head CI pending. Automatic image table/row layout and Assamese handwriting benchmark remain open. Native XLSX, direct PDF/visual print verification, durable backup/restore and official register review remain pending.

### ACC-09/10 geometry checkpoint
#121 merged; 22/22 source/domain tests and actual batch/CSV/print PDF checks passed, native XLSX/visual print remain pending. Successor adds bounded configured OCR word geometry for regular printed tables and real two-row image-to-journal browser regression; exact-head verification pending. General handwritten/Assamese table accuracy, official formats, backup/restore and canonical workspace admission remain open.

### ACC-09/11 checkpoint — 2026-12-13
#122 merged 2bb17070ea081f6a24c84601fbcdffcf00542c3e; 23/23 tests and actual printed image-to-journal browser test passed after headerless TSV correction. ACC-11 initial explicit versioned JSON backup/restore implemented; exact-head verification pending. Automatic persistence/offline service worker, native XLSX, independent print/model/official register review and Assamese handwriting accuracy remain pending.

### ACC-10/11 checkpoint — 2026-12-13
#123 merged; 25/25 tests and real backup/reviewed restore passed. Native XLSX successor adds shared CSV/XLSX projection, bounded typed cells, pinned browser writer and workbook ZIP/XML checks. Exact-head CI pending. Automatic persistence and offline service worker, official formats, printed Assamese/handwriting benchmarks, canonical root lock and release reviews remain open.

### ACC-11 storage checkpoint — 2026-12-13
#124 merged and all six main checks passed. Shared storage namespace admission and guarded explicit one-slot IndexedDB save/inspect/restore/delete implemented; exact-head acceptance pending. Shared change requires full CI; no autosave or offline service worker. Separate backup remains required. Official review, printed Assamese/handwriting benchmark, offline and canonical admission remain open.

### ACC-11 offline assets checkpoint — 2026-12-13
Successor adds explicit same-origin integrity-checked static asset/model installation, offline worker status and scoped removal, and browser offline reload/OCR test. Parent #125 storage acceptance and exact-head offline CI pending. No production PWA, arbitrary offline navigation, persistent financial cache, or cross-browser/low-end device claim.

### ACC-08/11/12 benchmark checkpoint — 2026-12-13
Accounting runs for #125 and #126 passed actual IndexedDB/recovery and offline OCR; each 26/26 tests. Integrated workflows remain required before merge. New successor adds actual four-sample printed Assamese benchmark using test-only pinned local font, CER/WER, exact digits and elapsed recognition timing. Exact-head CI pending; record observed metrics, not assumed results. Handwriting, representative accuracy thresholds, low-end physical device, canonical workspace and official review remain pending.

### ACC-04/06/11 independent carry-forward — 2026-12-13
Isolate carry-forward from #129 onto verified main 1bfb1476d6b0ebf0c07312b2a0da81f932b106d1; #129 run 49076468070 passed its actual carry-forward download and 28/28 source/domain tests but overall failed at unrelated mixed-script OCR. New independent candidate retains exact carry-forward code and tests, with no OCR changes. Reconciled full-year close required; carry cash, bank, party loans/savings and own fund plus net result under provisional training policy; reject negative fund. Separate reviewed opening JSON, prior closed journal unchanged. Official allocation approval and exact-head independent CI remain required. No deployment.

### ACC-09 Assamese-header table checkpoint — 2026-12-13
#125–127 merged, all six latest main checks passed. Printed Assamese phrase benchmark 0/33 character edits, 0/8 word edits, 4/4 numeric exact (synthetic only). New successor extends short Assamese header aliases and actual mixed-script table OCR to reviewed journal regression; exact-head acceptance pending. Handwriting/representative corpus, official register validation, canonical workspace/lock, privacy, accessibility, physical device, independent output and production approval remain open.

### ACC-09 integrated selected-cell OCR retry — 2026-12-13
#130 merged at 74fd4317bd6849a427900e5d79d12c9666f64ecb; all six main workflows passed. #128 runs 49076654224 and 49077147400 retained actual failures: full-table date/reference errors; cell retry recovered V102 and all eight date digits `২০২৫০৪-০৬`, missing only a hyphen. Original fixture retained, no posting after failure. Integrated successor adds selected bounded row/column single-line OCR, Assamese date/English reference models, raw candidate display, stale draft rejection and review invalidation. Date candidate formats only eight observed digits in declared YYYY-MM-DD order with optional canonical-position hyphens, validates calendar date, never guesses digits; invalid text stays unverified. Exact normalized financial facts and separate posting review remain mandatory. Carry-forward regression retained. No official/handwriting/production claim; exact-head CI pending.

### ACC-07/08/12 preprocessing checkpoint — 2026-12-13
#131 merged and all six main checks passed. Successor adds shared bounded manual deskew, contrast/grayscale/fixed threshold, reversible normalized-source controls and actual browser regression/one degraded synthetic printed benchmark. Exact-head full applicable CI pending; no automatic deskew, denoising, representative image or handwriting accuracy claim. Official accounting, canonical lock and independent release gates remain open.

### ACC-08/12 local quality measurement checkpoint — 2026-12-13
#132 accounting browser and shared unit checks passed; degraded synthetic print recognized exactly before and after, no improvement inferred. Successor adds optional local raw-vs-independent-transcription CER/WER/digit-run evaluation, bounded and ephemeral, no posting or storage. Exact-head and parent verification pending. Representative handwriting/photographs require actual authorized examples and independently checked transcriptions; canonical admission and independent acceptance remain open.

### ACC-08/12 digit mismatch regression — 2026-12-13
#132 and #133 merged at fe638f09a65145c3b2ed91082dd0188eb5d77c8e and 111aeb3b9554884de366576f03c2affbb8987af1 respectively; each six exact-head PR workflows succeeded. #133 Accounting run 49078339484, job 150967425323 confirmed local raw-vs-edited measurement, numeric mismatch and mixed-script table regression. Degraded printed sample matched before and after; no improvement inferred. Successor fixes the display of spurious digit runs when reference contains no digits; unit and actual browser regression pending. Accounting-only; no shared source change. Independent release, canonical admission and representative handwriting gates remain open.

### ACC-04/11 journal capacity checkpoint — 2026-12-13
Align live journal mutation with the existing 1,000-entry backup ceiling, including reversals and atomic batch preflight. Add visible capacity and synthetic full-boundary restore regression. Exact-head verification pending. Correction headroom and separate byte/party bounds remain limitations; no archival or production capacity claim.

### ACC-04/06/11 opening recovery compatibility — 2026-12-13
#135 merged with 6/6 exact-head workflows and 31/31 accounting source/domain tests (49079606094). Successor enforces 1,000 keys per opening loan/savings map before creation and carry-forward, defensive backup boundary checks, and explicit full-financial-year export policy. Test supported boundary, over-capacity closed year unchanged, and partial-period reports. Exact-head CI pending; no official or production capacity claim.

### ACC-09/12 duplicate review and projection — 2026-12-13
#136 merged with six successful PR workflows and 33/33 source/domain tests. Successor flags matching active financial facts and intra-batch candidates, requires separate mutable-draft UI acknowledgment, retains historical backup and source-hash rejection. Reuse single journal traversal for combined financial views and mutation checks; no cache or measured production speed claim. Exact-head CI pending.

### ACC-06/11 year-end recovery package — 2026-12-13
#137 merged with six successful exact-head workflows and 35/35 source/domain tests. Successor adds bounded paired backups, independent replay and exact carry-forward relationship validation, explicit reviewed restore selection and correction headroom guidance. Standalone backups unchanged; no multi-year storage, authenticity or capacity bypass claim. Exact-head CI pending.

### ACC-04/09 atomic correction — 2026-12-13
#138 merged with all six required workflows and 36/36 accounting tests. Successor adds atomic reviewed reversal and replacement for amount/voucher corrections with same type and party, normal independent posting checks, duplicate review, two-slot preflight and unchanged backup replay. Exact-head CI pending; no arbitrary edits or production authorization.

### ACC-04/06 general ledger — 2026-12-13
#139 merged with six successful exact-head workflows and 37/37 tests. Successor adds account-level general ledger with exact paise, separate openings, gross movements, running debit/credit balance, reconciliation to existing balances and selected-account exports. Party context is not an independent subsidiary ledger. Exact-head acceptance pending.

ACC-05 extension: member/SHG loan and savings subsidiary ledger, actual party-line filtering, interest exclusion, shared signed projection, selected-party exports and control-account reconciliation tests for both profiles. Exact-head acceptance pending.

### ACC-06/10/12 interim reconciliation and export capacity — 2026-12-13
#140 verified merged with six successful exact-head and main workflows, 39/39 source/domain tests and actual general/subsidiary browser regressions. Successor adds transient inclusive-cutoff reconciliation worksheet and reviewed CSV/XLSX, no adjustment or closure mutation; 3,002-row spreadsheet party bound and actual UTF-8 CSV byte ceiling. Exact-head acceptance pending.

### ACC-06/10 bank deposit timing — 2026-12-13
#141 merged after fixing a browser test filename expectation; six exact-head checks and 41/41 source/domain tests passed. Successor accepts bounded active posted deposits with independent evidence through cutoff, calculates adjusted statement and residual, exports reviewed worksheet, rejects duplicate/reversed/future items and does not mutate journal or authorize closure. Normal outstanding payments, partial credits, opening timing items and statement-only book adjustments remain unsupported. Exact-head CI pending.

### ACC-04/11/12 bounded replay and sparse opening compatibility — 2026-12-13
#142 verified merged, six PR and main workflows passed; 42/42 source/domain and actual bank timing browser regression. Successor addresses per-entry party scan cost, sparse opening-key round trip, organisation identity and manual opening-row bounds; maximum supported 1,000 entries/3,000 distinct parties, export conversion, backup replay and controlled synthetic comparison. Exact-head acceptance pending; no raised journal limit or production authorization.

### ACC-04/09/11/12 bounded batch replay — 2026-12-13
#143 verified merged, six exact-head/main workflows, 44/44 and sparse opening browser acceptance; synthetic replay medians 9.971491 -> 0.722966 ms source, 10.117769 -> 0.716252 ms isolated candidate. Successor uses conservative-budget private staging with per-entry balance validation and sequential fallback, contiguous ordinary restore chunks, unchanged schema and caps. Exact-head tests and timing pending; no representative-device or production claim.

### ACC-02 canonical admission preflight — 2026-12-13
#144 verified merged, six PR/main workflows, 46/46 source and 44/44 isolated tests, actual browser pass. Synthetic batch medians 49.503340 -> 4.461613 ms and 50.950230 -> 4.547418 ms. Recovered exact CI candidate lock artifact 16672950131; lock SHA256 880386a022c63de429d607642b43104243100e0caa35fb24b8e49361af581b65. Successor adds additive lock delta gate and negative regression; canonical root policy/lock, durable profile, unified product inventory and release controls unchanged. Exact-head acceptance pending; independent dependency rights and canonical cutover remain separate.

#145 initial exact-head Accounting run 49105915477 job 151054374557 failed as designed on changed existing importers apps/design-platform/web and apps/imgengine-free. Actual earlier candidate archive shows Nuxt 4.7.1 peer hash 01b6ca6c80068876e6a308bd3e720f4e -> d49d62cf9dad873a7ec21c1bad698654 and IMGENGINE Nuxt 4.6.4 context adds db0@0.3.4 and idb-keyval@6.3.0. This is real drift, not formatting-only. Corrected preflight separates isolated diagnostic report (retained with candidate lock) from strict admission command (nonzero on any changed/removed existing record). Continue frozen install/audit/browser only for isolated development acceptance. No canonical cutover; review complete generated delta and prove existing product parity on proposed exact lock before any admission. Exact-head CI pending.

#145 corrected diagnostic run 49106346950 (job 151055737628) failed on the existing pnpm explicit long snapshot key layout (`?` key followed by `: dependencies:`). Added support for the observed syntax only, negative tests for duplicate/malformed explicit records, and retained strict drift rejection. No canonical cutover. Fresh exact-head verification required.

### ACC-02 preserved-resolution candidate — 2026-12-13
Parent #145 Accounting exact head passed 50/50 source/diagnostic, 44/44 isolated and actual browser; report records 2 changed importers, 15 added packages, 30 added/15 removed snapshots, no same-key package or snapshot change. Existing unified desktop WebKit navigation timeout rerun requested. Successor constructs strictly additive preserved-resolution experimental lock, retains generated variant, frozen installation/audit/browser verification pending. No root/profile/release cutover; full exact preserved-lock existing-product acceptance still required.

### ACC-02 exact preserved-lock portfolio acceptance — 2026-12-14
#145 merged to main; #146 verified six PR workflows but merged only to parent branch. #146 Accounting 49126558429 job 151119547582 passed 51/51 source/diagnostic, 44/44 isolated, audit reported no known vulnerabilities, actual browser passed; preserved lock SHA256 e5c92eaea1cb3f813299434e68b78594460496a694c60c7297606d495d70e778; no existing importer/package/snapshot removed or changed. #147 integrates that branch into main and adds exact-checkout lock receipt, existing-product isolated acceptance and scoped routing. No canonical root adoption or publication; exact-head full CI pending.

#147 first integrated run 49188897896 job 151319085363 passed isolated Accounting and strict lock replay, verified original notice ledger (543 installed identities, 531 conventional notices, 12 leads), 15 additional installed identities (13 conventional, 2 upstream notice leads: @tesseract.js-data/asm and eng 1.0.0). Existing parity stopped at Language DOCX office smoke: spawnSync libreoffice ENOENT. Corrected full-scope runner prerequisites to match existing unified job 151319085658 (libreoffice-writer, poppler-utils, fonts-noto-core); no test skipped or changed. Fresh exact-head CI required. Candidate remains not admitted to canonical root.

### ACC-04/05/06 bank withdrawal and bank expense — 2026-12-14
On successor to corrected #147: explicit reviewed bank-to-cash withdrawal (contra) and bank-paid expense/charge (external), exact journals and general ledgers, internal-flow exclusion, SHG/VO reversal/cutoff/backup/closure tests, explicit labelled OCR aliases and browser regression. Old backups remain accepted by new reader; earlier reader rejects new kind IDs. Exact-head scoped CI pending; outstanding bank payments/timing and official formats remain separate. No deployment.

### ACC-06/10 bank timing both directions — 2026-12-14
#148 exact-head six workflows passed, 54/54 source/diagnostic, 46/46 isolated and actual banking browser marker (49196928362 job 151345023275). Parent #147 parity still running on inspection. Successor extends active posted timing to both directions with bounded independently evidenced partial amounts, reviewed CSV/XLSX data including original amount, cutoff/reversal/duplicate/mutation regressions. Exact-head acceptance pending; no automatic adjustment, closing override or official approval.

#149 initial Accounting run 49197491478 job 151346863809 passed 55/55 source/diagnostic and 47/47 isolated tests; browser stopped on ambiguous substring selector Amount (₹) after adding Outstanding amount (₹). Corrected existing transaction selectors to exact labels, no assertion removed. Fresh exact-head acceptance required.

### ACC-04/05/06/09 savings repayments — 2026-12-14
Successor to #149 exact-label correction adds cash/bank savings liability repayments, party/funding insufficiency refusal, external payments, bank timing, ledger/reversal/backup/carry-forward regressions and actual browser posting. Exact-head CI pending; official withdrawal eligibility and register policies remain unverified; no deployment.

### ACC-04/05/06/09 bank party channels — 2026-12-14
#147–#150 all merged into main in order, six exact-head workflows each, tested parent tree equivalence verified on retarget. #147 exact preserved-lock existing-product parity passed (49196674080 job 151344184692), canonical root unchanged. #150 57/57 source, 49/49 isolated and actual savings repayment browser acceptance (49198081968 job 151348802318). Successor adds four explicit bank party channels with separate savings liability, principal and interest, checked posting, timing eligibility, ledger/backup/closure and browser regression. Exact-head acceptance pending; official policy and root profile cutover remain separate.

### ACC-02 durable development dependency pin — 2026-12-14
#151 merged to main 8bde993ee85a358f91a5339d3b30672562fdff20; six exact-head workflows passed, 59/59 source, 51/51 isolated, actual bank channel browser acceptance. Recovered artifact 16710848832 archive SHA256 4263b80d54bded14ac4f6103817a30bad867f6dceaab29d8448fc613819ddedc; lock 334642 bytes SHA256 e5c92eaea1cb3f813299434e68b78594460496a694c60c7297606d495d70e778. Candidate matches #147 actual three-product parity. Durable provenance pin checks exact base/candidate/manifest/toolchain/counts before frozen install, fail closed on drift. Root cutover, historical-profile separation, retention of lock bytes and release gates remain separate. Exact-head CI pending.

### ACC-02 permanent exact development lock retention — 2026-12-14
Successor to #152 retains exact artifact lock and policy in Git, fetched-back blob IDs bd490b25b2466a4fd029be55a57baa216d8e689d and 991512441a08bf2b9625b5975090fbd8db6d3bc7 match independently verified archive bytes. Isolated builds use retained files rather than regenerate resolutions, retaining strict pin/additive checks, frozen install, audit and actual browser/portfolio acceptance. Exact-head full CI pending. Canonical root adoption and independent release gates remain separate.


### ACC-11/12 strict backup JSON — 2026-12-14
Backup import rejects repeated JSON object keys (including escaped-equivalent keys) before replay, for ordinary backups and both the outer and embedded year-end package records. A 16-level JSON nesting ceiling rejects excessive structures; existing valid version-1 backups are unchanged. Native JSON syntax validation, size limits and financial replay remain mandatory. This does not authenticate backup contents. Exact-head domain and browser CI pending; no deployment.


### ACC-11/12 exact backup monetary tokens — 2026-12-14
Backup v1 imports now require canonical unsigned integer JSON number tokens for version and paise, with the existing arithmetic ceiling. Fractional, exponent, negative-zero and oversized tokens fail before journal replay, even if JavaScript would round them to an accepted integer. Standard application-generated v1 exports remain compatible; hand-authored noncanonical number spellings are intentionally refused. Numeric-looking text references are unchanged. Backup structure does not authenticate financial facts. Parent #154 six exact-head workflows passed at inspection; ordered main integration remains pending. Successor CI pending. No deployment.


### ACC-06/10 general journal report — 2026-12-14
General journal report: one immutable projected row per posted debit/credit line, with entry ID, line sequence, date, type, voucher, transaction party, account and account party, debit/credit, reversal link and correction reason. Opening balances excluded; no raw source image/text. CSV, typed XLSX and print use the same posted projection. At most 2,000 lines for the existing 1,000-entry limit; no aggregate gross total beyond existing arithmetic bounds. Provisional training report, not an independent audit or backup. #154 and #155 exact-head six workflows passed; ordered main integration remains pending behind #153. Successor CI pending. No deployment.


### ACC-06/10 cutoff financial statements — 2026-12-14
Inclusive cutoff financial statements: choose a date inside the current financial year; derive opening-plus-posted prefix trial balance, income/expenditure and financial position without editing the project, applying later reversals early, or implying closure. The separate CSV/XLSX report includes the cutoff in rows and filename. Printable section labels the date. Invalid dates refuse export. Prior annual reports remain unchanged. No official compliance or audit claim. #156 six exact-head workflows passed, actual general journal browser marker observed (run 49201348562); ordered main integration remains pending. Successor CI pending. No deployment.


ACC-06/10 cutoff integration observation: run 49201769410, job 151360748881 at 28926c758e3383f611273e14de982a8c64785a28 passed source/domain, scanner, typecheck, static build, ACCOUNTING_GENERAL_JOURNAL_PASS and ACCOUNTING_CUTOFF_STATEMENTS_PASS (historical trial balance and real CSV/XLSX). Full browser run failed at legacy annual trial-balance assertion, 4 cells instead of 2 because fuzzy accessible-name matching also selected the newly added cutoff table. Use exact accessible name for the existing annual table; preserve expected count and all other assertions. Corrected exact-head full run required. No release authorization.


### ACC-03 configuration v2 and label migration — 2026-12-14
ACC-03 configuration v2: explicit version-1-to-version-2 migration adds fixed provisional bilingual transaction/account labels; current v2 JSON supplies those labels, compiler accepts only reviewed stable IDs, exact keys and bounded labels, refuses unknown versions or executable accessors, and returns immutable normalized v2. Existing v1 configuration remains readable without mutating input. UI and report exports use configured labels for selected language; stable posting IDs, OCR aliases, numeric amounts and backup schema unchanged. Assamese terms remain provisional pending local domain review. No claim of full UI translation or official register compliance. #153–157 merged to main in order, six exact-head workflows per PR; final main d6d97f1df4ab4640397dca8e6466238f1f3458b9 all six push workflows passed. Canonical root cutover remains separate; successor CI pending. No deployment.


### ACC-06/10 period movement report — 2026-12-14
ACC-06/10 inclusive period movement report: original opening plus posted prefix before the start versus inclusive end cutoff, signed debit-positive/credit-negative account balances and net changes, net income/expense and surplus for the interval, including reversals posted inside it. Explicit date bounds; no gross-flow or closure claim. Shared printable UI and cutoff-specific CSV/XLSX, tests for SHG/VO corrections, invalid ranges and actual browser exports. No journal or backup schema mutation. #158 merged to main 90f0c22fdba05c63b5e70ee1aa10e6035e77acf5 after six successful exact-head workflows; zero file delta to tested source. Main push verification and successor CI pending at observation. No deployment.


### ACC-13 static hosting evidence — 2026-12-14
ACC-13 hosting preparation: after successful actual browser acceptance and unchanged isolated lock, inventory final static output including the generated offline worker and local OCR models. Verify bounded regular nonhidden paths, no source maps or symlinks, required assets, SHA-256 of every file, total, largest asset and checkout commit. Retain metadata in existing candidate evidence artifact. Optional ACCOUNTING_LOCAL_STATIC_EXPORT absolute new directory outside checkout and isolated workspace copies exact verified public bytes plus nonpublic inventory; never overwrite, upload, deploy or declare release approval. Cloudflare Workers Static Assets Free official limits checked 2026-12-14: 20,000 files/version, 25 MiB/file, static requests/storage free (https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ and https://developers.cloudflare.com/workers/platform/limits/). Dedicated origin required for root-scoped offline worker. Remaining: exact canonical admission/release policy, reviewed CSP and headers tested with local WASM/OCR, rights/notice leads, official format and independent bookkeeping review, physical device/print/export/backup acceptance, operator/privacy/support/provider account review and separate scoped authorization for public deployment. No production registry or provider modification. #158 main 90f0c22fdba05c63b5e70ee1aa10e6035e77acf5 all six push workflows passed. #159 run 49203132784 job 151365099192 passed period movement browser marker but subsequent monthly XLSX download timed out; failed-jobs rerun requested. No cause inferred, no gate waived. Parent integration first, successor exact-head acceptance pending.


### ACC-13 static security and provider preflight — 2026-12-14
ACC-13 candidate security/preflight: after generating the offline worker, generate Cloudflare _headers with restrictive same-origin CSP, per-build SHA-256 hashes for generated inline bootstrap scripts, WASM-only eval permission, inline styles only, local/blob image and connect sources, same-origin workers, frame/object/form restrictions, no-referrer, noindex, nosniff, denied permissions and no-cache. _headers is provider metadata, excluded from offline precache and not served by loopback test server; included in deployment-input inventory. Browser regression uses the actual header values on all static responses, checks no CSP violations and existing OCR, backup, export and offline acceptance. Add non-active wrangler.candidate.json outside public assets: no main, bindings, routes, public workers.dev or preview URLs, ./public and not_found_handling none (one root app; missing assets fail closed). No provider command or deployment authorized. Cloudflare official headers and configuration docs checked 2026-12-14: https://developers.cloudflare.com/workers/static-assets/headers/ and https://developers.cloudflare.com/workers/static-assets/binding/. Actual provider response, independent acceptance and release approval remain separate. #159 and #160 merged after all six exact-head workflows each; final #160 merge 2f17f8abcfd78d9267b81175e868f0b93f83aa1f equals tested head. #160 run 49204629175 job 151369911755 actual final inventory 28 files / 25243883 bytes; largest 3905767 bytes, inventory SHA256 2877d61cc009327ca67f9472b45834a938ad1cd60a3cc7c28f87faa929fa161b; no local export exercised. Main push verification and successor CI pending at observation.


### ACC-13 portable candidate verification — 2026-12-14
ACC-13 portable candidate acceptance: independent static package verifier takes expected checkout and inventory SHA-256 from trusted external build evidence, not the candidate itself. Re-enumerates exported files and hashes, verifies count/size/required files, exact disabled Wrangler template, generated CSP hashes, and exact offline manifest excluding provider metadata and the worker itself. Rejects modified/missing/extra/symlinked assets, changed endpoints/bindings, false publication status and mismatched external identity. Every candidate build now exercises real export and independent verification in a separate disposable directory unless an explicit persistent local export path is supplied; CI retains verification metadata only, not the website bytes. Run `node scripts/accounting-candidate-static-verify.mjs /absolute/candidate-directory EXPECTED_CHECKOUT EXPECTED_INVENTORY_SHA256` with hashes from independently trusted CI. This is integrity verification, not a signed release, official accounting approval or provider deployment. #161 passed six exact-head workflows including ACCOUNTING_STATIC_HEADERS_BROWSER_PASS (49210591473 job 151389138485); merged c30dcfd01e4609a295bc8999f46320b23e9dcd6d, zero file difference; 29 files, 25244628 bytes, inventory 689561258d3d503256c435d496cd2b8aebeb5326c7c6e59fc4d79ef9af341f97. Successor verification pending. Full CI may be required for new release-verifier infrastructure paths.


### ACC-13 candidate notices and acceptance — 2026-12-14
ACC-13 candidate notices: visible English training limitations, factual privacy/data lifecycle, synthetic-only issue reporting and provisional Assamese summary. Browser checks expand notices and verify link without navigating externally. No invented operator identity, private support mailbox, approved legal terms, provider retention or effective date. Public issues must never contain private financial data, credentials or exploit details. Independent language, legal/privacy, accounting and licensing review and confirmed private support remain pending. Acceptance matrix in ACCOUNTING-PLATFORM-RELEASE-ACCEPTANCE.md distinguishes training preview from production. #162 merged 3be4e3cd5737a3c7feecf9d7d99cfa6c3ea4c5ce, six exact-head workflows and actual portable export verification (49211238402 job 151391199472): 29 files, 25244628 bytes, tested checkout 15b0e485843801f5054e4407ad8f4f3853018eda, inventory SHA256 8ae3ee258e238b0a0092c5980758eb4de9a34516e5db6d893ad67eaeea65761a. Zero file delta; exact-main artifact identity remains separate. No provider action.


### ACC-13 bundled and copied asset rights evidence — 2026-12-14
ACC-13 licensing evidence: enable Vite's actual browser bundle JSON license report in Accounting static output; reconcile reported package identities with frozen installed package notice evidence, explicitly distinguish the five first-party workspace packages, hash the copied Tesseract assets against their build manifest, retain installed conventional/alternative notice leads and complete report/lock hashes in the existing candidate evidence artifact. Vite report is shipped in static bytes; metadata is not a redistribution clearance. Upstream Tesseract data sources (https://github.com/naptha/tessdata/blob/gh-pages/README.md, https://github.com/tesseract-ocr/tessdata and https://github.com/tesseract-ocr/tessdata_best) describe original traineddata and integer conversion; upstream model data is Apache-2.0 while npm wrapper metadata may differ (eng 1.0.0 MIT). Do not synthesize copyright notices or infer that package MIT covers all underlying models. Exact provenance, copied package/worker/embedded dependencies and complete redistribution notices need independent review. No provider action. #163 six exact-head workflows passed, actual notices and portable package acceptance (49213519317 job 151398514112), merged 8ce638e03e5251cf5b1cdea9b514643935051055; 29 files 25249132 bytes on tested PR checkout 7d3449acca651d382c4d6f355e6f4c92abd9e376, inventory a36f0e8a436252e68220a53f425ea9f282d43217a59ff99b53e1e016ffabc456. New notice evidence CI pending. No additional feature work.


### ACC-13 verified local acceptance server — 2026-12-14
ACC-13 local physical acceptance handoff: verify exported candidate against independent expected checkout/inventory digest; serve only in-memory verified static assets with exact generated headers at 127.0.0.1. _headers and nonpublic metadata are never served; unknown assets 404, non-GET/HEAD rejected, no request-derived disk path, no upload or logging, no listener widening. Actual CI probes every served asset byte/hash, headers and fail-closed missing paths, plus synthetic negative tests. Not a Cloudflare emulator, production release or physical owner observation. Use from clean Ubuntu checkout: `node scripts/accounting-candidate-local-serve.mjs /absolute/candidate-directory EXPECTED_CHECKOUT EXPECTED_INVENTORY_SHA256 4173`; open http://127.0.0.1:4173 in an appropriate browser within the approved local environment. Container host/device access must be arranged separately without public exposure. Stop using Ctrl+C. Parent #164 exact-head license evidence pending; integrate parent first. #163 all six post-merge checks passed.


### Direct image-to-accounting fields — 2026-12-14
Owner direction 2026-12-14: preserve existing accounting UI and prioritize direct SHG/VO image-to-field entry. Add one explicit local recognition + configured table extraction action and editable source-adjacent field grid for the existing supported printed table format. Each change updates the existing draft and invalidates review/mapped batch; existing independent financial verification, dry run, atomic posting and downstream ledgers remain mandatory. No guessed missing values, arbitrary layout or handwriting accuracy claim, no external service or new dependency. Real redacted register layouts are required for broader template coverage. #165 merged bf6d0017287fd7e75877d4e4507a5f23047e1bf8 after six exact-head workflows. Successor actual printed image-to-fields and review invalidation regression pending; no publication authorization.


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


### Codespaces Chromium dependency recovery — 2026-12-15
Owner terminal evidence: 59/59 tests, frozen install/audit, Nuxt typecheck and static generation passed on the then-current checkout. Chromium was downloaded but failed to start with missing libatk-1.0.so.0 (exit 127), so the verified export/port 4173 launcher did not reach serve. PR #178 has since merged with six exact-head workflows passed. New launcher candidate supports explicit --install-browser-deps (catalog-pinned Playwright install-deps chromium) and a targeted early ATK runtime diagnostic; no automatic privilege escalation, no CI bypass, no dependency-pin or lock changes. Run the current-main recovery command documented in ACCOUNTING-PLATFORM-CODESPACES.md; after the launcher fix merges, the optional flag combines setup and verified preview. Actual Codespace installation and browser acceptance remain owner-side and unverified; full CI applies to launcher changes under existing scope policy. No release or deployment.


### Manual AI transcription exchange — 2026-12-15

Manual AI transcription: implement bounded local paste adapter for synthetic ASRLM images, source-specific prompt, explicit replacement, [unclear] gating, existing review/export reuse, no provider API. Pending exact-head checks and owner acceptance. Combined single-image spreads/PDF and broader handwriting accuracy remain separate milestones.


### Actionable OCR review — 2026-12-15

Actionable OCR review milestone: source-confirmed separator and summary suggestions, cell diagnostics, visible download-lock cause and early source capture validation. Existing manual AI import merged in #181. Exact-head verification and owner review pending; actual handwriting accuracy and broader layouts remain separate.


### Local extraction recovery — 2026-12-15

Following merged #182, local extraction recovery separates preparation failures, heading confirmation and explicit retry. Normal upload remains automatic; optional manual recovery and AI paste do not prove recognition accuracy. Verify exact-head CI and stable Codespaces owner acceptance.


### Summary-order recovery — 2026-12-15

Summary-order recovery: explain missing earlier summary, preserve later correct row, navigate directly to source cells and retain review/export gates. Exact-head CI and owner validation pending; no handwriting accuracy improvement or provider integration claimed.


### Automatic grid preprocessing — 2026-12-15

Recognition quality milestone: conservative automatic OCR-only grid suppression for calibrated upright pages, preserved source review, no-grid and failed-variant fallback, synthetic pixel and Chromium regressions. Pending exact-head checks and owner ground-truth comparison; next measure handwritten cell-level accuracy and evaluate dedicated numeric recognition before expanding scope.


### Targeted numeric OCR — 2026-12-15

Targeted numeric recognition milestone: at most four automatic cell-level rereads using existing worker/deadline, advisory validated alternatives only, unchanged original source and first-pass text. Pending exact-head CI and actual ground-truth accuracy. Dedicated Assamese text recognition and combined-page images remain separate.


### Targeted Assamese-aware particulars — 2026-12-15

Targeted Assamese-aware particulars reread candidate: three nonblank suspicious cells, shared existing mixed-model worker and deadline, explicit candidate confirmation; no new model or service. Pending exact-head CI and source-grounded handwriting benchmark. Combined-page detection and production release remain separate.


### OCR accuracy comparison — 2026-12-15

Add first-pass vs reviewed-transcription accuracy comparison with occupied-cell denominator, numeric/particulars subsets, aggregate-only export and printed fixture smoke measurement. Pending exact-head CI and independent handwritten ground-truth benchmark; do not claim improved accuracy until measured.


### Combined image admission — 2026-12-15

Combined-image candidate covers bounded equal-size midpoint layouts, source lineage, duplicate-region rejection, existing OCR/review/export reuse and synthetic regressions. Desktop/mobile actual acceptance and arbitrary layouts not established. Browser-local vision feasibility assessment recorded separately; no model admission until compatible packaging and comparative handwriting evidence exist. Multi-page PDF remains pending.


### OCR performance and release evidence — 2026-12-15

Performance/acceptance candidate extends actual Chromium regression to both composite orientations and complete known printed grid metrics, with existing separate-file regressions. Add local cumulative stage timings and reuse secondary target projection. Main #189 release evidence confirms 30 assets (25,357,277 bytes), max asset 3,905,767 bytes, local static export, no redistribution clearance. PDF.js input feasibility and upstream notice leads documented in ASRLM runbook; no dependency addition or public release. Independent handwriting and actual device acceptance pending.


### OCR upstream provenance — 2026-12-15

OCR provenance candidate pins naptha/tessdata revision 806cd9adc8c6e8abc11c782db1818c990576bebc, two compressed model identities and verbatim Apache-2.0 license. Local manifest and notice downloads, build and static HTTP verification; existing upstream/wrapper notice-review flags unchanged. PR #190 printed regression results documented in ASRLM runbook. PDF.js admission deferred pending isolated lock/security evidence.


### Accounting release evidence packet — 2026-12-15

Release-evidence packet candidate consolidates actual build/local export, OCR source provenance, printed full-grid metrics and stage timings into a bounded aggregate artifact with independently cross-checked checkout, lock, static inventory and explicit unobserved owner gates. No new dependencies or hosting action. PR #191 exact upstream model byte matches and license included verified in CI.


### Bank statement source workflow — 2026-12-16

New bank-source workflow foundation: typed Finacle-style rows, original source lineage, chronological integer-paise reconciliation and monthly bank-only movement projection; source review and posting remain false. Next separately admit local PDF rendering and bank-specific OCR for multipage/continued rows, then use existing register/export engines for reviewed derived reports with explicit missing cash/folio/reference. No actual owner records committed.


### Finacle image extraction — 2026-12-16

Finacle image-source candidate adds local OCR geometry projection, wrapped date and continuation assembly, editable seven-column line review, bank balance reconciliation, monthly derived ASRLM bank-only report and existing CSV/XLSX/print integration. Exact-head CI pending; scanned PDF import and header extraction not implemented. Actual skewed private source acceptance remains unverified.


### Finacle header suggestions and export acceptance — 2026-12-16

PR #194 merged `167f058962f557eeb9e3710d2bf9e0e9790d24f8` after 14/14 checks passed on `065aec2e285cee870ad96da954c21ea69fe1be15`; actual synthetic browser bank OCR and reviewed CSV passed (run 49707126479). Successor candidate adds bounded labelled opening/closing Cr OCR suggestions, page attribution, explicit apply and conflict visibility, no auto-fill, review invalidation and manual fallback. Adds actual XLSX ZIP/content and browser print handoff regression; physical print and private scanned document acceptance remain unobserved. PDF import remains separate pending renderer/lock admission. No new runtime dependency, paid service or publication authorization. Fresh exact-head CI required.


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


### ACC-15/16 — Approved document-first export strategy (2026-12-16)

Owner approved PDF, PNG and JPEG as primary formats; remove Excel after verified lock retirement; retain CSV and JSON recovery in advanced data tools. Predecessor #199 and #200 exact heads passed 14/14 and actual ASRLM PDF and offline bank PDF markers; #198 still awaiting full parity. This successor introduces bounded local Canvas rendering from reviewed rows with A4-proportioned 2480 × 3508 pixel pages, local pinned Assamese font with OFL notice, explicit per-file download (avoids multi-download browser blocking), source provenance and review gate. CSV and temporary Excel hidden behind an opt-in data export toggle in simple view; old Excel runtime remains pending dependency retirement and existing verified regression compatibility. No claim of actual 300 DPI metadata, physical printing, handwriting accuracy, or size reduction until fresh build measurement. Next: retire Excel source/tests and exact successor lock, compare static inventories and loading; then optimize OCR/WASM assets without changing supported language coverage. No production deployment.


### ACC-18/19 — Measured document-only baseline and conditional OCR runtime deduplication — 2026-12-16

Verified PR #201 artifact 16964282469 (archive SHA-256 0f65268dfe24dd3ec2bf69d6dd4742bf038e9abec4c3a93172acec2273a82c94, checkout 45f5f27a3622a4dcde791ec080aa5b552f865248) and #202 artifact 16964337467 (archive SHA-256 5c2fc315e9d3af2b672c8e0f1befd5b4c49d0f3c0c34415e521a3f276c29918e, checkout 6ca91bad54ff8b43c89574abb38a00def478e771): all ten recorded evidence hashes in each archive verified; exact image exports and Excel retirement markers present. Static inventories 38 assets/28,609,694 bytes vs 37 assets/28,530,734 bytes, reduction 78,960 bytes (0.276%). OCR 24,849,213 bytes, PDF 3,151,147 bytes. Three standalone WASM binaries total 8,575,228 bytes; do not assume they are redundant. Candidate omits each only when its exact complete base64 data-URI payload matches the original frozen binary; otherwise retains it. Preserve wrappers, all three capability variants, language models, notices, lock, and existing offline behavior. Fresh browser probes force all three exact core wrappers through actual Chromium OCR using test-only local API; normal app still selects capabilities automatically. Retained inventory verifies omission and actual browser never requests omitted binaries. No savings claimed until fresh artifact; no physical device or release approval. Stacked on #202 to preserve predecessor CI; merge #201 and #202 first.


### ACC-15–19 — Verified integration checkpoint — 2026-12-16

PR #201 merged `355f065f146ab4e8567e406c8febb280fad19544` (6 successful workflows, job 153168994669), #202 merged `3c8a2d1e6ab0e737773bf113e544749d814a2626` (7 successful workflows, job 153169731928), and #203 merged `18ce7496016f65cec3f8b56dfb0e29ef2e487c67` (6 successful workflows, job 153172122471). Each received an exact-head engineering review comment. Primary PDF/PNG/JPEG, advanced CSV and JSON recovery remain; Excel and its three exclusive dependencies removed. Measured candidate static size reduction from Excel retirement is 78,960 bytes (0.276%). Conditional OCR comparison found no exact embedded matches: all three binaries retained, omittedBytes=0; forced scalar/SIMD/relaxed-SIMD Chromium OCR passed. #203 final static inventory 37 assets/28,532,113 bytes, +1,379 bytes vs #202; no OCR saving claimed. Candidate inventory SHA-256 `5bea4966f175df7dd009af3055d4cde843d1d707e91bfd95ec93c9ff3305448b`. Artifact 16963854687 metadata and CI logs observed; archive not independently reopened in this session. Separate main push CI, actual cold/warm transfer and memory measurements, representative Assamese handwritten private scans and physical print, rights/notice review and explicit publication authorization remain separate. Next engineering candidate: measure demand-driven delivery and optional full-offline readiness without removing compatibility variants or either language, altering accounting controls, adding native or paid services, or claiming owner acceptance. Do not treat prior pending instructions above as active after this checkpoint.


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


### ACC-40 — Reviewed annual bank-derived cash-book draft (candidate, 2026-12-17)

Owner master directive: one local statement upload → review → confirmed reporting year and statement coverage → twelve months → four/five date-based weeks → receipt/payment pages → downloadable annual document. Retain the existing one/two-page PDF and image OCR, source-line corrections, bank running-balance validation, particulars and legacy monthly exports. This candidate implements the bank-derived subset; no journal posting, cash, meeting, savings or loan facts are inferred.

| Milestone | Candidate scope and acceptance | Evidence / remaining work |
| --- | --- | --- |
| ACC-40A | Gap analysis of exact main 4122ba758d337e7a8c146ea6f00a96b02d89ffbb and existing bank workflow; five main push workflows reported success; open unrelated packaging PR #168 preserved. | Main status is baseline only, not candidate acceptance. |
| ACC-40B | Explicit January/April year start and source coverage dates; all twelve months, covered/partial/uncovered, unknown cash, independently accumulated recorded bank movements, boundary-aware bank balances. | Source: src/config.ts; commit ae5628c4d454ac8c18152c11828ce2121d4c46b0; synthetic core tests commit 1b132c2aa9f2b897aeca8bf0c9d936f7a4816f62. CI pending. |
| ACC-40C | Date-based weeks 1–7, 8–14, 15–21, 22–28, 29–month end, Assamese/English labels and 19 logical writing rows with numbered continuation sections; preserve original narratives and unknown cash/folio/reference cells. | Domain and UI changes; ordinary fixture expects 24 register pages. Browser physical pagination and actual print not yet observed. |
| ACC-40D | Review-gated annual preview, annual/selected-month direct A4 JPEG-raster PDF, PNG/JPEG per selected register section, print fallback. | src/document-image.ts, app/app.vue; commits c59852ee9e4dfa9cfbee651d8e554fd8e3fc6024 and 6ed8823a0f90a68c7c0ab7fc30fa373132fff5bd. Direct PDF is non-searchable; bounded 180 rendered pages and 64 MiB; fail closed on cancellation/overflow. |
| ACC-40E | Exact-head synthetic browser test verifies coverage, week labels, 24-page actual PDF parsed by local PDF.js, A4 size and confirmation revocation. | scripts/accounting-candidate-browser.mjs commit 1a5fcc7aac022efe590e5f178adaa709c1fb42ee, retained CI marker ACCOUNTING_BANK_ANNUAL_PASS. Candidate tests not yet observed; do not merge before required checks/review. |
| ACC-40F | Verified supplementary cash records, reviewed contra entries, practice-mode isolation, member/SHG meeting schedule and configurable categories. | Not implemented by ACC-40. Next: design explicit separate records with provenance and cash/bank accounting invariants, no fabricated actual transactions. |
| ACC-40G | Larger bank PDFs, digital text extraction, full bilingual/localized form review, actual physical device/print, representative OCR benchmark, release readiness. | Pending independently bounded security/admission and owner acceptance; preserve existing limits, no production deployment. |

Changes in feature branch feat/accounting-annual-weekly-draft. Link actual PR, exact-head CI and reviewed merge only after independently observed. No real bank statements, dependencies, lock changes, paid service or production authorization. Do not report 100% OCR accuracy or certify uncovered months. Continue existing Docker preview and private Codespaces runbooks; no local host install or unrelated application tests for admitted accounting-only changes.


### ACC-41 — Verified cash supplements and contra entries (candidate, 2026-12-17)
PR #224 merged at 96c90a4bf1db84a2e839495a7de8d2a587384973 after six successful PR workflows. Job 154123261581 emitted ACCOUNTING_BANK_ANNUAL_PASS (actual 24-page synthetic A4 PDF) and ACCOUNTING_DOCKER_PREVIEW_PASS. ACC-41 extends the same non-posting annual draft with explicit full-year cash opening/closing balances, evidence references, ordered user-reviewed cash receipts/payments and source-index-bound contra pairs. Unknown bank classifications stay unknown; both transfer legs share C identity, one exact amount and reference, no invented income or expense. Cash reconciliation rejects mismatches, duplicate references/links, insufficient cash, invalid dates, and mismatched source/period. Combined totals remain blank when bank coverage is incomplete; no automatic posting. Edit/review revocation hides supplemented annual exports. The existing local PDF/PNG/JPEG path distinguishes supplemented drafts. Synthetic core/browser tests and ACCOUNTING_BANK_CASH_CONTRA_PASS are required; no claim of independent record completeness, journal/loan-ledger certification, production readiness or physical print. Practice-mode generator, meeting schedules, larger/digital PDF input and independent OCR acceptance remain separate milestones. See ACC-41 handoff and roadmap. Preserve existing exact-main CI/Docker loopback runbook and no paid services.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-40 | PR verified and merged | Actual synthetic annual PDF, six PR workflows; exact main separately checked. |
| ACC-41A | Candidate | Pure cash supplement, opening/closing evidence and chronological movements. |
| ACC-41B | Candidate | Two linked contra legs, no duplicate source or altered amounts. |
| ACC-41C | Candidate | Review-gated UI and combined nine-column exports, incomplete bank coverage flags. |
| ACC-41D | Pending verification | Core and Chromium tests, exact head CI, required review. |
| ACC-42 | Pending | Independent practice generator with marked simulated records and no real journal access. |


### ACC-42 — Independent practice cash-book generator (candidate, 2026-12-17)
ACC-41 PR #225 merged at 6fab9714891b31a682826b995e6c7594ce127bec after six exact-head workflows passed, including ACCOUNTING_BANK_CASH_CONTRA_PASS and actual selected-month PDF; all six main push workflows also passed. ACC-42 adds a separate sample-only workspace, not a bank-document or journal import mode. Configure SHG/VO, January/April year, 1–16 fictitious participants, weekly meeting weekday, savings, opening fictional own fund, one optional loan with six exact principal instalments and specified interest, monthly expenses and cash-to-bank contra. Use UTC calendar scheduling (52/53 actual weekdays), existing immutable integer-paise journal checks in an internal disposable project, and the compiled ASRLM column/row policy. Aggregate savings per simulated meeting in registers while retaining per-participant closing balances. Reject negative cash and invalid parameters. Return only sample reports and totals, not a Project, journal entries, import, backup or source identity. Mark each PDF/PNG/JPEG page SAMPLE / PRACTICE / NOT AN ACTUAL ACCOUNT RECORD; no access to existing bookkeeping controls in sample mode. Settings edits or exit revoke sample exports. Browser regression compares actual pre/post bookkeeping backup, parses the downloaded sample annual A4 PDF, verifies PNG and 19-slot layout. Require ACCOUNTING_PRACTICE_ISOLATION_PASS on exact candidate CI. This is a bounded synthetic scenario, not generalized loan servicing, government-approved form, actual account record or independent OCR/physical print evidence. No new dependencies, paid services or production deployment. Continue separate actual-source admission, meeting/calendar configuration, loan/member ledger workflow, larger PDF security and physical acceptance. Use existing exact-main CI → Ubuntu Docker loopback preview.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-41 | Merged and CI verified | Both contra directions, actual month PDF and main push CI. |
| ACC-42A | Candidate | Deterministic independent annual scenario and per-participant totals. |
| ACC-42B | Candidate | Isolated UI and sample-marked PDF/PNG/JPEG. |
| ACC-42C | Pending | Exact-head domain/browser acceptance and merge. |
| ACC-43 | Pending | Real-data member/loan ledger integration and independently reviewed configurations. |


### ACC-43 — Positioned digital Finacle PDF extraction (candidate, 2026-12-17)
ACC-42 PR #226 merged at 9e3b1f5ed9c0556692aab7186c02b8a425426f68 after six successful PR workflows, actual sample annual PDF/PNG and unchanged project-backup regression (job 154135136810). ACC-43 uses the existing pinned PDF.js 6.5.438 worker to read bounded upright horizontal positioned text before OCR. An internal geometry adapter reuses the seven-column reconstruction and source-line assembler; its sentinel value is not OCR confidence. Require seven separately positioned explicit headers on one baseline per page, both printed labelled balances with no conflicts, no unplaced/overlapping body text, no duplicate rows and exactly reconciled chronological order. Any unsupported or inconsistent layer falls back to existing local Tesseract OCR for the whole batch; never silently correct amounts. Still rasterize locally for visual review and source fingerprint compatibility (no raster OCR when the digital candidate passes). Original PDF SHA-256 and page raster evidence stay intact. Reconciliation is not completeness or text-layer authenticity proof: compare every row to the visible source and explicitly review before export. Current one/two-page, 12 MiB, 4096 side/8M raster pixel, 30s PDF limits preserved. Candidate only, synthetic vector PDF and corrupted layer fallback tests require ACCOUNTING_FINACLE_DIGITAL_PDF_PASS. Complexity O(n²) bounded by 2,000 runs per page for ambiguity detection, O(n log n) sort, O(n) projection storage; no per-character geometry guesses. No new dependencies, no owner financial data in Git or public deployment. Next: independent OpenCV.js licensing/security/build/size and benchmark admission, stronger multi-line header/continuation geometry, recognition provenance, larger bounded PDF evaluation and physical review. Current stack remains PDF.js/Tesseract.js/WASM/TypeScript/Vue/Nuxt; defer PaddleOCR, ONNX Runtime, additional AI models, remote inference, GPU and paid APIs until separate approval. Local Docker Desktop Ubuntu 24.04 on Windows 11, existing exact-main candidate runbook; no Windows host dependency installs. Zero recurring service target excludes hardware, electricity and connectivity costs.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-42 | Merged / PR verified | Actual marked practice PDF/PNG and unchanged project backup. |
| ACC-43A (M03, M07, M09) | Candidate | Local positioned text fast path with strict geometry and reconciliation. |
| ACC-43B (M06, M08, M25) | Candidate | Whole-batch fallback, preserved limits, independent synthetic PDF tests. |
| ACC-44 (M04–M06) | Pending | OpenCV.js admission and representative preprocessing comparisons; no unbenchmarked automatic filter. |
| ACC-45 (M08) | Pending | Bounded larger PDF input and sequential memory evaluation. |


### ACC-45 — Bounded six-page bank PDF intake (candidate, 2026-12-17)
Baseline b26f736e77d0e426d2b184dd036e4fc898e9a06d, PR #227 merged with six PR and six exact-main workflows passed (main run 50005441900, job 154141676053). Independent of blocked OpenCV admission: bank PDF accepts one to six pages with existing 12 MiB original limit, 4,096-side/8M per-raster ceiling, 24M aggregate raster pixels, 24 MiB aggregate PNG and 24 MiB normalized preview bounds, 60s render deadline. Handwritten ASRLM PDF import remains one/two pages and 30s. Scope-specific provenance validator requires exact order, unique raster hashes and parent digest; bank digital fast path validates all pages or uses OCR for the whole batch. Sequential rendering clears the canvas and page resources; sequential OCR reuses existing bounded workflow; retained compressed files/previews have explicit aggregate caps. This is not a measured browser peak-memory guarantee. Keep all source hashes and explicit user review, reject seven pages, duplicates, overbudget batches, corrupt input; do not truncate or silently skip pages. Six-page synthetic vector PDF and three-page scanned PDF browser tests, strict two-page ASRLM regression, core aggregate and provenance validation. Require ACCOUNTING_BANK_BOUNDED_PDF_PASS and applicable exact-head workflows. Candidate only, no new dependency, external processing, AI models, paid service, real financial data or deployment. Larger than six pages and representative accuracy remain pending independently bounded evaluation. OpenCV PR #228 initial job 154143417966 failed strict CSP; preserve security, no unsafe-eval. Existing exact-main Docker loopback runbook remains valid after merge and successful main CI.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-43 | Merged / main verified | Digital text and local OCR fallback. |
| ACC-44A | Blocked in independent PR #228 | Strict CSP rejected dynamic execution; no application dependency. |
| ACC-45A (M08/M23/M24) | Candidate | Six-page bank-specific limits and aggregate resource budgets. |
| ACC-45B (M07/M09/M25) | Candidate | Six digital pages, three scanned OCR pages, exact lineage and seven-page rejection. |


### ACC-46 — Reviewed actual meetings and participant cash activity (candidate, 2026-12-17)
ACC-45 PR #229 merged at d150824698b837d683fc5dcae0e05e962b76e1d1 after six exact-head checks, including six digital, three scanned and seven rejected pages (job 154147274479). ACC-46 adds optional source/period-bound meeting records to the existing verified full-year cash supplement: one per actual date, chronological, unique evidence reference, explicit attendance 1–10,000, limit 366. Optional participant ID (SHG member or VO group) and actual meeting date link on each cash movement; link must be an evidenced meeting on the movement date. Contra cannot carry participant/meeting attribution. Unique identified attendees cannot exceed recorded attendance. Summarize explicitly linked savings, unknown if no linked savings, and participant recorded cash savings/refunds/loan disbursements/principal/interest; unsplit instalments never allocated to principal or interest. These are activity totals, not complete member balances; no opening party assumptions, automatic posting, assumed weekly savings or practice contamination. Existing date-group weekly headings unchanged; linked participant/date printed in particulars. Review edits revoke exports. Core and Chromium tests verify evidence, link rejection, reconciliation and revocation; require ACCOUNTING_VERIFIED_MEETINGS_PASS. No dependencies or deployment. OpenCV #228 remains blocked by strict CSP; independent work continues. Physical print, configurable recurring meeting plans, full party ledgers and representative accuracy still pending.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-45 | Merged / PR verified | Six-page bank PDF, scanned fallback, original evidence. |
| ACC-46A (M11/M15/M16) | Candidate | Actual verified meeting records and optional participant links. |
| ACC-46B (M16/M25) | Candidate | Participant cash activity, review-gated UI/export and regressions. |
| ACC-47 | Pending | Full member/SHG opening and closing ledger integration and classification policy. |


### ACC-47 — Reviewed participant savings and loan balances (candidate, 2026-12-17)
ACC-46 PR #230 merged at 485460500de90dc2a8f92089a8ef2736de7931f8 after six exact-head workflows passed, including ACCOUNTING_VERIFIED_MEETINGS_PASS and Docker acceptance (job 154152590024). ACC-47 adds an optional participant ledger to the reviewed cash supplement. Require full confirmed bank coverage of the reporting year, complete reviewed participant roster (max 500), explicit opening and closing savings/loan amounts and independent evidence references, attributed cash movements, and exactly one user-reviewed classification with evidence for every in-year bank row except a confirmed contra. Bank amounts/dates remain source-derived; never classify a deposit automatically. Distinguish principal and interest; reject unsplit cash instalments, unlinked participant movements, wrong bank direction, duplicate references/links, negative end-of-day balances and closing mismatches. Interest does not reduce principal. Cash plus bank movements reconcile savings and loan balances independently without journal posting or audit claims. Same-day cross-channel order is unknown; only end-of-day balances checked. UI shows participant balances and evidence; annual PDF/PNG/JPEG particulars preserve bank source narrative with explicit participant classification and reference. Standalone participant-ledger download is not included. Editing revokes reviewed exports. Require ACCOUNTING_PARTY_LEDGER_PASS and all applicable workflows. No new dependencies, real account records, paid services or deployment. OpenCV #228 remains blocked by strict CSP; independent work proceeds. Separate physical/representative OCR acceptance, config-driven reporting policy and loan-specific multi-account schedules remain pending.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-46 | Merged / PR verified | Actual meeting evidence and participant activity. |
| ACC-47A | Candidate | Explicit opening/closing savings and loan ledger, cash/bank classifications and invariants. |
| ACC-47B | Candidate | Optional review-gated UI and report particulars, synthetic core/browser regressions. |
| ACC-48 | Pending | Configuration-driven reporting policy and expanded independent recognition benchmark. |


### ACC-48 — Participant reports and configuration-driven annual labels (candidate, 2026-12-17)
ACC-47 PR #231 merged at 0611c7d76ea23f7cc24124f52b380e546ca86d1f after six exact-head workflows passed, including ACCOUNTING_PARTY_LEDGER_PASS and Docker acceptance (job 154156225917). ACC-48 moves bilingual weekly labels/suffixes to config/asrlm-basic.json under annual, validates exact schema and fixed 1–7/8–14/15–21/22–28/29–31 date intervals, supports legacy configuration with defaults. No executable configuration or date-boundary change. Adds selected-participant standalone A4 raster PDF including balance summary, movement references and source SHA-256, and PNG/JPEG summary only. Requires the full-year reviewed ledger, revalidates evidence and closing balances, never exports unrelated participants; invalidation on edit/selection change/exit, no posting or independent certification. Existing bounded renderer limits apply; large reports may reject instead of truncating. Core and browser tests verify exact values, editable labels, actual selected PDF/PNG and revocation; require ACCOUNTING_PARTY_REPORT_PASS. No new dependencies, actual financial data, paid services or deployment. OpenCV remains blocked by strict CSP. Next independent benchmark and richer configuration/loan-specific ledger policy; physical owner acceptance remains unobserved.

| Milestone | State | Acceptance |
| --- | --- | --- |
| ACC-47 | Merged / PR verified | Reconciled participant balances with explicit evidence. |
| ACC-48A | Candidate | Validated bilingual annual label configuration. |
| ACC-48B | Candidate | Selected participant PDF and summary images; review-gated export. |
| ACC-49 | Pending | Independent representative synthetic table OCR and memory evaluation. |


### ACC-49 — Independent synthetic bank OCR degradation benchmark (candidate, 2026-12-17)
Baseline ACC-47 merge 0611c7d76ea23f7cc24124f52b380e546ca86d1f, six exact-main workflows passed (run 50011489107, job 154161968100). Independent of ACC-48 and blocked OpenCV admission. Exercise the actual existing browser bank upload/OCR on one independently rendered synthetic two-transaction bank table, original PNG and deterministic low-contrast JPEG / tilted noisy JPEG. Measure uncorrected fragment assembly, seven exact fields per expected/extra row, three exact numeric fields, complete exact rows, whether the assembled draft reconciles against independently known printed reference balances, elapsed time and source/reference hashes. No fuzzy matching, no silent correction, no review or posting, no minimum accuracy claim; failure to assemble counts as no exact fields and a reported assembly error. Preserve the diagnostic in the technical evidence packet (ACCOUNTING_BANK_OCR_BENCHMARK_PASS means measurement executed, not that all variants reconciled). No private statements, runtime code/dependencies, CSP changes, paid services or deployment. This small printed fixture does not establish representative bank accuracy, handwriting, Assamese-language bank OCR, peak process memory or owner physical acceptance. Expand independent synthetic corpus and memory measurements separately. ACC-48 participant exports remain independently gated.


ACC-49 integration note (2026-12-17): PR #233 passed six workflows on its original base; job 154167655147 measured original 14/14 fields, 6/6 numeric, 2/2 rows (1313 ms), low contrast and tilted/noisy each failed assembly (0/14 assembled field matches, 1308/1312 ms). These are diagnostic outcomes, not character-level OCR accuracy or an owner benchmark. PR #232 merged at 02eb2025f9e0c309b10a3d3a59f70aca96d87e27; replay the diagnostic on that exact base, retaining ACCOUNTING_PARTY_REPORT_PASS. Combined CI pending. No silent numeric repair or dependency change.


### ACC-50 — Isolated practice component and browser memory diagnostic (candidate, 2026-12-17)
ACC-48 PR #232 merged at 02eb2025f9e0c309b10a3d3a59f70aca96d87e27, six PR and six main workflows passed. ACC-49 integrated PR #234 merged at 28b71eef873addc23c8ddb669a8c51305615c271 after six exact-head workflows (job 154195790784); superseded #233 was closed without deletion. Combined diagnostic: original 14/14 fields, 6/6 numeric, 2/2 rows (807 ms); low contrast (798 ms) and tilted/noisy (805 ms) failed assembly with conflicting continuation errors. Do not label these as character-level OCR scores. ACC-50 extracts the practice workspace to app/PracticeWorkspace.vue with its own fictitious state and export lifecycle; parent retains open/busy interlock and passes only format, not journal or source data. Original settings retained across close/reopen; generated reports/images invalidated, no bookkeeping mutation. App source decreases from 261798 to 252375 bytes (9423 bytes); child 10673 bytes. Exact source inventory admits only the new component; 256 KiB per-file and 1 MiB aggregate limits unchanged. Require ACCOUNTING_PRACTICE_COMPONENT_PASS alongside existing PDF/PNG and unchanged-backup check. Add Linux Chromium process RSS diagnostic during six-page digital and three-page scanned upload, sampling the CDP-reported process set through /proc status every 250 ms, with first/last/max sampled aggregate RSS and skipped sample count. Shared pages may be counted more than once; not true peak, unique physical memory, leak proof or optimization claim. Unsupported measurement explicitly unavailable; no fake values. Preserve diagnostic in existing evidence packet. No dependency, paid service, CSP or publication change. Further decomposition should preserve source allowlist, UI, review gates and synthetic tests; improve degraded OCR through explicitly measured independent proposals. OpenCV #228 stays blocked. Physical owner acceptance remains pending.


### ACC-51 — Explicit bank OCR row-angle compensation (stacked candidate, 2026-12-17)
ACC-49 main verified at 28b71eef873addc23c8ddb669a8c51305615c271. ACC-50 PR #235 accounting candidate passed (job 154199075412), including component lifecycle and sampled Chromium aggregate RSS: six digital pages max sampled 960204800 bytes (5 samples), three scanned pages max sampled 1093701632 bytes (15 samples); shared RSS may be double-counted and true peak is unknown. Full Product workspace acceptance failed on critical Vite advisory GHSA-p4f5-76q4-ffq7 in historical IMGENGINE Free (issue #236); no bypass or merge. ACC-51 depends on the exact ACC-50 head a581d355d63643965e0359ba7833e2be47ecb355, not yet accepted main. Add opt-in bank OCR row tilt from -3 to +3 degrees in 0.1 degree steps; adjust only vertical grouping coordinate by the centered tangent slope. Source image, TSV words, bounds and column assignments unchanged; digital PDF path stays at zero. Reprojection replaces selected page fragments and revokes review; reset to zero restores original grouping (not manual edits). No automatic angle choice or digit repair. Core synthetic 2-degree slope test, column-crossing and bounds rejection, browser trial on independently known 1.2-degree fixture, baseline comparison and reversible zero control; require ACCOUNTING_BANK_ROW_TILT_PASS diagnostic, not a claim that tilted or low-contrast OCR is fixed. No new dependencies or services, CSP changes, publishing or owner acceptance. Low contrast and image-space deskew/contrast preprocessing remain independent evaluation work. Keep PR stacked until #235 security gate is resolved, then verify against current main.


### ACC-52 — Optional bank OCR contrast/noise preprocessing (stacked candidate, 2026-12-17)
ACC-51 PR #237 passed all six exact-head workflows (job 154214227975), including row grouping and reversible zero. Known 1.2-degree tilt still yielded 0/14 exact assembled fields, 0/6 numeric and FINACLE_DATE, not a successful recovery. Predecessor #235 remains blocked by the full workspace critical Vite gate; separate security proposal #238 addresses issue #236 without waiving the audit. ACC-52 adds optional source-preserving grayscale quantile contrast and five-sample cross median + contrast. Restrict width/height to 4096, pixels to 8M, encoded retry to 12 MiB; reject insufficient dynamic range. Source Blob/preview/digest and original TSV retained, same dimensions and original column boundaries; explicit retry re-recognizes using the existing English Tesseract worker, replaces only selected-page editable fragments on success and invalidates review; failure retains previous fragments. Restore original OCR words using current boundaries, not previous manual edits; header suggestions remain from original. No automatic selection or numeric repair. Compare both degraded variants against unchanged baseline and retain processed hashes, exact assembled field/numeric counts, errors, reconciliation and timings in packet. Require ACCOUNTING_BANK_PREPROCESS_PASS diagnostic (execution only, not an accuracy guarantee). Main Vue source 256940 bytes before subsequent changes, below unchanged 256 KiB bound. No new runtime dependency, paid service, native development, CSP relaxation or publication. Stacked on #237; no merge until #235 full gate and current-main combined verification. Physical acceptance and true peak memory unmeasured.
