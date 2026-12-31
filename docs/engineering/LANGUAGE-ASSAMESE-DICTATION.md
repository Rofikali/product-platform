# Assamese speech to text

**Speak in Assamese, correct the draft, then add it to a document.** The separate local speech edition uses the Language Platform editor, so the character palette, Roman suggestions, guided documents, A4 formatting, undo and exports remain available. The English interface changes the labels. The recognizer currently handles Assamese only.

**Updating the public site?** Use the [writing release guide](LANGUAGE-WRITING-RELEASE.md). The first public build was writing v34 only. The speech build below remains a separate preview.

## Voice-first workspace UX candidate · 2026-12-26

See the [voice-first workspace handoff](handoff/language-voice-first-workspace-ux.json). This local review candidate presents one path first: load the Assamese model, speak, then review and insert. The existing editable document remains below the speech panel. WAV files, scoring and model details use native disclosures; character palette, templates, formatting, Roman tools and the rest of the editor stay available under **More writing tools**. Roman word suggestions stay available with the document.

This work changes only the separate speech edition assembled by `infra/dictation/edition.mjs`. It does not alter `apps/language-platform/public/`, the microphone-free writing package, its 18-file/15-path offline contract, its v36 cache, or any Worker. The local port 8091 preview reports the byte size of the pinned local model and runtime assets. It is not a hosted or release check.

**Phone microphone:** the Record action uses the microphone on the device whose browser opened the speech page. On your Windows Chrome preview it asks for the Windows computer's microphone. To use an Android or iPhone microphone, open the speech site on that phone in a supported browser, grant microphone permission and tap Record; the page must be on HTTPS (or that same phone's localhost). The Docker preview at 127.0.0.1 is private to the Windows browser and cannot be opened as 127.0.0.1 from a phone. A real phone test therefore needs an approved HTTPS preview origin; do not use a public tunnel for this candidate.

### Sustainable funding hypotheses

No revenue or demand data is available, so do not project income. First learn whether Assamese writers, students, teachers, coaching centers and print shops return to use the tool and which jobs they need most. The model download is about 230 MB, so measure load completion, repeat use and bandwidth before scaling a public voice origin.

Possible later experiments are sponsor-supported lessons or exam-practice pages, a school/coaching-center practice pack, or carefully placed ads outside the editor and microphone flow. Ads add privacy disclosures and placement obligations. Any paid service or monetization code needs separate owner and policy approval; this candidate adds none. Measure aggregate task completion and model errors without collecting document text or audio.

## Near-live phrase draft · candidate 2026-12-27

During microphone recording, a local pause detector looks for at least 0.25 seconds of voice and then 0.9 seconds of quiet. It sends that finished phrase to the existing on-device CTC model while the microphone keeps recording. The result is appended to a read-only draft so the speaker can see it before pressing Stop. Stop waits for any queued phrase, then unlocks the complete draft for correction. Insert remains explicit and is the only action that changes the document. The three-step strip highlights the current Load, Speak or Review stage and marks it with the aria-current step attribute. The idle speech screen also offers a direct jump to the same document for keyboard typing. Hide that link during capture and review to avoid switching context mid-task. On narrow screens the stage rail stays horizontal. The required first-load estimate stays visible; optional model caching and removal are behind a collapsed storage disclosure.

This is phrase-at-a-pause transcription, not word-by-word streaming. The current ONNX model takes a complete audio buffer for each inference. Phrase boundaries can split context. The more sensitive detector accepts quieter input; if it emits no live phrase, Stop submits the bounded capture once. This fallback may include background noise, so all output remains a review-only draft. Treat interim words as a rough draft. No Web Speech API or remote audio service is used. Cancellation clears pending speech and terminates an inference worker when a phrase is in flight.

The local pause detector and the same-browser model path need testing with real Assamese speakers, varied speaking rates, room noise and phone microphones. Chromium fake microphone checks prove the UI path only, not recognition quality or real-device performance.

## Kotha-Lipi narrow-screen and live-preview follow-up · candidate 2026-12-30

The separate studio edition now wraps its subtitle within the mobile header; the measured header height continues to position the task rail and script drawer. The browser regression replays Quick Tools → conjunct insertion → Undo → Redo → close → typing-mode changes, then checks 320, 360 and 390 px. Preview updates after direct text edits and the existing edit history. The speech bridge also refreshes it after Finish customer, whose existing writing handler clears the editor without an input event. Preview output is assigned as text so markup-like user text remains inert. Copy, TXT, DOCX, print and customer reset remain on their existing handlers.

Focused Node checks passed 13/13 and an installed-Chromium UI smoke passed this flow plus preview-safe text, export and reset checks. The existing Node 24.23.0 model-backed browser workflow has since passed locally with hash-verified model/runtime files, generated eSpeak NG Assamese audio, real WASM inference, Chromium fake microphone, review-before-insert, reset/privacy and the static 49-file/24-part package checks. The local synthetic fixture produced 31 word edit errors over 11 reference words and 60 character errors over 52 characters. Exact PR #302 CI also passed its fixed 24-clip FLEURS smoke with 123/431 word errors, 248/2791 character errors, 0 empty and 1 exact. No accepted product-quality threshold exists; these synthetic and limited-corpus results do not establish real-speaker, dialect, device, noise or real-microphone performance. The writing package, 18-file/15-path contract, cache and Worker remain independent. See the [dated handoff](handoff/kotha-lipi-mobile-preview-20261230.json).

## Run in Ubuntu

Use the Product Platform checkout inside your existing Ubuntu container. Use Node 24 and GNU tar. Keep at least 500 MB of free disk space for preparation and additional free memory for inference. Run these commands from the repository root.

```sh
node apps/language-platform/infra/dictation/assets.mjs --prepare
node apps/language-platform/infra/dictation/preview.mjs
```

The first command downloads and verifies approximately **230 MB** of model, vocabulary and runtime files under `~/.cache/language-platform/assamese-v1`. It contacts Hugging Face and the npm registry. It reuses verified files. The second command reads those files locally and starts the preview. On subsequent visits run just the second command. Keep this terminal open and stop it with Ctrl+C when finished.

Open [the speech editor](http://127.0.0.1:8091/) in the same network environment. For Windows Chrome, attach the development environment to Ubuntu, forward its loopback port 8091 privately to local port 8091, then open that address in Chrome. Use the same port on both ends. The server listens only on 127.0.0.1 and checks the Host header. A container port mapping by itself cannot reach this listener. Do not expose it over a public tunnel.

## Static site review

The [static packaging record](handoff/language-static-assamese.json) covers two separate Workers Static Assets packages. The writing site stays microphone-free, uses the same 18 files and 15 offline paths, and needs no model download. The experimental speech site adds dictation to that editor. Give it its own origin. Sharing an origin with the writing service worker risks a stale shell, conflicting microphone rules and mixed caches.

Run in Ubuntu with Node 24 and GNU tar from the repository root. Both commands require fresh output directories. Use temporary storage outside the checkout. For writing alone, stop after the first build.

```sh
review="$(mktemp -d)"
node apps/language-platform/infra/dictation/build-static.mjs writing "$review/writing"
```

For speech, allow additional disk space for a second copy of the model and sufficient free RAM to initialize ONNX. The preparation command uses the network and reuses verified files.

```sh
node apps/language-platform/infra/dictation/assets.mjs --prepare
node apps/language-platform/infra/dictation/build-static.mjs speech "$review/speech" --preview
```

Forward container loopback port 8092 privately to the same local port, as for 8091 above. Open [the static speech preview](http://127.0.0.1:8092/). This serves the files read back from disk, with the generated speech policy. Ctrl+C stops it. Omit `--preview` for a build only. Each output has a `public/` directory, an assets-only `wrangler.json` with routes disabled and a separate `review.json` inventory. Keep the two parent directories private. Do not commit generated files or upload the model to Actions artifacts.

The build checks [Cloudflare Free limits](https://developers.cloudflare.com/workers/platform/limits/) of 20,000 files and 25 MiB per file, including the hidden policy file in the count. It uses 24 model parts of at most 8 MiB each. Only the three browser runtime files are extracted from the archive. The build reassembles the hash from the ordered disk bytes and compares it with the pinned model SHA-256. The browser verifies each part against the generated module before passing one contiguous byte array to ONNX. This detects damage and mixed versions. Trust in the JavaScript and pinned inputs still depends on source review and the hosting origin.

### Check a speech download

1. Open the speech site and type a sentence before loading the model. The browser should request neither model parts nor microphone access.
2. Choose **Load Assamese model**. The displayed size covers the uncompressed model, tokenizer and selected runtime assets. Watch verified parts advance. Cancel, then retry. The editor must keep your text. A failed part must never produce a draft.
3. To reuse model parts, check **Keep only the model in this browser for future sessions** before loading. This is opt-in each time. Only verified public model parts enter Cache Storage. Model loading can continue without persistence if storage is unavailable. The browser may evict files. The runtime and editor still require the site.
4. Choose **Finish customer** after verifying the exported document. This ends the session and resets the checkbox. The saved model remains. Close other speech tabs and choose **Remove saved model** to clear this site's model cache. This does not remove the separate Ubuntu preparation cache.
5. Verify the same synthetic WAV in the original preview and the static preview. Inspect GitHub Actions for both LANGUAGE_STATIC_PASS summaries and AS_STATIC_WASM_PASS. These use loopback Chromium. Repeat on real Windows and Android hardware, checking loading time, memory, low storage, cancellation, a real microphone and correct draft insertion.

### Release boundary

Keep the [review and rollback procedure](FOUR-SITE-PUBLICATION-RUNBOOK.md) and [issue #88](https://github.com/Rofikali/product-platform/issues/88) for the actual writing release. The standalone writing copy is a preflight. Compare its 18 paths, sizes and hashes with the selected final writing target. The combined registry still contains four sites. The speech review package has no assigned production Worker. It does not replace any of those targets.

Before distributing the speech package, verify model attribution and runtime notices, review operator and privacy wording for hosted file requests, approve a distinct HTTPS origin and test actual edge headers, JavaScript and WASM MIME types, missing-file behavior and memory on supported devices. Keep the last accepted package and its hashes for rollback. Revert a failed review change through a PR. Do not reuse an earlier target approval. No deployment, paid service, remote inference, cross-origin fallback or automatic release is part of this build.

## Dictate a sentence

| Assamese control | English control | What to do |
| --- | --- | --- |
| অসমীয়া মডেল সাজু কৰক | Load Assamese model | Load the model from the local computer. Wait for the ready message. |
| ৰেকৰ্ড কৰক | Record | Ask the speaker first. Allow microphone access when prompted. Say one short sentence. |
| ৰখাই শেষৰ খচৰা চাওক | Stop and review | Pause briefly to see phrase drafts while recording. Stop to edit the complete draft. The recording limit is 30 seconds. |
| খচৰা পৰীক্ষা কৰি শুধৰাওক | Review and correct the draft | Compare the draft with what was said. Correct mistakes, especially names, negation, dates and amounts. |
| লিখনীত সুমুৱাওক | Insert into document | Place the cursor in the document, then insert. Replacing selected text asks for confirmation. Undo reverses one insertion. |

Try **মই আজি বজাৰলৈ যাম।** Then try **সভা সোমবাৰে পুৱা দহ বজাত হ’ব।** Check the day and time carefully. Typing remains available at every step. The speech draft is separate from the document and will only appear in an export after insertion.

**Already have a recording?** Load the model, choose **Or choose a WAV file**, and select a 16-bit PCM WAV file. Supported duration is 0.25 to 30 seconds, at 8–48 kHz in mono or stereo. Phone M4A, MP3 and compressed WAV files require conversion first. File transcription does not request a microphone.

Use **Formatting & A4 preview** to style the result. Use **Save editable file** to continue editing later, DOCX for an office suite, print for a PDF, or TXT for plain text. Review the saved copy. See the [writing and export guide](LANGUAGE-PLATFORM-ROADMAP.md#format-print-and-reopen-an-a4-document).

## Before handing the computer to another customer

- Cancel or switch away during recording to stop capture and discard the pending input. A browser permission dialog may remain visible after cancellation. Dismiss it. Late streams are stopped.
- **Finish customer** clears the speech draft, reference, worker, microphone, document and undo history in the current tab after confirmation. It leaves the verified model cache available for the next session.
- Check saved files, clipboard, other tabs, printer jobs and site permissions separately. The microphone permission is controlled by the browser. Do not rely on closing a tab as proof of secure erasure.
- The application processes speech in a browser worker and accepts no audio uploads. No automatic cloud fallback, document storage, audio archive or analytics are included. Browser extensions, device services and operating-system behavior remain outside this application's control.

## Understand recognition errors

Open **Measure recognition errors** and enter the words actually spoken. Corrections in the draft do not change the original hypothesis used for scoring. Only the operator sees this comparison. A blank reference has no score.

For each score, count the fewest insertions, deletions and substitutions needed to transform the reference into the recognized text. Divide by the number of reference units. The word unit is a whitespace-separated token. The character unit is a Unicode code point, including spaces and punctuation. No spelling, numeral, case or punctuation normalization is applied to the inputs by the scorer. Extra words can push a rate over 100%. A low character error rate can still hide an incorrect amount or a missing negative.

### Evidence and limitations

The [initial benchmark](https://github.com/Rofikali/product-platform/actions/runs/50484056062/job/155772154859) used 12 distinct Assamese prompts from the FLEURS development split. The reference is its supplied transcription field, column four. We chose the first eligible recording for each prompt, up to 16 seconds each. Rates pool edits and reference units across the clips.

| Browser experiment | Word edits / words | Character edits / code points |
| --- | ---: | ---: |
| Model's normal 16 kHz float input | 58 / 207 (28.0%) | 119 / 1,384 (8.6%) |
| 0.97 pre-emphasis | 59 / 207 | 120 / 1,384 |
| 0.97 pre-emphasis and 10× gain | 59 / 207 | 117 / 1,384 |
| 32,768× gain | 57 / 207 | 116 / 1,384 |

The small differences do not justify changing the published input scale. Keep the normal input and test on fresh speakers. One synthetic eSpeak NG sentence produced 31 word edits for 11 reference words. Use that synthetic check to exercise the pipeline. It is a poor proxy for conversational quality.

The **Assamese dictation** workflow runs the original seven Node checks, static packaging and integrity checks and the real WebAssembly model in Chromium, including generated speech through a WAV file and a simulated microphone. Checks include permission denial, late permission delivery, tab hiding, cancel, review, replacement cancellation, undo, redo, customer handover and the observed request allowlist. CI uses only a synthetic microphone.

The evaluation step on PRs and manual runs uses a separate set of **24** distinct prompts from the FLEURS Assamese test split. It takes the first eligible recording of each prompt up to 16 seconds, converts to 16 kHz mono PCM16 with SoX, then selects it in the editor. No reference is supplied to the model. Look for `AS_FLEURS_TEST` in the job for aggregate counts, elapsed time and audio duration. The fixed sample tests regression and is too small to predict a customer's experience. Future algorithm choices require fresh test material. The benchmark downloads stay in the temporary runner. No audio files or transcriptions are retained as artifacts.

## Model and runtime

| Input | Source and identity |
| --- | --- |
| Speech model | [AI4Bharat IndicConformer](https://huggingface.co/ai4bharat/IndicConformer), converted to ONNX INT8 by the [Assam AI Initiative](https://huggingface.co/aaiiaxom/indicconformer-assamese-onnx-int8/tree/171389d94c147c2af165ba2e34e52c1d6457e0c0). The conversion card identifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No further weight changes here. |
| Inference runtime | [Microsoft ONNX Runtime Web 1.24.3](https://www.npmjs.com/package/onnxruntime-web/v/1.24.3). The server reads three browser files from the verified archive. No npm lifecycle script runs. |
| Evaluation audio | [Google FLEURS Assamese](https://huggingface.co/datasets/google/fleurs/tree/4683b04af03d2d9549064c7d72060a9a94bb6046/data/as_in), Conneau et al., [FLEURS](https://arxiv.org/abs/2205.12446), CC BY 4.0. Selected clips are converted temporarily for evaluation. |
| Authoritative pins | [Model, vocabulary and runtime](../../apps/language-platform/infra/dictation/assets.mjs) and [workflow inputs](../../.github/workflows/language-dictation.yml). Recheck publisher, integrity, license, attribution and third-party notices before any redistribution. |

The model includes its own spectral frontend. It accepts 16,000 mono float samples per second plus an int64 length. The worker selects the 256 Assamese entries and blank 5,632 from 5,633 scores per frame, collapses consecutive repeats, removes blanks and converts tokenizer boundaries to spaces. There is no machine translation or dictionary rewriting. Each phrase is processed after capture. This is not streaming dictation.

The [local preview](../../apps/language-platform/infra/dictation/edition.mjs) composes the editor and a local-only speech panel in memory. The standard public package remains at 18 files with an offline generation of v34 and microphone access denied. The speech preview has its own port, permission policy and WebAssembly support. It has no service worker. Switching from one edition to the other requires saving a copy first.

## Troubleshooting

| Observation | Next action |
| --- | --- |
| Only typing tools appear | Check the server command and port 8091. Port 8080 runs the writing-only preview. |
| Download fails | Check connectivity and free space. Repeat preparation. Do not disable the integrity check. |
| Model fails to load | Confirm the server is running. Use current desktop Chrome and close other memory-intensive tabs. |
| Microphone unavailable | Check site permission and the selected input, close other recording tabs, or use a supported WAV. |
| Wording is wrong or missing | Try one speaker in a quieter room. Check the microphone level. Correct the draft manually or type instead. |

## Next acceptance decisions

1. **Assamese first.** With consent, measure different accents, spontaneous speech, noisy shops, short statements, addresses, numerals, names, English insertions and silence. Separate speakers between tuning and evaluation. Track corrections per task, time to a usable document, latency and peak memory. Report mistakes involving dates, names, amounts and negation separately. Keep private speech and transcripts off GitHub.
2. **Physical devices.** Check a Windows microphone and a real Android device. Check low memory, revoked permissions, interruption by a call, cancelling an outstanding prompt, offline startup after preparation, and the next customer session. Record device class and aggregate outcomes only.
3. **English second.** Select an English model after the Assamese trial. Add a separate model profile with its own vocabulary, decoder checks, resource limits and results. Preserve Assamese as the first choice. More spoken languages follow the same process.
4. **Release.** Resolve attribution, updated notices, distribution size, performance, browser and rights review before publication. The existing release gate [#88](https://github.com/Rofikali/product-platform/issues/88) remains separate. For rollback revert the speech changes through review and verify the original writing package and headers.
