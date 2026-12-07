# MIG-04A — Web-only migration inventory

Owner scope: HTML/CSS, JS/TS, Vue/Nuxt, browser WASM; no C/Rust/Cargo/native builds. Original repositories and all histories remain intact. The prior full-tree import plan is superseded. This PR is a metadata inventory only, not a source import or publication authorization.

| Source | Tracked entries | Web candidates | Held for review | Excluded |
|---|---:|---:|---:|---:|
| imgengine | 973 | 104 | 75 | 794 |
| language-platform | 433 | 19 | 135 | 279 |
| design-platform | 151 | 62 | 9 | 80 |

Exact path/mode/blob IDs and classification are recorded in migration/scope/*.json, verified against pinned source commits and trees. Candidate is not permission to copy: review imports, content, licences, assets and dependency closure; held paths may be necessary for complete web builds and require reconciliation. Excluded paths remain in originals, including native source, server runtime, research and old infrastructure. This is a snapshot plan, not a claim to preserve full Git ancestry in the destination. No copying until private visibility and rights/security gates pass. Previous historical findings remain unresolved and do not automatically prove current-tree exposure; perform scoped current-content scan before any transfer. Keep original notices and evidence; do not archive originals.

Design existing WASM boundary: public source at pinned revision exposes validate_document_json, validate_foreground_raster_data_url_v6, validate_text_style_v1_json, normalize_typography_document_json and normalize_text_layout_document_json. The editor uses three of these via web/utils/document-validation.ts; existing TypeScript fallback on initialization failure must not mask validation failure. Existing JSON limit is 2,000,000 UTF-8 bytes. Build hooks invoke wasm-pack and generated adapter is ignored. Plan: inventory real JS/TS validation corpus and export behavior; prefer verified TypeScript implementations for document validation and WAT where measured useful, or approved prebuilt WASM with reproducible provenance. Do not claim WASM execution for a TS fallback, remove validation, or ship a dummy module. Preserve schema migration, error behavior, bounds, typography and layout acceptance. No native toolchain run.

Next: review held configuration/test dependencies, produce a minimal closed web dependency graph, verify equivalent Design behavior and static artifact contracts, review licences and scoped security, then private source transfer with exact blob parity and independent builds. No deployment.
