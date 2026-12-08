# ADR — Public-first, zero-paid-service operating model

Decision date: 2026-12-08. Owner explicitly declines making Product Platform private because of GitHub costs. Keep it public. No paid plan or paid service is authorized. This supersedes the earlier assumption that a private destination is the immediate operating milestone, but does not waive the private-transfer guard or authorize public republication of product source.

## Financial and technical basis

GitHub Free allows unlimited private repositories as well as public repositories; privacy itself does not require payment. Standard GitHub-hosted Actions for public repositories are free; private compute has included usage limits. Protected branches and repository rulesets are available on public repositories under Free, but advanced private repository protection requires an eligible paid plan. See [GitHub pricing](https://github.com/pricing), [rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository) and [protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches). Checked 2026-12-08. Actual account billing, entitlement, storage, larger runners and third-party usage are not independently verified; never enable billable usage. No guarantee of future provider pricing. Prefer standard Linux runners, bounded CI and manual cross-repository metadata checks; no new scheduled polling.

## Active architecture: federated public portfolio

- Product Platform remains a public shared-engineering workspace: seven reusable web packages, common contracts, engineering governance and migration/release-readiness evidence. It does not contain imported product applications and is not their production build source.
- IMGENGINE, Language Platform and Design Platform retain their canonical original repositories, independent tests, release gates and Cloudflare Workers Free targets. Prioritize actual product-specific work in the respective canonical repository under its own explicitly scoped change-control process, not as part of an import. No original repository write is performed by this decision.
- Use read-only metadata to track original main against recorded migration baselines. A changed head triggers review, not automatic pin movement, import, cross-repository credentials, deployment, or a claim of acceptance.
- Shared package adoption is a separate reviewed product change after real compatibility, rights and release checks; no automatic copying, package publication or new registry service. Source code remains visible on public repositories; do not assume public visibility grants a redistribution license.
- C/Rust/Cargo and native builds remain outside Product Platform scope. Browser WASM only via reviewed existing binaries or WAT; no new native implementation. Preserve native components in original histories without treating them as active migration scope.

## Public monorepo is a distinct future option

A public application-containing monorepo may be considered only through a separate explicit owner decision, exact selected-source security/rights/closure review, third-party notice obligations, historical credential classification/remediation, reviewed publication policy and a separately tested transfer implementation. Do not remove or circumvent the existing private transfer checks. Do not import histories or secrets. Until then the private-transfer option is deferred, not the active operating plan. Local private review on owner-controlled Linux storage is independent of GitHub visibility and does not require buying a GitHub plan. Existing signed-transfer runbook remains intact for its original approved prerequisites.

## Operational acceptance and enforcement

The migration bootstrap check verifies the public portfolio configuration, exact three source pins and tracked paths; it rejects imported apps/products and transfer receipts in the active public mode. Manual dispatch on main additionally reads only canonical main ref metadata using the existing read-only GitHub token. Drift or unavailable metadata fails the manual check; no raw API data or credentials logged. It does not inspect source content, attest billing, enforce remote branch rules or guarantee prevention of direct pushes. Required-check settings remain owner-controlled. The four historical potential findings and nine notice gaps still require genuine review; clean dependency diagnostics are not product release approval.

Active priority: work on real original product acceptance and shared integration only with applicable product authorization, preserve public repository protections, review costs before each release and keep future public consolidation separately gated. See issue #39 for deferred transfer and next.md for current portfolio priorities.

Current independent product evidence is indexed in [PORTFOLIO-ACCEPTANCE.md](../engineering/PORTFOLIO-ACCEPTANCE.md). Historical static smoke or clean diagnostics do not authorize production or establish native-free acceptance. No public consolidation decision inferred.

## Superseding owner direction — 2026-12-08

Owner explicitly approves conditional public codebase consolidation. See [public consolidation contract](PUBLIC-MONOREPO-CONSOLIDATION.md). Federated-only direction is superseded; existing enforcement stays no-import until public promotion implementation and exact reviewed evidence are ready. No private guard bypass, release or spend.
