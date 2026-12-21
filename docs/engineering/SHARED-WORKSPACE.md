# Product Platform shared workspace

This is an opt-in UI review for IMGENGINE Free and the writing edition of Language Platform. Gallery is the starting layout. Compact keeps both product buttons and puts the shortcuts in a shorter list. Compare both from **Layout** or the grid icon on narrow screens.

## Walk through it

1. On Home, open either large card. Product names in the header also open a product directly. The adjacent disclosure lists individual tasks. On a phone use the menu button. Home and the brand always return to the hub.
2. Use **Quick tools** to filter Images or Writing. Search for “photo”, “Assamese” or “PDF”. Ctrl+K or Command+K focuses search. Enter opens the first match. Reset clears an empty search result.
3. In **Resize image**, select or drop a synthetic JPEG or PNG. Check the preview, export and verify dimensions. Save first, then test both options in **Finish customer**. Leaving the tool can discard the current work. Downloads are outside the app.
4. Open **Language Platform**. Try Assamese character keys and English, change the interface language, export a disposable draft, then return Home. Verify the unsaved warning before switching with a changed draft. The original writing edition has its own optional offline installation. This review deliberately omits that installation.
5. Check **About** and the footer. **UI kit** shows the actual shell, cards, picker styling, fields, buttons, validation and a simple form. The sample reports a name and size only. Use the product itself to test decoding and processing. Use fictional test content throughout.

## Ownership

| Area | Source | Change here |
| --- | --- | --- |
| Product links, header, shortcuts, footer, About, UI kit | [Shared UI](../../packages/ui/workspace/components.js) | Trusted, static labels and routes. Exported as `@product-platform/ui/workspace` for build-time rendering |
| Menu, layout, search, filter, picker example | [Client](../../packages/ui/workspace/client.js) | Native browser behavior. Only the layout choice is persisted by the shell |
| Shared colors, buttons, cards, fields, phone layout, print exclusions | [Workspace CSS](../../packages/design-system/workspace.css) | Opt in with `@product-platform/design-system/workspace.css` after the existing tokens. Keep adapters scoped to the review |
| Assembly | [Review builder](../../scripts/build-workspace-review.mjs) | Check IMGENGINE public output, preserve its Vue mount and chunks, copy only the writing runtime, place the shell outside both apps |
| Real image handling | [FreeLocalFilePicker.vue](../../apps/imgengine-free/components/free/FreeLocalFilePicker.vue) | Product validation, drop rules, limits, focus and reset behavior |
| Writing behavior | [Writing app](../../apps/language-platform/public/app.js) | Language state, suggestions, history, draft protection, exports and printing |

The Vue components in `packages/ui/components` remain available for Vue consumers. The shared frame uses HTML, CSS and a small native module so the writing app stays independent of Vue. Build templates accept trusted static content only. Keep file names and document text out of generated HTML, URLs, storage and logs. The review ships no customer examples. The host still sees ordinary page requests.

## Build an isolated review

Use the repo's pinned Node and pnpm in Ubuntu. Start in the repository root. If a verified Free static directory is already available, set `WORKSPACE_REVIEW_INPUT` to its absolute path and skip the first block.

```bash
set -euo pipefail
pnpm install --frozen-lockfile --ignore-scripts
export IMGENGINE_FREE_SOURCE_SHA="$(git rev-parse HEAD)"
export SOURCE_DATE_EPOCH="$(git show -s --format=%ct HEAD)"
(
  cd apps/imgengine-free
  export IMGENGINE_FREE_STATIC_BUILD=1
  pnpm exec nuxt generate
  node scripts/prepare-free-static.mjs
  node scripts/verify-free-static.mjs
)
export WORKSPACE_REVIEW_INPUT="$PWD/apps/imgengine-free/.output/public"
```

The review uses Node built-ins. The full fifth test runs when the input variable is set.

```bash
set -euo pipefail
node scripts/verify-shared-workspace.mjs
node --test scripts/build-workspace-review.test.mjs
REVIEW="$(mktemp -d)"
node scripts/build-workspace-review.mjs "$WORKSPACE_REVIEW_INPUT" "$REVIEW"
echo "$REVIEW"
```

Use the generated directory as the document root of an isolated local static preview with directory indexes. The pages use absolute paths. Keep each review in a fresh directory. The builder refuses to overwrite files. Inspect desktop, 320–390 px, keyboard, zoom, contrast and print behavior. Repeat in a real phone browser before release.

## Moving from review to a public release

- **Choose the default.** Gallery emphasizes product discovery. Compact favors frequent use at a shop. Keep the other layout available. Verify users can find the Home link and choose an image without help.
- **Integrate per product.** Keep the independent origins and product release checks. Establish the public hub URL, configure absolute product and return links for each origin, and replace the preview adapters with shared markup at product build time. Do not depend on cross-origin storage. Preserve reset, local processing, support contacts, legal notices and keyboard controls.
- **Check offline and release boundaries.** Rebuild writing's offline inventory and integrity list for any new files. Test upgrades from the current version and offline return behavior. Regenerate image headers and content hashes. Verify the portal allowlist, direct links, redirects, 404s, CSP, print size and browser exports. Review every new public file and route.
- **Approve each exact build.** Follow the [image guide](IMGENGINE-FREE-RELEASE.md), [writing guide](LANGUAGE-WRITING-RELEASE.md) and [owner checklist](https://github.com/Rofikali/product-platform/issues/88). Test a fresh approved candidate, retain previous deployments and verify Home round trips from the public origins. Roll back affected deployments to their recorded versions if needed.

The composite preview is unsuitable as a Worker payload. It omits product-specific headers and the offline cache, has its own routes and includes a UI kit. Never insert it into a release receipt. The existing launcher, Design, Accounting and speech preview are outside this change. Reverting the UI review or discarding its generated directory requires no production rollback.
