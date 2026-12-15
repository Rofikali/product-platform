---
name: accounting-platform
description: Implement and review the browser-local SHG and VO accounting product, configuration, financial integrity, OCR and reporting within Product Platform.
---

# Accounting Platform skill

Read root AGENTS.md, skills.md, next.md, relevant nested instructions and docs/architecture/ACCOUNTING-PLATFORM.md, ACCOUNTING-PLATFORM-DOMAIN.md, ACCOUNTING-PLATFORM-ASSURANCE.md plus docs/engineering/ACCOUNTING-PLATFORM-ROADMAP.md.

1. Inspect exact main, PRs, current workspace policies, affected packages and required checks. Select eligible ACC milestone; don't expand release registry.
2. Identify domain rule, organisation type, official evidence versus provisional assumptions, acceptance criteria and configuration version.
3. Reuse shared packages after API/rights/parity checks. Add minimal modules only when needed; preserve pure accounting domain and static-only runtime.
4. Validate untrusted files, schema and bounded worker inputs. OCR remains draft; require human verification. Never invent missing amounts or silently alter posted journal. Check debit/credit, cash/bank, member/SHG ledgers and historical carry-forward.
5. Update tests including synthetic golden year, rejected input, config migration, privacy/no-upload and browser acceptance as applicable. Use Ubuntu container and frozen reviewed dependencies; no Windows host installations or native toolchain.
6. Review exact diffs and security/rights, document actual execution and known limitations, update root records and new handoff JSON. PR, required exact-head CI and authorized merge; no deployment or paid service. Continue multiple eligible milestones if authorized, stop at genuine blockers.


### ASRLM reviewed source pair and acceptance — 2026-12-15
2026-12-15 ASRLM A-to-Z handoff: #170 six exact-head checks passed and merged 9681029bfb437237d281bc406d68a1267e689d06. Source review now supports OCR draft or explicit blank manual fallback from selected image, arithmetic plus cell-by-cell review, immutable one-page-per-side source copies, separate SHA-256 identity, date order and cross-page reconciliation, 9-column original text CSV, dedicated A4 portrait print for one or both reconciled source pages. Source copies are memory-only, no auto journal posting, clear on project changes, explicit removal before replacement. Sample diagnostic: local native Tesseract 5.5.0 with asm+eng PSM 11 on manually cropped uploaded WEBP converted to PNG returned 78 receipt and 101 payment words, missed/misread opening fields, references (R01 as RO1), dates, Assamese loan labels and grid artifacts. This is an independent diagnostic, not the shipped Tesseract.js 7 browser/WASM engine or accuracy score. Actual browser scan acceptance is still needed; no raw images in Git. Current app accepts PNG/JPEG, so convert WEBP locally before testing. Preserve headings, 19 slots, source text, blanks, rupee/paise columns (inferred from filled samples), brought-forward date and distinct summary roles; no inference of party ID, grant/donation/other/bank-interest ledger policy, opening balance scope, automatic posting, official approval or paid/provider changes. Source arithmetic matched in transcribed fixture (9+10 transaction rows, 45200 overall, 22350 payments, 22850 closing). New CI and physical print checks pending.


### Direct ASRLM upload and field extraction — 2026-12-15
2026-12-15 owner verified image preparation on port 4173 at 1443×2048, but upload did not start OCR: existing generic input only called prepareImage, ASRLM flow required manual crop, recognition and extraction. Add prominent dedicated ASRLM upload with explicit side, sample-derived normalized body crop in config, sparse-text OCR and automatic editable 19×9 field draft; existing full-page preview can invoke same action, manually cropped body has one-action OCR/extraction. Boundary-crossing valid OCR words are explicitly unplaced and displayed rather than aborting entire draft or guessing placement. Strict extraction without callback remains unchanged. Crop is a preset for upright matching scans, not automatic line detection; check crop and every cell. No automatic posting or inferred party/classification, no external OCR, no new deps. Browser synthetic full-page test exercises direct upload and actual OCR fields; actual owner scan acceptance pending. #173 merged 2b3d27e8ac9798ee1d2345fcc45129cc203c2d41 after six head checks; main checks separately required. New PR CI pending.
