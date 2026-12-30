# How to update and release Language Platform writing

**For the owner, maintainers and the next agent** · 20 December 2026 · [Source](../../apps/language-platform) · [Roadmap](LANGUAGE-PLATFORM-ROADMAP.md) · [Release gate #88](https://github.com/Rofikali/product-platform/issues/88)

**A merge updates GitHub. The public writing site changes when an approved package is deployed to the existing Cloudflare Worker.** There is no automatic Git-to-production deployment in this setup. Routine updates keep the same address. A GitHub Release is a separate, optional record.

| Start here | Continue with |
| --- | --- |
| I fixed a word, layout or export | [Edit](#1-edit-in-ubuntu) → [test and merge](#2-test-and-merge) → [build](#3-build-from-the-verified-commit) |
| My change is already on main | [Pin the commit](#3-build-from-the-verified-commit) → [compare targets](#4-compare-the-final-target) → [approve](#5-approve-one-deployment) |
| I have the approved folder | [Upload](#6-update-the-existing-worker) → [verify](#7-verify-production) → [record](#8-record-the-release) |
| The site is broken or shows old content | [Recovery and rollback](#9-recover-from-a-bad-update) |
| I am taking over the project | [Next actions](#10-next-actions) · [Handoff](handoff/language-writing-release-guide.json) |

## Decide whether to publish

| What changed? | What to do |
| --- | --- |
| Repository docs, tests or CI only | Review and merge. Leave the offline generation and production alone when served files and settings are unchanged. |
| A visible label, dictionary entry, editor, style, export, notice, header or any other file under `apps/language-platform/public/` | Raise the offline generation, regenerate integrity and verify the whole package. Publish all approved files together even for a one-line fix. |
| Packaging, shared dependencies, target configuration or routing | Compare actual output and settings. Recheck any affected product. If writing assets change, follow the public-change path. A settings change needs its own review even if file hashes match. |
| Speech preview only | Follow the [dictation guide](LANGUAGE-ASSAMESE-DICTATION.md). Keep model, microphone, runtime and speech cache separate. Recheck writing if editor files are shared. |
| Another product only | Use that product’s procedure. Leave the writing Worker untouched. |

### Kotha-Lipi speech edition boundary · 2026-12-30

The narrow-screen studio and live-preview follow-up changes only the separate speech edition under apps/language-platform/infra/dictation/. A requested feature-branch push is not permission to merge or publish. Do not upload these assets to the existing writing Worker. Issue #88 is closed for its stated two-site release scope, which does not include this speech edition. Speech still needs its own approved origin and release path, exact-main checks, owner-approved environment, target confirmation and public byte readback before any future upload. See the [local dictation guide](LANGUAGE-ASSAMESE-DICTATION.md) and [handoff](handoff/kotha-lipi-mobile-preview-20261230.json).

### First production reference

The owner reported completing rights, privacy and physical-device checks and approved **only this writing build**. The underlying private review record was not independently inspected. [Issue #88](https://github.com/Rofikali/product-platform/issues/88) covers broader release work. Its remaining checks and approvals still apply to their respective scopes.

| Item | Verified baseline on 20 December 2026 |
| --- | --- |
| Source | [PR #283](https://github.com/Rofikali/product-platform/pull/283) · [9915ec170d9fb4b7a7221fc4b265b49c339a48e9](https://github.com/Rofikali/product-platform/commit/9915ec170d9fb4b7a7221fc4b265b49c339a48e9) |
| Main checks | [94 writing tests and browser checks](https://github.com/Rofikali/product-platform/actions/runs/50602229820/job/156139583244) · [11 dictation checks and static packages](https://github.com/Rofikali/product-platform/actions/runs/50602229853/job/156139583053). Counts describe that commit. |
| Production | Workers Free, static assets only, Worker `language-platform`, manual dashboard upload. Read the current URL and active version in the owner’s dashboard before each update. |
| Package | 18 files, 183,457 bytes including `_headers`. 15 offline paths. `language-platform-shell-v34` identifies the offline cache. |
| Static tree SHA-256 | `d94a61a97aba20a600a4d2e237c54431da0452817523906f92a07df756e439ad` |
| Writing review.json SHA-256 | `0e5fc3ed64631e9b4d7c8dbf50923a56feeb1919cea4a6c3189dc9b8efb33999` |
| Online observations | 17 served files matched, all six configured headers matched and six hidden or missing paths returned 404. Roman selection, interface switching, customer reset and offline enable/remove passed. A disconnected production restart remains to be recorded. |

The site is public to anyone with its address. `noindex, nofollow` requests search-engine exclusion and provides no access control. Keep all support notices and the microphone restriction in place. Keep account details, real origins, approval records, logs, archives, target receipts, customer files and credentials outside public Git and PR comments.

### Writing workspace UX candidate · 2026-12-25

Candidate source is based on Product Platform 24fe64b74893fc578dc74ce9f714e3dff78bcd3c, on branch ux/language-writing-workspace-20261225. It keeps the standalone Worker and its settings unchanged. The editor hierarchy, shortcuts, action groups, and handover cues changed under apps/language-platform/public/; the static inventory remains 18 files with 15 offline paths. Cache v36 is selected because v35 is reserved for the shared release. The generated integrity manifest matches v36.

Local Docker evidence: 94 Language tests, HTTP smoke, the pinned Chromium browser smoke and offline-update smoke passed. Current writing, guided writing, phonetic word, and page-layout journeys passed in Chromium, Firefox, and WebKit. The acceptance runner then failed before its DOCX office conversion because the container’s bundled LibreOffice crashed on the initial --version command with DeploymentException; do not report the office round trip as passed. Exact PR CI and review remain pending. This is a source candidate only; it does not update Cloudflare, create a tag, authorize a release, or change issue #88.

See the [workspace UX handoff](handoff/language-writing-workspace-ux.json) for decisions and follow-up.

## 1. Edit in Ubuntu

Make changes in **Product Platform**. Preserve the historical import. On Windows 11 start Docker Desktop, start your Ubuntu 24.04 container and attach VS Code to the running container. Run Bash inside Ubuntu. Use the repository’s pinned toolchain (Node 24.23.0 and pnpm 12.26.0 at this baseline). Check the current workflow if the pins have moved. No Windows development install is required.

For a first checkout only, run `git clone https://github.com/Rofikali/product-platform.git` and `cd product-platform`. For an existing checkout open its root. Check `git remote -v` privately. Stop if the source or working tree is unexpected. Preserve unfinished work in its own branch. Use a new branch name for each change.

```bash
git status --short
git fetch origin
git switch -c fix/language-writing-word origin/main
node --version
```

| Task | Start in `apps/language-platform/public/` |
| --- | --- |
| Roman word or spelling | `transliteration.js`. Check aliases and personal dictionary precedence with a fluent reviewer. |
| Guided form or wording | `document-templates.js`, `index.html` and `app.js`. Test both languages, preview and insertion. |
| A4, DOCX or appearance | `documents.js`, `docx-export.js` and `style.css`. Open the exported files and print a test. |
| Offline or security change | `offline-policy.js`, `offline.js`, `sw.js`, `static-assets.js` and `_headers`. Review cache scope and all headers. |

**Example** — A corrected spelling changes served JavaScript. Add a regression in `apps/language-platform/tests/`. Update `CACHE_NAME` in `public/offline-policy.js` to a fresh generation higher than the branch base and any previously issued build. Use `v35` only if `v34` is still the latest. Recheck after concurrent merges. Then run from the repository root.

```bash
node apps/language-platform/infra/shell-integrity.mjs --write
git diff -- apps/language-platform/public
git diff --check
node apps/language-platform/infra/serve.mjs
```

Forward the container’s **loopback** port 8080 privately using VS Code **Ports → Forward a Port**. Open the forwarded local address in Windows Chrome, usually [localhost](http://127.0.0.1:8080/). Docker port publishing alone cannot reach a process bound to container loopback. Stop with Ctrl+C. Do not expose a public tunnel. A phone’s localhost points to the phone.

Never edit generated hashes by hand. Regenerate after the final public edit. A new file needs a deliberate change to the asset list, offline policy, package checks, tests and rights inventory. Do not silently expand the current 18-file contract.

## 2. Test and merge

1. Use invented documents. Try `moi` with **Roman suggestions**, select `মই`, switch the interface twice, create a guided document and undo an insertion. Test the specific bug before and after the fix. Follow the [two-page trial](LANGUAGE-PLATFORM-ROADMAP.md#two-page-trial-for-a-shop-computer-or-phone).
2. For implementation work update `README.md`, `AGENTS.md`, `skills.md` and `next.md`. Add a new dated JSON record using the [handoff schema](../../scripts/engineering-continuity.mjs) and a unique filename under `docs/engineering/handoff/`. Describe evidence, risks, recovery and the next acceptance decision. Keep historical records intact.
3. Stage only the intended files. Review the staged diff, new tests, notices, manifest and cache change. Commit and push your branch. Open **GitHub → Pull requests → New pull request** against `main`. Include the user-visible change, testing, release impact and rollback.
4. Review **Files changed** and **Checks** on the final revision. Resolve conversations, obtain required review and merge only when eligible. If the head or base changes, refresh checks for that candidate. After merging open **Actions** for the resulting **push to main** and record its full SHA, jobs and evidence. A PR merge simulation can have a different commit.
5. For writing changes, inspect the actual unified workspace job on current sources. Check unit results, offline upgrade, browser writing, guided forms, phonetic suggestions, layout, PDF and Office evidence in the [verification guide](LANGUAGE-PLATFORM-ROADMAP.md#engineering-and-verification). Confirm all required replay jobs. Check [Assamese dictation](../../.github/workflows/language-dictation.yml) for both `LANGUAGE_STATIC_PASS` records and `AS_STATIC_WASM_PASS` when triggered. Copy the **writing** receipt hash. A docs-only change can skip that workflow. A skipped Language job proves nothing about a changed editor.

```bash
# After staging the intended files in VS Code or with git add -- <paths>
git diff --cached --check
git diff --cached --stat
git diff --cached
# Continue only after review. Adapt the message to this change.
git commit -m "Correct a writing suggestion and cover it with a regression test"
git push -u origin HEAD
```

Stop here for documentation-only changes. For a candidate release preserve evidence privately before short-lived CI metadata expires. Recheck anything skipped, failed, stale or missing before publication.

## 3. Build from the verified commit

Use a fresh Bash terminal at the repo root for sections 3–7. Keep it open. Replace the quoted placeholders before use. The shell exits on a failed check. Investigate failures and keep the evidence. Sections 3 and 4 only prepare and check files.

```bash
set -euo pipefail
umask 077
CANDIDATE='REPLACE_WITH_40_HEX_MAIN_SHA'
[[ "$CANDIDATE" =~ ^[0-9a-f]{40}$ ]]
git fetch origin main
git merge-base --is-ancestor "$CANDIDATE" origin/main
REVIEW=$(mktemp -d)
echo "Private review directory $REVIEW"
git worktree add --detach "$REVIEW/source" "$CANDIDATE"
cd "$REVIEW/source"
test "$(git rev-parse HEAD)" = "$CANDIDATE"
test -z "$(git status --porcelain)"
node apps/language-platform/infra/dictation/build-static.mjs writing "$REVIEW/writing"
sha256sum "$REVIEW/writing/review.json"
grep 'export const CACHE_NAME=' "$REVIEW/writing/public/offline-policy.js"
```

Compare the full SHA with the reviewed main run. If main advanced, check the intervening changes and explicitly select the version being approved. Never substitute the tip during upload. Match `stage: writing`, counts and the receipt hash against the independent CI record. Use the following local check to identify the exact files. It also works with the v34 reference above for a rehearsal.

```bash
WRITING_RECEIPT='REPLACE_WITH_VERIFIED_WRITING_RECEIPT_SHA256'
node --input-type=module - "$REVIEW/writing" "$WRITING_RECEIPT" <<'NODE'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {readBack} from './apps/language-platform/infra/dictation/build-static.mjs'
const [dir, expected] = process.argv.slice(2)
const hash = b => createHash('sha256').update(b).digest('hex')
const bytes = readFileSync(dir + '/review.json')
assert.equal(hash(bytes), expected)
const receipt = JSON.parse(bytes)
assert.equal(receipt.stage, 'writing')
await readBack(dir, receipt)
const rows = receipt.records.map(({name, bytes, sha256}) => ({path:name, bytes, sha256}))
console.log('Writing files', rows.length, 'tree SHA-256', hash(JSON.stringify(rows)))
NODE
```

`review.json` identifies the standalone local copy and its review configuration. The tree digest identifies sorted file paths, sizes and hashes. A ZIP digest identifies that particular archive. The final target receipt below covers a different set of evidence. Keep these distinct. A successful build with `publicationAuthorized: false` is expected. Never edit that flag.

## 4. Compare the final target

For the repository’s full target review, use the prerequisites in the [four-site runbook](FOUR-SITE-PUBLICATION-RUNBOOK.md). This includes the pinned scanner, Office, PDF and browser prerequisites. Confirm all actual names with the owner. The shortcut assumes the standard assignments. For custom names use the runbook’s explicit private origins file. Keep CI fixture addresses out of production. Run the following inside the fresh checkout from section 3.

```bash
ACCOUNT='REPLACE_WITH_WORKERS_DEV_ACCOUNT_LABEL'
node scripts/prepare-four-site-review.mjs --workers-dev "$ACCOUNT"
node scripts/workers-dev-review.mjs verify "$ACCOUNT"
node scripts/workers-dev-review.mjs http-verify "$ACCOUNT"
node scripts/workers-dev-review.mjs scan-verify "$ACCOUNT"
node scripts/independent-product-release.mjs verify "$ACCOUNT"
PUBLIC="$REVIEW/source/dist/workers-dev-review/language-platform/public"
diff -r --no-dereference "$REVIEW/writing/public" "$PUBLIC"
```

A clean comparison produces no differences. Check `STATIC_SITE` for the selected writing Worker, its actual origin, static tree and config digest. Compare `REVIEW_RECEIPT` with the privately retained, independently reviewed **target** evidence. Check that its checkout is the candidate. Resolve unexplained differences before proceeding. The preparation command also checks the other products locally. Only the selected writing folder is in scope for upload.

```bash
TARGET_RECEIPT='REPLACE_WITH_VERIFIED_TARGET_RECEIPT_SHA256'
node scripts/workers-dev-local-preview.mjs check "$ACCOUNT" "$TARGET_RECEIPT"
node scripts/workers-dev-local-preview.mjs serve "$ACCOUNT" "$TARGET_RECEIPT" || test "$?" = 130
```

Open `http://127.0.0.1:4102/` directly in a browser in the same Linux network namespace. Avoid the launcher’s live links. Follow the physical acceptance process separately. Stop the preview with Ctrl+C. If your shell exits, reopen the retained checkout and restore the same reviewed variables. Never substitute a different build.

**To transfer the folder to Windows**, copy the complete `public` directory from the verified target to a new private folder. One option with `zip` and `unzip` installed in Ubuntu is to package only those files. Extract into an empty folder. Keep the ZIP and its checksum together. After transfer compare the archive hash with the value recorded in Ubuntu, for example with `Get-FileHash -Algorithm SHA256` in PowerShell.

```bash
( cd "$PUBLIC" && zip -q -X "$REVIEW/writing.zip" -- * )
sha256sum "$REVIEW/writing.zip"
unzip -q "$REVIEW/writing.zip" -d "$REVIEW/extracted"
diff -r --no-dereference "$PUBLIC" "$REVIEW/extracted"
```

Never upload the repository, the outer folder, the other products, `review.json`, `receipt.json`, `wrangler.json`, a ZIP as a single served asset, tests, source maps, speech weights or credentials. The local review configuration disables public routes and uses a review name. The dashboard consumes the approved assets only. If using the separately reviewed Wrangler path, follow the [provider runbook](FOUR-SITE-PUBLICATION-RUNBOOK.md) with its verified target config and credentials. Choose one deployment method.

## 5. Approve one deployment

Before pressing Deploy, the operator and owner should be able to answer every item.

- [ ] Which bug or feature changed? Did the exact main checks and package comparisons pass? Is the previous working package retained privately?
- [ ] Are rights, attribution, dependencies, scanner findings, privacy, operator and support notices reviewed for these exact files? Record the owner’s evidence reference privately.
- [ ] Have Windows and Android, physical keyboard or IME, accessibility, printing, DOCX, TXT, PDF, offline upgrade and customer handover been checked with fictional content? Note devices, results and gaps.
- [ ] Does **Workers & Pages → language-platform** show the expected account, Free plan, current production version and origin? Save the previous version ID, deployment and settings. Recheck MFA and recovery access. Stop for unexpected replacements, routing, bindings, charges or a changed source.
- [ ] Is the exact static tree, upload method, effective provider configuration, route and rollback plan approved? Record permission to verify the public URL. A prior approval applies only to its stated build and destination.

**Private approval example**

> Approve publication of Language Platform writing only from [full commit] with [lock and receipt references], [static SHA-256] and [settings reference] to the existing [Worker and HTTPS origin] on Workers Free by [method]. Keep previews disabled, noindex and microphone denial. Evidence [private review reference]. Verify the public site after deployment. Previous version [ID]. Authorized recovery scope [specific action or separate decision]. Exclude speech, other sites, paid changes and Git tags.

## 6. Update the existing Worker

1. Open the [Cloudflare dashboard](https://dash.cloudflare.com/), select the confirmed account and go to **Workers & Pages → language-platform**. Compare the displayed origin and active version with the approved record again. If they changed, pause. Do not create a new application for a routine update.
2. Choose **New deployment** on the existing Worker. Use the static file upload option. Select the **contents** of the approved `public/` folder. If folder selection fails, multi-select the files inside it. This worked for the first deployment.
3. Check the upload list before continuing. At v34 the root has `index.html`, `_headers` and 16 other files. There must be no wrapping `public/` or `dist/` directory. Keep the complete package together. A difference from the reviewed inventory is a stop condition.
4. Compare settings with the approved record. Keep asset root `/`, HTML handling `auto-trailing-slash` and missing-file handling `none`. Keep the production workers.dev URL enabled, preview URLs disabled and the expected security headers. The initial site had no Worker script, bindings, custom domains or additional routes. Verify the effective compatibility date separately because the dashboard can supply its own.
5. Only with matching approval choose **Deploy** once. Wait for **Ready** and check **Deployments** for the new version and intended traffic share (100% for this single-version procedure). If the upload times out, inspect the active deployment before retrying. Record the actual time and IDs.

## 7. Verify production

Use the approved public address and a fresh browser profile. A browser with the old offline cache can hide a failed upload. For the full reviewed target run the repository verifier from the same checkout with section 4’s values and explicit read permission.

```bash
node scripts/hosted-target-verification.mjs "$ACCOUNT" language-platform "$TARGET_RECEIPT" --confirm-public-https-read
```

Require `HOSTED_TARGET_HTTP_OBSERVED`. Investigate failures or redirects. This checks HTTP behavior, while the dashboard establishes version and traffic. If you have the standalone package and its trusted receipt, the extra check below can also compare that package directly with the approved workers.dev URL. It can be used to recheck an older deployment without rebuilding all four products. It does not replace the full target review.

<details>
<summary>Read-only comparison for the current flat writing package</summary>

Run section 3 for the exact deployed revision, keep its independently checked `WRITING_RECEIPT` and set `ACCOUNT` to the confirmed single workers.dev account label. Confirm public read authorization before running. This check sends no documents, credentials or queries.

```bash
node --input-type=module - "$ACCOUNT" "$REVIEW/writing" "$WRITING_RECEIPT" <<'NODE'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readBack} from './apps/language-platform/infra/dictation/build-static.mjs'
const [label, dir, expected] = process.argv.slice(2)
assert.match(label, /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/)
const origin = 'https://language-platform.' + label + '.workers.dev'
const bytes = readFileSync(dir + '/review.json')
assert.equal(createHash('sha256').update(bytes).digest('hex'), expected)
const receipt = JSON.parse(bytes)
assert.equal(receipt.stage, 'writing')
const files = await readBack(dir, receipt)
const rules = readFileSync(dir + '/public/_headers', 'utf8').trim().split('\n')
assert.equal(rules.shift(), '/*')
assert.equal(rules.length, 6)
assert.equal(files.size, 17)
const get = path => fetch(origin + path, {
  redirect:'manual', credentials:'omit', cache:'no-store',
  headers:{'Accept-Encoding':'identity'}, signal:AbortSignal.timeout(10000)
})
for (const [path, local] of files) {
  const res = await get(path)
  assert.equal(res.status, 200, path)
  for (const rule of rules) {
    const i = rule.indexOf(':')
    assert.ok(i > 0)
    const key = rule.slice(0, i).trim()
    assert.equal(res.headers.get(key), rule.slice(i+1).trim(), path + ' ' + key)
  }
  let offset = 0
  for await (const chunk of res.body) {
    const end = offset + chunk.length
    assert.ok(end <= local.length && local.subarray(offset, end).equals(chunk), path)
    offset = end
  }
  assert.equal(offset, local.length, path)
}
const missing = ['/_headers','/wrangler.json','/receipt.json','/package.json',
                 '/api/example','/pp-missing-verification-file']
for (const path of missing) {
  const res = await get(path)
  await res.body?.cancel()
  assert.equal(res.status, 404, path)
}
console.log('Writing verified', files.size, 'assets,', rules.length, 'headers,', missing.length, 'denied paths')
NODE
```

</details>

### Browser and device checklist

| Test | Pass condition |
| --- | --- |
| Clean online visit | Correct change visible, notices reachable, no microphone prompt, model download, unexpected network request or failed script. Test a direct reload. |
| Writing | `moi` → `মই`, selection, Assamese/English interface, custom dictionary, undo/redo, guided preview and page layout work. |
| Real output | Save and reopen the editable file, TXT and DOCX. Open the PDF, check Assamese shaping and A4 breaks, and verify a physical print. |
| Shared device | Export first. Cancel **Finish customer** and confirm data remains. Then confirm it and check a second customer cannot recover the first draft through Undo, dictionary or preview. Check downloaded files separately. |
| Offline and upgrade | In a separate test profile enable offline tools and wait for readiness. Close tabs after saving, disconnect, reopen the site and check writing. Reconnect. Test a profile that had the previous generation installed, reopen online and verify the actual change. Remove the test cache when finished. |

Record Windows and Android results separately. A simulated mobile viewport does not certify a real phone. If a check fails, hold the release announcement and follow section 9.

## 8. Record the release

Keep a private record for each attempt including failures. Copy this form and put actual values beside each item. Preserve the approved package, the previous working package and their hashes outside the public checkout.

```text
Date and time UTC / IST
Change and user benefit / known limits
PR / reviewed head / integrated main SHA / CI job links / lock hash
Cache generation / asset count and bytes / writing receipt SHA-256
Static tree SHA-256 / final target and config hashes / archive hash if used
Private evidence references / owner approval and scope / recovery authorization
Worker / origin / plan / effective settings / previous version and deployment
New version / deployment ID / traffic / activation time
HTTP comparison / browser, device, print and offline results / exceptions
Decision to keep, restore or suspend / incident owner and follow-up
Optional authorized Git tag and release link / next reviewer
```

For the public engineering record share only the change, exact source, sanitized check results, limitations and next work. Keep release evidence outside temporary directories. When finished, close the preview, return to the original checkout and use `git worktree list`. Remove only the finished worktree with `git worktree remove "$REVIEW/source"` after preserving its evidence. If Git refuses, inspect the remaining changes and keep any unarchived material. Do not force removal.

### Optional GitHub Release

A Worker version, offline cache number and semantic version serve different purposes. The [release plan](PRODUCT-RELEASES.md) and [registry](../../engineering/product-release-plans.json) contain proposals. Never infer a tag from `v34` or assume `1.0.0` is available. Check tags, Releases, original repository history and release authority before choosing a version.

1. After production verification and specific tag approval, confirm the exact deployed SHA, version and public release notes. Use the `language-platform/vX.Y.Z` namespace. Check the remote first. Stop if the tag exists.
2. From a trusted checkout containing that commit, use the commands below only for the approved new tag. Never force or move an existing tag.
3. In **GitHub → Releases → Draft a new release**, select the existing pushed tag. Review any generated notes for unrelated products. Describe the change, export or offline instructions, known limits and rollback guidance. Review the public attachments and latest-release setting. Publish only with release approval. Verify the tag resolves to the deployed commit. Leave private evidence out.

```bash
# Separate optional Git write. Replace both placeholders after authorization.
(
  set -eu
  TAG='language-platform/vX.Y.Z'
  DEPLOYED='REPLACE_WITH_DEPLOYED_40_HEX_SHA'
  [[ "$TAG" =~ ^language-platform/v[0-9]+\.[0-9]+\.[0-9]+$ ]]
  [[ "$DEPLOYED" =~ ^[0-9a-f]{40}$ ]]
  test "$(git rev-parse --verify "$DEPLOYED^{commit}")" = "$DEPLOYED"
  existing=$(git ls-remote --tags origin "refs/tags/$TAG")
  test -z "$existing"
  git tag -a "$TAG" "$DEPLOYED" -m "Language Platform writing $TAG"
  git push origin "refs/tags/$TAG"
  git ls-remote --tags origin "refs/tags/$TAG" "refs/tags/$TAG^{}"
)
```

## 9. Recover from a bad update

**First protect the user’s work.** Save the document and export personal dictionary entries before reloading, clearing data or closing any tab. Pause further releases. Compare a clean profile and direct HTTP verification against the approved files.

| Symptom | Next action |
| --- | --- |
| GitHub changed, site still old | Check the active Worker version, deployed SHA and upload record. A merge alone leaves production unchanged. |
| Only an existing browser looks old, or the offline shell says 503 | Save all work. Choose **Remove offline cache**, close all site tabs and reopen online. Re-enable only after confirming the expected change. If the app cannot open, clear only this origin’s site data as a last resort after saving. |
| Root 404, missing JS or wrong header | Check wrapper folders, `index.html` at root, `_headers`, selected Worker, upload inventory and routing. Never loosen the policy to make a failed check pass. |
| Clean clients also see a broken release | Identify the last verified version and its package. Check rollback authorization and version availability. Restore or prepare a reviewed fix. |
| Security, privacy or support notice failure | Stop rollout, preserve sanitized evidence and alert the owner privately. Use the approved containment or recovery plan. |

**Provider recovery** — With authorization, open **Workers & Pages → language-platform → Deployments**. Locate the exact known-good version, open **… → Rollback**, review the selection and confirm. Verify the resulting deployment, traffic, routes and settings. Repeat section 7 against the **restored** package. Open tabs may mix generations during propagation. Record the outcome. If no safe previous version exists, the owner may authorize a reviewed redeploy of retained assets or temporary suspension of the affected route and previews. Verify the result. Never delete the Worker as a routine rollback.

**Source recovery** — Fix or revert the bad behavior on a new branch, choose a **higher** unused cache generation and regenerate integrity. For example, after a problematic v35 update and a provider restore to v34, use v36 or higher for the corrective source release. Review, test, merge, approve and deploy again. A Git revert alone does not restore the public Worker. A provider rollback leaves Git history unchanged.

## 10. Next actions

1. **Owner and tester** — Keep a private release ledger starting with the first deployment. Record a real disconnected restart and the next upgrade from an existing install. Check a two-customer session, paper output and accessibility on real devices. Keep private review references out of Git.
2. **Writing team** — Obtain independent Assamese vocabulary and guided wording review. Record unknown words, correction time and first-choice results on unseen phrases. Address mobile and export regressions through the procedure above.
3. **Speech team** — Prioritize Assamese AS-03 and AS-04 in the [roadmap](LANGUAGE-PLATFORM-ROADMAP.md#speech-priorities). Measure errors, correction time, memory and latency with consent on actual devices. Verify cancellation, privacy, attribution, browser limits, model delivery and separate-origin approval. The 48-file speech preview at the reference commit was about 211 MB. Keep it outside writing. Assess English next, then other languages individually.

**Copy for the next agent**

> Work in Rofikali/product-platform on the specified Language Platform change. Read AGENTS.md, next.md, skills.md, this guide and the latest handoff. Identify whether writing assets change. Keep the existing static Worker, speech preview and other products separate. Update tests and continuity records. For public edits raise the cache generation and regenerate integrity. Review the PR, verify the exact main results and report the candidate hashes, acceptance gaps and recovery plan. Stop before any provider write, tag or public release unless specifically authorized for that action. Keep private evidence out of Git.

### References

[Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/) · [Headers](https://developers.cloudflare.com/workers/static-assets/headers/) · [Free plan limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [workers.dev routes](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) · [Rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) · [Version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/) · [Managing GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
