import { validCompressedJpeg } from './local-compress'

export const TARGET_JPEG_MIN_KB = 1
export const TARGET_JPEG_MAX_KB = 4096
export const TARGET_JPEG_QUALITIES = Object.freeze([95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40] as const)
export class TargetJpegUnreachableError extends Error {}

export function targetJpegBytes(value: string): number {
  if (!/^\d{1,4}$/.test(value)) throw Error('Enter a whole-number target from 1 to 4096 KB.')
  const kb = Number(value)
  if (kb < TARGET_JPEG_MIN_KB || kb > TARGET_JPEG_MAX_KB) throw Error('Enter a target from 1 to 4096 KB.')
  return kb * 1000
}

/** Try a finite descending quality ladder, never assume encoder size monotonicity.
 * One encode in flight, no retained rejected candidates and no resizing.
 * A returned JPEG is at or below the exact decimal-KB ceiling, not necessarily
 * the globally highest quality or exactly the requested byte count.
 */
export async function findTargetJpeg(
  targetBytes: number,
  encode: (quality: number) => Promise<Blob | null>,
  cancelled: () => boolean,
): Promise<{ blob: Blob, quality: number }> {
  if (!Number.isSafeInteger(targetBytes) || targetBytes < TARGET_JPEG_MIN_KB * 1000
    || targetBytes > TARGET_JPEG_MAX_KB * 1000) throw Error('Invalid target size.')
  for (const quality of TARGET_JPEG_QUALITIES) {
    if (cancelled()) throw Error('Compression cancelled.')
    const blob = await encode(quality)
    if (cancelled()) throw Error('Compression cancelled.')
    if (!validCompressedJpeg(blob)) throw Error('Local JPEG encoding failed.')
    if (blob.size <= targetBytes) return { blob, quality }
  }
  throw new TargetJpegUnreachableError('Cannot reach this target at the current dimensions and supported JPEG quality. Try a larger target or resize the image first.')
}
