import { withSheetPngDensity } from './local-sheet-density'
import { inspectPreview } from './crop-preview'
import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from './local-resize'
import { planPhotoSheet, type SheetSpec } from './local-sheet'
import { renderSheetRaster, type SheetRaster } from './local-sheet-render'

// Separate provisional output admission ceiling, not an encoder heap bound.
export const SHEET_MAX_PNG_BYTES = 48 * 1024 * 1024

export interface SheetPng {
  readonly blob: Blob
  readonly width: number
  readonly height: number
}

function checkCancelled(signal: AbortSignal) {
  if (signal.aborted) throw Error('Sheet processing cancelled.')
}

/** Worker-compatible pipeline. One caller-owned operation at a time.
 * Abort is cooperative at phase boundaries; worker termination is a separate
 * caller responsibility. No URL creation, HTTP or persistence. Density is metadata, not a printer guarantee.
 */
export async function createSheetPng(input: Blob, spec: SheetSpec, signal: AbortSignal): Promise<SheetPng> {
  checkCancelled(signal)
  const request = { ...spec }
  const plan = planPhotoSheet(request)
  if (!input.size || input.size > MAX_LOCAL_BYTES) throw Error('Invalid sheet input size.')
  const bytes = new Uint8Array(await input.arrayBuffer())
  checkCancelled(signal)
  if (!bytes.length || bytes.length > MAX_LOCAL_BYTES) throw Error('Invalid sheet input size.')
  const metadata: Array<[number, number]> = []
  const size = inspectPreview(bytes, metadata)
  if (size.width * size.height > MAX_LOCAL_PIXELS) throw Error('Sheet input exceeds the pixel budget.')
  // Match the preview stored-raster contract, regardless of decoder EXIF defaults.
  const parts: Uint8Array<ArrayBuffer>[] = []
  let start = 0
  for (const [left, right] of metadata) {
    parts.push(bytes.subarray(start, left))
    start = right
  }
  parts.push(bytes.subarray(start))
  const source = new Blob(parts, { type: bytes[0] === 0xff ? 'image/jpeg' : 'image/png' })
  let bitmap: ImageBitmap | undefined
  let raster: SheetRaster | undefined
  try {
    checkCancelled(signal)
    bitmap = await createImageBitmap(source, { imageOrientation: 'none' })
    checkCancelled(signal)
    if (bitmap.width !== size.width || bitmap.height !== size.height) throw Error('Sheet source dimensions changed.')
    raster = renderSheetRaster(bitmap, request)
    // The synchronous draw is finished; release source before encoding.
    bitmap.close()
    bitmap = undefined
    checkCancelled(signal)
    const blob = await raster.canvas.convertToBlob({ type: 'image/png' })
    checkCancelled(signal)
    if (blob.type !== 'image/png' || blob.size < 33 || blob.size > SHEET_MAX_PNG_BYTES) throw Error('Invalid sheet PNG output.')
    const header = new DataView(await blob.slice(0, 33).arrayBuffer())
    checkCancelled(signal)
    if (header.byteLength !== 33 || header.getUint32(0) !== 0x89504e47
      || header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(8) !== 13
      || header.getUint32(12) !== 0x49484452 || header.getUint32(16) !== plan.width
      || header.getUint32(20) !== plan.height) throw Error('Invalid sheet PNG dimensions or header.')
    const printable = await withSheetPngDensity(blob, plan.dpi, signal, SHEET_MAX_PNG_BYTES)
    checkCancelled(signal)
    return Object.freeze({ blob: printable, width: plan.width, height: plan.height })
  } finally {
    try { bitmap?.close() } finally { raster?.dispose() }
  }
}
