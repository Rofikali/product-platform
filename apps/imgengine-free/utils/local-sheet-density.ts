import type { SheetDpi } from './local-sheet'

const PNG_SIGNATURE = 0x89504e47
const IHDR = 0x49484452, IDAT = 0x49444154, IEND = 0x49454e44, PHYS = 0x70485973
const MAX_CHUNKS = 8192
const HEADER_WINDOW = 64 * 1024

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function densityChunk(dpi: SheetDpi) {
  if (dpi !== 150 && dpi !== 300) throw Error('Unsupported sheet DPI.')
  const pixelsPerMetre = Math.round(dpi * 10_000 / 254)
  const chunk = new Uint8Array(21), view = new DataView(chunk.buffer)
  view.setUint32(0, 9); view.setUint32(4, PHYS)
  view.setUint32(8, pixelsPerMetre); view.setUint32(12, pixelsPerMetre)
  chunk[16] = 1 // metres
  view.setUint32(17, crc32(chunk.subarray(4, 17)))
  return chunk
}

/** Rewrite only the physical density chunk of an encoder-produced PNG.
 * Structural chunk checks, not a general PNG validator or IDAT CRC verifier.
 * Blob slices preserve compressed pixels without a whole-file JS buffer.
 */
export async function withSheetPngDensity(blob: Blob, dpi: SheetDpi, signal: AbortSignal, maxBytes: number): Promise<Blob> {
  const invalid = () => Error('Invalid sheet PNG chunk structure.')
  const check = () => { if (signal.aborted) throw Error('Sheet processing cancelled.') }
  check()
  const chunk = densityChunk(dpi)
  if (blob.type !== 'image/png' || blob.size < 45 || blob.size > maxBytes) throw invalid()
  let windowStart = -1, window = new DataView(new ArrayBuffer(0))
  async function header(offset: number) {
    check()
    if (offset < windowStart || offset + 8 > windowStart + window.byteLength) {
      windowStart = offset
      window = new DataView(await blob.slice(offset, Math.min(blob.size, offset + HEADER_WINDOW)).arrayBuffer())
      check()
    }
    const local = offset - windowStart
    if (local < 0 || local + 8 > window.byteLength) throw invalid()
    return [window.getUint32(local), window.getUint32(local + 4)] as const
  }
  const signature = await header(0)
  if (signature[0] !== PNG_SIGNATURE || signature[1] !== 0x0d0a1a0a) throw invalid()
  let offset = 8, seenData = false, seenEnd = false
  let previousDensity: number | undefined
  for (let count = 0; offset < blob.size; count++) {
    if (count >= MAX_CHUNKS || offset + 12 > blob.size) throw invalid()
    const [length, type] = await header(offset)
    const end = offset + length + 12
    if (end > blob.size || (count === 0 ? type !== IHDR || length !== 13 : type === IHDR)) throw invalid()
    if (type === PHYS) {
      if (length !== 9 || seenData || previousDensity !== undefined) throw invalid()
      previousDensity = offset
    }
    if (type === IDAT) seenData = true
    if (type === IEND) {
      if (!seenData || length !== 0 || end !== blob.size) throw invalid()
      seenEnd = true
    }
    offset = end
  }
  check()
  if (!seenEnd) throw invalid()
  const parts = previousDensity === undefined
    ? [blob.slice(0, 33), chunk, blob.slice(33)]
    : [blob.slice(0, 33), chunk, blob.slice(33, previousDensity), blob.slice(previousDensity + 21)]
  const output = new Blob(parts, { type: 'image/png' })
  if (output.size > maxBytes) throw invalid()
  return output
}
