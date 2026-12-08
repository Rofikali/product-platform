import { applicationCrop, type ApplicationPhotoResult, type ApplicationPhotoSpec } from './local-application-photo'
import { MAX_LOCAL_BYTES } from './local-resize'
import { validCompressedJpeg } from './local-compress'
import { TARGET_JPEG_QUALITIES } from './local-target-jpeg'

export function createApplicationPhotoWorker(createWorker = () => new Worker(new URL('../workers/local-application-photo.ts', import.meta.url), { type: 'module' })) {
  let cancelActive: (() => void) | undefined
  async function render(blob: Blob, spec: ApplicationPhotoSpec): Promise<ApplicationPhotoResult> {
    if (cancelActive) throw Error('Application photo already processing.')
    if (!(blob instanceof Blob) || !blob.size || blob.size > MAX_LOCAL_BYTES) throw Error('Invalid source.')
    const request = { ...spec }
    applicationCrop(1, 1, request)
    const worker = createWorker()
    return new Promise((resolve, reject) => {
      let settled = false
      const finish = (result?: ApplicationPhotoResult) => {
        if (settled) return
        settled = true; clearTimeout(timer)
        worker.onmessage = worker.onerror = worker.onmessageerror = null
        try { worker.terminate() } finally {
          cancelActive = undefined
          if (result) resolve(result)
          else reject(Error('Cannot reach the requested dimensions and size locally. Try a larger file-size limit or another supported browser.'))
        }
      }
      const timer = setTimeout(() => finish(), 30_000)
      cancelActive = () => finish()
      worker.onmessage = event => {
        const data = event.data as Partial<ApplicationPhotoResult> | null
        if (!data || !validCompressedJpeg(data.blob) || data.blob.size > request.maxBytes
          || data.width !== request.width || data.height !== request.height
          || !TARGET_JPEG_QUALITIES.some(q => q === data.quality)) { finish(); return }
        finish({ blob: data.blob, width: request.width, height: request.height, quality: data.quality! })
      }
      worker.onerror = worker.onmessageerror = () => finish()
      try { worker.postMessage({ blob, spec: request }) } catch { finish() }
    })
  }
  return { render, cancel() { cancelActive?.() }, get busy() { return !!cancelActive } }
}
