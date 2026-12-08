import { expect, it, vi } from 'vitest'
import { findTargetJpeg, targetJpegBytes, TARGET_JPEG_QUALITIES, TargetJpegUnreachableError } from './local-target-jpeg'

const jpeg = (size: number) => new Blob([new Uint8Array(size)], { type: 'image/jpeg' })
it('converts whole decimal KB to exact byte ceilings', () => {
  expect(['1', '20', '50', '100', '200', '4096'].map(targetJpegBytes)).toEqual([1000, 20000, 50000, 100000, 200000, 4096000])
  for (const value of ['', '0', '4097', '1.5', '1e2', '-1', ' 20', '20KB']) expect(() => targetJpegBytes(value)).toThrow()
})
it('accepts the first qualifying quality, including an exact target', async () => {
  const encode = vi.fn<(q: number) => Promise<Blob | null>>()
  encode.mockResolvedValueOnce(jpeg(20001)).mockResolvedValueOnce(jpeg(20000))
  const result = await findTargetJpeg(20000, encode, () => false)
  expect(result.quality).toBe(90)
  expect(result.blob.size).toBe(20000)
  expect(encode.mock.calls).toEqual([[95], [90]])
})
it('does not assume monotonic encoder size or exceed its finite ladder', async () => {
  const encode = vi.fn(async (q: number) => jpeg(q === 85 ? 2001 : q === 80 ? 1000 : 1500))
  expect((await findTargetJpeg(1000, encode, () => false)).quality).toBe(80)
  encode.mockClear(); encode.mockResolvedValue(jpeg(1001))
  await expect(findTargetJpeg(1000, encode, () => false)).rejects.toBeInstanceOf(TargetJpegUnreachableError)
  expect(encode.mock.calls.map(([quality]) => quality)).toEqual(TARGET_JPEG_QUALITIES)
})
it('rejects invalid bounds, encoder failure and invalid format without returning output', async () => {
  const encode = vi.fn(async () => jpeg(100))
  for (const size of [0, 999, 1000.5, NaN, Infinity, 4096001]) await expect(findTargetJpeg(size, encode, () => false)).rejects.toThrow()
  expect(encode).not.toHaveBeenCalled()
  await expect(findTargetJpeg(1000, async () => null, () => false)).rejects.toThrow('encoding failed')
  await expect(findTargetJpeg(1000, async () => new Blob(['x'], { type: 'image/png' }), () => false)).rejects.toThrow('encoding failed')
  await expect(findTargetJpeg(1000, async () => { throw Error('encoder') }, () => false)).rejects.toThrow('encoder')
})
it('checks cancellation before and after the single in-flight encode', async () => {
  const encode = vi.fn(async () => jpeg(100))
  await expect(findTargetJpeg(1000, encode, () => true)).rejects.toThrow('cancelled')
  expect(encode).not.toHaveBeenCalled()
  let cancelled = false
  const late = vi.fn(async () => { cancelled = true; return jpeg(100) })
  await expect(findTargetJpeg(1000, late, () => cancelled)).rejects.toThrow('cancelled')
  expect(late).toHaveBeenCalledTimes(1)
})
