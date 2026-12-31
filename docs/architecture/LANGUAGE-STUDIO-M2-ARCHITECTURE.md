# Language Studio M2: architecture and migration foundation

Date: 31 December 2026
Status: architecture assessment candidate; exact PR checks and independent review pending
Baseline: M1 specification commit c3ff83acd4bf6db8b5b11adb5c7757b49027172e, layered on the M0 rebaseline of main e762aaa82ad91d985cb2288a48ec91a399da0b35.

## M2 decision

Keep the current static writing edition and the isolated local speech edition as the product architecture. This milestone establishes a requirement-to-code map, the workspace and release boundaries, and an evidence-gated migration plan. It does not create a Nuxt app or a second implementation.

The Nuxt scaffold proposed in the original planning prompt is deferred by the active Product Platform policy. There is no measured product or engineering problem that justifies changing the writing package, dependency graph, offline lifecycle, CI, and release evidence. A framework decision can be reopened only through the concrete gates below.

## System context

```mermaid
flowchart LR
  Visitor[Visitor browser] --> Writing[Writing edition<br/>static public package]
  Writing --> Editor[Single editor and session state]
  Editor --> Modules[Existing text, keyboard,<br/>dictionary, document, export modules]
  Writing --> Shell[Explicit asset registry<br/>and integrity checked cache]
  Writing -. user initiated .-> Export[TXT, DOCX, browser print/PDF]
  Voice[Kotha-Lipi voice edition<br/>separate static preview/origin] --> Editor
  Voice --> Model[Verified local model and runtime]
  Voice --> Mic[Optional microphone capture]
  Mic --> Model
  Model --> Draft[Reviewable speech draft]
  Draft -. explicit insertion .-> Editor
```

The voice side reuses the writing editor source when composing a review package, but its assembled files, microphone policy, model/runtime, tests, headers and release path remain separate. The diagram describes intended client-side data flow; it is not proof of hosted behavior or device erasure.

## Requirement-to-component map

| M1 requirement | Current implementation boundary | Current evidence and open acceptance |
|---|---|---|
| LS-R01: start writing without an account | `public/index.html` and `public/app.js`; browser session only | Existing product and browser checks; first-time user task review remains open |
| LS-R02: preserve Assamese Unicode and edits | `public/text.js`, `public/keyboard.js`, `public/transliteration.js`, editor history in `public/documents.js` and `app.js` | Unicode, history and transliteration tests; independent language review remains open |
| LS-R03: independent interface, keyboard and document language | Controls in `index.html`, state and presentation in `app.js`, keyboard mappings in `keyboard.js` | Existing unit/browser coverage; current-device behavior remains open |
| LS-R04: explicit, reviewable suggestions and templates | `transliteration.js`, `document-templates.js`, `document-search.js`, `documents.js`, and `app.js` | Guided draft, dictionary, preview, history and search tests; wording review remains open |
| LS-R05: honest exports | `documents.js`, `docx-export.js`, explicit TXT/download and browser print flows | Export tests and synthetic Office checks exist; named external readers and physical print remain open |
| LS-R06: shared-device handover | Explicit Finish customer/reset flow in `app.js` and session/history helpers | Reset tests exist; user comprehension and operating-system cleanup are not proven |
| LS-R07: privacy and persistence boundary | Writing edition stores document/dictionary state in the current tab; no autosave path | Static and closure checks exist; hosted request and physical-device review remain open |
| LS-R08: generation-safe shell offline behavior | `static-assets.js`, `offline-policy.js`, `shell-integrity.js`, `sw.js` | 18 public assets, 15 shell paths, v39; synthetic Chromium update/eviction checks pass, installed-profile review remains open |
| LS-R09: local review-first Assamese speech | `infra/dictation/` capture, worker, model verification, review and explicit insertion path | Automated and synthetic model checks are tracked separately; device and real-speaker acceptance remains open |
| LS-R10: speech quality before claims | Evaluation helpers and documented test workflow in `infra/dictation/` | Existing fixed corpus is a regression sample, not user-quality evidence; approved thresholds and held-out speakers remain open |
| LS-R11: keyboard, zoom and assistive technology | Semantic controls across the current HTML/CSS/JS app | A full keyboard, screen-reader, contrast and 200% reflow study has not been run |
| LS-R12: keep writing and voice origins independent | Writing registry/closure and the separate dictation static build | Current source boundary is checked; voice publication and separate-origin review remain gated |

This is a traceability map, not a claim that every requirement has passed product acceptance.

## Components and data boundaries

| Boundary | Source of truth | Allowed flow | Explicit limit |
|---|---|---|---|
| Writing document | One editor in the current tab | User edits, same-history insertion, explicit export | No account, automatic document save, cloud draft, or document-content analytics |
| Dictionary and previews | In-tab application state | User-selected import draft, apply, preview, explicit export | No silent activation or persistence |
| Writing shell | Explicit static registry and generated integrity data | Listed same-origin files; one cache generation | Model/runtime files and dictation UI are excluded |
| Speech draft | Separate speech-edition state and local inference worker | Optional microphone or supported local WAV, then review and explicit insert | No remote audio fallback; do not claim streaming or transcription quality from a waveform callback |
| Generated files and releases | Candidate review output and release registry | Hash-checked review, exact checks, separate owner/release gates | Generated files stay out of source and CI artifacts where the runbook requires |

Application-level local processing does not control browser extensions, OS clipboard/history, downloads, printer queues, hosting metadata, or device-level erasure. A separate origin and verified model bytes do not constitute a hostile-code sandbox.

## Build, test, and release topology

- The source of the writing edition is `apps/language-platform/public/`; its registry and shell integrity are explicit. No app-level dependency list or script is declared in `apps/language-platform/package.json`.
- Existing app behavior is implemented with browser HTML, CSS, JavaScript modules and Web APIs. The main editor coordinator imports the text, keyboard, transliteration, document, template, search and DOCX modules.
- The speech edition lives under `apps/language-platform/infra/dictation/`. Its local build composes a review package and prepares separately verified model/runtime assets. Do not copy those generated assets into the writing package.
- Existing product unit tests, static integrity/HTTP checks, writing-closure validation, browser acceptance and root unified acceptance have distinct roles. A passing unit suite does not replace exact PR/main checks or field acceptance.
- Public writing changes must preserve the listed package and advance the offline generation with regenerated integrity. Voice changes stay in the separate package and do not by themselves change the public writing generation.
- Publication, voice-origin approval, Worker changes, rollback and release tagging remain separately gated under the current release instructions and issue #88.

## Migration feasibility

| Option | Fit now | Cost and risk | Decision |
|---|---|---|---|
| Continue the static browser app | Preserves tested source, shell contract, offline lifecycle and current release process | Requires keeping module boundaries understandable and adding evidence beside changes | Selected |
| Incrementally improve an existing module or extract a proven shared primitive | Possible when a repeated need or defect is demonstrated | Needs call-site parity, reverse-dependency CI, compatibility and rights review | Eligible only for a concrete case |
| Start a parallel framework implementation | Adds a second source of truth before a parity need is known | Duplicates features, tests and release paths; creates drift | Deferred |
| Replace the writing app with Nuxt | Possible only after reviewed successor policy and parity evidence | Changes dependency, build output, routing, cache/integrity, CI, accessibility and publication assumptions | Not authorized by this milestone |

### Reopen gates for a framework migration

1. **Problem evidence:** name a user-facing or maintainability failure in the current app and measure its frequency or cost. A preference for a framework is not enough.
2. **Successor policy:** obtain review for the exact product paths, workspace/dependency impact, release contract and retained historical evidence before adding framework source.
3. **Parity contract:** map all LS-R01..LS-R12 and current supported behavior to candidate routes, modules, schemas, tests and rollback. Include explicit insertion/history, reset, privacy, export and writing/voice separation.
4. **Dependency and architecture review:** prove exact pins, lock/workspace/catalog changes, license/notices, build output, browser support, service-worker behavior and failure recovery. No lifecycle or native build expansion.
5. **Candidate acceptance:** demonstrate old/new behavior against the same synthetic cases, current browser suite, 18-file/15-path writing contract, byte integrity, offline upgrade/recovery, and relevant browser/device/accessibility checks. Keep private user content out of evidence.
6. **Release decision:** require exact applicable PR checks and review, exact intended main checks, owner acceptance, and the existing separate release authorization. A passing prototype is not permission to publish or replace the current Worker.

Do not build a parallel application to prove this plan. If a gate is not met, improve the selected static source and retain the established contracts.

## M2 exit record

- [x] Existing writing and voice source boundaries are mapped.
- [x] M1 requirements point to implementation boundaries and evidence gaps.
- [x] The exact public writing registry, offline paths, cache generation and release separation are recorded.
- [x] Migration options and evidence gates are explicit; no duplicate app or dependency was introduced.
- [ ] Exact PR checks and independent review are still required for this documentation candidate.
- [ ] User, assistive-technology, physical-device, real-speaker, external-reader and physical-print acceptance remain open product gates.

M2 is complete as an architecture and migration foundation for the existing static product. It does not claim the original prompt's Nuxt scaffold/build exit; that implementation is deferred by the active workspace policy until its prerequisite gates are met.
