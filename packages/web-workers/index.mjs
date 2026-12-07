const MAX_BYTES = 16 * 1024 * 1024;
const MAX_TIMEOUT = 60_000;
export class WorkerJobError extends Error {
  constructor(code) { super('Worker job failed: ' + code); this.name = 'WorkerJobError'; this.code = code; }
}
function bounded(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new WorkerJobError('INVALID_POLICY');
  return value;
}
/**
 * One dedicated module worker per job; no unbounded waiting queue.
 * Trusted worker URL only. This is lifecycle isolation, not a security sandbox.
 */
export function createWorkerExecutor(workerPath, options = {}) {
  if (typeof workerPath !== 'string' || !globalThis.location || !['http:', 'https:'].includes(location.protocol)) throw new WorkerJobError('INVALID_URL');
  let url;
  try { url = new URL(workerPath, location.href); } catch { throw new WorkerJobError('INVALID_URL'); }
  if (url.origin !== location.origin || url.username || url.password || url.search || url.hash || !/\.(?:mjs|js)$/.test(url.pathname)) throw new WorkerJobError('INVALID_URL');
  const concurrency = bounded(options.concurrency ?? 2, 1, 4);
  const timeoutMs = bounded(options.timeoutMs ?? 10_000, 1, MAX_TIMEOUT);
  const maxInputBytes = bounded(options.maxInputBytes ?? MAX_BYTES, 1, MAX_BYTES);
  const maxOutputBytes = bounded(options.maxOutputBytes ?? MAX_BYTES, 1, MAX_BYTES);
  const active = new Set();
  let closed = false;
  function run(input, {signal} = {}) {
    if (closed) return Promise.reject(new WorkerJobError('CLOSED'));
    if (!(input instanceof ArrayBuffer) || input.byteLength > maxInputBytes) return Promise.reject(new WorkerJobError('INVALID_INPUT'));
    if (signal !== undefined && !(signal instanceof AbortSignal)) return Promise.reject(new WorkerJobError('INVALID_INPUT'));
    if (signal?.aborted) return Promise.reject(new WorkerJobError('ABORTED'));
    if (active.size >= concurrency) return Promise.reject(new WorkerJobError('BUSY'));
    return new Promise((resolve,reject) => {
      let worker, timer, settled = false;
      const cancel = () => finish('ABORTED');
      function finish(code, output) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort',cancel);
        active.delete(finish);
        if (worker) {
          worker.onmessage = worker.onerror = worker.onmessageerror = null;
          worker.terminate();
        }
        if (code) reject(new WorkerJobError(code));
        else resolve(output);
      }
      active.add(finish);
      try {
        // Transfer an owned copy, retaining the caller's original buffer.
        const copy = input.slice(0);
        worker = new Worker(url.href,{type:'module'});
        worker.onmessage = ({data}) => {
          if (data?.ok === false) return finish('TASK_FAILED');
          if (data?.ok !== true || !(data.output instanceof ArrayBuffer)) return finish('PROTOCOL');
          if (data.output.byteLength > maxOutputBytes) return finish('OUTPUT_TOO_LARGE');
          finish(null,data.output);
        };
        worker.onerror = event => { event.preventDefault(); finish('WORKER_ERROR'); };
        worker.onmessageerror = () => finish('PROTOCOL');
        signal?.addEventListener('abort',cancel,{once:true});
        timer = setTimeout(() => finish('TIMEOUT'),timeoutMs);
        if (signal?.aborted) return cancel();
        worker.postMessage({input:copy},[copy]);
      } catch { finish('START_FAILED'); }
    });
  }
  function close() {
    closed = true;
    for (const finish of [...active]) finish('CLOSED');
  }
  return Object.freeze({run,close,get activeCount(){return active.size;},get closed(){return closed;}});
}
