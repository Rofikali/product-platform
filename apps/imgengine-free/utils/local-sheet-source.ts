import { loadCropPreview, type CropPreview } from './crop-preview'
import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from './local-resize'

export type SheetSource = Readonly<Pick<CropPreview, 'width' | 'height' | 'url'>>

/** Own one local preview and at most one pending read/decode.
 * A cancelled file read cannot be interrupted; reject new selection until it settles.
 * Call reset on removal/unmount. This is not a browser heap guarantee.
 */
export function createSheetSourceOwner() {
  let owned: CropPreview | undefined
  let visible: SheetSource | undefined
  let pending: AbortController | undefined
  function reset() {
    pending?.abort()
    const previous = owned
    owned = undefined
    visible = undefined
    previous?.dispose()
  }
  async function select(file: File): Promise<boolean> {
    if (pending) throw Error('Wait for the previous image selection to finish.')
    reset()
    const controller = new AbortController()
    pending = controller
    try {
      const preview = await loadCropPreview(file, controller.signal, {
        maxBytes: MAX_LOCAL_BYTES, maxPixels: MAX_LOCAL_PIXELS,
      })
      if (controller.signal.aborted) {
        preview.dispose()
        return false
      }
      owned = preview
      visible = Object.freeze({ width: preview.width, height: preview.height, url: preview.url })
      return true
    } catch (error) {
      if (controller.signal.aborted) return false
      throw error
    } finally {
      pending = undefined
    }
  }
  return {
    get source(): SheetSource | undefined { return visible },
    get busy(): boolean { return pending !== undefined },
    select, reset,
  }
}
