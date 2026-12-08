import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderSheetRaster } from './local-sheet-render'
import { planPhotoSheet, type SheetSpec } from './local-sheet'

const spec: SheetSpec = {
  paperWidthUm: 50_800, paperHeightUm: 50_800,
  photoWidthUm: 25_400, photoHeightUm: 25_400,
  marginUm: 0, gapUm: 0, dpi: 150, copies: 4,
}
const source = (width = 400, height = 200) => ({ width, height, close: vi.fn() } as unknown as ImageBitmap)
const fillRect = vi.fn(), drawImage = vi.fn()
const context = { fillStyle: '', fillRect, drawImage, imageSmoothingEnabled: false, imageSmoothingQuality: '' }
let canvas: FakeCanvas | undefined
let allocationCount = 0
let contextAvailable = true
class FakeCanvas {
  constructor(public width: number, public height: number) { canvas = this; allocationCount++ }
  getContext = vi.fn(() => contextAvailable ? context : null)
}
beforeEach(() => {
  canvas = undefined; allocationCount = 0; contextAvailable = true
  fillRect.mockReset(); drawImage.mockReset()
  vi.stubGlobal('OffscreenCanvas', FakeCanvas)
})
afterEach(() => vi.unstubAllGlobals())

it('fills opaque white paper and draws exactly one centered crop per planned placement', () => {
  const bitmap = source(), raster = renderSheetRaster(bitmap, spec)
  expect(allocationCount).toBe(1)
  expect([raster.canvas.width, raster.canvas.height]).toEqual([300, 300])
  expect(canvas!.getContext).toHaveBeenCalledWith('2d', { alpha: false })
  expect(context.fillStyle).toBe('#ffffff')
  expect(fillRect).toHaveBeenCalledExactlyOnceWith(0, 0, 300, 300)
  expect(context.imageSmoothingEnabled).toBe(true)
  expect(context.imageSmoothingQuality).toBe('high')
  expect(drawImage.mock.calls).toEqual(planPhotoSheet(spec).placements.map(p =>
    [bitmap, 100, 0, 200, 200, p.x, p.y, p.width, p.height]))
  expect(fillRect.mock.invocationCallOrder[0]).toBeLessThan(drawImage.mock.invocationCallOrder[0]!)
  raster.dispose(); raster.dispose()
  expect([raster.canvas.width, raster.canvas.height]).toEqual([0, 0])
  expect(bitmap.close).not.toHaveBeenCalled()
})

it('center-crops portrait and preserves matching aspect ratios', () => {
  for (const [bitmap, crop] of [[source(200, 400), [0, 100, 200, 200]], [source(200, 200), [0, 0, 200, 200]]] as const) {
    drawImage.mockClear()
    const raster = renderSheetRaster(bitmap, spec)
    expect(drawImage.mock.calls[0]!.slice(1, 5)).toEqual(crop)
    raster.dispose()
  }
})

it('rejects invalid source and sheet requests before allocation', () => {
  for (const bitmap of [source(0, 100), source(1.5, 200), source(NaN, 200), source(8193, 1), source(2001, 2000)]) {
    expect(() => renderSheetRaster(bitmap, spec)).toThrow()
  }
  for (const request of [{ ...spec, copies: 5 }, { ...spec, paperWidthUm: 1 }, { ...spec, paperWidthUm: 330_000, paperHeightUm: 330_000, dpi: 300 as const }]) {
    expect(() => renderSheetRaster(source(), request)).toThrow()
  }
  expect(allocationCount).toBe(0)
})

it('releases canvas on context failure or drawing failure without closing borrowed bitmap', () => {
  const bitmap = source()
  contextAvailable = false
  expect(() => renderSheetRaster(bitmap, spec)).toThrow('unavailable')
  expect([canvas!.width, canvas!.height]).toEqual([0, 0])
  contextAvailable = true
  drawImage.mockImplementationOnce(() => { throw Error('draw failed') })
  expect(() => renderSheetRaster(bitmap, spec)).toThrow('draw failed')
  expect([canvas!.width, canvas!.height]).toEqual([0, 0])
  expect(bitmap.close).not.toHaveBeenCalled()
})
