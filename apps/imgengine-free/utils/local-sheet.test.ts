import { expect, it } from 'vitest'
import { planPhotoSheet, sheetPixels, SHEET_MAX_COPIES, SHEET_MAX_PIXELS, type SheetSpec } from './local-sheet'

const a4: SheetSpec = {
  paperWidthUm: 210_000, paperHeightUm: 297_000,
  photoWidthUm: 35_000, photoHeightUm: 45_000,
  marginUm: 5_000, gapUm: 2_000, dpi: 300, copies: 12,
}

it('rounds half up using exact integer micrometres and supported DPI', () => {
  expect([126, 127, 128].map(um => sheetPixels(um, 300))).toEqual([1, 2, 2])
  expect(sheetPixels(25_400, 150)).toBe(150)
  expect(sheetPixels(25_400, 300)).toBe(300)
  expect(sheetPixels(0, 300)).toBe(0)
})

it('plans A4 at 300 DPI with exactly twelve immutable 35 × 45 mm copies', () => {
  const plan = planPhotoSheet(a4)
  expect([plan.width, plan.height]).toEqual([2480, 3508])
  expect(plan.placements).toHaveLength(12)
  expect(plan.placements.map(p => p.id)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1))
  expect(plan.placements[0]).toEqual({ id: 1, x: 159, y: 933, width: 413, height: 531 })
  expect(plan.placements[11]).toEqual({ id: 12, x: 1252, y: 2043, width: 413, height: 531 })
  expect(Object.isFrozen(plan) && Object.isFrozen(plan.placements) && plan.placements.every(Object.isFrozen)).toBe(true)
  expect(planPhotoSheet(a4)).toEqual(plan)
})

it('retains exact paper sizes and accepts exact capacity, never truncates', () => {
  const spec: SheetSpec = { paperWidthUm: 50_800, paperHeightUm: 50_800, photoWidthUm: 25_400, photoHeightUm: 25_400, marginUm: 0, gapUm: 0, dpi: 150, copies: 4 }
  expect(planPhotoSheet(spec).placements.map(({ x, y }) => [x, y])).toEqual([[0, 0], [150, 0], [0, 150], [150, 150]])
  expect(() => planPhotoSheet({ ...spec, copies: 5 })).toThrow('do not fit')
  expect(planPhotoSheet({ ...a4, paperWidthUm: 101_600, paperHeightUm: 152_400, copies: 2 }).width).toBe(1200)
})

it('rejects non-integer, non-finite, unsupported and oversized requests before placement', () => {
  for (const invalid of [0, -1, 1.5, NaN, Infinity, SHEET_MAX_COPIES + 1]) expect(() => planPhotoSheet({ ...a4, copies: invalid })).toThrow()
  for (const invalid of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER]) expect(() => planPhotoSheet({ ...a4, marginUm: invalid })).toThrow()
  expect(() => planPhotoSheet({ ...a4, dpi: 600 as SheetSpec['dpi'] })).toThrow('DPI')
  expect(() => planPhotoSheet({ ...a4, paperWidthUm: 1 })).toThrow('paper width')
  expect(() => planPhotoSheet({ ...a4, photoWidthUm: 0 })).toThrow('photo width')
  expect(() => planPhotoSheet({ ...a4, paperWidthUm: 400_000 })).toThrow('paper width')
  expect(() => planPhotoSheet({ ...a4, paperWidthUm: 330_000, paperHeightUm: 330_000 })).toThrow('pixel budget')
  expect(() => planPhotoSheet({ ...a4, marginUm: 200_000 })).toThrow('do not fit')
})

it('keeps all accepted placements inside rounded margins, nonoverlapping and exact count', () => {
  for (const dpi of [150, 300] as const) for (const copies of [1, 2, 5, 12, 30]) {
    const spec = { ...a4, dpi, copies }
    const plan = planPhotoSheet(spec)
    const margin = sheetPixels(spec.marginUm, dpi)
    expect(plan.width * plan.height).toBeLessThanOrEqual(SHEET_MAX_PIXELS)
    expect(plan.placements).toHaveLength(copies)
    for (const [index, p] of plan.placements.entries()) {
      expect(p.x).toBeGreaterThanOrEqual(margin); expect(p.y).toBeGreaterThanOrEqual(margin)
      expect(p.x + p.width).toBeLessThanOrEqual(plan.width - margin)
      expect(p.y + p.height).toBeLessThanOrEqual(plan.height - margin)
      for (const q of plan.placements.slice(0, index)) {
        expect(p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y).toBe(true)
      }
    }
  }
})
