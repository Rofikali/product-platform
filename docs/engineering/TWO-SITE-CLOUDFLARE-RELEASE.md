# Two-site Cloudflare release

This runbook covers the shared Product Platform Home and the two existing Workers:

- https://imgengine-free.alirofikr.workers.dev/
- https://language-platform.alirofikr.workers.dev/

It does not include Design Platform, the portal, a new Worker, or a release tag.

## How the GitHub release works

The Two-site Cloudflare release workflow is manual and accepts dispatches from main only. It updates one selected Worker per dispatch. Before accessing Cloudflare credentials, it verifies that main still points to the dispatch commit, all four always-on main workflows passed for that exact SHA, any applicable product-specific acceptance workflows emitted for that SHA passed, and release gate issue #88 is closed.

Issue #88 remains open until the owner and rights evidence, account checks, exact artifact review and deployment authorization are recorded. The workflow refuses to start while that issue is open.

The workflow installs the pinned root lock with lifecycle scripts disabled, rebuilds the current unified web products, and runs the shared workspace browser checks. It creates separate static directories and assets-only Wrangler configs for the two existing names. The composed Language Platform release maps the one current source cache expression to the shared shell's reserved v35 generation, then regenerates integrity from the final files; the standalone writing source keeps its own newer generation. Nothing deploys automatically when a PR merges or main changes.

The workflow checks the account API for the selected existing Worker and requires its exact workers.dev origin, enabled production address and disabled preview URLs. It deploys only that Worker and reads back every recorded public asset and security header. It stops on a mismatch. Update both sites using two separate dispatches, and review the first deployment before starting the second. There is no automatic rollback.

## One-time GitHub environment setup

Do not send a Cloudflare token in chat or add one to Git.

1. In GitHub, open Settings > Environments and create cloudflare-production.
2. Add an owner as a required reviewer and restrict deployment branches to main.
3. Add environment secrets named CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.
4. In Manage Account > Account API Tokens, create an account-owned token with Workers > Individual Workers > Editor, scoped to only the existing imgengine-free and language-platform Workers. Do not add Workers Routes permissions or account-wide Workers Editor. The selected-Worker Editor role can deploy those Workers without permission to create or delete them.

See [Cloudflare Worker roles](https://developers.cloudflare.com/workers/authorization/workers/) and [Cloudflare GitHub Actions setup](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).

## Dispatch and review

After the workflow is merged, exact-main checks are green, issue #88 is closed, and the GitHub environment secrets and required reviewer are configured:

1. Open Actions > Two-site Cloudflare release > Run workflow.
2. Select branch main and one Worker.
3. Review the owner approval request for that workflow run and approve only the exact authorized candidate.
4. Wait for build, browser acceptance, target checks and live readback to finish.
5. Dispatch the second Worker only after reviewing the first result.

The live byte check does not replace private rights, owner, customer-device, print or exact-release evidence. Keep those records private. Noindex is not access control. Keep the last known-good Worker versions and use the product recovery guides if a live check fails.
