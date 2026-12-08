# MIG-04E — Source baseline and readiness

Inspection on 2026-12-07: product-platform remains public; main d203e93ad058eb1cdc5fb3a10492d540089544c6 includes merged PR #10. No application source import or deployment.

IMGENGINE main advanced two commits to 262ff02d5faad2f1b5ad48304776206279d50b86 from 669f8f54d9db41ff5cdb098482782edca8af8446, tree 44ff416e3a721bee1275abb46b7f2dc0c5e55ebc. Exact recursive comparison: same path count and modes, ten modified Markdown files, zero candidate source changes. 5 held release-evidence records updated, remaining modifications are excluded original documentation. Refresh active inventory, held review, sources.tsv and dependency-probe source pins together. Prior CI results remain historical evidence for their original exact revision; do not treat them as new-revision release authorization. All previous reviewed plan digests are invalidated. Language and Design heads unchanged.

## Blocking evidence

- Destination is public. No approved application transfer while public; owner action required.
- IMGENGINE historical run 47804731997 reported four potential findings across 1,027 commits; current access did not establish individual classifications or remediation. Do not claim cleared or expose credential values. Review exact findings privately; rotate/revoke any actual credentials, retain only sanitized evidence. No whole-history import.
- IMGENGINE owner-compliance register at the new revision preserves exact artifact approval, notices, security and legal review requirements; no release approval inferred from documentation sync. Preserve Adobe Core14 and other dependency notices. Exact scoped content scan and rights review remain necessary.
- Language SOURCE-LICENSE.md reserves owner-held source rights and third-party terms; public visibility is not a blanket licence. Preserve this notice and its applicable supporting rights records; exact asset/tooling review remains outstanding.
- Design AGENTS.md requires provenance/licence and security review; no general source licence was established from inspected records. Existing generated WASM boundary and native hooks still require verified web-only adaptation or reviewed prebuilt binary. No Rust compilation authorized.
- Existing scope classification and 219 held dispositions are provisional. Full dependency closure and application acceptance are not established; no automatic approval plan generation.

Next meaningful gate: private destination, actual scoped content/rights review, and approved local transfer plan. Use only actual evidence, not placeholder approvals. No additional preparatory milestone required merely to repeat synthetic tests. Original repos and deployments unchanged. Static publication remains independently gated. Browser WASM stays allowed; C/Rust/Cargo deferred.

Evidence: [IMGENGINE comparison](https://github.com/Rofikali/imgengine/compare/669f8f54d9db41ff5cdb098482782edca8af8446...262ff02d5faad2f1b5ad48304776206279d50b86), [owner compliance register](https://github.com/Rofikali/imgengine/blob/262ff02d5faad2f1b5ad48304776206279d50b86/docs/releases/free/v1.0.0/owner-compliance-register.md), [Language source policy](https://github.com/Rofikali/language-platform/blob/2f99f2bbbb708a2d116ca03bc0779addc294e037/SOURCE-LICENSE.md), [Design governance](https://github.com/Rofikali/design-platform/blob/5ff1cd427a0d9126d5f9e0c1c6c51d07d1d5795e/AGENTS.md), [historical scan](https://github.com/Rofikali/product-platform/actions/runs/47804731997).

## Later baseline refresh (MIG-05)
IMGENGINE advanced three documentation-only commits to 37161cdbf0c1fa85ad16ce9dda28b6965c4b2d9a (tree 613e427176323bb4926424f9bf7012e48a339be9). Ten Markdown blob changes, zero candidate changes, no path/mode change. Active pins refreshed; prior transfer plan digests invalidated. Read [reuse-first cutover](REUSE-FIRST-CUTOVER.md). No clearance inferred.

MIG-06: [security and rights evidence](SECURITY-RIGHTS-REVIEW.md) records pinned review references and shared lock audit; no source security/rights clearance.

## Current source drift (2026-12-08)
IMGENGINE and Language main still match active pins. Design main advanced one commit to 89c108543b84eb54ef89f13220620d1982491cbc from 5ff1cd427a0d9126d5f9e0c1c6c51d07d1d5795e. [Compare](https://github.com/Rofikali/design-platform/compare/5ff1cd427a0d9126d5f9e0c1c6c51d07d1d5795e...89c108543b84eb54ef89f13220620d1982491cbc) lists 19 changed paths including web/package.json, web/pnpm-lock.yaml, web/scripts/editor-browser-smoke.mjs, Cargo.lock and governance/security docs. New manifest declares Nuxt 4.7.1, retains Vue 3.5.45 and pnpm 10.11.0, and adds scoped @mapbox/node-pre-gyp>tar 8.0.2 override; existing node-forge 1.4.2 remains. Do not adopt or infer clearance from these declarations. Exact recursive tree comparison and changed-path classification added to metadata-only CI, pending. Old Design baseline is stale; active pins unchanged until full synchronized refresh, prior plans invalid for current Design transfer. No new application contents, no source import, no visibility change. The existing transfer checks live source head before retrieval; actual private review remains blocked.
