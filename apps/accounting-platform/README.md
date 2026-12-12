# Accounting Platform — development candidate
Browser-local SHG/VO manual bookkeeping prototype. Provisional training data and labels, not approved register formats. No OCR, storage, accounts, upload, release or deployment. Reload discards data. Run from Product Platform's Ubuntu development environment using the root accounting candidate harness (see architecture). This source is admitted separately from the three historically imported products; the canonical workspace lock and release registry are unchanged until reviewed successor adoption. Do not run an independent install inside this directory.

## Opening records and reports
Select an April–March financial year, enter reviewed balanced opening cash, bank, own fund and per-party loans/savings before posting. Opening fields lock after first posting. Changing a draft resets its verification. Monthly cash/bank, external receipts/payments, trial balance, party balances, income/expenditure and financial position derive from posted records. No-record months are not certified zero activity. Training-only; reports are not official, fully configured, complete or exportable.

## Corrections and closing
Append reviewed full reversals with original ID, reason and correction voucher; do not edit or delete an original posting. Reconcile independently counted cash and statement bank balance, review source records and party ledgers, and close the training period only when both match. Closure locks posting and reversal. Local memory-only control, not an audit, authentication or official approval; no reopening or carry-forward yet.

## Register and document preparation
A second, configurable two-sided training register derives receipt/payment rows, separate cash/bank amounts and balancing lines. Optional actual meeting date and ledger folio are recorded only when supplied. Choose one local PNG/JPEG, prepare a normalized preview, crop and rotate with existing image-tools. No upload, OCR or file persistence. Limits: 12 MiB input/output, 8 million pixels, 4096 pixels/side; one operation at a time. Clear the image or project to release object URLs and references. This initial adapter runs on the browser main thread; worker, enhancement, extraction and verified OCR remain pending.

## Worker preparation successor
Image preparation uses the existing dedicated image worker with 15-second execution timeout, single-job concurrency and abort/close on clear. The original and processed preview SHA-256 fingerprints are computed locally and discarded on clear. HTTPS or loopback secure context is required. No OCR, retained raw file or journal source binding yet.

## Experimental local OCR (ACC-08)
Use the isolated candidate build harness to stage pinned Tesseract.js 7.0.0/core 7.0.0 and eng/asm data packages 1.0.0; no model binaries committed. Choose English, Assamese or both after preparing an image. Recognition text is an editable unposted draft linked to the preview SHA-256; edits invalidate review. No automatic accounting classification or posting. Cache disabled; same-origin assets only. 60-second recognition watchdog; when initialization cannot settle, reload is required (no public worker handle before createWorker resolves). A prepared image and one recognition at a time. No handwriting accuracy guarantee or official register compliance.
