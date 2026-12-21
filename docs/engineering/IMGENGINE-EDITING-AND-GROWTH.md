# IMGENGINE Free · Editing, discovery and future advertising

This change is for review. The composite preview is private and the existing public Workers keep their approved versions. Indexing, ad scripts, ad accounts, network analytics and paid services stay off. There is no shared customer database.

## Using the tools

| Task | Touch, mouse or pen | Precision controls |
| --- | --- | --- |
| Resize | Pull the right, lower or corner handle. Choose 25%, 50%, 75% or 100% of the original proportions. | Enter the width or height in pixels. Leave aspect lock on for a photograph. Turn it off for independent axes. Focus the preview and use arrows, with Shift for ten pixels. |
| Crop | Drag a corner or edge. Drag inside to move. Square mode uses the corners. | Left and Top start at zero. Set the rectangle in pixels. Arrow keys move it. Reset centers the largest allowed selection. |
| Application photo | Drag the crop guide and adjust the magnification slider. Zoom in to create space to move. | Enter required pixels, KB, positions from 0 to 100 and zoom from 100 to 400 percent. |
| Compress | Move the JPEG detail slider or choose a target size. | Enter quality from 40 to 95 or specify a maximum KB value in target mode. |
| Signature | Draw with a pen, finger or mouse, or import an image. Adjust the near-white cutoff with the slider. | Enter a cutoff from 128 to 255 and the output dimensions. Check thin strokes. |

For [Photo Sheet](PHOTO-SHEET-WORKSPACE.md), position the whole layout or one copy, set exact millimetres and reframe inside the print area.

Make a new output after each change. Inspect the actual download, including dimensions and readability. On a shared PC, save authorized work, use **Finish customer** and manage downloads separately. Use only synthetic images during testing. The signature feature creates an image. The application photo tool cannot decide whether an authority will accept a photo.

## Engineering and release

- [Visual geometry](../../apps/imgengine-free/utils/visual-edit.ts) works in stored-image pixels. It clamps at source edges, 4096 output pixels per side and four million output pixels. A drag starts from a fixed rectangle to avoid accumulating rounding errors. The aspect lock follows the existing rounding convention.
- [Pointer handling](../../apps/imgengine-free/composables/useSurfaceDrag.ts) follows one primary pointer and releases listeners on completion, cancellation, capture loss, window blur, resize and unmount. Move events update the preview and fields. Encoding still requires an explicit action.
- [Shared handles](../../apps/imgengine-free/components/free/FreeDragHandles.vue), [resize preview](../../apps/imgengine-free/components/free/FreeResizeSurface.vue) and [range field](../../apps/imgengine-free/components/free/FreeAdjustment.vue) stay in the image app. Their processing rules are specific to this product. The shared navigation and visual system remain available to the plain JavaScript editor.
- [Shared file picker](../../apps/imgengine-free/components/free/FreeLocalFilePicker.vue) shows dimensions only after the image opens. The native field clears immediately so the same file can be selected again. Drop, choose, replace, remove and retry with the same file. Check that its name never appears in the loaded state.
- [Tool examples](../../apps/imgengine-free/free-static/config/field-guides.ts) render without selecting a file. Each article explains a concrete task and how to check its result. Revise the example whenever a control or constraint changes.
- [Browser checks](../../apps/imgengine-free/tests/browser/local-visual-edit.spec.ts) exercise pointer drags, keyboard controls, touch simulation, field synchronization, output pixels and stale result removal. There are 94 tests per browser project. Keep the isolated shard count and matrix assertions aligned with Playwright discovery.

Use the pinned environment from the [release guide](IMGENGINE-FREE-RELEASE.md). In an Ubuntu checkout, generate the Free candidate as described in [the workspace guide](SHARED-WORKSPACE.md). Run these checks from the repository root.

```bash
set -euo pipefail
(
  cd apps/imgengine-free
  export IMGENGINE_FREE_STATIC_BUILD=1
  pnpm exec nuxt typecheck
  pnpm exec vitest run
  node --test scripts/*node-test.mjs scripts/*node-check.mjs
  node scripts/verify-free-static.mjs
  node scripts/search-readiness.mjs
  IMGENGINE_STATIC_E2E=1 pnpm exec playwright test -c playwright.free-static.config.ts --project=desktop-chromium --project=mobile-chromium
)
WORKSPACE_REVIEW_INPUT="$PWD/apps/imgengine-free/.output/public" node --test scripts/build-workspace-review.test.mjs
```

CI must cover the other browser projects too. Check a physical phone in both orientations, a small desktop window, keyboard-only operation and a real print before a release. Test an invalid file, an interrupted drag and a second customer. Verify that no image bytes, file names or generated output enter browser requests or logs. Re-run the complete candidate, scan, compare the approved inventory and follow [issue #88](https://github.com/Rofikali/product-platform/issues/88) for the exact public change. Do not upload the private workspace directory. Recover by rolling the affected Worker back to its recorded good version.

## Search launch

1. Choose one stable, owner-controlled HTTPS origin for each product. Decide the hub address first. Keep each tool reachable by normal links. Give matching public content one preferred URL. Normalize slash variants and preserve old links where the old hostname is still controlled.
2. Run the [offline audit](../../apps/imgengine-free/scripts/search-readiness.mjs). It verifies titles, descriptions, the language declaration, one H1 per page, examples and the current guarded header. It checks HTML for common external scripts and ad tags. Browser network tests remain necessary.
3. From the image app, preview the proposed inventory outside the export. Replace the example origin only after selecting the production host.

   ```bash
   node scripts/search-readiness.mjs .output/public https://photos.example > /tmp/imgengine-sitemap-draft.xml
   ```

   This produces a draft for the home page, nine tools, About and Support. Keep the review pages, private paths, file names, customer parameters and noncanonical copies out.
4. In a distinct reviewed change, add canonical links and the sitemap to the public build, allow the specific sitemap output in its verifier and update its inventory. Update the production header generator and matching tests to permit indexing only on the approved pages. Keep review hosts, synthetic fixtures and error pages excluded. The current release generator sends `X-Robots-Tag: noindex, nofollow`. A sitemap alone cannot override it.
5. Verify each public page returns correct HTML and status directly, the indexable pages have no accidental exclusion, and the preview still carries noindex. Verify site ownership in Search Console, inspect representative URLs and submit the approved sitemap. Record crawl issues and review search impressions, clicks and landing pages monthly. No rankings are guaranteed.

Read the official [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) and [indexing controls](https://developers.google.com/search/docs/crawling-indexing/block-indexing).

## Future AdSense decision

**Recommended first experiment.** Keep all editors, upload surfaces, navigation, previews and download controls ad-free. Publish original, useful tutorials on a separate content origin first. An editorial page can teach a worked example without access to the active editor, private files or writing. Keep a clear article boundary and sufficient distance between any future ad and interactive controls. No placeholder, publisher ID or ad request is present today.

| Gate | Owner evidence before enabling anything |
| --- | --- |
| Audience | Review recurring search questions, device mix and page usefulness. Avoid repetitive pages created only for keywords. |
| Rights and privacy | Record rights to examples and illustrations. Review the actual providers, consent needs, disclosures and applicable regions. Revise public notices before adding third-party services. |
| Site and approval | Confirm domain control, the site URL, provider verification and approval. Follow the account’s instructions for seller records. Never invent a publisher ID or seller line. |
| Separation | Do not add a global ad script to the shared package. Scope any changed CSP to the editorial host. Test rejection and withdrawal of consent, script failure, slow connections and ad blocking. No photo or writing workflow may depend on advertising. |
| Layout | Reserve space on the eligible article only. Check layout shifts on a small phone and keyboard navigation. Never encourage clicks, place ads near editing actions or test by clicking live ads. |
| Reversal | Keep an ad-free version for immediate rollback. Stop the pilot for accidental clicks, undisclosed requests, user confusion or degraded exports. |

Before applying, recheck [publisher policies](https://support.google.com/adsense/answer/10502938), [placement policies](https://support.google.com/adsense/answer/1346295), [site verification](https://support.google.com/adsense/answer/7584263) and [consent management](https://support.google.com/adsense/answer/7670013). Approval and revenue are uncertain.

## Owner dashboard and cost discipline

Start with zero ad revenue in the budget. Review the following once a month without recording customer files. Use Search Console and the provider's aggregate reporting when available. Use synthetic test sessions for task success and timing. A click in search is not proof that a customer finished an export.

| Measure | Decision |
| --- | --- |
| Time to first correct result, by device | Fix the slowest common task first. Compare drag and typed workflows with the same synthetic input. |
| Successful exports divided by attempted test exports | Investigate failures by tool and browser. Track physical print errors separately. |
| Eligible editorial page views × observed page RPM ÷ 1,000 | Estimate advertising revenue in the reporting currency only after real data exists. Exclude ad-free editor views. |
| Revenue less incremental domain, hosting, consent and support costs | Compare the pilot with remaining ad-free. Include the value of operator time in a separate management view. |
| Monthly incremental cost × 1,000 ÷ positive page RPM | Estimate break-even eligible views. With zero or unknown RPM there is no useful break-even estimate. |

Keep finalized earnings, adjustments and actual receipts separate. Reconcile payment statements and currency conversions to bank deposits. Retain dated invoices and supplier records. Confirm local tax treatment with a qualified adviser before booking taxes or relying on net income. No spend or subscription is authorized by this plan.
