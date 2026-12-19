# Accounting Platform | From one bank statement to a reviewed cash book

Engineering decision and operator guide · 19 December 2026 · SHG and VO · ACC-79–83

**Keep Vue, Nuxt and TypeScript. Read supported PDF text first. Use local OCR for scans and let the reviewer choose any image correction.** The bank workflow produces a draft. A matching balance does not establish the completeness of a statement or the existence of cash transactions.

## Progress and evidence

| State | Work | Evidence or next check |
| --- | --- | --- |
| 🟢 Implemented | Single selection, text-first Finacle import, local OCR, page progress and cancellation | [ACC-74 to ACC-78](https://github.com/Rofikali/product-platform/pull/274) |
| 🟢 Implemented | Source comparison, date and amount review, duplicate checks, opening and closing balance, weekly carry and month totals | [Accounting CI](https://github.com/Rofikali/product-platform/actions/runs/50346274714) passed 134 tests on the ACC-78 candidate. |
| 🟢 Synthetic year verified | One digital PDF, 24 movements, April through March, both sides in Assamese, 24 A4 pages reopened | A long month can require continuation pages. Actual printed alignment still needs review. |
| 🟢 Synthetic shadow test passed | Local correction, source comparison and undo | [ACC-80 CI](https://github.com/Rofikali/product-platform/actions/runs/50417829899) passed 136 domain tests. See the paired observation below. |
| 🟢 Edit review verified | Count and locate edits on any page | [ACC-81 CI](https://github.com/Rofikali/product-platform/actions/runs/50418517063) checked 8,000 lines and a browser jump to a changed amount on line 52. |
| 🟢 Annual sample generated | A synthetic statement and the actual Assamese PDF download | [ACC-82 CI](https://github.com/Rofikali/product-platform/actions/runs/50419075122) verified both file hashes. Earlier PDFs repeated the footer on each sheet. Use the ACC-83 checks below to identify corrected builds. |
| 🔵 ACC-83 print check | Follow printed page numbers across an entire PDF | Require ACCOUNTING_PDF_NUMBERING_PASS on the exact build. Confirm the physical order on paper. |
| 🟠 Owner and bookkeeper checks | Representative scans, Assamese forms, real Windows Chrome and Android, offline and paper output | Follow the private acceptance procedure below. Check SHG and VO independently. |
| 🔴 Blocked | The OpenCV.js build in [#228](https://github.com/Rofikali/product-platform/pull/228) requested dynamic JavaScript execution | [Job 154144687692](https://github.com/Rofikali/product-platform/actions/runs/50006346301/job/154144687692) stopped before OCR comparisons. Preserve the security policy. |
| ⚪ Separate decisions | Release, public hosting, rights and operator acceptance | [Integration review](https://github.com/Rofikali/product-platform/pull/275), [#236](https://github.com/Rofikali/product-platform/issues/236) and [#88](https://github.com/Rofikali/product-platform/issues/88) record different decisions. A merge does not authorize publication. |

The colors describe the evidence for each task. There is no reliable percentage for handwriting accuracy or project completion.

## Operator workflow

1. Start with the [verified main Docker preview](ACCOUNTING-PLATFORM-DOCKER-PREVIEW.md). Use the Ubuntu terminal with Docker Desktop integration. Open http://127.0.0.1:4173/ in Windows Chrome. Keep the port private. Use the exact successful main-push artifact and packet digest in the runbook.
2. Select the organisation, language and bank-statement route. Select one PDF or one or two JPEG/PNG pages in statement order. One supported bank PDF can contain up to eight pages within 12 MiB and the existing rendering budgets. An image of a handwritten register belongs in the separate cash-book route.
3. Inspect extraction and the original page together. For an angled page, estimate tilt and check its direction. For an unevenly lit page, try **Retry OCR with shadow correction**. For faint uniform print, use contrast. For scattered speckles, try noise and contrast. Each retry starts from the original prepared page. A successful retry replaces the editable fragments for that page. Check the comparison. Use **Undo OCR retry** before the next edit, retry or reconciliation to restore previous edits.
4. Verify both dates, instrument, description, withdrawals, deposits and balances. Check any unplaced words and count transactions against the statement. Reconcile in ledger order. Check every printed total and repeated entry. If the statement is incomplete, stop and obtain the missing entries. Never use an invented balancing line.
5. Confirm the coverage dates and January or April year start independently. Compare opening, movement and closing values week by week and month by month. The weekly display groups days 1–7, 8–14, 15–21, 22–28 and any remaining dates. Record actual meetings separately.
6. Include cash only with independently reviewed records, evidence and dates. Check linked bank and cash transfers once in the combined totals. Bank activity alone cannot establish cash on hand, attendance or a member's loan allocation.
7. Select both sides, Assamese labels and the required numerals. Open the downloaded draft in an independent reader. Check জমা (receipts), খৰচ (payments), headers, weekly rows, carry-forward and month totals. Compare with the original printed register, including continuation pages. Preserve corrections in the source review workflow.

## Try the annual example

Open a successful Accounting candidate CI run, download the short-lived `accounting-preview` archive and extract it into a clean folder. Use only a verified main push for the Docker workflow. The `evidence` folder contains a matched pair from the automated exercise. These training documents do not contain customer records.

1. Upload `Training-bank-statement.pdf` once on the bank route. Expect 24 movements in chronological order. The opening balance is ₹100 and the closing balance is ₹172.
2. Check the printed controls and accept deposits of ₹120, withdrawals of ₹48 and a transaction count of 24. Compare all 24 entries before confirming review. Each month has a ₹10 receipt on the 2nd and a ₹4 payment on the 16th.
3. Apply the printed period and verify the start month is April 2024. Confirm the complete period separately. Expect 12 full months ending in March 2025. Leave the optional cash supplement off for this bank-only exercise.
4. Choose both sides, Assamese field language and Assamese numerals. Download the annual draft. Compare with `Training-Assamese-cash-book.pdf` in a second viewer. Pages 1–2 should cover April. Pages 23–24 should cover March. A new PDF may have different bytes. Check the entries and the totals visually.

| Month | Sheets | Opens | After receipt | Closes after payment |
| --- | ---: | ---: | ---: | ---: |
| Apr 2024 | 1–2 | ₹100 | ₹110 | ₹106 |
| May | 3–4 | ₹106 | ₹116 | ₹112 |
| Jun | 5–6 | ₹112 | ₹122 | ₹118 |
| Jul | 7–8 | ₹118 | ₹128 | ₹124 |
| Aug | 9–10 | ₹124 | ₹134 | ₹130 |
| Sep | 11–12 | ₹130 | ₹140 | ₹136 |
| Oct | 13–14 | ₹136 | ₹146 | ₹142 |
| Nov | 15–16 | ₹142 | ₹152 | ₹148 |
| Dec | 17–18 | ₹148 | ₹158 | ₹154 |
| Jan 2025 | 19–20 | ₹154 | ₹164 | ₹160 |
| Feb | 21–22 | ₹160 | ₹170 | ₹166 |
| Mar | 23–24 | ₹166 | ₹176 | ₹172 |

### Check the order of printed pages

In the full example, the first receipt footer should read **Page 1**, the first payment **Page 2**, the last receipt **Page 23** and the last payment **Page 24**. Every new file starts at 1. A selected month or a single side therefore has its own sequence.

The source PDF page in the upper notes identifies the uploaded evidence. A single input page can be cited on all 24 output pages. The part number identifies a logical register section. A long section can wrap onto several physical pages. Count each printed footer once, including continuations, and compare it with the PDF viewer position. Recreate older drafts if their footers restart on each sheet.

For engineering verification, compare each file's SHA-256 with both the successful job's `ACCOUNTING_SYNTHETIC_PAIR_PASS` and the `evidenceSha256` section of `accounting-release-evidence.json`. The browser test uses a fixed generated input and its inspected download. The build copies these two bounded files by exact name from the disposable archive. They stay outside the static inventory and the offline cache. Never collect customer documents, screenshot directories or arbitrary downloads.

## Where each technology belongs

| Technology | Decision | Revisit when |
| --- | --- | --- |
| Vue / Nuxt | Keep the bilingual review and export interface. | Profile slow interactions before redesigning the UI. |
| TypeScript | Keep validated configuration, ledger-order checks, safe integer paise and deterministic reports. | Preserve all invariants and exact output if a routine ever moves. |
| PDF.js | Use supported positioned text and keep the rendered page available for comparison. Fall back to OCR when the text layer is uncertain. | Measure rejected or misplaced rows by layout. |
| Tesseract.js and existing WASM | Keep recognition local and preserve the original observation. | Compare exact fields, corrections, time and memory on the same pages. |
| C++ OpenCV via OpenCV.js | Research only. The tested wrapper was 13,298,869 bytes and the browser rejected its JavaScript invoker. This is a build-specific failure. | A separately reviewed, CSP-compatible prebuilt artifact could be compared for perspective correction or adaptive thresholding. |
| C FFmpeg | Defer. The current bank workflow takes still images and PDFs. | Consider frame extraction only for a future video input requirement. |
| Rust / WASM | Defer until profiling identifies a costly operation. A future separately admitted browser module could expose a small bounded pixel function. | Require measured benefit including memory copies, startup and cancellation. The current web workspace excludes native build jobs. |
| Rust frontend | Keep the existing Vue UI and its browser coverage. | Revisit only if a concrete UI requirement justifies a migration. Changing the view language alone cannot repair a misread decimal. |

No new model, remote OCR endpoint, paid service, native toolchain or external upload is part of this decision. Keep prebuilt browser WASM distinct from native libraries. The web product cannot import a machine-specific system library directly.

## ACC-80 implementation

The UI emits the existing retry event with mode `shadow`. The parent decodes the same normalized source, verifies dimensions, captures a bounded pixel copy and uses the existing local English bank worker. The source preview and digest remain unchanged. The original OCR words remain available. Review and export eligibility must be rebuilt. Transformed words do not inherit source rectangles.

The optional filter composites alpha on white, uses the existing grayscale and low-range checks, then follows gradual changes in paper brightness with a sliding square window. Its radius is one thirty-sixth of the short side rounded down, clamped to 12–48 pixels. Windows clip at page edges. A six-level noise allowance reduces paper texture. The gain is bounded in deep shadows. Pages with no sufficiently dark corrected pixel are rejected. These are image heuristics, independent of the ledger and expected balances.

Time is linear in the pixel count. Extra window storage is one unsigned 32-bit column sum per pixel of width, at most 16 KiB at 4,096 pixels. That figure excludes grayscale, source and output buffers, decoded canvas and the OCR worker. The pixel loop runs synchronously. The existing cancel action cannot interrupt that loop mid-iteration. Test responsiveness on real devices. No browser peak-memory guarantee is implied.

| Code | Responsibility |
| --- | --- |
| [config.ts](../../apps/accounting-platform/src/config.ts) | Pure preprocessing, geometry validation and statement checks |
| [BankReviewPanel.vue](../../apps/accounting-platform/app/BankReviewPanel.vue) | Optional retry action and comparison prompts |
| [app.vue](../../apps/accounting-platform/app/app.vue) | Source lifecycle, worker, draft invalidation and undo |
| [Core tests](../../apps/accounting-platform/tests/core.test.ts) | Independent neighborhood sums, clipping, alpha, dark dots, gradients and invalid inputs |
| [Browser checks](../../scripts/accounting-candidate-browser.mjs) | Paired synthetic JPEG, unchanged preview, exact dates and amounts, rollback and review gate |
| [Evidence checks](../../scripts/accounting-candidate-build.sh) | Link baseline and retry by original digest, then verify counts, processed digest and timing |

### Reproduce and interpret the measurements

Run automated checks in GitHub Actions. For an accounting-only change inspect **Accounting candidate CI** for the final revision. For a shared change retain the complete workflow set and all affected product checks. After merge check the main push independently.

- Find `ACCOUNTING_BANK_OCR_BENCHMARK_PASS` and `ACCOUNTING_BANK_SHADOW_PASS`. Compare the same source digest. The known rows have two ledger dates, two value dates and six money cells including zero sides. Mismatched row counts must stay visible. Missing or extra rows cannot improve the score.
- The fixture is a synthetic printed JPEG with a smooth brightness gradient. The test requires both rows, all four dates, all six money values, reconciliation to the independent opening and closing balances and no approval. It also checks undo against the first-pass editable cells. Record the full field count separately. A tie offers no evidence of improved accuracy.
- Require `ACCOUNTING_PDF_NUMBERING_PASS` on the same revision. The browser reopens the downloaded bytes, renders the footer area and compares its digit pixels with numbers drawn using the same local font. This checks the synthetic exports in Chromium. It cannot verify printer margins.
- Compare the signed tilt, deskew, annual PDF, offline, source-scan and Docker checks as well. A failed step stays failed until corrected on the current revision. A PR preview never substitutes for an exact-main artifact.

### Recorded synthetic comparison

[Job 155560313356](https://github.com/Rofikali/product-platform/actions/runs/50417829899/job/155560313356) tested revision `68ef8d8` with the same two-row printed bank JPEG on both passes.

| Observation | Original JPEG | Shadow retry |
| --- | --- | --- |
| Row reconstruction | First line could not be attached to a transaction | 2 rows assembled |
| Comparable fields | No complete rows to compare | 14 of 14 exact, including four dates and six money cells |
| Independent opening and closing balances | Could not reconcile | Matched |
| Observed wall time | 1,315 ms for upload and first pass | 1,440 ms additional for the retry |
| Review granted | No | No |

The baseline scorer assigns zero matches when assembly fails. That does not mean every printed character was misread. The timings cover different operations in one CI job. Use this test to reproduce a failure and recovery, never to predict an accuracy rate for other documents.

### Inspect correction effort privately

Open **Find source lines** and expand **Changes across all pages**. Select a category to visit its changes, including changes beyond the current range. The summary compares the active draft with each line's latest extraction. Cleared values count as changes. Manual rows are counted separately. A restored field no longer counts. The summary holds positions and counts only, excludes removed lines and cannot detect a missing source row. Record any totals needed for comparison before another OCR attempt changes the baseline. Verify source row counts independently.

## Private acceptance worksheet

Use permitted examples locally. Keep source documents, extracted text, personal details, identifiers, screenshots, source hashes and bank amounts out of public GitHub, issues, CI and logs. Start with synthetic examples. Keep the private answer key independent of the recognizer. Have a second person verify disputed entries where possible.

| Check | Record privately |
| --- | --- |
| Input groups | SHG and VO separately, digital text, clean scan, shadow, skew, blur, handwritten reference, missing page, long month |
| Exactness before editing | Correct / expected dates and amounts, missing rows, extra rows, duplicated movements, shifted columns and unplaced text |
| Manual effort | Fields corrected, retries, undos, minutes per statement and unexplained balance differences |
| Device and offline | Device/browser, cold and warm time, sampled peak memory with method, reload after first load, offline retry, network observations |
| A4 output | Labels, blue entries, glyph shaping, margins, line wrapping, totals, continuation and last-page visibility |
| Decision | Reviewer, build revision, unresolved errors and pass, reject or repeat |

A missing row, changed amount, omitted month, invented entry, silent source replacement or unexpected transfer of document data requires investigation. A correct final balance alone cannot settle those failures.

## Next experiment and rollback

Keep [the rejected wrapper](https://github.com/Rofikali/product-platform/pull/228) separate. Before testing any replacement, review its origin, immutable digest, dependencies, notice files, delivery size and browser policy. Use a disposable isolated job with local assets and the existing security policy. Reject arbitrary string execution, external asset fetches, unbounded allocation and unverified packages. Compare the unchanged control, current TypeScript choices and any candidate against the same input and answer key. First evaluate synthetic print, then private representative samples. Measure wrong financial values and missed rows separately from speed. Do not select a filter automatically from a successful balance check.

For rollback, revert the ACC-80 change as one reviewed unit, including the retry UI, implementation, tests and evidence validation. No schema, model, storage or journal migration is involved. Retain the security overlay separately. See the [milestone registry](../engineering/ACCOUNTING-PLATFORM-ROADMAP.md) and the [operator instructions](../../apps/accounting-platform/README.md).
