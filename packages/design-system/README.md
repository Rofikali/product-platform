# @product-platform/design-system

Private, dependency-free CSS package for HTML/JS and Vue/Nuxt consumers. Import `@product-platform/design-system/styles.css` once and place `.pp-ui` on the application shell. Tokens are scoped; choose `data-theme="light"`, `"dark"` or `"auto"` (omitted also follows system). No global reset, theme persistence, JavaScript, external fonts or network calls.

Use native button/input/label/link semantics and explicit accessible names. CSS primitives: pp-container, pp-stack, pp-grid, pp-card, pp-muted, pp-error, pp-link, pp-button, pp-field, pp-label, pp-input. Set aria-invalid and aria-describedby on fields with visible errors; use disabled on actual buttons. Classes alone do not confer accessibility. Use logical sizing for bidirectional layouts; installed system fonts determine Assamese glyph support. No animation is introduced. Keep product branding and accessibility acceptance independent.

Initial palette is a neutral technical default, not final product branding. Browser checks cover selected contrast pairs, keyboard focus, native disabled behavior, responsive overflow, RTL, and theme isolation. These are not a complete WCAG conformance audit. No product integration or deployment yet.
