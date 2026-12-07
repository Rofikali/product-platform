export interface WasmPolicy {
  readonly sha256: string;
  readonly exports: readonly string[];
  readonly maxBytes?: number;
}
export interface WasmFetchPolicy extends WasmPolicy {
  readonly timeoutMs?: number;
}
export function compileVerifiedWasm(bytes: Uint8Array, options: WasmPolicy): Promise<WebAssembly.Module>;
export function fetchVerifiedWasm(path: string, options: WasmFetchPolicy): Promise<WebAssembly.Module>;
