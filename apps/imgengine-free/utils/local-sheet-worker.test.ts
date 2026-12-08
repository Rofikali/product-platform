import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSheetWorkerOwner, SHEET_WORKER_TIMEOUT_MS } from './local-sheet-worker'
import { MAX_LOCAL_BYTES } from './local-resize'
import { SHEET_MAX_PNG_BYTES } from './local-sheet-png'
import type { SheetSpec } from './local-sheet'

const spec: SheetSpec = {
  paperWidthUm: 50_800, paperHeightUm: 50_800, photoWidthUm: 25_400, photoHeightUm: 25_400,
  marginUm: 0, gapUm: 0, dpi: 150, copies: 4,
}
const input = new Blob(['fixture'])
const output = new Blob([new Uint8Array(33)], { type: 'image/png' })
const result = { blob: output, width: 300, height: 300 }
class FakeWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null
  onerror: (() => void) | null = null
  onmessageerror: (() => void) | null = null
  postMessage = vi.fn()
  terminate = vi.fn()
}
function fixture() {
  const workers: FakeWorker[] = []
  const factory = vi.fn(() => {
    const worker = new FakeWorker()
    workers.push(worker)
    return worker as unknown as Worker
  })
  return { workers, factory, owner: createSheetWorkerOwner(factory) }
}
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('admits one operation, snapshots request and terminates once on valid result', async () => {
  const { owner, workers, factory } = fixture()
  const mutable = { ...spec }
  const pending = owner.render(input, mutable)
  mutable.copies = 5
  expect(owner.busy).toBe(true)
  await expect(owner.render(input, spec)).rejects.toThrow('already')
  expect(factory).toHaveBeenCalledTimes(1)
  expect(workers[0]!.postMessage).toHaveBeenCalledExactlyOnceWith({ blob: input, spec })
  workers[0]!.onmessage?.({ data: result })
  expect(await pending).toEqual(result)
  expect(workers[0]!.terminate).toHaveBeenCalledTimes(1)
  expect(workers[0]!.onmessage).toBeNull()
  expect(owner.busy).toBe(false)
  expect(vi.getTimerCount()).toBe(0)
})

it('cancels and ignores late callbacks without affecting a subsequent operation', async () => {
  const { owner, workers } = fixture()
  const first = owner.render(input, spec)
  const rejected = expect(first).rejects.toThrow('cancelled')
  const stale = workers[0]!.onmessage!
  owner.cancel(); owner.cancel()
  await rejected
  expect(workers[0]!.terminate).toHaveBeenCalledTimes(1)
  const second = owner.render(input, spec)
  stale({ data: result })
  expect(owner.busy).toBe(true)
  expect(workers[1]!.terminate).not.toHaveBeenCalled()
  workers[1]!.onmessage?.({ data: result })
  await expect(second).resolves.toEqual(result)
  expect(owner.busy).toBe(false)
})

it('times out, clears the active slot and allows a new worker', async () => {
  const { owner, workers } = fixture()
  const pending = owner.render(input, spec)
  const rejected = expect(pending).rejects.toThrow('timed out')
  await vi.advanceTimersByTimeAsync(SHEET_WORKER_TIMEOUT_MS)
  await rejected
  expect(workers[0]!.terminate).toHaveBeenCalledTimes(1)
  expect(owner.busy).toBe(false)
  const second = owner.render(input, spec)
  workers[1]!.onmessage?.({ data: result })
  await expect(second).resolves.toEqual(result)
})

it('rejects malformed results, worker errors and message errors with cleanup', async () => {
  const { owner, workers } = fixture()
  const large = new Blob([new Uint8Array(33)], { type: 'image/png' })
  Object.defineProperty(large, 'size', { value: SHEET_MAX_PNG_BYTES + 1 })
  for (const data of [null, { error: true }, { ...result, width: 301 }, { ...result, blob: new Blob(['x']) }, { ...result, blob: large }]) {
    const pending = owner.render(input, spec)
    const worker = workers[workers.length - 1]!
    worker.onmessage?.({ data })
    await expect(pending).rejects.toThrow('Invalid sheet result')
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  }
  for (const event of ['onerror', 'onmessageerror'] as const) {
    const pending = owner.render(input, spec)
    const worker = workers[workers.length - 1]!
    worker[event]?.()
    await expect(pending).rejects.toThrow('failed')
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  }
  expect(owner.busy).toBe(false)
  expect(vi.getTimerCount()).toBe(0)
})

it('refuses invalid input or geometry before constructing a worker and recovers from start failures', async () => {
  const { owner, factory } = fixture()
  const oversized = new Blob(['x'])
  Object.defineProperty(oversized, 'size', { value: MAX_LOCAL_BYTES + 1 })
  await expect(owner.render(oversized, spec)).rejects.toThrow()
  await expect(owner.render(input, { ...spec, copies: 5 })).rejects.toThrow()
  expect(factory).not.toHaveBeenCalled()
  factory.mockImplementationOnce(() => { throw Error('construction failed') })
  await expect(owner.render(input, spec)).rejects.toThrow('construction failed')
  const broken = new FakeWorker()
  broken.postMessage.mockImplementationOnce(() => { throw Error() })
  factory.mockReturnValueOnce(broken as unknown as Worker)
  await expect(owner.render(input, spec)).rejects.toThrow('Cannot start')
  expect(broken.terminate).toHaveBeenCalledTimes(1)
  expect(owner.busy).toBe(false)
  expect(vi.getTimerCount()).toBe(0)
})
