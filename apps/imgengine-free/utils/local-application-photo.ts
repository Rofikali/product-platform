import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS, resizeDimensions } from './local-resize'
import { inspectPreview } from './crop-preview'
import { findTargetJpeg, targetJpegBytes } from './local-target-jpeg'
import { validCompressedJpeg } from './local-compress'

export interface ApplicationPhotoSpec { width: number; height: number; maxBytes: number; x: number; y: number; zoom: number }
export interface ApplicationPhotoResult { blob: Blob; width: number; height: number; quality: number }

export function parseApplicationPhoto(width: string, height: string, target: string, x: string, y: string, zoom: string): ApplicationPhotoSpec {
  if (![x, y].every(v => /^\d{1,3}$/.test(v) && Number(v) <= 100)
    || !/^\d{1,3}$/.test(zoom) || Number(zoom) < 100 || Number(zoom) > 400) throw Error('Use crop position 0–100 and zoom 100–400%.')
  return Object.freeze({ ...resizeDimensions(width, height), maxBytes: targetJpegBytes(target), x: Number(x), y: Number(y), zoom: Number(zoom) })
}

export function applicationCrop(sw: number, sh: number, spec: ApplicationPhotoSpec) {
  if (![sw, sh].every(v => Number.isSafeInteger(v) && v >= 1 && v <= 8192) || sw * sh > MAX_LOCAL_PIXELS
    || ![spec.width, spec.height].every(v => Number.isSafeInteger(v) && v >= 1 && v <= 4096)
    || spec.width * spec.height > MAX_LOCAL_PIXELS
    || !Number.isSafeInteger(spec.maxBytes) || spec.maxBytes < 1000 || spec.maxBytes > 4096000 || spec.maxBytes % 1000
    || ![spec.x, spec.y].every(v => Number.isSafeInteger(v) && v >= 0 && v <= 100)
    || !Number.isSafeInteger(spec.zoom) || spec.zoom < 100 || spec.zoom > 400) throw Error('Invalid application photo settings.')
  const scale = Math.max(spec.width / sw, spec.height / sh) * spec.zoom / 100
  const width = Math.min(sw, spec.width / scale), height = Math.min(sh, spec.height / scale)
  return { x: (sw - width) * spec.x / 100, y: (sh - height) * spec.y / 100, width, height }
}

/** Worker-only, validated stored-raster decode, crop and finite JPEG encoding. */
export async function createApplicationPhoto(input: Blob, spec: ApplicationPhotoSpec): Promise<ApplicationPhotoResult> {
  if (!(input instanceof Blob) || !input.size || input.size > MAX_LOCAL_BYTES) throw Error('Invalid application photo input.')
  const request = { ...spec }
  const bytes = new Uint8Array(await input.arrayBuffer())
  if (!bytes.length || bytes.length > MAX_LOCAL_BYTES) throw Error('Invalid input size.')
  const metadata: Array<[number, number]> = []
  const size = inspectPreview(bytes, metadata)
  const crop = applicationCrop(size.width, size.height, request)
  const parts: Uint8Array<ArrayBuffer>[] = []
  let start = 0
  for (const [left, right] of metadata) { parts.push(bytes.subarray(start, left)); start = right }
  parts.push(bytes.subarray(start))
  let bitmap: ImageBitmap | undefined, canvas: OffscreenCanvas | undefined
  try {
    bitmap = await createImageBitmap(new Blob(parts, { type: bytes[0] === 0xff ? 'image/jpeg' : 'image/png' }), { imageOrientation: 'none' })
    if (bitmap.width !== size.width || bitmap.height !== size.height) throw Error('Source dimensions changed.')
    canvas = new OffscreenCanvas(request.width, request.height)
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw Error('Canvas unavailable.')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, request.width, request.height)
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, request.width, request.height)
    // Keep bitmap alive through encoding: do not rely on deferred draw lifetime.
    const surface = canvas
    const candidate = await findTargetJpeg(request.maxBytes, q => surface.convertToBlob({ type: 'image/jpeg', quality: q / 100 }), () => false)
    const header = new Uint8Array(await candidate.blob.arrayBuffer())
    const output = inspectPreview(header)
    if (!validCompressedJpeg(candidate.blob) || candidate.blob.size > request.maxBytes
      || header[0] !== 0xff || header[1] !== 0xd8 || output.width !== request.width || output.height !== request.height) throw Error('Invalid application photo result.')
    return { ...candidate, width: request.width, height: request.height }
  } finally {
    try { bitmap?.close() } finally { if (canvas) canvas.width = canvas.height = 0 }
  }
}
