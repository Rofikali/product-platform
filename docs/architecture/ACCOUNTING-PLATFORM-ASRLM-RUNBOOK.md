# ASRLM basic cash book — implementation and acceptance runbook

Scope: SHG/VO synthetic training preview only. Owner-supplied dummy receipts and payments dated 1–10 December 2026, not actual account records. No official format certification. Do not publish source images.

## Configuration and domain boundaries

- Canonical format: apps/accounting-platform/config/asrlm-basic.json, version 1; strict compiler in src/config.ts. Exact title, red warning, book title, side titles, seven logical and nine physical columns, configured summary labels, 19 rows. Geometry uses manually cropped body; rupee/paise interpretation supported by filled samples, pending independent confirmation. The two-digit year is explicitly 2000–2099. Do not silently change schema or date interpretation.
- Source extraction is separate from posted register projections and accounting core. Never treat opening or totals as transactions. Original particulars and blank cells are preserved in source copies; do not invent member/SHG IDs, ledger identities, grant/donation/fund policy, principal vs interest, transfer counterparts, or date scope. Existing journal only supports its documented kinds.
- Receipt source: আগৰ জমা, nine transaction rows, মুঠ জমা. Payment source: ten transaction rows, মুঠ খৰচ, হাতত থকা জমা, সৰ্বমুঠ. Cash/bank/total: receipts including opening 13050/32150/45200 INR; payments 7250/15100/22350; closing 5800/17050/22850. Source arithmetic alone does not authenticate records.
- Source copies: capture source and prepared-image SHA-256, full text grid, explicit review; in-memory one per side, distinct original hashes. Pair check uses actual date interval and all three totals. Clear retained pages on project mutation/reload. CSV is text transcription with nine physical columns, formula-neutralized by existing exporter; not a recoverable backup. Dedicated print uses exact source text, separate from posted reports.

## A-to-Z local acceptance

1. Use clean committed checkout in Docker Desktop Ubuntu, pinned Node/pnpm, no Windows host installations. Run existing frozen candidate harness; retain exact exported static bytes only at explicit new directory.
2. Use the verified loopback acceptance server, no public tunnel. Convert owner WEBP to PNG locally if needed; do not commit scans, upload to external OCR, or use actual financial records.
3. Select SHG or VO and a source image. Crop precisely to full 19-row body (excluding header), recognize locally and open ASRLM source review. Choose receipt/payment explicitly. If geometry fails, use blank source draft to transcribe while comparing the image. Review every cell, including blank monetary pairs, folio, dates, reference, particulars and totals.
4. Check source totals, explicitly verify every cell and retain the reviewed page. Select the second image, repeat. An existing retained page must be removed before replacement. Both pages must use distinct original source digests.
5. Require paired arithmetic match: 19 transaction rows, 1–10 December 2026, closing INR 22850. Compare CSV and A4 print/PDF to original samples. Physical printer and independent PDF reader required; record page count, legibility and limitations.
6. Journal posting is a separate workflow: establish period brought-forward facts and actual party IDs/loan balances, review accounting policies for unsupported kinds, preserve original particulars through a versioned backup/journal contract, then stage supported transactions and atomically post only after review. No direct source-pair posting yet.
7. Engineering acceptance: actual browser OCR on both supplied local images, record field-level exact values and omissions, no claims of handwriting accuracy; measure numeric/date/reference exactness separately from text. Reject mismatches and retain original text; no silent normalization. Local native diagnostic is evidence of error risk only, not shipped-engine proof.
8. Release: complete rights review, local language/accounting review, physical desktop/mobile and print acceptance, canonical admission, exact main CI and artifact verification, provider Free plan/security/billing, explicit scoped release decision and withdrawal/rollback. No production deployment or paid service in this work.

## Further engineering sequence

A. Current PR: config + source copies, pair reconciliation, source print/CSV and tests. B. Improve actual image line/geometry detection with explicit crop confirmation, source side detection with uncertainty, per-cell retry; benchmark against original local scans. C. Add typed source-to-journal classification suggestions, explicit required party IDs, original particulars and provenance via reviewed versioned schema, no inferred new account policies. D. Dedicated posted-register print and XLSX fidelity, actual device acceptance. E. Complete independent release gates. Preserve generic source OCR and existing accounting/other products; never bypass CI.

## Observed diagnostic

Native Tesseract 5.5.0, asm+eng, sparse text PSM 11, manually cropped original WEBP converted locally to PNG: 78 receipt and 101 payment recognized words. Opening fields were missed; date, reference, Assamese words and grid artifacts were observed. No field-level accuracy rate calculated. Browser Tesseract.js 7/WASM exact assets not exercised against these images here. Keep original images private; record only dummy facts and observations in Git.


### Accounting private Codespaces preview — 2026-12-15
2026-12-15 Codespaces recovery: owner console reported untracked apps/accounting-platform/pnpm-lock.yaml, Node 24.22.2 instead of 24.23.0, pnpm already correct 12.26.0, then missing dist/unified-products after failed build. Preserve nested lock outside checkout, use exact pins and stop on failure; do not relax source/lock guards. #171 merged 497aa6214480c917ae4a182f0d2006b58eacb321 with all six exact-head and main checks passed. Add Accounting-only private Codespaces launcher and opt-in exact derived app.github.dev Host while binding loopback; default policy unchanged, no trust of proxy-supplied host headers. GitHub Ports visibility must be manually checked Private; only synthetic data, no public port or provider publication. Fresh local export and independent evidence; simulate host/method/path checks in existing test. Actual Codespaces proxy and physical user acceptance not exercised here. Full unified export still excludes Accounting; no dependency or lock changes.
See docs/architecture/ACCOUNTING-PLATFORM-CODESPACES.md.
