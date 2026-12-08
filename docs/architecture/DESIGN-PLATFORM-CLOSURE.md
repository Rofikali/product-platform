# MIG-05C — Design Platform candidate closure (partial)

Read-only review at 5ff1cd427a0d9126d5f9e0c1c6c51d07d1d5795e, tree 121a8c964fb0c5b5096dc647d71e0c7e269fc6f4. Destination remains public as owner directed. 62 candidate and 9 held paths, 72 observed dependency references from 24 paths. Other entries remain provisional, not exhaustive dynamic closure or import approval.

## Preserve working editor

Existing canvas, geometry, history/undo/redo, layers, snapping, alignment, templates, semantic tables, background images, local fonts and typography/layout, SVG/PNG rendering and browser printing. Preserve versioned fixtures and real browser/cross-browser export tests. PDF is browser printing, not a separate PDF writer. Schema v6 foreground raster helpers are staged, not an accepted live editor version. Do not advertise unimplemented live feature parity.

## Native-free boundary

Current manifest uses wasm-pack/Cargo via predev/prebuild/pretypecheck/pretest. Generated JS and .wasm are absent from pinned tracked tree; Actions artifacts returned zero at inspection (not proof no other prebuilt exists). Original wasm-bindgen exports five validation/normalization functions. Shared browser-wasm package deliberately rejects imports/non-function exports; it is not compatible with arbitrary wasm-bindgen glue and is not a drop-in replacement.

Existing TypeScript parser normalizes supported v1–5 to v5; separate v7 typography and v8 layout normalizers preserve those schemas. UTF-8 limit 2,000,000 bytes. Reject v6/future versions in active boundary, malformed JSON, legacy-field smuggling, invalid raster/style/layout and resource limits. Proposed native-free baseline uses existing TS implementation, subject to parity and explicit acceptance. Do not claim equivalence until existing fixtures and independent adversarial cases pass. Original WASM validation rejection must propagate; only unavailable initialization allowed fallback. Retain true WASM tests in original; native-free test profile must report TypeScript truthfully and preserve editor/import/export assertions, not substitute a synthetic add.wat test. Reviewed prebuilt WASM would require provenance, licence, ABI/glue, digest, bounded execution and actual browser evidence; not currently established.

## Build, storage and export

Retain Nuxt root-level source layout and reconcile exact versions and shared lock before static generation. Original browser smoke requires generated artifacts and WASM status; cross-browser harness builds native adapter before Nuxt. Rebind test setup to accepted static TS profile, maintain actual Chrome interactions, invalid-import preservation, history, recovery, accessibility and multilingual export checks in Chromium/Firefox/WebKit. Existing app uses automatic localStorage saves under stable key, may include embedded raster data. Shared storage policy is opt-in and prohibits raw/binary base64 persistence through generic JSON. This conflict requires explicit product decision, not silent deletion, conversion, storage substitution or disabling recovery. Preserve original export/recovery workflow; no automatic migration of browser data. New deployment origin also affects access to existing local saves. No storage or validation behavior changed now.

Full closure, exact source transfer, rights/security review, static artifacts, product acceptance and owner-approved publication remain pending. No C/Rust, original changes or deployment. PR #23 merged 327aef21c01b5db2be01ce494c13a0709515807f (8/8 checks). Next: MIG-06 rights/security evidence preparation and MIG-07 transfer guard hardening; all three initial product reviews complete after this PR passes.

Baseline metadata refreshed to 89c108543b84eb54ef89f13220620d1982491cbc. Three held paths changed (manifest, lock, editor browser test); dispositions remain provisional and require actual re-review. Canonical test remediation separates text and width undo/redo; preserve both, never weaken native-free assertions. No application source imported or run.
