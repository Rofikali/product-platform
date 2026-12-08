import { beforeEach, expect, it, vi } from 'vitest'
import { loadCropPreview, type CropPreview } from './crop-preview'
import { createSheetSourceOwner } from './local-sheet-source'
import { MAX_LOCAL_BYTES, MAX_LOCAL_PIXELS } from './local-resize'

vi.mock('./crop-preview', () => ({ loadCropPreview: vi.fn() }))
const load = vi.mocked(loadCropPreview)
const file = new File(['fixture'], 'photo.png')
function preview(url = 'blob:one') {
  return { width: 100, height: 200, url, dispose: vi.fn() }
}
beforeEach(() => load.mockReset())

it('owns one frozen public view, passes existing input limits, disposes on replacement and reset', async () => {
  const one = preview(), two = preview('blob:two'), owner = createSheetSourceOwner()
  load.mockResolvedValueOnce(one).mockResolvedValueOnce(two)
  expect(await owner.select(file)).toBe(true)
  expect(load).toHaveBeenCalledWith(file, expect.any(AbortSignal), { maxBytes: MAX_LOCAL_BYTES, maxPixels: MAX_LOCAL_PIXELS })
  expect(owner.source).toEqual({ width: 100, height: 200, url: 'blob:one' })
  expect(Object.isFrozen(owner.source)).toBe(true)
  expect(await owner.select(file)).toBe(true)
  expect(one.dispose).toHaveBeenCalledTimes(1)
  expect(owner.source?.url).toBe('blob:two')
  owner.reset(); owner.reset()
  expect(two.dispose).toHaveBeenCalledTimes(1)
  expect(owner.source).toBeUndefined()
  expect(owner.busy).toBe(false)
})

it('rejects concurrent reads, aborts on reset, disposes late results and permits recovery only after settlement', async () => {
  const late = preview(), owner = createSheetSourceOwner()
  let resolve!: (value: CropPreview) => void
  load.mockReturnValueOnce(new Promise<CropPreview>(r => { resolve = r }))
  const selection = owner.select(file)
  expect(owner.busy).toBe(true)
  await expect(owner.select(file)).rejects.toThrow('previous')
  owner.reset()
  expect(load.mock.calls[0]![1].aborted).toBe(true)
  await expect(owner.select(file)).rejects.toThrow('previous')
  expect(load).toHaveBeenCalledTimes(1)
  resolve(late)
  expect(await selection).toBe(false)
  expect(late.dispose).toHaveBeenCalledTimes(1)
  expect(owner.source).toBeUndefined()
  expect(owner.busy).toBe(false)
  load.mockResolvedValueOnce(preview('blob:recovered'))
  expect(await owner.select(file)).toBe(true)
  owner.reset()
})

it('clears stale ownership after an invalid replacement and releases the busy state', async () => {
  const one = preview(), owner = createSheetSourceOwner()
  load.mockResolvedValueOnce(one).mockRejectedValueOnce(Error('invalid'))
  await owner.select(file)
  await expect(owner.select(file)).rejects.toThrow('invalid')
  expect(one.dispose).toHaveBeenCalledTimes(1)
  expect(owner.source).toBeUndefined()
  expect(owner.busy).toBe(false)
})

it('treats an aborted rejection as cancellation and permits a subsequent selection', async () => {
  const owner = createSheetSourceOwner()
  let reject!: (reason: Error) => void
  load.mockReturnValueOnce(new Promise<CropPreview>((_, r) => { reject = r }))
  const selection = owner.select(file)
  owner.reset(); reject(Error('aborted'))
  expect(await selection).toBe(false)
  expect(owner.busy).toBe(false)
  load.mockResolvedValueOnce(preview())
  expect(await owner.select(file)).toBe(true)
  owner.reset()
})
