import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createLocalSheetEditor } from './useLocalSheet'
import { createSheetSourceOwner, type SheetSource } from '../utils/local-sheet-source'
import { createSheetWorkerOwner } from '../utils/local-sheet-worker'
import type { SheetPng } from '../utils/local-sheet-png'
import type { SheetSpec } from '../utils/local-sheet'

vi.mock('../utils/local-sheet-source', () => ({ createSheetSourceOwner: vi.fn() }))
vi.mock('../utils/local-sheet-worker', () => ({ createSheetWorkerOwner: vi.fn() }))
const file = new File(['fixture'], 'photo.png')
const preview: SheetSource = Object.freeze({ width: 400, height: 200, url: 'blob:source' })
const output: SheetPng = { blob: new Blob([new Uint8Array(33)], { type: 'image/png' }), width: 300, height: 300 }
const spec: SheetSpec = {
  paperWidthUm: 50_800, paperHeightUm: 50_800, photoWidthUm: 25_400, photoHeightUm: 25_400,
  marginUm: 0, gapUm: 0, dpi: 150, copies: 4,
}
const select = vi.fn<(file: File) => Promise<boolean>>()
const reset = vi.fn()
const render = vi.fn<(file: Blob, spec: SheetSpec) => Promise<SheetPng>>()
const cancel = vi.fn()
let currentSource: SheetSource | undefined
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
beforeEach(() => {
  vi.resetAllMocks()
  currentSource = undefined
  reset.mockImplementation(() => { currentSource = undefined })
  select.mockImplementation(async () => { currentSource = preview; return true })
  render.mockResolvedValue(output)
  vi.mocked(createSheetSourceOwner).mockReturnValue({
    get source() { return currentSource }, busy: false, select, reset,
  })
  vi.mocked(createSheetWorkerOwner).mockReturnValue({ busy: false, render, cancel })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:result')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

it('connects the original selected file and validated settings to the worker and owns one result URL', async () => {
  const editor = createLocalSheetEditor()
  expect(await editor.render(spec)).toBe(false)
  expect(await editor.select(file)).toBe(true)
  expect(editor.source.value).toEqual(preview)
  expect(await editor.render(spec)).toBe(true)
  expect(render).toHaveBeenCalledExactlyOnceWith(file, spec)
  expect(editor.result.value).toEqual({ url: 'blob:result', width: 300, height: 300, bytes: 33 })
  expect(Object.isFrozen(editor.result.value)).toBe(true)
  editor.invalidate(); editor.invalidate()
  expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:result')
  expect(editor.result.value).toBeUndefined()
  expect(editor.source.value).toEqual(preview)
  editor.reset()
})

it('rejects invalid geometry and clears the previous output before another attempt', async () => {
  const editor = createLocalSheetEditor()
  await editor.select(file)
  await editor.render(spec)
  expect(await editor.render({ ...spec, copies: 5 })).toBe(false)
  expect(render).toHaveBeenCalledTimes(1)
  expect(editor.error.value).toContain('do not fit')
  expect(editor.result.value).toBeUndefined()
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
  editor.reset()
})

it('holds selection slot after reset until read settles and ignores late completion', async () => {
  const editor = createLocalSheetEditor(), pending = deferred<boolean>()
  select.mockReturnValueOnce(pending.promise)
  const first = editor.select(file)
  expect(editor.busy.value).toBe(true)
  editor.reset()
  expect(await editor.select(file)).toBe(false)
  expect(await editor.render(spec)).toBe(false)
  pending.resolve(true)
  expect(await first).toBe(false)
  expect(editor.source.value).toBeUndefined()
  expect(editor.busy.value).toBe(false)
  expect(await editor.select(file)).toBe(true)
  editor.reset()
})

it('ignores a cancelled worker result even when a newer render is active', async () => {
  const editor = createLocalSheetEditor(), first = deferred<SheetPng>(), second = deferred<SheetPng>()
  await editor.select(file)
  render.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  const old = editor.render(spec)
  expect(await editor.render(spec)).toBe(false)
  editor.cancel()
  const fresh = editor.render(spec)
  first.resolve(output)
  expect(await old).toBe(false)
  expect(editor.rendering.value).toBe(true)
  expect(URL.createObjectURL).not.toHaveBeenCalled()
  second.resolve(output)
  expect(await fresh).toBe(true)
  expect(editor.rendering.value).toBe(false)
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
  editor.reset()
})

it('clears output and selected source on replacement failure and recovers from render failure', async () => {
  const editor = createLocalSheetEditor()
  await editor.select(file)
  await editor.render(spec)
  select.mockRejectedValueOnce(Error('bad input'))
  expect(await editor.select(file)).toBe(false)
  expect(editor.source.value).toBeUndefined()
  expect(editor.result.value).toBeUndefined()
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
  expect(editor.error.value).toContain('JPEG or PNG')
  expect(await editor.render(spec)).toBe(false)
  await editor.select(file)
  render.mockRejectedValueOnce(Error('worker failed'))
  expect(await editor.render(spec)).toBe(false)
  expect(editor.error.value).toContain('could not finish')
  expect(editor.busy.value).toBe(false)
  expect(await editor.render(spec)).toBe(true)
  editor.reset()
})

it('suppresses a stale rejection after reset without altering the next selection', async () => {
  const editor = createLocalSheetEditor(), pending = deferred<SheetPng>()
  await editor.select(file)
  render.mockReturnValueOnce(pending.promise)
  const old = editor.render(spec)
  editor.reset()
  await editor.select(file)
  pending.reject(Error('old worker'))
  expect(await old).toBe(false)
  expect(editor.error.value).toBe('')
  expect(editor.source.value).toEqual(preview)
  expect(editor.busy.value).toBe(false)
  editor.reset()
})
