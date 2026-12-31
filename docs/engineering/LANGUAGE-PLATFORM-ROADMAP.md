# Language Platform | Milestones, acceptance and operations

20 December 2026 · [Current web application](../../apps/language-platform) · [Writing safety](handoff/language-writing-safety.json) · [Guided writing](handoff/language-guided-documents.json) · [Word builder](handoff/language-phonetic-word.json)

**Product strategy and M1 specification (31 December 2026).** M0 remains rebaselined against current main e762aaa82ad91d985cb2288a48ec91a399da0b35. M1 now defines the product family, public writing MVP, separate Assamese-first Kotha-Lipi candidate, dated competitor research, labelled user/problem hypotheses, twelve requirements with acceptance criteria, and formula-only financial scenarios. Primary user validation, speech-quality corpus/thresholds and actual financial inputs remain open and are not represented as demand proof. PR #294 remains merged with 7/13 checks passed. M0 refresh PR #296 is on main at f8d38c0 with three checks passed and no review recorded. M1 PR #299 targets main and has three checks passed; review remains pending. See the [strategy](LANGUAGE-STUDIO-STRATEGY.md), [M1 handoff](handoff/language-studio-m1-spec-20261231.json) and [integration handoff](handoff/language-studio-pr-integration-20261231.json).

**M2 architecture foundation (31 December 2026).** The current static writing edition and isolated local speech edition are mapped to M1 requirements, data boundaries, test/release paths and migration gates. M2 describes a proposed static Nuxt successor using the existing workspace Nuxt 4.6.4 pin as a comparison point, with one client editor and explicit generated-shell parity gates. The scaffold remains deferred by active workspace policy; no app or dependency change is part of M2. Nuxt proposal PR #301 merged to main with three checks passed and no independent review recorded. PR #298's architecture baseline was included through the M1 integration. User/device acceptance also remains open. See [M2 architecture](../architecture/LANGUAGE-STUDIO-M2-ARCHITECTURE.md) and [M2 handoff](handoff/language-studio-m2-architecture-20261231.json).

**M4 writing baseline (31 December 2026).** The existing static writing edition passed 94/94 app unit tests and a local synthetic Chrome 159 journey covering typing, history, search, formatting, exports, reset, draft acknowledgement, and Unicode deletion. The run used Node 24.22.3 rather than pinned Node 24.23.0; the expanded local runner was temporary; tracked current-writing acceptance also passed locally, while full exact-head unified CI remains pending. M4 remains verification pending. See the [M4 handoff](handoff/language-studio-m4-writing-20261231.json).

**First priority — Assamese speech-to-text.** A speaker should be able to dictate in Assamese, correct the draft, insert it into a document, and print or export the result. English speech comes next. Other languages follow their own evaluations. The existing English writing controls remain available.

Start with the [Assamese speech guide](LANGUAGE-ASSAMESE-DICTATION.md) and [engineering record](handoff/language-assamese-dictation.json). The local speech edition uses the existing editor with a separate model and optional microphone access. The public writing edition continues to require neither a microphone nor a model. See [writing updates and recovery](LANGUAGE-WRITING-RELEASE.md) for the first production reference and future approvals.

Use the [static site review](LANGUAGE-ASSAMESE-DICTATION.md#static-site-review) for a writing preflight and a separate speech build on port 8092. Its optional model cache is independent of the writing service worker.

## Speech priorities

| Order | Result | Acceptance |
| --- | --- | --- |
| AS-01 | Assamese speech draft | Load a verified model locally. Capture a short phrase or read PCM WAV. Return text for correction without changing the editor. |
| AS-02 | Safe writing workflow | Cancel during permission, capture and processing. Review, insert once, undo and export. Verify that another customer cannot restore the draft. |
| AS-03 | Useful Assamese recognition | Measure word and character errors, correction time, silence, names, numerals, dialects and mixed language on held-out speech. Report the device, elapsed time and memory cost. |
| AS-04 | Device and distribution review | Verify real microphones, network isolation, model attribution, actual package size, browser memory and private handling on Android and Windows. Resolve failures before a separate publication decision. |
| EN-01 | English speech | After the Assamese trial, qualify English model, tokenizer, locale and accuracy separately. Preserve the original spoken language and keep the interface selector independent. |
| ML-01 | More languages | Admit a language only with its own model metadata, input requirements, vocabulary, tests, attribution and native reviewers. |

The writing milestones below support that speech workflow. A draft may contain mistakes. Review every figure and proper name before inserting it.

## Using the editor

1. Choose **Interface language** for the controls. Then choose the Assamese or English character palette. This selects the keyboard and the document language. Your physical keyboard or phone input method still works.
2. Turn on **Roman suggestions** to type a word such as `moi` in the editor. Tap **মই** or use Down then Enter. Up and Down cycle through results. Escape dismisses them. Space keeps the original word. An ordinary Enter still adds a new line until you highlight a choice.
3. For longer passages use **Roman phrase** and **Preview phrase**. Review unknown words, names, addresses and reference numbers before inserting. Insertion replaces a selection if one exists.
4. For a form open **Guided documents** and follow the instructions below. For free writing choose one of six starter templates, inspect the preview, insert it, and replace the bracketed fields. Templates are generic examples. If a customer needs an official form, obtain the current form separately.
5. For a personal dictionary enter one `roman=word` per line. Import creates a draft. Apply activates it. Export writes the active entries only. Save draft changes by applying them first. Reloading the tab can lose both the document and dictionary. Enabling offline mode only caches application files.
6. Use **Save editable file** to reopen a formatted draft here, TXT for plain text, DOCX for editing in an office application, or **Print A4 / Save PDF** for the browser print dialog. Verify the result before acknowledging a save. Acknowledgement only disables the leave warning for those edits.
7. On a shared device verify each export, then choose **Finish customer** and confirm. Normal Clear can be undone. Finish customer removes the editor text, application history, search, personal mappings, phrase, form fields, template previews, formatting, running header and footer, page preview, print snapshot and suggestions from this tab. Check other tabs, downloads, clipboard history and printer queues separately. The reset cannot guarantee device-level erasure.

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

## Format, print and reopen an A4 document

Use the **Text formatting** toolbar directly below Document text. The textarea remains the only editable text source; the read-only A4 preview and DOCX exporter use its immutable layout model. The existing Assamese character palette, Roman suggestions, spelling builder, guided forms and voice edition insert into that same document.

1. Select text in the editor, then choose **Bold**, **Italic**, **Underline**, **Highlight**, a font or a point size. Activate the same emphasis or highlight again to remove it. Highlight is a fixed yellow mark. **Clear text style** leaves paragraph settings in place. The selection expands to whole grapheme clusters to keep Assamese vowel signs together. Fonts come from the device. Choose an installed font that covers the document.
2. Put the cursor on a line or select several lines. Choose a heading, a numbered or bulleted list, or normal text. Choose left, center, right or justified alignment. A line break starts a new paragraph. Numbering restarts after a different paragraph style.
3. For a table, place the cursor and choose **Insert table**. Replace the example text in the editor, keeping the tab separators. For your own rows, type two to six cells per line, use **Insert cell separator** between cells, select the lines and choose **Table rows**. Rows are equal-width. If a row is too tall, divide it before printing. To remove the grid, select the rows and choose **Normal**.
4. Set margins to 15, 20, 25 or 30 mm. Add an optional one-line header and footer and turn on page numbers. Each label is limited to 60 UTF-16 units and must fit the available width. Place the cursor in a paragraph after the first and choose **Toggle page break** to start it on another page. Use the same button to remove the break.
5. Inspect the preview. Choose **Full size** to check small characters. Use Undo and Redo for both text and style changes. **Reset formatting** keeps the text and removes the styles, margins and running labels. **Clear** removes the document and its layout. Both changes can be undone while retained in history.
6. Save a copy in the format below. Reopen it and check the first and last line, headings, table cells, page breaks and Assamese ligatures. Only then acknowledge the save. At a shared computer, use **Finish customer** to clear document state and inspect downloads, clipboard and print jobs separately.

| Output | Use it for | What it preserves |
| --- | --- | --- |
| **Save editable file** | Later work here | A local `.lp.json` file contains text, style ranges, paragraph settings, header and footer. Use **Open editable file** to restore it. No form drafts, dictionary, history or customer session are exported. |
| **Print A4 / Save PDF** | Paper or distribution | Choose A4, 100% scale and disable browser-generated headers and footers. Confirm the page count and margins in the print dialog. |
| **Save DOCX** | Editing in an office suite | Text emphasis, font requests, paragraph alignment, headings, visible list labels, tables, margins, manual breaks and running fields. List labels are literal text in Word. Final line wrapping depends on the office suite and fonts. |
| **Download TXT** | Plain text exchange | Original characters, tabs and line breaks. Styling, generated list markers, headers and footers are omitted. |

The editable file is unencrypted. Store it as carefully as the customer’s other documents. Loading a valid file asks before replacing existing work. A malformed or stale read leaves the editor intact. Text highlight is included in project files and DOCX/PDF; TXT deliberately drops all layout. The toolbar does not offer free-form HTML, arbitrary colors, line spacing or indentation. This app has no DOCX import, automatic save or crash recovery. The project file is an explicit download.

### Limits and verification

The page model is bounded to 65,536 UTF-16 units, 4,096 paragraphs, 1,024 styled ranges and 100 preview pages. Keep project input and output to 1 MiB and DOCX packages to 2 MiB. For longer documents, save the source TXT and split the work into smaller parts. Formatted printing refuses an unrenderable page. Stored project data is restricted to the versioned document schema and fixed style names. No document-derived HTML, script, CSS or external URL is loaded. Layout snapshots stay in the existing bounded history.

Use a fictional two-page application to test the workflow. Center and bold the title, add two numbered lines, insert a table, set a header and page numbers, and start the signature on a new page. Save and reopen the editable file. Compare the preview, browser PDF and office output. Repeat with a long paragraph, a cancelled replacement and a missing font. Check a real printer and a real phone before accepting the output for use. See the [implementation record](handoff/language-page-layout.json).

### Two-page trial for a shop computer or phone

Use an empty session and fictional data. Record the version, browser, keyboard, font and printer model once. Leave a check untested if the device or application is unavailable.

1. Copy the following six lines into the editor. Keep the two tab-separated rows. If the tabs become spaces, replace each separator using **Insert cell separator**.

```text
সভাৰ জাননী
Please bring the register.
Please check the date.
Item	Quantity
Register	2
যোগাযোগৰ ঠিকনা  sample@example.test
```

2. Center the title and apply **Heading**. Select the two lines beginning with “Please” and choose **Numbered list**. Select the two tabbed lines and choose **Table rows**. Put the cursor on the last line and choose **Toggle page break**.
3. Enter `DEMO-01` for the header and `Trial` for the footer. Enable page numbers. Check both sheets, save the editable file, save DOCX, and use the print dialog to save a PDF. Keep copies in a disposable test folder.
4. Use **Finish customer**. Check the empty editor, preview and running labels. Try Undo before reopening the file. Then open the editable copy and compare it with the first preview. In a second trial, enable offline tools while online, wait for confirmation, close the app, disconnect and reopen the same address. Open the saved project explicitly.

| Check | Expected observation | Record |
| --- | --- | --- |
| First page | One centered heading, two numbered lines and one two-column table with four cells | Pass, fail or untested |
| Second page | The last line starts here. The address is exactly `sample@example.test`. | Pass, fail or untested |
| Print and Word | Two pages, repeated header and footer, correct page numbers and legible Assamese. Check browser PDF, Microsoft Word and paper separately. | One result per output |
| Customer change | The next session starts blank. Undo cannot restore the previous session. Check remaining downloads and printer jobs separately. | Pass, fail or untested |
| Reopen and offline | The local project restores both pages and their styles. The offline shell alone opens with no document. | Pass, fail or untested |

Save only the observations and any steps needed to reproduce a failure. Keep customer text, names and device identifiers out of the record. If a character, address or page goes missing, retain the fictional example and fix that case before approving the workflow.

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
| LP-08 | Implemented, device checks pending | Style selections, headings, lists, equal-width tables, margins, running labels, manual breaks and automatic A4 pages. Save and reopen an editable project. Check physical keyboards, printing, screen readers and font shaping. |
| LP-09 | Formatted export implemented, interoperability review pending | Test the browser PDF and structured DOCX in Chromium and LibreOffice. Check Microsoft Word, real printers and installed fonts separately. Page breaks can vary by reader. |
| LP-10 | Deferred for personal devices | Design explicit local recovery with consent, retention, restore preview, deletion, quota and migration tests. Keep it off by default and unavailable in shared sessions. Update privacy notices and storage tests before enabling it. |
| LP-11 | Planned | Offer optional spelling suggestions with explanations, ignore and personal exceptions. Test names, mixed scripts, technical terms and false positives separately. |
| LP-12 | Planned | Expand reviewed entries in stages of 2,000, 10,000 and beyond if needed. Measure memory, typing latency, quality and offline size. Compare a sorted prefix index with the bounded scan before changing algorithms. |
| LP-13 | Partial | Chromium covers current writing, including simulated composition. Chromium, Firefox and WebKit cover guided writing, the word builder and formatted document editing at 360 px. Chromium checks two printed pages. LibreOffice opens the formatted DOCX. Physical Android and Windows, real keyboards, assistive technology, Word and print trials remain. |
| LP-14 | First writing deployment verified | [Writing v34](LANGUAGE-WRITING-RELEASE.md#first-production-reference) went live from 9915ec1 on 20 December 2026. Follow the [update procedure](LANGUAGE-WRITING-RELEASE.md) for each new build. [Issue #88](https://github.com/Rofikali/product-platform/issues/88) remains open for broader scope. |
| LP-15 | Active, highest priority | Deliver local Assamese dictation and evaluate real speech quality under AS-01 to AS-04. English and additional spoken languages follow. The independent writing package keeps its original release scope. |

## Language quality and data handling

- The original 16 keys and new AI-assisted draft entries are stored together in [transliteration.js](../../apps/language-platform/public/transliteration.js). No external dictionary, customer text or remote inference is used. Roman spellings can have several meanings. Each key currently has one built-in output and custom entries take precedence. Aliases may share an output. Display choices group identical outputs.
- Keep one lowercase ASCII key of 1 to 32 letters per row. Validate duplicate keys, Assamese spelling, mark placement and the use of apostrophes. Personal dictionaries retain their separate file format and stricter character checks, with a maximum of 128 entries. Do not import the built-in block as a personal dictionary.
- Word lookup uses a map. Suggestions rank prefixes before nearby spellings, then sort by distance and key. The five related keys are bounded. Inline choices include the exact result when present. Phrase preview performs dictionary substitution only. It conservatively preserves whitespace-delimited groups with address or identifier punctuation, so some adjacent ordinary words may need manual conversion.
- Keep the six examples in [writing-safety.test.js](../../apps/language-platform/tests/writing-safety.test.js) as regressions. The initial tool converted 13 of 22 tokens. These examples informed the vocabulary and cannot measure independent accuracy. Ask two fluent writers to review common words, variants and ambiguities. Record word source, decision and reviewer role without private correspondence. Test unseen phrases from different writers and report correct first choices, correct top-three choices, unknown words, inappropriate conversions and correction time with denominators.
- TXT input is limited to 1 MiB of UTF-8. DOCX supports up to 65,536 UTF-16 units, 4,096 paragraphs, valid XML text and 2 MiB of package data. Check limits near the editor, keep TXT and Print available and preserve the document after an error. Preview phrases are limited to 4,096 input units and 8,192 output units.

## Engineering and verification

Work on a topic branch of Product Platform. Keep the historical source, original repositories, scan receipts and frozen package inputs intact. The static registry includes 18 files and the offline manifest covers 15 paths. Version 31 introduced writing safety. Version 32 added guided documents and the interface switch. Version 33 added the sound preview. Version 34 adds page layout, editable files and formatted exports. For every public change, including a rollback, pick a higher generation in `public/offline-policy.js` and regenerate the manifest. From the root inside Linux use the following commands only while preparing a change.

```sh
cd apps/language-platform
node infra/shell-integrity.mjs --write
git diff -- public/offline-policy.js public/shell-integrity.js
```

Use GitHub Actions for automated acceptance. The actual unified workflow compares committed app paths with the PR base or push predecessor. Its current-source build runs all Language unit tests, integrity and HTTP checks, the unchanged historical Chromium harness against the current files, offline upgrade tests, LibreOffice and the [current writing browser checks](../../tests/product-acceptance/language-current.mjs). Check the candidate log for `LANGUAGE_CURRENT_WRITING_PASS` in Chromium. For each of the three engines require `LANGUAGE_GUIDED_WRITING_PASS`, `LANGUAGE_PHONETIC_WORD_PASS` and `LANGUAGE_PAGE_LAYOUT_PASS`. Check the unit totals, offline upgrade, `LANGUAGE_FORMATTED_PDF_PASS` and `LANGUAGE_FORMATTED_OFFICE_PASS`. The guided journey uses a fresh or reset context and blocks service workers to isolate the UI. Separate Chromium checks exercise the actual offline lifecycle. The separate original-toolchain product workflow tests the imported snapshot. An Accounting-only green run can skip the Language work. Review the exact head, required checks and unresolved conversations, merge only when eligible and check the resulting main run.

For a manual development preview, use the Product Platform checkout inside your existing Ubuntu container. From the repository root with Node available, run

```sh
git rev-parse HEAD
cd apps/language-platform
node infra/serve.mjs
```

Keep the terminal running. Open [the local editor](http://127.0.0.1:8080/) inside the same network namespace. For Chrome on Windows, use a private port forward from the attached development environment to the container’s loopback port 8080. If the local port differs, use the forwarded address. The preview server listens on 127.0.0.1 inside the container, so publishing the container port alone will not reach this listener. Keep the preview private, use fictional inputs and press Ctrl+C to stop it. Follow the [two-page trial](#two-page-trial-for-a-shop-computer-or-phone). For final package acceptance follow the exact-target preview steps in the runbook.

## Evidence and review

- [Writing changes in PR #277](https://github.com/Rofikali/product-platform/pull/277) at `0028884` passed [the unified candidate job](https://github.com/Rofikali/product-platform/actions/runs/50451191817/job/155669483085). That job passed 80 Language tests, the current writing browser check and the generation 30 to 31 cache transition. The six example phrases matched all 22 expected substitutions. Keep independent accuracy claims separate.
- [Guided writing in PR #278](https://github.com/Rofikali/product-platform/pull/278) at `486e0c9` passed [83 Language tests and all three browser journeys](https://github.com/Rofikali/product-platform/actions/runs/50452400598/job/155673283962). The tests covered generation 31 to 32, all four schemas in both languages and a school leave application on three engines. [Merged source](https://github.com/Rofikali/product-platform/commit/dfa0d652ab1bc012beb2fc646a934b6f5a884a94).
- [Sound preview in PR #279](https://github.com/Rofikali/product-platform/pull/279) passed [the integrated v33 job](https://github.com/Rofikali/product-platform/actions/runs/50456752029/job/155686933325) with 87 Language tests, three guided journeys and three word-builder journeys.
- For LP-08 and LP-09, verify the v33 to v34 cache transition and `LANGUAGE_PAGE_LAYOUT_PASS` on Chromium, Firefox and WebKit. Require `LANGUAGE_FORMATTED_PDF_PASS` for browser PDF and `LANGUAGE_FORMATTED_OFFICE_PASS` for the DOCX opened in LibreOffice. Keep the original plain-text path and historical test intact. These checks do not establish physical print or Microsoft Word parity.

### Verified builds on 19 December 2026

Each pair of links opens the corresponding GitHub Actions jobs. For each change, the PR and main produced the same 18-file Language Platform output. The test count is the total for that revision. Each handoff includes the full source revisions and output digest.

| Change | PR checks | Main checks | Language tests | Offline cache | Static bytes |
| --- | --- | --- | ---: | --- | ---: |
| [#277](https://github.com/Rofikali/product-platform/pull/277) Writing and reset | [0028884](https://github.com/Rofikali/product-platform/actions/runs/50451191817/job/155669483085) | [531cf19](https://github.com/Rofikali/product-platform/actions/runs/50452337064/job/155673085939) | 80 | v31 | 112,137 |
| [#278](https://github.com/Rofikali/product-platform/pull/278) Guided documents | [486e0c9](https://github.com/Rofikali/product-platform/actions/runs/50452400598/job/155673283962) | [dfa0d65](https://github.com/Rofikali/product-platform/actions/runs/50455068289/job/155681678503) | 83 | v32 | 135,773 |
| [#279](https://github.com/Rofikali/product-platform/pull/279) Phonetic builder | [e4ffdf5](https://github.com/Rofikali/product-platform/actions/runs/50455523711/job/155683105245) | [c88d7cd](https://github.com/Rofikali/product-platform/actions/runs/50456752029/job/155686933325) | 87 | v33 | 144,323 |
| [#280](https://github.com/Rofikali/product-platform/pull/280) A4 editor and export | [cf31e42](https://github.com/Rofikali/product-platform/actions/runs/50478602185/job/155755530126) | [33811fc](https://github.com/Rofikali/product-platform/actions/runs/50479941243/job/155759600281) | 94 | v34 | 183,457 |

In the first A4 run, normal paragraphs incorrectly occupied a full page. The fix separates the height of a sheet from the height of each paragraph. The regression checks seven short paragraphs on one page, a manual break across two printed pages and a long paragraph that continues without losing text. The three browser engines also reopened an editable file and cleared the customer session. LibreOffice opened a structured two-page DOCX with a table and running labels. Physical print, Word and independent Assamese review remain open.

## Writing workspace UX candidate · 2026-12-25

The current candidate reduces the work needed to understand where to start and how to keep or hand off a document.

- Put the Assamese editor first, make it wider on desktop, and provide more writing room while retaining a responsive, resizable textarea.
- Keep interface language and typing language distinct. Keep Roman suggestions beside keyboard selection.
- Provide six shortcuts: Editor, Character keys, Roman tools, Offline tools, Formatting and A4 preview, and Templates. Keep the original four shortcuts in their existing navigation landmark and place the two new document shortcuts in a second landmark; this preserves the pinned historical browser suite.
- Move the no-autosave and current handover state next to the editable document. The source remains a single plain textarea; text, dictionary drafts, and history are not automatically persisted.
- Group undo/redo, copy/download/print, and file-open actions. Visually separate Clear and Finish customer, while retaining confirmation and the existing reset behavior.
- Add a visible-on-focus skip link, descriptive landmarks, bilingual group names, and responsive action groups. Existing focus rings, forced-colors behavior, native controls, and the independent product brand remain in place.

The candidate keeps the 18-file static registry and 15-path offline contract. It advances the Language writing shell from v34 to v36, leaving v35 for the shared release. The integrity manifest is regenerated from the final assets. Local evidence: all 94 Language tests and HTTP smoke passed; pinned Chromium and offline-update acceptance passed; current writing, guided writing, phonetic word, and page-layout browser journeys passed in Chromium, Firefox, and WebKit. The local product acceptance stopped at the DOCX office check because the bundled LibreOffice crashed during its initial --version call; the office round trip is not claimed as passed. Exact PR checks and review remain pending. No public Worker update, tag, merge, or deployment is implied.

Next review: verify the PR and integrated main checks, run office conversion in a healthy matching CI environment, and ask the owner to review the visible English/Assamese hierarchy on a shared device and a narrow phone. Keep this source UX review separate from publication under #88.

## Inline document formatting · candidate 2026-12-28

The current writing candidate adds emphasis, fixed highlight, device font, point size, paragraph/list styles, alignment, table insertion and page breaks beside the single document field. A4 page setup and preview remain in their own disclosure. Shared-device Clear and Finish stay directly visible in a labelled group, with the existing confirmation and reset behavior. The pinned historical writing smoke remains byte-identical to the main branch; the new browser journey checks the current layout separately.

Public writing assets use cache v39, while the two-site release adapter still reserves v35 for the shared package. Local details, browser evidence, limitations and PR state live in the inline formatting handoff. The candidate is not a hosted release.

## Language Studio M4/M5 local acceptance · 2026-12-31

On the existing writing source at main 23adc1e, the Node 24.23.0 app unit suite passed 94/94 and the tracked current-writing journey passed in Chrome for Testing 159 at 360x800. Tracked guided-writing, phonetic-word and page-layout journeys passed locally in Chromium, Firefox and WebKit under Playwright 1.65.2; Chromium confirmed two printed pages with repeated header and footer.

These results are local candidate evidence only. Exact PR checks and independent review are pending, as are Assamese-speaking user review, Windows/Android and assistive-technology review, office-reader compatibility and physical print. No source, dependency, public asset, cache, CI or deployment changed. See the [M4 handoff](handoff/language-studio-m4-writing-20261231.json) and [M5 handoff](handoff/language-studio-m5-dictionary-document-acceptance-20261231.json).

## Language Studio M7 PWA/offline acceptance - 2026-12-31

On the existing v39 writing package, the pinned Node 24.23.0 shell-integrity and HTTP checks passed. Chrome for Testing 159 exercised opt-in installation, exact cached-byte verification for all 15 shell paths, offline reload with an empty editor, offline writing tools and exports, failed precache, digest rejection, eviction handling, cache removal and recovery. Synthetic document text was not cached.

This is local synthetic evidence. It does not establish a hosted update, installed-profile restart, physical-device eviction, screen-reader, physical print or quantitative performance result. Offline cache is not draft recovery. See the [M7 handoff](handoff/language-studio-m7-pwa-offline-acceptance-20261231.json).

## Trial, cost and stop conditions

Use five independent writers with fictional data. Ask them to write a leave application containing an English email, prepare a two-page notice or meeting record, and export an offline letter with a custom dictionary. Run a second customer session on the same device. Check ctrl/command undo and redo, regular Clear, the personal dictionary, file fields, reopening online and offline, and the print dialog. Compare the printed result and exported text for ৰ, ৱ, ক্ষ, জ্ঞ, vowel signs, numbers and line breaks.

Record only task counts, correction counts, completion time, platform, version and outcome. A proposed trial goal is four of five unaided completions per task. Investigate any changed contact detail, missing export text or recoverable previous-customer content before broader use. Do not upload the documents or collect automatic telemetry.

Estimate benefit using completed jobs per month × minutes saved per job ÷ 60 × the shop's actual value per hour. Subtract actual reprints, support, maintenance and hosting costs. Treat time saved separately from revenue. No paid infrastructure has been introduced. Reassess any service or model cost before adoption.

For a regression, retain the last known-good artifacts, restore affected behavior through a reviewed change, issue a fresh cache generation, rebuild integrity and repeat the affected checks. Never downgrade the cache counter or edit historical evidence. Deployment, release tags and provider changes require a separate decision.
