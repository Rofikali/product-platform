# Language Platform | Milestones, acceptance and operations

19 December 2026 · [Current web application](../../apps/language-platform) · [Writing safety](handoff/language-writing-safety.json) · [Guided writing](handoff/language-guided-documents.json) · [Word builder](handoff/language-phonetic-word.json)

Our first goal is for an Assamese writer to finish, check and print a letter on a phone or shared shop computer without passing text to the next customer. The application runs in the browser. It needs no account, backend, paid service, speech access or model download.

## Using the editor

1. Choose **Interface language** for the controls. Then choose the Assamese or English character palette. This selects the keyboard and the document language. Your physical keyboard or phone input method still works.
2. Turn on **Roman suggestions** to type a word such as `moi` in the editor. Tap **মই** or use Down then Enter. Up and Down cycle through results. Escape dismisses them. Space keeps the original word. An ordinary Enter still adds a new line until you highlight a choice.
3. For longer passages use **Roman phrase** and **Preview phrase**. Review unknown words, names, addresses and reference numbers before inserting. Insertion replaces a selection if one exists.
4. For a form open **Guided documents** and follow the instructions below. For free writing choose one of six starter templates, inspect the preview, insert it, and replace the bracketed fields. Templates are generic examples. If a customer needs an official form, obtain the current form separately.
5. For a personal dictionary enter one `roman=word` per line. Import creates a draft. Apply activates it. Export writes the active entries only. Save draft changes by applying them first. Reloading the tab can lose both the document and dictionary. Enabling offline mode only caches application files.
6. Use TXT to reopen a draft here, DOCX for plain text in an office application, or Print / Save PDF for the browser print dialog. Verify the result before acknowledging a save. Acknowledgement only disables the leave warning for those edits.
7. On a shared device verify each export, then choose **Finish customer** and confirm. Normal Clear can be undone. Finish customer removes the editor text, application history, search, personal mappings, phrase, form fields, template previews, print snapshot and suggestions from this tab. Check other tabs, downloads, clipboard history and printer queues separately. The reset cannot guarantee device-level erasure.

## Build one word by sound

Use **Roman tools** for a word you cannot find. Type the key sequence in **Roman word** and open **Build a word by sound**. Compare the dictionary suggestion above it with the separate preview. Choose **Insert built word** only after checking the spelling. A selection requires confirmation before replacement. Undo or Redo works through the document history. Close the panel to hide the result. Your typed key sequence stays in the Roman field until you clear it or finish the session.

This is an experimental spelling aid based on the app’s character palette. It makes no claim of a standard Assamese layout or automatic spelling accuracy. It does not change dictionary results, phrase preview, literal typing or inline choices. A personal mapping takes priority and disables the second result. Use **Show keys and rules** for the live key chart. The interface and chart use the same mapping as the parser.

| Type | Preview | What to check |
| --- | --- | --- |
| `raati` | ৰাতি | `r` produces ৰ and `aa` adds the long vowel sign |
| `duwaar` | দুৱাৰ | `w` produces ৱ |
| `k+Shati` | ক্ষতি | The plus joins two consonants. Capitalization matters. |
| `j+nyaan` | জ্ঞান | `ny` is one key for ঞ |
| `moi` | মৈ | Two-letter `oi` is a single vowel. The existing dictionary separately suggests মই. |
| `ma'i` | মই | The apostrophe starts an independent letter. An `a` after a consonant adds no sign. |
| `asamiiyaa` | অসমীয়া | Use `ii` for the long vowel and `y` for য় |

The parser reads at most 32 ASCII characters, preferring two-letter keys. It processes one token at a time, without searching the vocabulary. An independent vowel follows a boundary. A vowel immediately after a consonant becomes its dependent sign. A plus must be between consonants. M, H and ~ require a preceding vowel or consonant. Unknown characters, dangling operators and unsupported keys suppress the whole result. Use the character palette for missing letters such as ৎ. A syntactically valid result can still be a misspelling.

For review, try everyday words, place names, conjuncts, vowel signs, nasal sounds and pairs such as `t` / `T`, `sh` / `Sh`, `r` / `w`. Use invented examples only. Record the key sequence, the desired spelling and the result. Ask two fluent reviewers to check both the draft scheme and its usability on a phone before extending it to inline or phrase conversion.

## Guided documents

Choose a document type, set the document language and fill all displayed fields. The interface language changes form labels and action names. The document language changes the surrounding draft wording. Neither selector translates the text you typed. For an Assamese letter with English controls, leave **Interface language** on English and choose **অসমীয়া** under **Document language**.

| Draft | Information to prepare |
| --- | --- |
| School leave application | Date, school, student, class, first and last days of leave, reason |
| Business letter | Date, recipient, address, subject, message and sender |
| Public notice | Organisation, date, subject, message, name and role |
| SHG / VO meeting minutes | Group, date, venue, members, agenda, decisions, next steps with owner and due date, preparer |

Select **Preview document**. Check names, dates, wording and line breaks yourself. The form checks for missing values, length and unsupported characters. Dates are free text. The app cannot verify a date range, official format or meeting decision. Each short field allows 160 UTF-16 units and a longer response allows 2,048. A visible character may take several units.

Choose **Insert document** to insert at the caret. Replacing a selection requires confirmation. A form edit or change of document language invalidates the preview. Switching the interface preserves the preview. Undo and Redo affect the editor. **Clear form** removes the fields and preview. The exported file includes only the editor contents. Acknowledge a save only after checking the export. Use **Finish customer** to clear both areas.

For example, choose **Public notice**, enter “Example Group”, “15 January”, “Meeting”, “Please arrive at 10 am.” and “Secretary”. Preview the Assamese and English versions in turn. The fixed title changes between জাননী and NOTICE. The English message stays verbatim. Select an output, preview and insert once. Print and check that no form controls appear on the page.

## Milestone register

Implemented means a code path and regression coverage are included. Actual CI evidence belongs to the pull request and integrated commit. A trial, independent review and release each require their own observations.

| ID | Status in this change | Deliverable and completion evidence |
| --- | --- | --- |
| LP-01 | Implemented | Protect common addresses, URLs, paths, handles and compound codes during phrase preview. Warn about personal dictionary edits and DOCX limits. Reject stale choices. Test protected and unprotected text together. |
| LP-02 | Implemented | Opt-in suggestions below the editor. Verify click, arrows, Enter, Escape, IME composition, moved selections, undo/redo and custom overrides. |
| LP-03 | Draft vocabulary, review pending | 729 Roman keys with 633 distinct outputs. Require at least 500 independently reviewed words with reviewed spelling variants, provenance and held-out quality results. |
| LP-04 | Experimental one-word preview | 49 keys for vowels, consonants and marks, explicit boundaries and joined consonants. Verify against native reviewer input and real phone keyboards. Keep the original dictionary and literal input available. |
| LP-05 | Partial | English and Assamese labels for navigation, editor and tool actions, guided fields, confirmations, counts and key warnings. Two-way switching preserves text and selection. Finish advanced help, technical errors, accessibility labels and status messages including offline operations. Review both languages with users. |
| LP-06 | Implemented, device trial pending | Confirmed session reset independent of ordinary Clear. Test cancellation, dictionary-only edits, empty preview fields and unavailable undo/redo after reset. Run the two-customer trial below. |
| LP-07 | Implemented, wording review pending | Four guided drafts in both languages alongside six starters. All current fields required. Test missing fields, literal content, preview invalidation, insertion, history and customer reset. Validate local wording and determine which fields should become optional after trials. |
| LP-08 | Planned | Introduce a bounded document model with headings, paragraphs, lists, tables, page setup and A4 preview. Validate pastes, history, Assamese shaping and long text before enabling formatting. |
| LP-09 | Plain text and browser printing available | Preserve layout across DOCX and print output. Verify selectable text, margins, fonts, multi-page breaks, Word and LibreOffice. Keep TXT as a recovery path. |
| LP-10 | Deferred for personal devices | Design explicit local recovery with consent, retention, restore preview, deletion, quota and migration tests. Keep it off by default and unavailable in shared sessions. Update privacy notices and storage tests before enabling it. |
| LP-11 | Planned | Offer optional spelling suggestions with explanations, ignore and personal exceptions. Test names, mixed scripts, technical terms and false positives separately. |
| LP-12 | Planned | Expand reviewed entries in stages of 2,000, 10,000 and beyond if needed. Measure memory, typing latency, quality and offline size. Compare a sorted prefix index with the bounded scan before changing algorithms. |
| LP-13 | Partial | Chromium covers current writing, including simulated composition. Chromium, Firefox and WebKit cover a shared 360 px guided writing journey. Physical Android and Windows, real keyboards, assistive technology, Word and print trials remain. |
| LP-14 | Pending | Complete [issue #88](https://github.com/Rofikali/product-platform/issues/88) for the selected package and [publication runbook](FOUR-SITE-PUBLICATION-RUNBOOK.md). Verify rights, operator, account, routing, version, rollback and explicit publication approval. |
| LP-15 | Deferred research | Evaluate optional offline AI and speech separately only after measured need, licensing, privacy, device resource and cost review. Preserve the independent writing release. |

## Language quality and data handling

- The original 16 keys and new AI-assisted draft entries are stored together in [transliteration.js](../../apps/language-platform/public/transliteration.js). No external dictionary, customer text or remote inference is used. Roman spellings can have several meanings. Each key currently has one built-in output and custom entries take precedence. Aliases may share an output. Display choices group identical outputs.
- Keep one lowercase ASCII key of 1 to 32 letters per row. Validate duplicate keys, Assamese spelling, mark placement and the use of apostrophes. Personal dictionaries retain their separate file format and stricter character checks, with a maximum of 128 entries. Do not import the built-in block as a personal dictionary.
- Word lookup uses a map. Suggestions rank prefixes before nearby spellings, then sort by distance and key. The five related keys are bounded. Inline choices include the exact result when present. Phrase preview performs dictionary substitution only. It conservatively preserves whitespace-delimited groups with address or identifier punctuation, so some adjacent ordinary words may need manual conversion.
- Keep the six examples in [writing-safety.test.js](../../apps/language-platform/tests/writing-safety.test.js) as regressions. The initial tool converted 13 of 22 tokens. These examples informed the vocabulary and cannot measure independent accuracy. Ask two fluent writers to review common words, variants and ambiguities. Record word source, decision and reviewer role without private correspondence. Test unseen phrases from different writers and report correct first choices, correct top-three choices, unknown words, inappropriate conversions and correction time with denominators.
- TXT input is limited to 1 MiB of UTF-8. DOCX supports up to 65,536 UTF-16 units, 4,096 paragraphs, valid XML text and 2 MiB of package data. Check limits near the editor, keep TXT and Print available and preserve the document after an error. Preview phrases are limited to 4,096 input units and 8,192 output units.

## Engineering and verification

Work on a topic branch of Product Platform. Keep the historical source, original repositories, scan receipts and frozen package inputs intact. The static registry includes 18 files and the offline manifest covers 15 paths. Version 31 introduced writing safety. Version 32 added guided documents and the interface switch. Version 33 adds the sound preview. For every public change, including a rollback, pick a higher generation in `public/offline-policy.js` and regenerate the manifest. From the root inside Linux use the following commands only while preparing a change.

```sh
cd apps/language-platform
node infra/shell-integrity.mjs --write
git diff -- public/offline-policy.js public/shell-integrity.js
```

Use GitHub Actions for automated acceptance. The actual unified workflow compares committed app paths with the PR base or push predecessor. Its current-source build runs all Language unit tests, integrity and HTTP checks, the unchanged historical Chromium harness against the current files, offline upgrade tests, LibreOffice and the [current writing browser checks](../../tests/product-acceptance/language-current.mjs). Check the candidate log for `LANGUAGE_CURRENT_WRITING_PASS`, `LANGUAGE_GUIDED_WRITING_PASS` and `LANGUAGE_PHONETIC_WORD_PASS` for each engine, the Language unit totals and the offline and office outcomes. The guided journey uses a fresh or reset context and blocks service workers to isolate the UI. Separate Chromium checks exercise the actual offline lifecycle. The separate original-toolchain product workflow tests the imported snapshot. An Accounting-only green run can skip the Language work. Review the exact head, required checks and unresolved conversations, merge only when eligible and check the resulting main run.

For a manual development preview from an existing Ubuntu container with Node available, use `cd apps/language-platform` and `node infra/serve.mjs`. The development server listens on 127.0.0.1 port 8080 inside its own network namespace. Use a browser in the same namespace or the existing reviewed private preview setup. Do not expose a customer session over a public tunnel. For final package acceptance follow the exact-target preview steps in the runbook.

## Evidence and review

- [Writing changes in PR #277](https://github.com/Rofikali/product-platform/pull/277) at `0028884` passed [the unified candidate job](https://github.com/Rofikali/product-platform/actions/runs/50451191817/job/155669483085). That job passed 80 Language tests, the current writing browser check and the generation 30 to 31 cache transition. The six example phrases matched all 22 expected substitutions. Keep independent accuracy claims separate.
- [Guided writing in PR #278](https://github.com/Rofikali/product-platform/pull/278) at `486e0c9` passed [83 Language tests and all three browser journeys](https://github.com/Rofikali/product-platform/actions/runs/50452400598/job/155673283962). The tests covered generation 31 to 32, all four schemas in both languages and a school leave application on three engines. [Merged source](https://github.com/Rofikali/product-platform/commit/dfa0d652ab1bc012beb2fc646a934b6f5a884a94).
- For the sound preview, check generation 32 to 33, the new parser tests and all three phonetic browser markers. Each journey covers explicit activation, alternate spellings, unfinished input, confirmations, stale values, composition, custom precedence, undo, redo and customer reset. Keep independent language and physical acceptance separate.

## Trial, cost and stop conditions

Use five independent writers with fictional data. Ask them to write a leave application containing an English email, prepare a two-page notice or meeting record, and export an offline letter with a custom dictionary. Run a second customer session on the same device. Check ctrl/command undo and redo, regular Clear, the personal dictionary, file fields, reopening online and offline, and the print dialog. Compare the printed result and exported text for ৰ, ৱ, ক্ষ, জ্ঞ, vowel signs, numbers and line breaks.

Record only task counts, correction counts, completion time, platform, version and outcome. A proposed trial goal is four of five unaided completions per task. Investigate any changed contact detail, missing export text or recoverable previous-customer content before broader use. Do not upload the documents or collect automatic telemetry.

Estimate benefit using completed jobs per month × minutes saved per job ÷ 60 × the shop's actual value per hour. Subtract actual reprints, support, maintenance and hosting costs. Treat time saved separately from revenue. No paid infrastructure has been introduced. Reassess any service or model cost before adoption.

For a regression, retain the last known-good artifacts, restore affected behavior through a reviewed change, issue a fresh cache generation, rebuild integrity and repeat the affected checks. Never downgrade the cache counter or edit historical evidence. Deployment, release tags and provider changes require a separate decision.
