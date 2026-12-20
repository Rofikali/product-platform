# IMGENGINE Free · Maintain, publish and recover

Use this guide for the browser edition in `apps/imgengine-free`. The deployment unit is one static directory. The destination is the **imgengine-free** Worker on Workers Free. Routine updates create a version of this same Worker. Keep the original native project, other Workers, portal and experimental code separate.

## 1. Find the change

| Need | Start here | Evidence to collect |
| --- | --- | --- |
| Discover a tool or change navigation | `free-static/config/tools`, `pages`, `free-static/site` | Direct link, reload, keyboard and mobile navigation |
| Adjust printing or customer workflow | `components/free`, `utils/local-sheet-settings.ts`, `app.vue` | Physical sizes, full sheet, cancel, reset and second customer |
| Change encoding or resource limits | Inspect the relevant local worker, its validation and `tests/browser` | Invalid files, cancellation, memory, output dimensions and metadata |
| Change build or notices | `nuxt.config.ts`, `scripts/prepare-free-static.mjs`, `scripts/verify-free-static.mjs` inside the app | Generated headers, policy pages, licenses and an exact browser replay |

The nine workflows cover application photos, signatures, photo sheets, crop, resize, rotation, compression, conversion and image-to-PDF. Processing stays in the browser. Hosting still involves HTTP requests for site files. Preserve the file limits, local processing, denied camera and microphone access, and noindex policy. Reassess privacy and rights before adding telemetry, ads, fonts, external services or new codecs.

## 2. Develop and merge

Work in the Ubuntu container. Use Git, Node 24.23.0 and pnpm 12.26.0 for this baseline. Verify the pins against the current workflow and root manifest before upgrading. Start on a clean branch from main. From the repository root run

```bash
git switch main
git pull --ff-only
git switch -c feature/imgengine-change
pnpm install --frozen-lockfile --ignore-scripts
node --test scripts/build-drift-observation.test.mjs
(
  cd apps/imgengine-free
  export IMGENGINE_FREE_STATIC_BUILD=1
  pnpm exec nuxt prepare
  pnpm exec vitest run
  pnpm exec nuxt dev --host 0.0.0.0 --port 4101
)
```

On Docker Desktop publish only `127.0.0.1:4101:4101` when creating the development container. Open the loopback address on port 4101 in Chrome. Stop the dev server before testing static output. The release preview binds to container loopback, so run its checks inside Ubuntu.

Use fictional images. Review the diff and update the four root guides and a new engineering handoff. Submit a PR, examine its checks and resolve findings. Merge the reviewed head only. Wait for the matching main run. The PR merge simulation and the final merge can have different IDs. Never promote a PR hash or an offline target fixture as production evidence.

The separate import test verifies the original archived source, then checks the pinned manifest and lock from the security overlay before installing the isolated copy. The main release uses the current monorepo lock. Keep both audits strict. If advisories change, refresh and verify the affected lock through review.

## 3. Reproduce the release

Use a fresh checkout of the selected main SHA. Follow [the unified CI workflow](../../.github/workflows/actual-unified-workspace.yml) for the pinned scanner, browser dependencies and other runner prerequisites. Agree the private account label and exact destination with the operator. The following routine prepares local packages for the registry without publishing any of them.

```bash
set -euo pipefail
git status --porcelain
git show -s --format='%H %ct' HEAD
read -r -p 'Workers subdomain label > ' ACCOUNT
node scripts/prepare-four-site-review.mjs --workers-dev "$ACCOUNT"
node scripts/workers-dev-review.mjs verify "$ACCOUNT"
node scripts/workers-dev-review.mjs http-verify "$ACCOUNT"
node scripts/workers-dev-review.mjs scan-verify "$ACCOUNT"
node scripts/independent-product-release.mjs verify "$ACCOUNT"
RECEIPT=$(sha256sum dist/workers-dev-review/receipt.json | cut -d' ' -f1)
node scripts/workers-dev-local-preview.mjs check "$ACCOUNT" "$RECEIPT"
for project in desktop-chromium mobile-chromium desktop-firefox desktop-webkit
do
  node scripts/actual-unified-workspace.mjs --exact-target-replay="$project" --account="$ACCOUNT" --receipt-sha256="$RECEIPT"
done
```

Use `serve` in place of `check` for a long-running preview on port 4101. Keep the exact account receipt and review directories private. The default assumes each product name matches its Worker. For other names supply the private origins JSON before `--workers-dev`. Never silently substitute an account.

The unified build reads the Git commit and committer timestamp together. Nuxt uses a stable build ID and the static preparation normalizes generated metadata. Compare the candidate and three independent rebuilds. Any changed, added or removed file fails the replay. Investigate tool versions, input files and paths before trying again. Avoid editing generated HTML, hashes or headers by hand.

### Independent single-product check

When restoring just this site, a clean checkout and the merged CI inventory can also reconstruct its public files. Use the same frozen installation and run

```bash
(
  export IMGENGINE_FREE_STATIC_BUILD=1
  export IMGENGINE_FREE_SOURCE_SHA=$(git rev-parse HEAD)
  export SOURCE_DATE_EPOCH=$(git log -1 --format=%ct)
  cd apps/imgengine-free
  pnpm exec nuxt prepare
  pnpm exec nuxt generate
  node scripts/prepare-free-static.mjs
  node scripts/verify-free-static.mjs
)
```

Require the exact merged run, successful independent rebuilds and replay, and a match for every relative path, size and SHA-256 in the candidate inventory. Repeat the secret scan and compare the selected site's header rules and target settings. Keep this check separate from the four-product account receipt. If the source or bytes differ, stop and rebuild. Never infer a successful live check from build logs.

## 4. Accept the customer experience

- Try each tool with a synthetic input on desktop and a real phone. Check small screens, drag and drop or file selection, errors, cancellation, downloads and reopening results. Confirm the image never appears in a network request.
- For a large phone photo keep the original. Make a smaller, upright copy locally and retry. Check a rejected file leaves no stale result. Automatic downsampling remains future work.
- In Photo Sheet try 35 × 45, 30 × 40, 25 × 35 mm and 2 × 2 inches. Edit one dimension and check custom sizing. At 300 DPI a two-inch side should be 600 pixels. Print at actual size with fit-to-page disabled and measure with a ruler. The presets specify dimensions. Check the receiving authority's requirements separately.
- Save first. Choose **Finish customer**, then **Keep editing** and check the current job survives. Repeat and choose **Reset this tool** during processing. Confirm the source, preview and result disappear, defaults return and the next customer can start. Close other tabs and handle the original, downloads and printer queue separately.
- Review the published notices, third-party rights and support channel. Record device, print and rights evidence privately using [issue #88](https://github.com/Rofikali/product-platform/issues/88). Recheck anything affected by the change. Record approval for this build, public address and scope.

## 5. Deploy one Worker manually

1. Preserve the currently serving version ID, public files, settings and rollback plan. Confirm the free plan, correct account and name. For first migration verify the legacy Worker has no unrelated routes, bindings or consumers. Leave it online while testing the replacement.
2. Take only the **contents** of `dist/workers-dev-review/imgengine-free/public/` or its independently verified byte-identical copy. Include root `index.html`, `404.html`, `_headers`, payloads, route directories and `_nuxt/`. Preserve nesting. Exclude source, reports, receipts, config, secrets and sibling products. Verify the extracted package against the inventory.
3. In Workers & Pages use **Create application** and the static upload flow for the first release. On later releases open the existing **imgengine-free** Worker and create a deployment. Upload the folder or an accepted archive with the files at its root. Stop if only one archive or a wrapper folder appears. Inspect the count and settings.
4. Choose assets only, automatic trailing slashes and the custom 404 page. Enable the production workers.dev address. Keep preview URLs off, with no Worker script, server bindings, paid services or automatic deployment from main. Compare settings with the reviewed config and record provider-managed differences.
5. Publish and record the active version and time. Validate the exact origin. With the full account receipt use

```bash
node scripts/hosted-target-verification.mjs "$ACCOUNT" imgengine-free "$RECEIPT" --confirm-public-https-read
```

For a single-product restoration compare the same public paths and headers with the saved files using the exported `checkHostedTarget` verifier. Check redirects, custom 404 and hidden files. Smoke-test home, direct photo-sheet navigation, a synthetic export, cancellation and a second customer in a fresh profile. Repair or roll back on any difference.

6. Only after the replacement passes, retire the old public URL. Verify the old site is unavailable and the new one remains healthy. Deletion removes the old version history and does not forward bookmarks. Preserve a recovery copy and confirm permanent removal with the owner. Share the new address with operators. Leave unrelated Workers alone.

## 6. Recover and record

On a failed first cutover retain the old site. On a failed update restore the previously verified deployment in the same Worker or upload its retained exact package as a new version. Recheck settings separately, repeat public readback and verify a real export. If an unsafe release cannot be restored, disable the affected public address while resolving it. Revert the source through a reviewed PR and repeat all checks. A Git revert alone leaves the deployed bytes unchanged.

Keep one private entry per attempt with UTC time, operator, PR and merged SHA, CI links, inventory and archive hashes, receipt type, destination, version before and after, owner review reference, device and print results, HTTP checks, smoke outcome, recovery copy and outstanding risks. Record a failed attempt too. Keep credentials and customer material out of logs and archives.

## 7. Next milestones

| Priority | Scope | Completion evidence |
| --- | --- | --- |
| P0 | Reproducible build and fresh named Worker | Independent inventories agree, browser checks pass, public bytes and headers match, old address retired |
| P1 | Shop workflow | Preset and custom sheet, phone guidance, confirmed reset and measured physical print with a second customer |
| P1 follow-up | Large phone input | Bound decoding and memory first. Test EXIF orientation, malformed images, cancellation and low-memory Android before increasing any limit |
| P2 | Optional PDF or WASM improvements | Benchmark against current tools, review distribution rights and CSP, preserve a working fallback |
| P3 | Custom domain, indexing or monetization | Separate owner decision and cost, privacy, performance and redirect review |

See [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/), [headers](https://developers.cloudflare.com/workers/static-assets/headers/) and [rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) for provider operations.
