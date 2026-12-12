# ACC-01 — source and field traceability (2026-12-12)

Observed public references, not a compliance determination. Do not redistribute full manuals or claim current mandatory format without local confirmation. Source versions/edition dates are not independently established; training sample dates are not publication dates.

- S1: [ASRLM SHG bookkeepers training module](https://asrlms.assam.gov.in/sites/default/files/swf_utility_folder/departments/asrlm_pnrd_uneecopscloud_com_oid_66/portlet/level_2/SHG%20Bookkeepers%20Training.pdf), printed pp. 6, 17–18, 23–25: extracted text inspected; PDF image retrieval failed. Lists proceedings, attendance, savings/loan/general ledgers, cash book and individual passbooks. Cash book is written in meetings, records receipts/payments, cash AND bank; transaction date between meetings belongs in narration. Do not treat simplified cash-only table as official format.
- S2: [DAY-NRLM Master Circular Part 1 hosted by Maharashtra mission](https://umed.in/documents/DAY%20NRLM%20MASTER%20CIRCULAR%20PART%201.pdf), sections 3.7 and 4.7 (printed p.29, PDF index 32 visually checked). SHG meeting reconciliation and bookkeeper/office-bearer signatures; VO register inventory including share/savings, cash, loan/general ledgers, VRF/CIF, assets, bank passbook/linkage, demand-collection-balance, committee/cadre/social records; separate vouchers, monthly reports and bank reconciliation. VO bank authority and annual audit are human governance, not browser-authentication capabilities.
- S3: [ASRLM training catalog](https://asrlms.assam.gov.in/portlet-innerpage/training-materials) search index lists Assamese bookkeeper material; direct page retrieval unavailable in this session. [Training activities](https://asrlms.assam.gov.in/information-services/detail/capacity-building-and-trainings) lists SHG/VO books training. [Fund guidance](https://asrlms.assam.gov.in/how-to/apply-for-rfcifvrf) identifies RF/CIF/VRF; exact fund treatment must be reviewed.
- Open evidence: current official Assam VO printed register pages and Assamese labels, applicable edition and amendments, redistribution terms, local bookkeeper/accountant confirmation. No real member data in public repo.

## Field matrix — S1 cash book
| Stable ID | Type | Side/context | Requirement |
|---|---|---|---|
| meetingDate | date | both | meeting date |
| actualDate | date | narration | preserve underlying transaction date separately |
| particulars | text | both | party, purpose, head |
| ledgerFolio | text | both | ledger cross-reference |
| receiptRef | text | receipt | receipt identifier, not numeric-only |
| voucherRef | text | payment | voucher identifier |
| cash | money | both | cash movement integer paise |
| bank | money | both | bank movement integer paise |
| total | calculated | both | cash + bank, not separately editable |
| opening / closing | projection | respective sides | independent cash/bank carry-forward; not financial activity |
| partyId / accountId / transactionId | internal IDs | journal | implementation choice, not prescribed printed columns |
| signatures / page ref | metadata | report | actual approval and page numbers, not fabricated |

Fixture config uses proposed Assamese labels; validate with speaker/bookkeeper. No VO official layout inferred from S1; VO entity=SHG and required registers S2 are a separate template design. Cash-to-bank contra posting renders both sides where combined cash/bank register requires, but excludes internal transfers from consolidated external receipts/payments. Maintain weekly meeting detail; monthly and annual aggregations are derived. Earlier monthly synthetic contributions are training examples, not a prescribed savings schedule.

## Scope tiers
MVP cash/bank, Joma/Khoros views, member or SHG savings and loan ledgers, voucher refs and monthly/annual projections. Supporting governance books (minutes, attendance, passbooks, assets, DCB, bank linkage, committee/cadre/social records) are traceable future scope; do not call the MVP a complete official books suite. VRF/CIF/RF treatment and statutory/reporting format review remain pending. Link each implemented field to source or explicit internal rationale.
