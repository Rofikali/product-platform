const MAX_BYTES = 4 * 1024 * 1024;
const MAX_TIMEOUT_MS = 30_000;

function policy(options) {
  if (!options || !/^[a-f0-9]{64}$/.test(options.sha256 ?? '')) throw new TypeError('Expected lowercase SHA-256');
  const maxBytes = options.maxBytes ?? MAX_BYTES;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_BYTES) throw new RangeError('Invalid WASM byte limit');
  if (!Array.isArray(options.exports) || options.exports.length < 1 || options.exports.length > 64 ||
      options.exports.some(x => typeof x !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]{0,127}$/.test(x)) ||
      new Set(options.exports).size !== options.exports.length) throw new TypeError('Invalid WASM export contract');
  return {sha256: options.sha256, maxBytes, exports: [...options.exports].sort()};
}

async function compile(bytes, p) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 8 || bytes.byteLength > p.maxBytes) throw new RangeError('Invalid WASM size');
  // Copy the bytes before asynchronous verification to avoid caller mutation.
  const snapshot = new Uint8Array(bytes);
  const hash = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', snapshot));
  const hex = Array.from(hash, x => x.toString(16).padStart(2, '0')).join('');
  if (hex !== p.sha256) throw new Error('WASM integrity mismatch');
  if (!WebAssembly.validate(snapshot)) throw new Error('Invalid WASM binary');
  const module = await WebAssembly.compile(snapshot);
  if (WebAssembly.Module.imports(module).length !== 0) throw new Error('WASM imports not allowed');
  const actual = WebAssembly.Module.exports(module);
  if (actual.some(x => x.kind !== 'function') ||
      JSON.stringify(actual.map(x => x.name).sort()) !== JSON.stringify(p.exports)) throw new Error('WASM export contract mismatch');
  return module;
}

/** Compile only a previously reviewed, pinned import-free module. Does not instantiate. */
export function compileVerifiedWasm(bytes, options) {
  return compile(bytes, policy(options));
}

/** Fetch same-origin static WASM without redirects, with a bounded streaming read. */
export async function fetchVerifiedWasm(path, options) {
  const p = policy(options);
  if (typeof path !== 'string' || !globalThis.location || !['http:', 'https:'].includes(location.protocol)) throw new Error('Browser HTTP(S) location required');
  const url = new URL(path, location.href);
  if (url.origin !== location.origin || url.username || url.password || url.search || url.hash || !url.pathname.endsWith('.wasm')) throw new Error('WASM URL must be same-origin static .wasm');
  const timeoutMs = options.timeoutMs ?? 10_000;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) throw new RangeError('Invalid WASM fetch timeout');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let reader;
  try {
    const response = await fetch(url.href, {redirect:'error', credentials:'omit', signal:controller.signal, mode:'same-origin'});
    if (!response.ok) throw new Error('WASM fetch failed');
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/wasm') throw new Error('Invalid WASM MIME type');
    const declared = response.headers.get('content-length');
    if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > p.maxBytes)) throw new RangeError('WASM response too large');
    if (!response.body) throw new Error('WASM response body unavailable');
    reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > p.maxBytes) throw new RangeError('WASM response too large');
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return await compile(bytes, p);
  } finally {
    controller.abort();
    if (reader) { try { await reader.cancel(); } catch {} reader.releaseLock(); }
    clearTimeout(timeout);
  }
}
