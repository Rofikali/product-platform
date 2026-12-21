import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { defaultFrame, moveSheet, planPhotoSheet, sheetBounds, sheetCrop, sheetPixels,
  type SheetSpec, type SheetPoint, type SheetFrame, type SheetPlan } from '../utils/local-sheet'
import { micrometres, parseSheetFields, type SheetFields } from '../utils/local-sheet-settings'
import type { SheetSource } from '../utils/local-sheet-source'
import { useSurfaceDrag } from './useSurfaceDrag'

type Layout = Pick<SheetSpec, 'columns' | 'startAtMargin' | 'positions'>
type XY = 'x' | 'y'
const message = (e: unknown) => e instanceof Error ? e.message : 'Check the layout.'
const mm = (pixels: number, dpi: number) => String(Math.round(pixels * 25400 / dpi) / 1000)
const percent = (value: number) => Math.min(100, Math.max(0, Math.round(value)))
const arrows: Record<string, [number,number]> = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }

export function useSheetPlacement(fields: SheetFields, source: Readonly<Ref<SheetSource | undefined>>,
  busy: Readonly<Ref<boolean>>, invalidate: () => void) {
  const layout = shallowRef<Layout>({})
  const frame = shallowRef<SheetFrame>(defaultFrame)
  const selected = ref(0)
  const drafts = ref<Partial<Record<XY,string>>>({})
  const note = ref('')
  const past = shallowRef<Layout[]>([])
  const future = shallowRef<Layout[]>([])
  const automatic = computed(() => {
    try { return { spec: parseSheetFields(fields), error: '' } }
    catch (e) { return { spec: undefined, error: message(e) } }
  })
  const columns = computed(() => {
    const base = automatic.value.spec
    if (!base) return []
    const plan = planPhotoSheet(base)
    const max = plan.placements.filter(p => p.y === plan.placements[0]!.y).length
    return Array.from({ length: max }, (_, i) => i + 1).filter(n => {
      try { planPhotoSheet({ ...base, columns: n }); return true } catch { return false }
    })
  })
  const spec = computed(() => automatic.value.spec && { ...automatic.value.spec, ...layout.value, frame: frame.value })
  const plan = computed(() => spec.value && planPhotoSheet(spec.value))
  const box = computed(() => plan.value && sheetBounds(plan.value, selected.value))
  const margin = computed(() => spec.value ? sheetPixels(spec.value.marginUm, spec.value.dpi) : 0)
  const crop = computed(() => source.value && plan.value &&
    sheetCrop(source.value.width, source.value.height, plan.value.placements[0]!, frame.value))
  const viewBox = computed(() => {
    const c = crop.value
    return c ? [c.x, c.y, c.width, c.height].join(' ') : undefined
  })
  function clearDraft() { drafts.value = {}; note.value = '' }
  function remember() {
    past.value = [...past.value.slice(-29), layout.value]
    future.value = []
  }
  function apply(next: Layout) {
    cancelPaper()
    remember()
    selected.value = 0
    clearDraft()
    layout.value = next
  }
  function history(redo: boolean) {
    cancelPaper()
    const from = redo ? future : past, to = redo ? past : future
    if (!from.value.length) return
    to.value = [...to.value, layout.value]
    layout.value = from.value[from.value.length - 1]!
    from.value = from.value.slice(0, -1)
    clearDraft()
  }
  function select(id: number) {
    cancelPaper()
    selected.value = id
    clearDraft()
  }
  function coordinate(axis: XY) {
    return drafts.value[axis] ?? (box.value && plan.value ? mm(box.value[axis], plan.value.dpi) : '')
  }
  const invalid = ref('')
  function edit(axis: XY, text: string) {
    cancelPaper()
    drafts.value[axis] = text
    const b = box.value, p = plan.value, s = spec.value
    if (!p || !s || !b) return
    invalidate()
    try {
      const dx = sheetPixels(micrometres(coordinate('x')), p.dpi) - b.x
      const dy = sheetPixels(micrometres(coordinate('y')), p.dpi) - b.y
      const positions = moveSheet(s, p, selected.value, dx, dy, false)
      if (dx || dy) { remember(); layout.value = { ...layout.value, positions } }
      invalid.value = ''
      note.value = ''
    } catch (e) { invalid.value = message(e) }
  }
  watch(drafts, () => { invalid.value = '' }, { flush: 'sync' })
  function translate(start: SheetPlan, id: number, dx: number, dy: number, save: () => void) {
    const s = spec.value
    if (!s) return
    clearDraft()
    try {
      const positions = moveSheet(s, start, id, dx, dy, true)
      if (positions.some((v,i) => v.x !== plan.value!.placements[i]!.x || v.y !== plan.value!.placements[i]!.y)) {
        save()
        layout.value = { ...layout.value, positions }
      }
    } catch (e) { note.value = message(e) }
  }
  const { down: paperDown, cancel: cancelPaper } = useSurfaceDrag((bounds, _edge, event) => {
    const p = plan.value
    if (busy.value || !p) return
    const target = (event.target as Element).closest('[data-copy]')
    if (selected.value && target) selected.value = Number(target.getAttribute('data-copy'))
    const id = selected.value, start = sheetBounds(p, id)
    const sx = p.width / bounds.width, sy = p.height / bounds.height
    const offsetX = target ? 0 : (event.clientX - bounds.left) * sx - start.x
    const offsetY = target ? 0 : (event.clientY - bounds.top) * sy - start.y
    let changed = false
    const place = (dx: number, dy: number) => translate(p, id, offsetX + sx * dx, offsetY + sy * dy, () => {
      if (!changed) remember()
      changed = true
    })
    if (!target) place(0, 0)
    else clearDraft()
    return place
  })
  function key(event: KeyboardEvent) {
    const step = arrows[event.key]
    if (busy.value || !plan.value || !step) return
    event.preventDefault()
    cancelPaper()
    const d = event.shiftKey ? 10 : 1
    translate(plan.value, selected.value, step[0] * d, step[1] * d, remember)
  }
  function adjust(key: keyof SheetFrame, value: number) {
    cancelCrop()
    if (Number.isInteger(value) && value >= (key === 'zoom' ? 100 : 0) && value <= (key === 'zoom' ? 400 : 100)) {
      frame.value = { ...frame.value, [key]: value }
    }
  }
  function resetFrame() { cancelCrop(); frame.value = defaultFrame }
  const { down: cropDown, cancel: cancelCrop } = useSurfaceDrag(bounds => {
    const c = crop.value, src = source.value
    if (!c || !src || busy.value) return
    const start = frame.value
    return (dx, dy) => {
      frame.value = {
        zoom: start.zoom,
        horizontal: src.width - c.width > 1e-6 ? percent(start.horizontal - 100 * dx * c.width / bounds.width / (src.width - c.width)) : start.horizontal,
        vertical: src.height - c.height > 1e-6 ? percent(start.vertical - 100 * dy * c.height / bounds.height / (src.height - c.height)) : start.vertical
      }
    }
  })
  function stop() { cancelPaper(); cancelCrop() }
  watch(fields, () => {
    stop()
    clearDraft()
    selected.value = 0
    layout.value = {}
    past.value = []; future.value = []
  }, { flush: 'sync' })
  watch(source, () => { stop(); resetFrame() }, { flush: 'sync' })
  watch(busy, stop, { flush: 'sync' })
  watch([layout, frame], invalidate, { flush: 'sync' })
  return { automatic, plan, spec, box, selected, note, invalid, layout, past, future, columns, frame, margin, viewBox,
    coordinate, select, apply, clearDraft, history, edit, paperDown, key, cropDown, adjust, resetFrame }
}
