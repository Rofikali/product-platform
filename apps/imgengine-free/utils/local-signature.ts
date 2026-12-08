import { MAX_LOCAL_PIXELS } from './local-resize'

export const SIGNATURE_MAX_EDGE = 2048
export const SIGNATURE_MAX_PIXELS = 1_000_000
export const SIGNATURE_PAD_WIDTH = 800
export const SIGNATURE_PAD_HEIGHT = 300
export const SIGNATURE_MAX_POINTS = 8192
export const SIGNATURE_MAX_STROKES = 128
export interface SignatureBounds { x: number, y: number, width: number, height: number }

export function signatureSize(width: string, height: string) {
  if (![width, height].every(v => /^\d{1,4}$/.test(v))) throw Error('Enter whole-number output dimensions.')
  const w = Number(width), h = Number(height)
  if (w < 1 || h < 1 || w > SIGNATURE_MAX_EDGE || h > SIGNATURE_MAX_EDGE || w * h > SIGNATURE_MAX_PIXELS) throw Error('Use up to 2048 pixels per side and 1 megapixel.')
  return { width: w, height: h }
}

/** Convert a white/transparent-background source to black ink and alpha.
 * Integer luminance and white compositing; near-white cutoff is explicit.
 * Mutates only the caller-owned RGBA buffer. No recognition or authenticity claim.
 */
export function cleanSignaturePixels(data: Uint8ClampedArray, width: number, height: number, cutoff: number): SignatureBounds {
  if (![width, height].every(v => Number.isSafeInteger(v) && v > 0 && v <= 8192)
    || width * height > MAX_LOCAL_PIXELS || data.length !== width * height * 4
    || !Number.isInteger(cutoff) || cutoff < 128 || cutoff > 255) throw Error('Invalid signature raster.')
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const luminance = Math.round((299 * data[i]! + 587 * data[i + 1]! + 114 * data[i + 2]!) / 1000)
      const darkness = Math.round((255 - luminance) * data[i + 3]! / 255)
      const alpha = 255 - darkness >= cutoff ? 0 : darkness
      data[i] = data[i + 1] = data[i + 2] = 0
      data[i + 3] = alpha
      if (alpha) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y) }
    }
  }
  if (maxX < 0) throw Error('No visible signature ink. Draw or choose an image with dark ink on a light background.')
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

export function fitSignature(bounds: SignatureBounds, width: number, height: number) {
  const margin = Math.floor(Math.min(width, height) * 0.05)
  const scale = Math.min((width - 2 * margin) / bounds.width, (height - 2 * margin) / bounds.height)
  const w = Math.max(1, Math.round(bounds.width * scale)), h = Math.max(1, Math.round(bounds.height * scale))
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h }
}

/** Resample the cleaned black-ink alpha raster using pixel-center bilinear
 * interpolation. No deferred canvas-to-canvas draw or source lifetime dependency.
 * Destination belongs to caller; transparent pixels are black/zero-alpha,
 * white output is opaque with exact black-over-white compositing.
 */
export function rasterizeSignature(source: Uint8ClampedArray, sourceWidth: number, sourceHeight: number,
  bounds: SignatureBounds, destination: Uint8ClampedArray, width: number, height: number, white: boolean): void {
  if (![sourceWidth, sourceHeight, width, height].every(v => Number.isSafeInteger(v) && v > 0)
    || sourceWidth > 8192 || sourceHeight > 8192 || sourceWidth * sourceHeight > MAX_LOCAL_PIXELS
    || width > SIGNATURE_MAX_EDGE || height > SIGNATURE_MAX_EDGE || width * height > SIGNATURE_MAX_PIXELS
    || source.length !== sourceWidth * sourceHeight * 4 || destination.length !== width * height * 4
    || ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isSafeInteger)
    || bounds.x < 0 || bounds.y < 0 || bounds.width < 1 || bounds.height < 1
    || bounds.x + bounds.width > sourceWidth || bounds.y + bounds.height > sourceHeight
    || source.buffer === destination.buffer) throw Error('Invalid signature resampling raster.')
  destination.fill(white ? 255 : 0)
  const fit = fitSignature(bounds, width, height)
  const alpha = (x: number, y: number) => source[(y * sourceWidth + x) * 4 + 3]!
  for (let y = 0; y < fit.height; y++) {
    const sy = bounds.y + Math.max(0, Math.min(bounds.height - 1, (y + 0.5) * bounds.height / fit.height - 0.5))
    const y0 = Math.floor(sy), y1 = Math.min(bounds.y + bounds.height - 1, y0 + 1), fy = sy - y0
    for (let x = 0; x < fit.width; x++) {
      const sx = bounds.x + Math.max(0, Math.min(bounds.width - 1, (x + 0.5) * bounds.width / fit.width - 0.5))
      const x0 = Math.floor(sx), x1 = Math.min(bounds.x + bounds.width - 1, x0 + 1), fx = sx - x0
      const a = Math.round((alpha(x0, y0) * (1 - fx) + alpha(x1, y0) * fx) * (1 - fy)
        + (alpha(x0, y1) * (1 - fx) + alpha(x1, y1) * fx) * fy)
      const i = ((fit.y + y) * width + fit.x + x) * 4
      if (white) destination[i] = destination[i + 1] = destination[i + 2] = 255 - a
      else destination[i + 3] = a
    }
  }
}
