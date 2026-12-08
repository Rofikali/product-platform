export async function loadWasmValidator() {
  // The adapter is browser-only. SSR and test environments use the safe TS path.
  if (typeof window === "undefined") return null;

  try {
    const wasm = await import("../generated/design-wasm/design_wasm.js");
    await wasm.default();
    return (json) => wasm.validate_document_json(json);
  } catch {
    // A missing or unsupported WASM runtime must not make basic editing unusable.
    return null;
  }
}

export async function loadTypographyWasm() {
  if (typeof window === "undefined") return null;
  try {
    const wasm = await import("../generated/design-wasm/design_wasm.js");
    await wasm.default();
    return typeof wasm.normalize_typography_document_json === "function"
      ? (json) => wasm.normalize_typography_document_json(json) : null;
  } catch { return null; }
}

export async function loadLayoutWasm() {
  if (typeof window === "undefined") return null;
  try {
    const wasm = await import("../generated/design-wasm/design_wasm.js");
    await wasm.default();
    return typeof wasm.normalize_text_layout_document_json === "function"
      ? (json) => wasm.normalize_text_layout_document_json(json) : null;
  } catch { return null; }
}

