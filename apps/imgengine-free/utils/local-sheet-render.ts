import { planPhotoSheet, sheetCrop, type SheetSpec } from './local-sheet'
import { MAX_LOCAL_PIXELS } from './local-resize'
import { MAX_PREVIEW_EDGE } from './crop-editor'

export interface SheetRaster {
  readonly canvas: OffscreenCanvas
  readonly dispose: () => void
}

/** Borrow an already decoded, validated stored-pixel bitmap for a synchronous draw.
 * Caller owns the bitmap; caller must dispose the returned canvas after use.
 * No decode, encode, network, URL, DOM, worker or print-density metadata here.
 */
export function renderSheetRaster(source: ImageBitmap, spec: SheetSpec): SheetRaster {
  const { width, height } = source
  if (![width, height].every(v => Number.isSafeInteger(v) && v > 0 && v <= MAX_PREVIEW_EDGE)
    || width * height > MAX_LOCAL_PIXELS) throw Error('Invalid sheet source dimensions.')
  const plan = planPhotoSheet(spec)
  const canvas = new OffscreenCanvas(plan.width, plan.height)
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    canvas.width = 0
    canvas.height = 0
  }
  try {
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw Error('Sheet canvas unavailable.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, plan.width, plan.height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    const crop = sheetCrop(width, height, plan.placements[0]!, spec.frame)
    for (const placement of plan.placements) {
      context.drawImage(source, crop.x, crop.y, crop.width, crop.height,
        placement.x, placement.y, placement.width, placement.height)
    }
    return Object.freeze({ canvas, dispose })
  } catch (error) {
    dispose()
    throw error
  }
}
