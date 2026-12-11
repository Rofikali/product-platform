# Four-site release and rollback runbook

Status: review-only. Active gate: [issue #88](https://github.com/Rofikali/product-platform/issues/88). This document is not authorization to publish, acquire services, modify a provider account, or remove candidate noindex controls. The original repositories remain intact; the active monorepo is public.

## 1. Integrated verification and evidence

The Actual single-lock workspace candidate workflow also runs after pushes to main, including merge commits, with the existing exact checkout, frozen lock, full candidate and three replay lanes. Require the push run for the intended exact main SHA to succeed; a green PR merge-ref run is not a substitute. If main advances, choose and verify the exact new candidate; do not conflate old metadata with new bytes. Manual dispatch remains available. Store bounded metadata only in CI (three-day retention); preserve required evidence privately before expiry. No deployable artifact upload, provider credential or automatic deployment is introduced. Standard public GitHub-hosted Linux runners are intended; verify actual account entitlement, avoid larger runners/paid services, and do not assume future pricing.

## 2. Owner-controlled prerequisites

- Independently resolve historical scanner findings; rotate/revoke any actual exposed credentials; record sanitized evidence references only.
- Review all exact final asset rows, bundled dependency notices, PDF metric notices and source/data rights. Inventory completeness is not permission.
- Confirm operator identity, applicable legal/privacy obligations, notices and support contact. Confirm actual account access, Free entitlement, MFA/recovery and spending controls.
- Confirm four distinct new or explicitly approved existing Worker names, common account subdomain, no conflicting routes or paid bindings, and the exact target account. Do not overwrite unrelated Workers. No provider account/availability confirmation is implied here.
- Complete physical-device tests, actual print and PDF dimensions/opening, keyboard/assistive technology, Language offline/export and Design autosave/recovery against the exact release candidate. Use synthetic test content.
- Obtain explicit owner approval bound to the exact source, lock, four target origins, configuration and static tree digests, rights evidence, and publication scope. Existing candidate files contain noindex and review-only notices. A production/indexable variant, including changes to these notices or headers, needs separately reviewed rebuilt bytes and approval. Noindex does not restrict access.

## 3. Local preparation (not deployment)

Use a fresh, clean Linux container checkout of the verified commit, Node v24.23.0 and pnpm 12.26.0, required Office/PDF and browser prerequisites, and independently installed checksum-verified Gitleaks 8.24.2 on PATH (see the pinned scanner installation in the actual unified workflow). Keep the operator origins JSON outside Git and use only real independently confirmed origins, never the CI fixture. For example the structure is four keys: product-portal, imgengine-free, language-platform, design-platform; each value is a canonical HTTPS origin for its explicit Worker name under the same account workers.dev subdomain.

```sh
pnpm run product:release:prepare -- /absolute/path/to/origins.json --workers-dev ACCOUNT_SUBDOMAIN
node scripts/workers-dev-review.mjs verify ACCOUNT_SUBDOMAIN
node scripts/workers-dev-review.mjs http-verify ACCOUNT_SUBDOMAIN
node scripts/workers-dev-review.mjs scan-verify ACCOUNT_SUBDOMAIN
node scripts/independent-product-release.mjs verify ACCOUNT_SUBDOMAIN
```

The preparation command now runs real scanner controls and current-source scan before building; for explicit workers.dev targets it also writes and verifies final target scan and independent release-plan metadata. Missing or wrong scanner, a finding, any command failure or existing output blocks the sequence; never rerun write on existing outputs. Keep the verified dist/workers-dev-review target directories and evidence together; do not modify them or reuse another build. The command is offline as regards Cloudflare, not an assurance of network-free dependency installation. The local checks do not replace exact main CI, actual provider checks or owner acceptance. Archive exact approval, source/lock and artifact digests externally; do not post private records or credentials.

## 4. Authorized deployment procedure (not executed)

Only after all gates and a separate exact deployment approval, select and independently review a pinned Wrangler version outside the workspace, use least-privilege short-lived account-scoped credentials through an approved secure channel, and verify the target account. Review provider configuration and existing target versions immediately before any write. Stop on unexpected account/name, existing unrelated Worker, preview/routing configuration, billing entitlement or asset/config digest. Do not run framework auto-detection, a fresh build, or auto-deploy from this review workflow.

For each individually approved product, the operator would invoke the reviewed Wrangler executable with the explicit absolute path to that product's verified wrangler.json (e.g. wrangler deploy --config /absolute/path/to/verified/target/wrangler.json). Deploy applications first, verify each, and publish the launcher last only when all three destinations work. Do not automate a multi-site write or assume four independent deploys are atomic. Record prior active deployment/version if one exists, new version, deployment ID, exact config/tree hash and observation timestamp. No access token in shell history, logs or Git. A new first deployment has no prior version to roll back to.

## 5. Actual provider smoke and rollback

For each independently confirmed real HTTPS origin, check expected routes and status codes, application content, actual headers/CSP/nosniff/noindex/referrer and denied access to _headers, wrangler.json and receipt.json; verify asset bytes where comparable, including cache/routing behavior. Local server status/header policy may not match Cloudflare edge behavior; review discrepancies rather than asserting equivalence. Test separate storage and service-worker scopes, real browser navigation, offline/update behavior and absence of unexpected requests. Verify previews disabled and account billing controls remain unchanged. Never submit real user documents/images in smoke tests. Stop before publishing launcher if any app fails.

On a failed existing-site deployment, pause further changes, identify the exact previous reviewed version and verify it is appropriate for rollback. With separate authorized operator action, use Cloudflare dashboard Deployments > selected prior version > Rollback (or the reviewed Wrangler rollback command for the exact version and target config). Verify restored headers, routes, asset behavior and other products. Cloudflare rollback creates a deployment using the selected version; propagation is not instant and open pages may request newer hashed assets absent in the restored version. Plan compatibility/reload guidance and Language service-worker cache recovery; do not silently clear saved user data. For first deployment with no prior version, disable the affected public workers.dev route and previews under separate authorized incident action, verify unreachability, leave unrelated Workers intact, and investigate. A disabled route alone does not establish deletion or private access. Keep any already deployed launcher consistent with actual working products; rollback/disable it independently if needed. Document incident and actual evidence; no automatic delete, forced rollback or release tag.

## Official provider references reviewed 2026-12-10

- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/workers/wrangler/commands/workers/
- https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/
- https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/

Static assets are intended to be served without Worker script invocations; actual Free account and terms must be verified. workers.dev is intended for non-business-critical/personal projects; reassess before commercial use. Provider limits and behavior can change.


### MONO-09A — independent product version proposals and exact release plans (2026-12-10)

Introduce four independent proposed stable versions (1.0.0 each, not actual published versions) and namespaced Git tag patterns in `engineering/product-release-plans.json`, draft per-product change notes in [Product Releases](docs/engineering/PRODUCT-RELEASES.md), deterministic `scripts/independent-product-release.mjs write|verify ACCOUNT_SUBDOMAIN` bound to verified four-site/Workers target receipts, exact checkout/lock/config/static hashes, complete pending asset rights rows, registry and notes hashes. Actual CI generates and verifies fixture-only metadata; no provider or Git tag writes. Existing tag/release history could not be enumerated through connector, so previousPublishedVersion remains null/unknown and releaseHistoryVerified=false; do not infer absence. Independent final version choice and verified actual release history, exact CI, rights, device/account/provider/owner approvals and verified rollout precede tag creation. Portal requires verified app destinations. No package/dependency change, native work, original repo mutation or source authority cutover. Full fresh CI and ordered merges required.


### MONO-09C — bounded read-only hosted package observation (2026-12-10)

After explicit authorized deployment of a single product, and only when public HTTPS verification is authorized, use `node scripts/hosted-target-verification.mjs ACCOUNT_SUBDOMAIN PRODUCT EXACT_TARGET_RECEIPT_SHA256 --confirm-public-https-read`. The receipt hash must come from the reviewed target evidence, not merely be regenerated from an untrusted changed output. Requires exact verified four-site local source/target receipt; refuses offline fixture and wrong product/account/name/hash. Canonical HTML routes follow configured auto-trailing-slash (Cloudflare official HTML handling and custom 404 docs); verify decoded static bodies by bounded streamed length/hash, configured security headers, denied metadata/missing routes and custom 404 bytes where configured. No redirects, credential submission or writes; max 256 requests, 10 seconds per request and 180 seconds aggregate. Cache behavior not equated to local simulator. Fail on mismatch and investigate; output sanitized point-in-time observation, not a provider deployment/version/account or browser/rights/physical acceptance attestation. CI tests mocked fetch only, no real provider calls; actual live verification remains separately authorized and is not run by preparation. Portal verification does not establish other apps' availability. No original repo write, native work, paid service, release tags or deployment. Official routing references: https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ and https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/ . Fresh full CI required.


### MONO-09D — bind independent release plans to exact technical evidence (2026-12-10)

PR #99 merged fbefe9d89a202761f710f39ce586564a46bbfd0b after all four workflows and replay lanes passed. Release planning now requires the exact stored local HTTP and final target scan receipts in addition to existing verified target/four-site review, registry and notes. Validate checkout and target receipt identity, all four product static/config digests, HTTP served/hidden file counts and byte bounds, scanner version/default rules/no suppressions, final scanned file counts and no-findings-reported status. Bind both receipt SHA-256 values and per-product technical coverage into deterministic proposals. Regression cases reject stale, mismatched, missing or inconsistent receipts, missing products, findings or changed rules. Stored JSON remains unsigned and consistency checking is not independent authenticity or a fresh scan; independently retain and compare CI metadata, rerun http-verify/scan-verify before actual owner approval. Existing CI and operator fixed sequence already produce and verify these receipts before planning; no new provider action or publication prerequisite beyond binding existing evidence. No original repo writes, tags, C/Rust, paid services or deployment. Full fresh CI and ordered merges required.


### MONO-10 — development authority only (2026-12-10)

Owner-approved Product Platform primary development authority for included web applications is recorded in the maintenance/cutover runbook, effective on reviewed merge. This does not approve actual publication, final version selection, release tags, original release-authority transfer, provider writes or original repository changes. Retain all exact technical and actual owner/security/rights/provider/device gates.


### MONO-11C preparation — exact-target manual acceptance preview (2026-12-10)

The existing product:preview command uses unified app output and generates a local portal; it does not serve the exact final prepared Workers target. Use `node scripts/workers-dev-local-preview.mjs check ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` to verify receipt-bound loopback HTTP bytes for all four prepared products, then `node scripts/workers-dev-local-preview.mjs serve ACCOUNT_SUBDOMAIN EXACT_TARGET_RECEIPT_SHA256` for manual local browser acceptance. Obtain the SHA from independently reviewed real target receipt, never simply trust a changed output. The new command verifies all target/config/static bytes, snapshots the exact public trees in memory, checks noindex, binds only 127.0.0.1:4100–4103 using the existing preview implementation, and does not build, mutate, deploy or contact the provider. Portal keeps actual target links; do not follow them before authorized live verification. Open app loopback addresses directly: portal 4100, IMGENGINE 4101, Language 4102, Design 4103. Use synthetic input only and close with Ctrl+C. Run the server and approved browser in the same Linux network namespace. A server bound to container 127.0.0.1 is not reachable through ordinary Docker port publishing to the container interface; do not change its bind address or expose a tunnel to bypass this. Use an approved browser in the same namespace, or arrange a separately reviewed local access method. Physical-device acceptance remains separate. Do not expose a public tunnel or LAN listener; separate physical device acceptance is still required and localhost on a separate phone is not the container. Local simulator headers/routing differ from the provider. CI checks actual offline fixture exact bytes, and tests reject changed target/receipt and prevent operator serving of fixture. No final owner rights/device/provider acceptance or release authority inferred. No new dependency, paid service or original repository modification.


### MONO-11 engineering — same-input IMGENGINE build drift observation (2026-12-11)

Exact #106 main 9104a39810d04261ca56416248c7676901da45e2 passed all four workflows and three replays, including exact 116 HTTP assets plus four hidden policies. Existing replay lanes independently rebuild IMGENGINE; previously their logs gave only aggregate tree digests. Capture bounded path/size/SHA-256 metadata from the candidate IMGENGINE static tree after acceptance, bind checkout, current app inventories, frozen lock and Node/pnpm, and compare each existing replay's rebuilt exact tree against it. Retain three per-browser observations with added/removed/modified path hashes and categories. No additional build job, package bytes in CI artifacts, normalization, identifier/CSP/cache changes or production behavior change. Different bytes are an observation, not a failing reproducibility gate, inferred causal diagnosis, or authorization to reuse earlier approvals. Same source and lock do not prove identical runner environment; replays test rebuilt output rather than exact exported candidate bytes. This measures IMGENGINE only; Design drift remains separately unmeasured for same-input replay. Retain metadata before normal three-day expiry. Existing full acceptance and rights/owner/provider gates unchanged. Fresh CI required.


### MONO-11C — exact preview lifecycle regression (2026-12-11)

PR #106 integrated main passed actual 116-asset local preview and all browser replays. The prior tests verified load/check and rejected fixture serving, but did not exercise successful operator serve and partial bind failure. Add real loopback integration tests for all four fixed port listeners, exact snapshot bodies, hidden policy denial, unchanged in-memory bytes after disk mutation, repeat shutdown and port reuse, and occupied third port rollback while preserving the existing listener. This validates local server lifecycle, not real device acceptance or provider routing. Clarify Docker network namespace: normal port publishing cannot reach a service bound solely to container loopback; do not widen the bind or use public tunnels. No runtime server behavior change, dependencies, extra build jobs, provider calls or publication. Stacked after same-input diagnostic PR #107; fresh exact-head CI required.
