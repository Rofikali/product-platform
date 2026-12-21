import { onBeforeUnmount } from 'vue'
import { edges, type Edge } from '~/utils/visual-edit'

type Update = (dx: number, dy: number) => void
type Start = (bounds: DOMRect, edge: Edge | undefined, pointer: PointerEvent) => Update | undefined

export function useSurfaceDrag(start: Start) {
  let active: { id: number, node: HTMLElement, x: number, y: number, update: Update } | undefined
  function stop(event?: PointerEvent) {
    if (!active || (event && active.id !== event.pointerId)) return
    const { node, id } = active
    active = undefined
    node.removeAttribute('data-dragging')
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', stop)
    window.removeEventListener('blur', cancel)
    window.removeEventListener('resize', cancel)
    node.removeEventListener('lostpointercapture', stop)
    if (node.hasPointerCapture(id)) node.releasePointerCapture(id)
  }
  function cancel() { stop() }
  function move(event: PointerEvent) {
    if (!active || active.id !== event.pointerId) return
    const dx = event.clientX - active.x, dy = event.clientY - active.y
    if (!dx && !dy && !active.node.hasAttribute('data-dragging')) return
    active.node.setAttribute('data-dragging', '')
    active.update(dx, dy)
  }
  function end(event: PointerEvent) { move(event); stop(event) }
  function down(event: PointerEvent) {
    if (active || event.button !== 0 || !event.isPrimary) return
    const node = event.currentTarget as HTMLElement
    const rect = node.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const tag = (event.target as HTMLElement).closest<HTMLElement>('[data-edge]')?.dataset.edge
    const update = start(rect, edges.find(value => value === tag), event)
    if (!update) return
    event.preventDefault()
    node.focus({ preventScroll: true })
    active = { id: event.pointerId, node, x: event.clientX, y: event.clientY, update }
    try { node.setPointerCapture(event.pointerId) } catch { /* window listeners cover capture loss */ }
    node.addEventListener('lostpointercapture', stop)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', cancel)
  }
  onBeforeUnmount(cancel)
  return { down, cancel }
}
