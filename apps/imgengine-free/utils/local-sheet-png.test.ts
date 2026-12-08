import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSheetPng, SHEET_MAX_PNG_BYTES } from './local-sheet-png'
import { renderSheetRaster } from './local-sheet-render'
import { MAX_LOCAL_BYTES } from './local-resize'
import type { SheetSpec } from './local-sheet'

vi.mock('./local-sheet-render', () => ({ renderSheetRaster: vi.fn() }))
const render = vi.mocked(renderSheetRaster)
const decode = vi.fn()
const close = vi.fn(), dispose = vi.fn(), encode = vi.fn()
const spec: SheetSpec = {
  paperWidthUm: 50_800, paperHeightUm: 50_800,
  photoWidthUm: 25_400, photoHeightUm: 25_400,
  marginUm: 0, gapUm: 0, dpi: 150, copies: 4,
}
function png(width = 400, height = 200, type = 'image/png') {
  const bytes = new Uint8Array(33), view = new DataView(bytes.buffer)
  view.setUint32(0, 0x89504e47); view.setUint32(4, 0x0d0a1a0a)
  view.setUint32(8, 13); view.setUint32(12, 0x49484452)
  view.setUint32(16, width); view.setUint32(20, height)
  return new Blob([bytes], { type })
}
const input = png()
// Structural encoder stub: IHDR followed by an empty IDAT and IEND. Not a decodable image.
function encoded(width = 300, height = 300, type = 'image/png') {
  const tail = new Uint8Array(24), view = new DataView(tail.buffer)
  view.setUint32(4, 0x49444154); view.setUint32(16, 0x49454e44)
  return new Blob([png(width, height), tail], { type })
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('createImageBitmap', decode)
  decode.mockResolvedValue({ width: 400, height: 200, close })
  render.mockReturnValue({ canvas: { convertToBlob: encode } as unknown as OffscreenCanvas, dispose })
  encode.mockResolvedValue(encoded())
})
afterEach(() => vi.unstubAllGlobals())

it('decodes one validated source, renders and encodes a dimension-checked PNG, and releases both resources', async () => {
  const result = await createSheetPng(input, spec, new AbortController().signal)
  expect(result).toMatchObject({ width: 300, height: 300 })
  expect(result.blob.type).toBe('image/png')
  const density = new DataView(await result.blob.slice(33, 54).arrayBuffer())
  expect([density.getUint32(4), density.getUint32(8), density.getUint32(12), density.getUint8(16)]).toEqual([0x70485973, 5906, 5906, 1])
  expect(Object.isFrozen(result)).toBe(true)
  expect(decode).toHaveBeenCalledExactlyOnceWith(expect.any(Blob), { imageOrientation: 'none' })
  expect(render).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ width: 400, height: 200 }), spec)
  expect(encode).toHaveBeenCalledExactlyOnceWith({ type: 'image/png' })
  expect(close).toHaveBeenCalledTimes(1)
  expect(close.mock.invocationCallOrder[0]).toBeLessThan(encode.mock.invocationCallOrder[0]!)
  expect(dispose).toHaveBeenCalledTimes(1)
})

it('rejects invalid geometry, empty, malformed, oversized and over-pixel inputs before decoding', async () => {
  const signal = new AbortController().signal
  const large = new Blob(['x'])
  Object.defineProperty(large, 'size', { value: MAX_LOCAL_BYTES + 1 })
  for (const candidate of [new Blob(), new Blob(['invalid']), large, png(2001, 2000)]) {
    await expect(createSheetPng(candidate, spec, signal)).rejects.toThrow()
  }
  await expect(createSheetPng(input, { ...spec, copies: 5 }, signal)).rejects.toThrow()
  expect(decode).not.toHaveBeenCalled()
  expect(render).not.toHaveBeenCalled()
})

it('rejects changed bitmap dimensions and cleans up after render or encoder failure', async () => {
  const signal = new AbortController().signal
  decode.mockResolvedValueOnce({ width: 200, height: 400, close })
  await expect(createSheetPng(input, spec, signal)).rejects.toThrow('dimensions changed')
  expect(close).toHaveBeenCalledTimes(1)
  expect(render).not.toHaveBeenCalled()
  render.mockImplementationOnce(() => { throw Error('render failed') })
  await expect(createSheetPng(input, spec, signal)).rejects.toThrow('render failed')
  expect(close).toHaveBeenCalledTimes(2)
  encode.mockRejectedValueOnce(Error('encode failed'))
  await expect(createSheetPng(input, spec, signal)).rejects.toThrow('encode failed')
  expect(close).toHaveBeenCalledTimes(3)
  expect(dispose).toHaveBeenCalledTimes(1)
})

it('rejects wrong type, header, dimensions, and oversized encoder output', async () => {
  const large = encoded()
  Object.defineProperty(large, 'size', { value: SHEET_MAX_PNG_BYTES + 1 })
  for (const blob of [encoded(300, 300, 'image/jpeg'), new Blob([new Uint8Array(33)], { type: 'image/png' }), encoded(300, 301), large]) {
    encode.mockResolvedValueOnce(blob)
    await expect(createSheetPng(input, spec, new AbortController().signal)).rejects.toThrow('Invalid sheet PNG')
  }
  expect(close).toHaveBeenCalledTimes(4)
  expect(dispose).toHaveBeenCalledTimes(4)
})

it('rejects cancellation before reading, after decoding, and after encoding without publishing a stale result', async () => {
  const pre = new AbortController(); pre.abort()
  await expect(createSheetPng(input, spec, pre.signal)).rejects.toThrow('cancelled')
  expect(decode).not.toHaveBeenCalled()
  const duringDecode = new AbortController()
  decode.mockImplementationOnce(async () => {
    duringDecode.abort()
    return { width: 400, height: 200, close }
  })
  await expect(createSheetPng(input, spec, duringDecode.signal)).rejects.toThrow('cancelled')
  expect(close).toHaveBeenCalledTimes(1)
  expect(render).not.toHaveBeenCalled()
  const duringEncode = new AbortController()
  encode.mockImplementationOnce(async () => { duringEncode.abort(); return encoded() })
  await expect(createSheetPng(input, spec, duringEncode.signal)).rejects.toThrow('cancelled')
  expect(close).toHaveBeenCalledTimes(2)
  expect(dispose).toHaveBeenCalledTimes(1)
})

it('snapshots requested geometry before the first asynchronous boundary', async () => {
  const mutable = { ...spec }
  const pending = createSheetPng(input, mutable, new AbortController().signal)
  mutable.copies = 5
  await expect(pending).resolves.toMatchObject({ width: 300, height: 300 })
  expect(render.mock.calls[0]![1].copies).toBe(4)
})
