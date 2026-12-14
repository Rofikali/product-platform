# Accounting Platform — release acceptance matrix

Status: preparation only, 2026-12-14. No production or publication authorization.

## Scope decisions

- Limited public training preview: synthetic practice only, experimental OCR, no official register or actual financial-data approval. Technical, rights, privacy/support, provider and owner acceptance still required.
- Production SHG/VO bookkeeping: additionally requires independently verified official formats, qualified accounting review, applicable legal/privacy obligations, representative OCR evidence and actual operational acceptance. Preview does not waive these gates.

## Observed evidence

#161: six PR and main checks passed; enforced CSP, local OCR, exports and offline browser tests passed (49210591473 job 151389138485). #162: six PR checks passed; actual portable package verification (49211238402 job 151391199472), 29 files, 25,244,628 bytes; max 3,905,767 bytes. Tested checkout 15b0e485843801f5054e4407ad8f4f3853018eda, inventory 8ae3ee258e238b0a0092c5980758eb4de9a34516e5db6d893ad67eaeea65761a. Merged 3be4e3cd5737a3c7feecf9d7d99cfa6c3ea4c5ce with zero file delta. Do not reuse PR digest as exact-main release identity. Candidate notices authored in successor; CI and owner review pending. Cloudflare asset compatibility observed; actual account not verified.

## Required acceptance

Record date, reviewer role, scope, exact build, observed result and limitations. No real member records, credentials or private evidence in public Git. Record non-sensitive summaries only.

| Gate | Required evidence | Status |
|---|---|---|
| Scope | Owner selects training preview or production use | Pending |
| Operator | Confirm actual operating identity, jurisdiction and applicable obligations | Pending |
| Support | Confirm private monitored support/security contact and response procedure | Pending |
| Notices | Owner and appropriate local reviewer approve English and Assamese wording, effective date, actual processing and hosting metadata | Pending |
| Rights | Independent complete runtime/model licensing and redistribution notice review | Pending |
| Domain | Independent accountant/bookkeeper checks synthetic examples and classifications; official format review for production | Pending |
| Physical devices | Desktop/mobile, keyboard, readable layout and assistive technology acceptance | Pending |
| Outputs | Independently reconcile synthetic opening, posting, correction and closing; open CSV/XLSX in independent software; inspect PDF/printed Assamese | Pending |
| Recovery | Backup, clear/restore, shared-device snapshot deletion and offline removal/reload | Pending |
| OCR | Permitted representative printed English/Assamese samples, numeric accuracy and human review; handwriting limitations explicit | Pending |
| Provider | Dedicated origin, Free plan, billing/spending controls, MFA/recovery, least-privilege deploy credential, DNS/TLS settings | Pending |
| Canonical | Current workspace/profile, historical guard transition, actual existing-product parity, explicit release registry admission | Pending |
| Artifact | Exact-main CI, independently verified inventory, preserved bytes, version, rights/security evidence and first-release withdrawal or rollback plan | Pending |
| Authorization | Separate owner approval tied to exact artifact, destination and scope | Pending |
| Deployment | Live HTTPS/headers, asset integrity, missing assets, network, OCR/offline/downloads and withdrawal/rollback | Not started |

## Local acceptance

Use clean committed checkout inside Docker Desktop Ubuntu and pinned toolchain. Set ACCOUNTING_LOCAL_STATIC_EXPORT to a new absolute directory outside repository and run candidate build. Verify with accounting-candidate-static-verify.mjs using independently trusted checkout and inventory digest. Serve only verified public files on dedicated loopback with generated headers, excluding provider metadata; no public tunnel. Physical mobile acceptance requires separately approved safe local test environment. Use synthetic records only. Record actual outcomes.

First release has no prior deployment; document disable/withdrawal procedure and retain exact first-release bytes. Subsequent rollback uses verified prior bytes, not rebuild. No provider writes, credentials, billing changes, domains, deployment, tags or signing on owner's behalf in preparation. Preserve original product gates. No inferred approvals.


### ACC-13 bundled and copied asset rights evidence — 2026-12-14
ACC-13 licensing evidence: enable Vite's actual browser bundle JSON license report in Accounting static output; reconcile reported package identities with frozen installed package notice evidence, explicitly distinguish the five first-party workspace packages, hash the copied Tesseract assets against their build manifest, retain installed conventional/alternative notice leads and complete report/lock hashes in the existing candidate evidence artifact. Vite report is shipped in static bytes; metadata is not a redistribution clearance. Upstream Tesseract data sources (https://github.com/naptha/tessdata/blob/gh-pages/README.md, https://github.com/tesseract-ocr/tessdata and https://github.com/tesseract-ocr/tessdata_best) describe original traineddata and integer conversion; upstream model data is Apache-2.0 while npm wrapper metadata may differ (eng 1.0.0 MIT). Do not synthesize copyright notices or infer that package MIT covers all underlying models. Exact provenance, copied package/worker/embedded dependencies and complete redistribution notices need independent review. No provider action. #163 six exact-head workflows passed, actual notices and portable package acceptance (49213519317 job 151398514112), merged 8ce638e03e5251cf5b1cdea9b514643935051055; 29 files 25249132 bytes on tested PR checkout 7d3449acca651d382c4d6f355e6f4c92abd9e376, inventory a36f0e8a436252e68220a53f425ea9f282d43217a59ff99b53e1e016ffabc456. New notice evidence CI pending. No additional feature work.


### ACC-13 verified local acceptance server — 2026-12-14
ACC-13 local physical acceptance handoff: verify exported candidate against independent expected checkout/inventory digest; serve only in-memory verified static assets with exact generated headers at 127.0.0.1. _headers and nonpublic metadata are never served; unknown assets 404, non-GET/HEAD rejected, no request-derived disk path, no upload or logging, no listener widening. Actual CI probes every served asset byte/hash, headers and fail-closed missing paths, plus synthetic negative tests. Not a Cloudflare emulator, production release or physical owner observation. Use from clean Ubuntu checkout: `node scripts/accounting-candidate-local-serve.mjs /absolute/candidate-directory EXPECTED_CHECKOUT EXPECTED_INVENTORY_SHA256 4173`; open http://127.0.0.1:4173 in an appropriate browser within the approved local environment. Container host/device access must be arranged separately without public exposure. Stop using Ctrl+C. Parent #164 exact-head license evidence pending; integrate parent first. #163 all six post-merge checks passed.
