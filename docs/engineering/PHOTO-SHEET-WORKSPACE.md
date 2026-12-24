# Photo Sheet placement and two-site release

## At the counter

1. Open **Photo sheet**. Choose one JPEG or PNG, or plan on blank paper first. One source supplies all copies. A new file resets its framing.
2. Set paper, photo size, margin, gap, DPI and copies before positioning. Changing these rebuilds the centered grid and clears its position history. Choose fewer columns for a narrower block. Only layouts that fit are offered.
3. **Start at top left** places the first copy at both margins and aligns the short last row to the left. **Center grid** centers each row. Either command replaces custom positions and supports Undo.
4. With **Move → All photos**, drag any photo. Tap empty paper to place the upper-left corner of the group there. Dragging clamps at the margin. If there is little horizontal space, choose fewer columns or copies. To reuse partly blank paper, measure from the paper's left and top edges, set **Left** and **Top** in mm, then inspect the highlighted area. The app cannot detect earlier printing.
5. To move one copy, choose its number under **Move**, then drag the highlighted copy. Touching another copy in this mode selects it. Leave the requested gap. A collision keeps the last valid placement. Invalid typed coordinates disable export until corrected or restored. Select **All photos** again to move the new arrangement as one.
6. Arrow keys on the paper move one output pixel, Shift with arrows moves ten. Distances are rounded to printable pixels. Undo and Redo cover 30 placement changes, including manual edits, separately from the frame controls.
7. Under **Frame all copies**, drag the image inside the frame or use horizontal and vertical percentages. Zoom from 100% to 400% to create room to pan. Reset framing restores a centered crop. This changes the picture within each frame, never its physical print dimensions.
8. Choose **Create sheet locally** and **Download PNG**. After an edit create a fresh result. The guide lines and selection outline do not print. The PNG is a full white page with 150 or 300 DPI metadata. Select the same paper, actual size at 100%, no fit-to-page scaling, and verify photo dimensions and the first offset with a ruler. Print a test on plain paper before reusing stock. Save work and finish the customer before switching.

## Engineering

[Geometry](../../apps/imgengine-free/utils/local-sheet.ts) rounds the configured micrometres once and checks margins, spacing, copy count, integer coordinates, zoom and output budgets. Both the preview and worker use the same geometry and source crop. [Placement](../../apps/imgengine-free/composables/useSheetPlacement.ts) scales movement from the visible paper, snapshots positions on pointer-down, and invalidates previous output on edits. The UI passes plain data to the worker. The source and output stay in the browser. No printer, identity or third-party compliance is inferred from a successful export.

## Reproduce a public candidate in Ubuntu

Keep the [private design assembly](SHARED-WORKSPACE.md) separate. Follow the [image baseline](IMGENGINE-FREE-RELEASE.md) and [writing baseline](LANGUAGE-WRITING-RELEASE.md) for the main revision, CI checks, independent reconstruction, notices and recovery. Use a fresh empty output outside the checkout. From the repository root after generating, preparing and verifying the approved standalone IMGENGINE output, run

```bash
set -euo pipefail
read -r -p 'Workers account subdomain label > ' ACCOUNT
OUT=$(mktemp -d)
export WORKSPACE_REVIEW_INPUT="$PWD/apps/imgengine-free/.output/public"
node --test scripts/build-workspace-review.test.mjs
node scripts/build-workspace-release.mjs "$WORKSPACE_REVIEW_INPUT" "$OUT" "$ACCOUNT" /
node scripts/check-workspace-release.mjs "$OUT" "$ACCOUNT"
git diff --check
```

The last builder argument puts Home at the image site's root and image tools at /images/. The optional /home/ variant keeps the image directory at root. Record the chosen mode. Rebuild in a second empty directory, compare every inventory row and scan both complete outputs. A historical receipt for a standalone app cannot certify this new variant. The builder verifies the standalone inputs and creates two new manifests in one private inventory. Verify every generated file against this inventory and the specific real hosts before release. The integration check uses separate loopback origins, the actual response headers, 18 pages, three viewport widths, a PNG boundary test, an Assamese TXT download and an offline reload. Test real mobile and print behavior separately.

- **imgengine-free** serves Home, image directory, About, the nine existing tools and all image notices. It retains the genuine 404 and recalculated CSP. Production excludes the component demonstration. Gallery is the initial layout. Compact applies on the current page without persisting a preference.
- **language-platform** serves the writing edition at its own root. Its existing 18-file inventory and 15 offline paths stay local. A cross-site link is a navigation, never an asset dependency. The adapter bundles the navigation in existing files, preserves the original CSP and generates the v35 shell integrity manifest. Base writing remains v34. Reserve v35 for this composition only. The next changed public shell must use a higher version, even for recovery. Rebuild and verify the dependency graph when either input changes.
- Keep speech, experimental sites, preview files, server code, receipts, source maps, secrets, ads and indexing out of both outputs. The inventory is private. No automatic production deployment occurs.

## Cloudflare release and rollback

For the shared Home update, use the [manual two-site Cloudflare workflow](TWO-SITE-CLOUDFLARE-RELEASE.md). It updates one existing Worker per dispatch and refuses to run until issue #88 is closed after the required owner and rights review.

Verify the current owner approval, target names, Workers Free plan, previous versions, recovered bytes, new checks and review scope. Preserve existing assets-only settings and account controls. Deploy the contents of the image directory first, including nested assets and _headers. Verify Home and all tool routes, the writing link, a direct cold load of /photo-sheet/, 404 and response headers. Then deploy only the contents of the writing directory. Verify writing, return Home, offline registration, a v34 upgrade on a fresh test profile, a clean profile, TXT export and the print view. Old tabs may need to be closed after saving drafts. Compare served bytes, redirects and headers to the inventory. Keep a private record with commit, inventories, checks, exceptions, physical-test status, deployment IDs and times.

Stop on mismatch. Never create another Worker or remove history for an update. Restore only an affected site with approval for its exact known-good version. If the new offline cache has already activated, provide a reviewed forward cache generation for recovery and test it. Never clear a customer's browser storage. See [Cloudflare headers](https://developers.cloudflare.com/workers/static-assets/headers/) and [rollback guidance](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/).
