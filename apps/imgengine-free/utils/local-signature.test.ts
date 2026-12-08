import { expect, it } from 'vitest'
import { cleanSignaturePixels, fitSignature, rasterizeSignature, signatureSize } from './local-signature'

it('validates bounded output dimensions', () => {
  expect(signatureSize('400', '150')).toEqual({ width: 400, height: 150 })
  for (const pair of [['0','10'], ['2049','1'], ['2048','2048'], ['1e2','20'], ['1.5','20']]) expect(() => signatureSize(pair[0]!, pair[1]!)).toThrow()
})
it('removes white and near-white background, retains antialias and trims bounds', () => {
  const pixels = new Uint8ClampedArray([255,255,255,255, 0,0,0,255, 128,128,128,128, 250,250,250,255, 255,255,255,0, 0,0,0,0])
  expect(cleanSignaturePixels(pixels, 3, 2, 240)).toEqual({ x: 1, y: 0, width: 2, height: 1 })
  expect(Array.from(pixels)).toEqual([0,0,0,0, 0,0,0,255, 0,0,0,64, 0,0,0,0, 0,0,0,0, 0,0,0,0])
})
it('refuses empty or invalid rasters', () => {
  expect(() => cleanSignaturePixels(new Uint8ClampedArray(4), 1, 1, 240)).toThrow('No visible')
  expect(() => cleanSignaturePixels(new Uint8ClampedArray(4), 2, 1, 240)).toThrow('Invalid')
  expect(() => cleanSignaturePixels(new Uint8ClampedArray(4), 1, 1, 127)).toThrow('Invalid')
})
it('fits without stretching and centers with five percent short-edge padding', () => {
  expect(fitSignature({ x: 0, y: 0, width: 100, height: 50 }, 200, 100)).toEqual({ x: 10, y: 5, width: 180, height: 90 })
  expect(fitSignature({ x: 0, y: 0, width: 1, height: 100 }, 1, 1)).toEqual({ x: 0, y: 0, width: 1, height: 1 })
})

it('resamples exact bounded ink into transparent or white output independently of canvas lifetime', () => {
  const source = new Uint8ClampedArray([0,0,0,0, 0,0,0,255, 0,0,0,128, 0,0,0,0])
  const bounds = { x: 1, y: 0, width: 2, height: 1 }
  const output = new Uint8ClampedArray(4 * 3 * 4)
  rasterizeSignature(source, 4, 1, bounds, output, 4, 3, false)
  expect(Array.from(output.filter((_, i) => i % 4 === 3))).toEqual([255,223,160,128, 255,223,160,128, 0,0,0,0])
  rasterizeSignature(source, 4, 1, bounds, output, 4, 3, true)
  expect(Array.from(output.filter((_, i) => i % 4 === 0))).toEqual([0,32,95,127, 0,32,95,127, 255,255,255,255])
  expect(output.filter((_, i) => i % 4 === 3).every(a => a === 255)).toBe(true)
  expect(source[7]).toBe(255)
})
it('rejects invalid bounds, destination sizes and aliased buffers before writing', () => {
  const source = new Uint8ClampedArray(16), out = new Uint8ClampedArray(16).fill(99)
  const bounds = { x: 0, y: 0, width: 2, height: 2 }
  expect(() => rasterizeSignature(source, 2, 2, bounds, source, 2, 2, false)).toThrow('Invalid')
  expect(() => rasterizeSignature(source, 2, 2, { ...bounds, x: 1 }, out, 2, 2, false)).toThrow('Invalid')
  expect(() => rasterizeSignature(source, 2, 2, bounds, out, 3, 2, false)).toThrow('Invalid')
  expect(Array.from(out).every(a => a === 99)).toBe(true)
})
