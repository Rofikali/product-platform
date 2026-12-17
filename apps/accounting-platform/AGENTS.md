# Accounting candidate instructions

### Accounting language and export UX — 2026-12-15

Use presentation-only labels for source UI; never translate the raw source cells, inferred facts, dates or amounts. Existing capture/reconciliation/export methods remain mandatory. New save-and-download actions must retain reviewed pages through the same path and never auto-post. External AI remains manual synthetic-only research.
Follow root AGENTS.md and ACC roadmap. Training scope: local manual bookkeeping, bounded OCR, reviewed posting, derived reports, explicit backup and admitted optional one-slot device storage. Pure TypeScript accounting core, integer paise, no inferred data or real financial data in Git. Storage only through shared accounting namespace with explicit review, no autosave or auto-restore. No backend, native code, remote OCR, paid services or release exposure. Use Ubuntu and isolated frozen candidate harness; preserve historical lock evidence. New paths and config changes require reviewed allowlists and validation/versioning. No offline guarantee until tested.


### ASRLM reviewed source pair and acceptance — 2026-12-15
2026-12-15 ASRLM A-to-Z handoff: #170 six exact-head checks passed and merged 9681029bfb437237d281bc406d68a1267e689d06. Source review now supports OCR draft or explicit blank manual fallback from selected image, arithmetic plus cell-by-cell review, immutable one-page-per-side source copies, separate SHA-256 identity, date order and cross-page reconciliation, 9-column original text CSV, dedicated A4 portrait print for one or both reconciled source pages. Source copies are memory-only, no auto journal posting, clear on project changes, explicit removal before replacement. Sample diagnostic: local native Tesseract 5.5.0 with asm+eng PSM 11 on manually cropped uploaded WEBP converted to PNG returned 78 receipt and 101 payment words, missed/misread opening fields, references (R01 as RO1), dates, Assamese loan labels and grid artifacts. This is an independent diagnostic, not the shipped Tesseract.js 7 browser/WASM engine or accuracy score. Actual browser scan acceptance is still needed; no raw images in Git. Current app accepts PNG/JPEG, so convert WEBP locally before testing. Preserve headings, 19 slots, source text, blanks, rupee/paise columns (inferred from filled samples), brought-forward date and distinct summary roles; no inference of party ID, grant/donation/other/bank-interest ledger policy, opening balance scope, automatic posting, official approval or paid/provider changes. Source arithmetic matched in transcribed fixture (9+10 transaction rows, 45200 overall, 22350 payments, 22850 closing). New CI and physical print checks pending.


### Direct ASRLM upload and field extraction — 2026-12-15
2026-12-15 owner verified image preparation on port 4173 at 1443×2048, but upload did not start OCR: existing generic input only called prepareImage, ASRLM flow required manual crop, recognition and extraction. Add prominent dedicated ASRLM upload with explicit side, sample-derived normalized body crop in config, sparse-text OCR and automatic editable 19×9 field draft; existing full-page preview can invoke same action, manually cropped body has one-action OCR/extraction. Boundary-crossing valid OCR words are explicitly unplaced and displayed rather than aborting entire draft or guessing placement. Strict extraction without callback remains unchanged. Crop is a preset for upright matching scans, not automatic line detection; check crop and every cell. No automatic posting or inferred party/classification, no external OCR, no new deps. Browser synthetic full-page test exercises direct upload and actual OCR fields; actual owner scan acceptance pending. #173 merged 2b3d27e8ac9798ee1d2345fcc45129cc203c2d41 after six head checks; main checks separately required. New PR CI pending.


### Simple ASRLM workspace — 2026-12-15
2026-12-15 owner screenshots verify actual OCR grid populated but duplicate image pickers, technical controls and zero posted-register balances cause confusion. #174 merged after six checks. Default UI now a focused three-step ASRLM source workspace: select side and upload once, review editable nine-column grid, retain/view/print/download source pages. One physical image picker in both modes. Advanced tools explicit opt-in switches that same picker to manual preparation, reveals existing OCR/financial controls without deleting them. Source review status remains separate from posted balances. Wider grid and exact configured document titles; no inference of OCR errors or automatic financial posting. Changing side clears unretained draft to prevent relabeling. Existing CI exercises advanced mode after reloads and default actual synthetic full-page OCR with one picker. Owner images showed OCR amount error at row 12 and unplaced grid marks; accuracy work remains separate. No dependencies, paid services or deployment.


### One-selection ASRLM paired upload — 2026-12-15
2026-12-15 owner asks one upload for both pages, no pre-upload side selector, exports directly below extracted data. Default picker now accepts one or two PNG/JPEG pages, processes sequentially with existing local worker and OCR, recognizes exact configured Assamese/English page title in sample-derived title band, keeps independent editable source drafts and preview digests, offers manual side only when uncertain; no file-order guesses. Reuses existing source review, retention, CSV, print/PDF and existing XLSX writer (source nine physical columns as text). Export controls below retained pages; no journal posting or new dependencies. #175 merged 81cf255d5231560ddc08019ed6f68e54b87a48a0 with six premerge workflows. New test uses actual OCR of synthetic title/body pairs in reverse order, existing advanced and source print tests retained, new actual source XLSX check. Real Assamese heading accuracy remains unverified; actual owner scans may require manual confirmation. One or two separate image files only; a combined image containing two pages not supported. No deployment.


### Unified single-pass ASRLM OCR — 2026-12-15
Owner approved one upload and no repeated recognition. Candidate uses one full-page local sparse-text OCR per upright page; project title and body from the same bounded TSV. Cache unresolved recognition in memory so manual side confirmation does not rerun OCR. Preserve source review, cash/bank reconciliation, distinct source hashes and existing PDF/CSV/XLSX; no posting, dependencies, storage or release changes. See docs/architecture/ACCOUNTING-PLATFORM-ASRLM-RUNBOOK.md for HLD/LLD, acceptance and risks. Exact-head CI and real scan acceptance pending; do not merge or claim accuracy before evidence.


### Codespaces Chromium dependency recovery — 2026-12-15
Owner terminal evidence: 59/59 tests, frozen install/audit, Nuxt typecheck and static generation passed on the then-current checkout. Chromium was downloaded but failed to start with missing libatk-1.0.so.0 (exit 127), so the verified export/port 4173 launcher did not reach serve. PR #178 has since merged with six exact-head workflows passed. New launcher candidate supports explicit --install-browser-deps (catalog-pinned Playwright install-deps chromium) and a targeted early ATK runtime diagnostic; no automatic privilege escalation, no CI bypass, no dependency-pin or lock changes. Run the current-main recovery command documented in ACCOUNTING-PLATFORM-CODESPACES.md; after the launcher fix merges, the optional flag combines setup and verified preview. Actual Codespace installation and browser acceptance remain owner-side and unverified; full CI applies to launcher changes under existing scope policy. No release or deployment.


### Manual AI transcription exchange — 2026-12-15

The optional AI paste imports only into an eligible prepared source draft in memory. Same image and side must be confirmed; duplicate source/side and invalid payload rejected. Import resets review, keeps OCR invocation count and source digests, never posts. External chat use is manual and synthetic only. Do not claim provenance from an echoed digest or provide API integration.


### Actionable OCR review — 2026-12-15

Advisory review diagnostics never mutate rows; source-confirmed separator candidates preserve digits. Summary label selection is explicit. Do not infer voucher numbers or missing money. Source capture validates date order and digests before enabling exports.


### Local extraction recovery — 2026-12-15

Keep page-specific recovery state in memory. Do not rerun OCR when confirming a cached heading. Explicit retry may reprepare the same file; manual fallback requires valid source digests and rejects duplicate side/source. Clear review before retention. Do not hide unresolved failures.


### Summary-order recovery — 2026-12-15

Summary progress is advisory and derives from the exact configured source label recognition. Missing earlier labels can cause later recognized rows to fail; never automatically replace or relocate a correct row. Direct row focus and review hints do not authorize posting or export.


### Automatic grid preprocessing — 2026-12-15

Grid suppression is experimental OCR-only processing. Never mutate original source or relabel text/amounts. Bound pixel arrays and output bytes; require thin long runs on both axes near existing calibrated geometry; preserve nearby off-grid ink. No claim that all touching strokes survive; compare against original. Existing source retention and review remain authoritative.


### Targeted numeric OCR — 2026-12-15

Reuse the same local worker and 60-second deadline for bounded numeric/date cell rereads when the page side is automatically recognized. Never mutate the original OCR grid automatically, infer absent values or score a candidate by balanced totals. Alternative confirmation resets review; hide stale alternatives when the cell changes.


### Targeted Assamese-aware particulars — 2026-12-15

Keep text rereads advisory, reuse existing worker and deadline, target only nonblank suspicious particulars. Summary-like geometry is a hint, not a role assignment. No automatic replacements or translation; candidate confirmation invalidates source review.


### OCR accuracy comparison — 2026-12-15

Keep first-pass OCR snapshot in memory and separate from editable rows. Show comparison only after existing checked/reviewed gates; aggregate download excludes source content and identifiers. Do not invent baseline for manual-only drafts. AI-assisted review is flagged; no automatic posting or provider calls.


### Combined image admission — 2026-12-15

For composite images, midpoint split is a bounded layout hypothesis, not free-form page detection. Preserve whole normalized composite preview while reviewing each crop and retain parent hash, layout, dimensions and region index; independently hash generated crop files. Reject duplicates and incompatible geometry. Do not infer roles from region order.


### OCR performance and release evidence — 2026-12-15

Maintain aggregate-only stage timings with shared layout inspection separate from per-page active work; include retries but exclude idle time between actions. Do not double-count composite layout. Reuse projected geometry for targeted passes. Printed fixtures are synthetic, not independent handwriting evidence. Keep existing isolated lock and review guards.


### OCR upstream provenance — 2026-12-15

OCR source notice links refer only to staged same-origin immutable build assets. Preserve exact upstream license bytes and source model identities; release notice evidence remains review-only. No external OCR calls, new runtime model, dependency or production authorization.


### Accounting release evidence packet — 2026-12-15

Use the root Accounting candidate harness for exact artifact-bound technical evidence. Generated packet records aggregate synthetic metrics only and does not certify actual user records or approval. No change to source review, journal posting, dependency lock or deployment.


### Bank statement source workflow — 2026-12-16

Do not reuse ASRLM captured-source schema or fabricate a second image digest to present a derived bank statement register as an original handwritten page. Bank-source drafts preserve unknown cash, folio, voucher and classification, and cannot directly post. Use separate source review and evidence model; no real records in fixtures.


### Finacle image extraction — 2026-12-16

Bank source mode is image-only in this candidate; do not imply PDF import or complete cash-book generation. Keep original ordered page hashes and normalized preview/TSV memory-only; initial layout estimates can fail skewed scans. Explicit corrections and printed balance confirmation are mandatory; no journal posting or invented cash/vouchers.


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


### ACC-20/21/22 — Demand-loading and optional offline evidence (2026-12-16)

PR #204 merged `e0fb3bf499ce3ddb0534e16b83bb3ccee0fe9dee` after 3/3 workflows; preceding main #203 push 6/6 successful. Existing app already dynamically imports OCR and PDF and installs the complete offline cache only with explicit consent. Do not rewrite working loading architecture or drop fallback binaries without measured evidence. This successor adds local server response-body byte counts and elapsed times for clean startup, first synthetic OCR, repeat OCR with a new worker, and explicit offline preparation. Startup must make zero OCR/PDF asset requests; ordinary OCR must not load PDF assets. Browser routing disables HTTP cache, so repeat is not a real warm-cache benchmark; body bytes are not compressed wire bytes. Verify actual cached body sizes and show MiB in the offline status, not storage quota or financial data size. Retain the demand-loading marker and aggregate phase data in the exact static evidence packet. No new dependencies, cache policy or financial logic changes, no private scans or external network. Fresh CI required; actual mobile CPU/RAM and network testing remain separate. No deployment.


### ACC-24A — Advisory ruled-document deskew (2026-12-16)

#205 merged `0922e93c1876681feb0bcd52caab787fcbfa993f` after six successful workflows; job 153179344583 measured 401,087 startup body bytes/620 ms, zero OCR/PDF requests, first OCR 8,457,145 bytes/840 ms, repeat 8,448,911 bytes/849 ms, offline cache 28,524,090 bytes/35 files. #206 merged `3ccfd83fbbec27b051eccb06eb1967ad0139ddf6` after four successful workflows; job 153179834802 emitted actual offline bank PNG/JPEG and review-revocation marker. Loopback routing disables HTTP cache; no real mobile or print evidence. New successor adds an advisory signed half-degree ruling-angle estimator on bounded normalized source pixels: 31 sampled columns, at least four separated thin groups, ambiguity/edge rejection. Only advanced full unrotated source; suggestion updates manual angle but never transforms image or changes source/preview digest until explicit Apply. Weak/ambiguous evidence leaves angle unchanged. Unit tests cover signed tilt, upright, blank, sparse/thick/out-of-range rulings and immutability; actual synthetic browser acceptance required. No perspective detection, automatic table geometry, handwriting accuracy claim, new dependency, native build, or deployment. Preserve manual fallback and financial review.


### ACC-23B — Independent dummy-page reference benchmark (2026-12-16)

#207 merged `4fa6deaf11a59fadcccc9af34dae63b58a759d7f` after six successful workflows; candidate job 153181832335 emitted signed deskew domain and actual browser acceptance. This successor adds a local, source-bound independent reference JSON envelope (`asrlm-reference-v1`, side, original SHA-256, 19 × 9 physical cells), explicit same-source attestation, strict shape/size and unresolved-value rejection, and aggregate comparison against immutable first projected OCR. Reference text clears after successful measurement; aggregate remains transient and can be cleared. No source or editable cell mutation, review authorization, export or external network. Independence is user-attested, not certified. Browser test uses a synthetic printed fixture, checks mismatch rejection, actual metric equality, text clearing and unchanged review controls. No real financial data, representative handwriting claim, dependency change or publication. Stacked on #208; verify predecessor, retarget, and require exact-head CI before merge.


### ACC-29 — High-resolution scanned PDF recovery (2026-12-16)

Owner screenshot shows nearly blank bank PDF previews despite extraction complete. Private local PDF inspection established scanned JPEG images exceed 8M normalized output limit; no actual document, identifier, amounts or digest retained in public Git. Separate embedded image cap 16M pixels (~64 MB RGBA per image) from unchanged 8M output/4096-side/12 MiB limits and 30-second PDF deadline. Reject sparse output before OCR (at least two horizontal ink bands excluding bottom scanner footer); not proof of every object rendered. Actual synthetic portrait/landscape raster-only regression uses 12.6M/9.92M embedded JPEGs, verifies visible ink and bounded output and rejects footer-only page. No external OCR, dependency, lock, provider or financial policy change. #211 and #212 are merged in main, both six exact-head workflows successful; actual owner scan acceptance remains pending. Next: better table boundary calibration, visible bank-only ASRLM format, no fabricated cash/party classification. No publication.


### ACC-31 — Bank transaction source-line review (2026-12-16)

#213 and #214 verified merged into main; each six successful workflows. Latest browser job 153201294973 emitted ACCOUNTING_HIGH_RES_SCAN_PASS and ACCOUNTING_BANK_PHYSICAL_REGISTER_PASS. New successor preserves exact editable source-line ranges for assembled transactions (including cross-page date fragments), permits explicit insertion before a missing line in the original page order, and links assembly/running-balance failures to the relevant source line. Accept explicit separated ledger day/month/year fragments without borrowing a date or amount from another row; reject unresolved or conflicting values. Source line metadata is transient, no change to financial posting, review or export rules. Synthetic domain/browser regression required. No actual owner records, dependencies, paid services or deployment.


### ACC-40 annual bank-derived draft — 2026-12-17
Use finacleAnnualDraft/finacleAnnualPages after existing reviewed source and explicit source coverage confirmation; do not infer coverage from row dates. Preserve 12 months, unknown/partial/covered distinction, 19 logical writing rows and exact transaction amounts/source index, no journal posting. Date grouping is not meeting evidence. Direct PDF uses bounded existing local JPEG canvas rendering, A4 media box and validated byte offsets, non-searchable; verify actual parser and page count in CI. No new dependency or unreviewed actual data. Future supplemental verified cash/contra and practice mode require independent contracts and review. See ACC-40 roadmap and handoff; do not claim CI or physical acceptance until observed.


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


### ACC-49 — Independent synthetic bank OCR degradation benchmark (candidate, 2026-12-17)
Baseline ACC-47 merge 0611c7d76ea23f7cc24124f52b380e546ca86d1f, six exact-main workflows passed (run 50011489107, job 154161968100). Independent of ACC-48 and blocked OpenCV admission. Exercise the actual existing browser bank upload/OCR on one independently rendered synthetic two-transaction bank table, original PNG and deterministic low-contrast JPEG / tilted noisy JPEG. Measure uncorrected fragment assembly, seven exact fields per expected/extra row, three exact numeric fields, complete exact rows, whether the assembled draft reconciles against independently known printed reference balances, elapsed time and source/reference hashes. No fuzzy matching, no silent correction, no review or posting, no minimum accuracy claim; failure to assemble counts as no exact fields and a reported assembly error. Preserve the diagnostic in the technical evidence packet (ACCOUNTING_BANK_OCR_BENCHMARK_PASS means measurement executed, not that all variants reconciled). No private statements, runtime code/dependencies, CSP changes, paid services or deployment. This small printed fixture does not establish representative bank accuracy, handwriting, Assamese-language bank OCR, peak process memory or owner physical acceptance. Expand independent synthetic corpus and memory measurements separately. ACC-48 participant exports remain independently gated.
