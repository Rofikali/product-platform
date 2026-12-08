import { loadWasmValidator, loadTypographyWasm, loadLayoutWasm } from "#dp-validation-engine";
import {
  MAX_FILE_CHARS,
  parseDocumentJson,
  toDocument,
} from "./document";
import type { DesignDocument } from "./document";

export type DocumentValidationEngine = "wasm" | "typescript";

export type DocumentValidationResult = {
  json: string;
  engine: DocumentValidationEngine;
};

type WasmValidator = (json: string) => string;

let wasmValidatorPromise: Promise<WasmValidator | null> | undefined;



/**
 * Validate imported/exported JSON at a coarse-grained boundary.
 *
 * WASM validation errors are intentionally propagated; only module loading or
 * initialization failure triggers the existing TypeScript validator fallback.
 */
export async function validateDocumentJson(json: string): Promise<DocumentValidationResult> {
  const byteLength = new TextEncoder().encode(json).byteLength;
  if (byteLength > MAX_FILE_CHARS) {
    throw new Error("The file exceeds the 2 MB limit.");
  }

  wasmValidatorPromise ??= loadWasmValidator();
  const wasmValidator = await wasmValidatorPromise;

  if (wasmValidator) {
    return { json: wasmValidator(json), engine: "wasm" };
  }

  const parsed = parseDocumentJson(json);
  const document: DesignDocument = toDocument(parsed.elements, { width: parsed.width, height: parsed.height, background: parsed.background, ...(parsed.backgroundImage ? { background_image: parsed.backgroundImage } : {}) }, parsed.outputSizeMm, parsed.template);
  return { json: JSON.stringify(document), engine: "typescript" };
}

/** Version-aware editor boundary: retain the existing v5 path; validate v7 separately. */
let typographyWasmPromise: Promise<WasmValidator | null> | undefined;

let layoutWasmPromise: Promise<WasmValidator | null> | undefined;

export async function validateEditorDocumentJson(json: string): Promise<DocumentValidationResult> {
  if (new TextEncoder().encode(json).byteLength > MAX_FILE_CHARS) throw new Error("The file exceeds the 2 MB limit.");
  const wire: unknown = JSON.parse(json);
  if (wire && typeof wire === "object" && (wire as { schema_version?: unknown }).schema_version === 8) {
    const { normalizeTextLayoutDocument } = await import("./text-layout-document");
    const normalized = JSON.stringify(normalizeTextLayoutDocument(wire));
    layoutWasmPromise ??= loadLayoutWasm();
    const validator = await layoutWasmPromise;
    return validator ? { json: validator(normalized), engine: "wasm" }
      : { json: normalized, engine: "typescript" };
  }
  if (wire && typeof wire === "object" && Object.prototype.hasOwnProperty.call(wire, "text_layouts")) {
    throw new Error("Advanced text layout requires schema version 8.");
  }
  if (!wire || typeof wire !== "object" || (wire as { schema_version?: unknown }).schema_version !== 7) {
    if (wire && typeof wire === "object" && Object.prototype.hasOwnProperty.call(wire, "text_styles")) {
      throw new Error("Typography styles require schema version 7.");
    }
    return validateDocumentJson(json);
  }
  const { normalizeTypographyDocument } = await import("./typography-document");
  const normalized = JSON.stringify(normalizeTypographyDocument(wire));
  typographyWasmPromise ??= loadTypographyWasm();
  const validator = await typographyWasmPromise;
  // Propagate validation errors; fallback only on unavailable initialization.
  return validator ? { json: validator(normalized), engine: "wasm" }
    : { json: normalized, engine: "typescript" };
}
