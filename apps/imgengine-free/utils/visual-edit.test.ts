import { describe, expect, it } from 'vitest'
import { edges, linkedSize, shiftPercent, stretchCrop, stretchSize } from './visual-edit'
import { initialCrop, validatePixelCrop } from './local-crop'
import { resizeDimensions } from './local-resize'

const source = { width: 800, height: 600 }
const box = { x: 100, y: 90, width: 300, height: 250 }

describe('precise pointer controls', () => {
  it('keeps the opposite crop edge fixed and never flips a rectangle', () => {
    expect(stretchCrop(box, source, 'nw', 10, 15, false)).toEqual({ x: 110, y: 105, width: 290, height: 235 })
    expect(stretchCrop(box, source, 'w', 900, 0, false)).toEqual({ x: 399, y: 90, width: 1, height: 250 })
    expect(stretchCrop(box, source, 's', -20, 800, false)).toEqual({ ...box, height: 510 })
  })

  it('keeps every crop inside odd, portrait, landscape and narrow sources', () => {
    for (const image of [source, { width: 501, height: 719 }, { width: 8192, height: 1 }, { width: 1, height: 1 }]) {
      for (const square of [true, false]) for (const edge of edges) {
        for (const x of [-9000, -33.7, 0, 25, 9000]) for (const y of [-9900, -10, 0, 8000]) {
          const next = stretchCrop(initialCrop(image, square), image, edge, x, y, square)
          expect(validatePixelCrop(next, image)).toEqual(next)
          if (square) expect(next.width).toBe(next.height)
        }
      }
    }
  })

  it('respects aspect rounding, maximum area and per-side limits', () => {
    expect(linkedSize({ width: 401, height: 203 }, 'width', 100)).toEqual({ width: 100, height: 51 })
    expect(linkedSize({ width: 8192, height: 1 }, 'height', 1)).toEqual({ width: 4096, height: 1 })
    expect(linkedSize({ width: 60, height: 60 }, 'height', 5000)).toEqual({ width: 2000, height: 2000 })
    for (const edge of ['se', 'e', 's'] as const) for (const lock of [true, false]) {
      for (const dx of [-5000, 0, 800, 9000]) for (const dy of [-8000, 0, 700, 9000]) {
        const size = stretchSize(source, source, edge, dx, dy, lock)
        expect(resizeDimensions(String(size.width), String(size.height))).toEqual(size)
        if (edge === 'e' && !lock) expect(size.height).toBe(source.height)
        if (edge === 's' && !lock) expect(size.width).toBe(source.width)
      }
    }
  })

  it('keeps photo position stable where the crop already spans the full dimension', () => {
    expect(shiftPercent(50, 100, 0)).toBe(50)
    expect(shiftPercent(50, 25, 200)).toBe(63)
    expect(shiftPercent(60, -500, 100)).toBe(0)
    expect(shiftPercent(60, 500, 100)).toBe(100)
  })
})
