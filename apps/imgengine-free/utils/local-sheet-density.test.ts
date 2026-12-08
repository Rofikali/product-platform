import { expect, it } from 'vitest'
import { withSheetPngDensity } from './local-sheet-density'

function chunk(type: number, data: Uint8Array<ArrayBuffer> = new Uint8Array()) {
  const bytes = new Uint8Array(data.length + 12), view = new DataView(bytes.buffer)
  view.setUint32(0, data.length); view.setUint32(4, type); bytes.set(data, 8)
  return bytes
}
const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const ihdr = chunk(0x49484452, new Uint8Array(13))
const idat = chunk(0x49444154, new Uint8Array([1, 2, 3]))
const iend = chunk(0x49454e44)
const oldDensity = chunk(0x70485973, new Uint8Array(9))
const ancillary = chunk(0x74455874, new Uint8Array([97, 0, 98]))
const signal = () => new AbortController().signal
const max = 1024 * 1024
function fixture(...chunks: Uint8Array<ArrayBuffer>[]) { return new Blob([signature, ihdr, ...chunks], { type: 'image/png' }) }
it.each([[150, 5906], [300, 11811]] as const)('sets %i DPI and preserves compressed payload and ancillary chunks', async (dpi, ppm) => {
  const source = fixture(ancillary, idat, iend)
  const output = await withSheetPngDensity(source, dpi, signal(), max)
  const bytes = new Uint8Array(await output.arrayBuffer()), view = new DataView(bytes.buffer)
  expect(output.size).toBe(source.size + 21)
  expect([view.getUint32(33), view.getUint32(37), view.getUint32(41), view.getUint32(45), view.getUint8(49)]).toEqual([9, 0x70485973, ppm, ppm, 1])
  expect(view.getUint32(50)).toBe(dpi === 150 ? 0x679fd252 : 0x78a53f76)
  expect(bytes.slice(54)).toEqual(new Uint8Array(await source.slice(33).arrayBuffer()))
})
it('replaces a previous density and is idempotent', async () => {
  const source = fixture(ancillary, oldDensity, idat, iend)
  const once = await withSheetPngDensity(source, 300, signal(), max)
  const twice = await withSheetPngDensity(once, 300, signal(), max)
  expect(once.size).toBe(source.size)
  expect(await once.arrayBuffer()).toEqual(await twice.arrayBuffer())
  expect(new Uint8Array(await once.slice(54).arrayBuffer())).toEqual(new Uint8Array(await fixture(ancillary, idat, iend).slice(33).arrayBuffer()))
})
it('rejects invalid structure, duplicate/late density, missing IEND, trailing data and output overflow', async () => {
  for (const blob of [fixture(oldDensity, oldDensity, idat, iend), fixture(idat, oldDensity, iend), fixture(idat), fixture(iend), fixture(idat, iend, ancillary), fixture(chunk(0x70485973), idat, iend)]) {
    await expect(withSheetPngDensity(blob, 150, signal(), max)).rejects.toThrow('Invalid sheet PNG')
  }
  const source = fixture(idat, iend)
  await expect(withSheetPngDensity(source, 150, signal(), source.size)).rejects.toThrow('Invalid sheet PNG')
  const controller = new AbortController(); controller.abort()
  await expect(withSheetPngDensity(source, 150, controller.signal, max)).rejects.toThrow('cancelled')
})
it('scans beyond a 64 KiB window without altering compressed data', async () => {
  const big = chunk(0x49444154, new Uint8Array(70_000).fill(0x42))
  const source = fixture(big, iend)
  const output = await withSheetPngDensity(source, 300, signal(), max)
  expect(await output.slice(54).arrayBuffer()).toEqual(await source.slice(33).arrayBuffer())
})
