import { MAX_LOCAL_PIXELS, MAX_OUTPUT_EDGE, linkedEdge } from './local-resize'
import type { PixelCrop, RasterSize } from './local-crop'

export const edges = ['nw', 'ne', 'sw', 'n', 's', 'e', 'w', 'se'] as const
export type Edge = typeof edges[number]
export type Axis = 'width' | 'height'
const limit = (value: number, max: number) => Math.min(max, Math.max(1, Math.round(value)))

// A drag always refers to the rectangle at pointer-down, not the last rounded frame.
export function stretchCrop(box: PixelCrop, source: RasterSize, edge: Edge, dx: number, dy: number, square: boolean): PixelCrop {
  const west = edge.includes('w'), north = edge.includes('n')
  const anchorX = west ? box.x + box.width : box.x
  const anchorY = north ? box.y + box.height : box.y
  const maxWidth = Math.min(MAX_OUTPUT_EDGE, west ? anchorX : source.width - anchorX)
  const maxHeight = Math.min(MAX_OUTPUT_EDGE, north ? anchorY : source.height - anchorY)
  const dw = west ? -dx : edge.includes('e') ? dx : 0
  const dh = north ? -dy : edge.includes('s') ? dy : 0
  let width = limit(box.width + dw, maxWidth)
  let height = limit(box.height + dh, maxHeight)
  if (square) {
    const change = edge.length === 2 ? (dw + dh) / 2 : dw + dh
    width = height = limit(box.width + change, Math.min(maxWidth, maxHeight, Math.floor(Math.sqrt(MAX_LOCAL_PIXELS))))
  }
  // In free mode the source has already passed the four-megapixel limit.
  return { x: west ? anchorX - width : anchorX, y: north ? anchorY - height : anchorY, width, height }
}

// Use the numeric controls' same half-up rounding, including at the area limit.
export function linkedSize(source: RasterSize, axis: Axis, requested: number): RasterSize {
  const other = axis === 'width' ? 'height' : 'width'
  const pair = (edge: number) => Number(linkedEdge(String(edge), source[axis], source[other]))
  let lo = 1, hi = limit(requested, MAX_OUTPUT_EDGE)
  if (pair(1) > MAX_OUTPUT_EDGE) return linkedSize(source, other, MAX_OUTPUT_EDGE)
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2), paired = pair(mid)
    if (paired <= MAX_OUTPUT_EDGE && mid * paired <= MAX_LOCAL_PIXELS) lo = mid
    else hi = mid - 1
  }
  return axis === 'width' ? { width: lo, height: pair(lo) } : { width: pair(lo), height: lo }
}

export function stretchSize(box: RasterSize, source: RasterSize, edge: Edge, dx: number, dy: number, locked: boolean): RasterSize {
  const dw = edge.includes('e') ? dx : 0
  const dh = edge.includes('s') ? dy : 0
  if (locked) {
    if (edge === 's') return linkedSize(source, 'height', box.height + dh)
    if (edge === 'e') return linkedSize(source, 'width', box.width + dw)
    const ratio = source.width / source.height
    const scale = (dw * ratio + dh) / (ratio * ratio + 1)
    return ratio >= 1 ? linkedSize(source, 'width', box.width + scale * ratio)
      : linkedSize(source, 'height', box.height + scale)
  }
  const width = limit(box.width + dw, edge === 'e' ? Math.min(MAX_OUTPUT_EDGE, Math.floor(MAX_LOCAL_PIXELS / box.height)) : MAX_OUTPUT_EDGE)
  const height = limit(box.height + dh, MAX_OUTPUT_EDGE)
  if (width * height <= MAX_LOCAL_PIXELS) return { width, height }
  if (edge === 's') return { width, height: Math.floor(MAX_LOCAL_PIXELS / width) }
  const fit = Math.sqrt(MAX_LOCAL_PIXELS / (width * height))
  return { width: Math.floor(width * fit), height: Math.floor(height * fit) }
}

export function shiftPercent(start: number, pixels: number, available: number) {
  return available > 0 ? Math.min(100, Math.max(0, Math.round(start + pixels * 100 / available))) : start
}
