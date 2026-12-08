import { planPhotoSheet, type SheetSpec } from './local-sheet'
import { MAX_LOCAL_BYTES } from './local-resize'
import { SHEET_MAX_PNG_BYTES, type SheetPng } from './local-sheet-png'

export const SHEET_WORKER_TIMEOUT_MS = 30_000

/** One worker per operation, no network or main-thread fallback.
 * Caller must cancel on removal/unmount and guard result publication after await.
 */
export function createSheetWorkerOwner(
  createWorker: () => Worker = () => new Worker(new URL('../workers/local-sheet.ts', import.meta.url), { type: 'module' }),
) {
  let stop: (() => void) | undefined

  async function render(blob: Blob, spec: SheetSpec): Promise<SheetPng> {
    if (stop) throw Error('A sheet is already processing.')
    if (!(blob instanceof Blob) || !blob.size || blob.size > MAX_LOCAL_BYTES) throw Error('Invalid sheet input size.')
    const request = { ...spec }
    const plan = planPhotoSheet(request)
    const worker = createWorker()
    return new Promise<SheetPng>((resolve, reject) => {
      let settled = false
      function finish(error?: Error, result?: SheetPng) {
        if (settled) return
        settled = true
        clearTimeout(timer)
        worker.onmessage = worker.onerror = worker.onmessageerror = null
        try {
          worker.terminate()
        } finally {
          stop = undefined
          if (error) reject(error)
          else if (result) resolve(result)
          else reject(Error('Invalid sheet result.'))
        }
      }
      const timer = setTimeout(() => finish(Error('Sheet processing timed out.')), SHEET_WORKER_TIMEOUT_MS)
      stop = () => finish(Error('Sheet processing cancelled.'))
      worker.onmessage = event => {
        if (settled) return
        const data = event.data as Partial<SheetPng> | null
        if (!data || !(data.blob instanceof Blob) || data.blob.type !== 'image/png'
          || data.blob.size < 33 || data.blob.size > SHEET_MAX_PNG_BYTES
          || data.width !== plan.width || data.height !== plan.height) {
          finish(Error('Invalid sheet result.'))
          return
        }
        finish(undefined, Object.freeze({ blob: data.blob, width: plan.width, height: plan.height }))
      }
      worker.onerror = () => finish(Error('Sheet worker failed.'))
      worker.onmessageerror = () => finish(Error('Sheet worker message failed.'))
      try { worker.postMessage({ blob, spec: request }) } catch { finish(Error('Cannot start sheet worker.')) }
    })
  }
  return {
    get busy() { return stop !== undefined },
    render,
    cancel() { stop?.() },
  }
}
