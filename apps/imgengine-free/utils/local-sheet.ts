/** Browser-local sheet geometry only. No decoding, canvas allocation, I/O or printing. */
export const SHEET_MAX_EDGE = 4096
export const SHEET_MAX_PIXELS = 10_000_000
export const SHEET_MAX_COPIES = 64
const MAX_PHYSICAL_UM = 1_000_000

export type SheetDpi = 150 | 300
export interface SheetPoint { readonly x: number, readonly y: number }
export interface SheetFrame { readonly zoom: number, readonly horizontal: number, readonly vertical: number }
export interface SheetSpec {
  readonly positions?: readonly SheetPoint[]
  readonly frame?: SheetFrame
  readonly columns?: number
  readonly startAtMargin?: boolean
  readonly paperWidthUm: number
  readonly paperHeightUm: number
  readonly photoWidthUm: number
  readonly photoHeightUm: number
  readonly marginUm: number
  readonly gapUm: number
  readonly dpi: SheetDpi
  readonly copies: number
}
export interface SheetPlacement {
  readonly id: number
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}
export interface SheetPlan {
  readonly width: number
  readonly height: number
  readonly dpi: SheetDpi
  readonly placements: readonly SheetPlacement[]
}

function boundedInteger(value: number, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw Error(`Invalid ${label}.`)
  return value
}

/** Positive half-up rounding of micrometres to raster pixels (25,400 µm/in). */
export function sheetPixels(um: number, dpi: SheetDpi): number {
  boundedInteger(um, 0, MAX_PHYSICAL_UM, 'physical dimension')
  if (dpi !== 150 && dpi !== 300) throw Error('Unsupported sheet DPI.')
  // Product <= 300,000,000; arithmetic is exact within safe integers.
  return Math.floor((um * dpi + 12_700) / 25_400)
}

/** Quantize once, center each row, return exactly the requested count or reject. */
export function planPhotoSheet(spec: SheetSpec): SheetPlan {
  const { dpi } = spec
  const width = boundedInteger(sheetPixels(spec.paperWidthUm, dpi), 1, SHEET_MAX_EDGE, 'paper width')
  const height = boundedInteger(sheetPixels(spec.paperHeightUm, dpi), 1, SHEET_MAX_EDGE, 'paper height')
  if (width * height > SHEET_MAX_PIXELS) throw Error('Sheet exceeds the pixel budget.')
  const photoWidth = boundedInteger(sheetPixels(spec.photoWidthUm, dpi), 1, width, 'photo width')
  const photoHeight = boundedInteger(sheetPixels(spec.photoHeightUm, dpi), 1, height, 'photo height')
  const margin = sheetPixels(spec.marginUm, dpi)
  const gap = sheetPixels(spec.gapUm, dpi)
  const copies = boundedInteger(spec.copies, 1, SHEET_MAX_COPIES, 'copy count')
  const usableWidth = width - 2 * margin
  const usableHeight = height - 2 * margin
  if (usableWidth < photoWidth || usableHeight < photoHeight) throw Error('Photos do not fit the sheet.')
  const capacityColumns = Math.floor((usableWidth + gap) / (photoWidth + gap))
  const capacityRows = Math.floor((usableHeight + gap) / (photoHeight + gap))
  if (copies > capacityColumns * capacityRows) throw Error('Requested copies do not fit the sheet.')
  if (spec.frame !== undefined) {
    boundedInteger(spec.frame.zoom, 100, 400, 'zoom')
    boundedInteger(spec.frame.horizontal, 0, 100, 'horizontal framing')
    boundedInteger(spec.frame.vertical, 0, 100, 'vertical framing')
  }
  const maximum = Math.min(copies, capacityColumns)
  const columns = spec.columns === undefined ? maximum : boundedInteger(spec.columns, 1, maximum, 'column count')
  const rows = Math.ceil(copies / columns)
  if (rows > capacityRows) throw Error('Choose more columns or fewer copies to fit the paper.')
  if (spec.positions !== undefined && (!Array.isArray(spec.positions) || spec.positions.length !== copies)) {
    throw Error('Position count must match the number of copies.')
  }
  const usedHeight = rows * photoHeight + (rows - 1) * gap
  const top = spec.startAtMargin ? margin : margin + Math.floor((usableHeight - usedHeight) / 2)
  const placements: SheetPlacement[] = []
  for (let row = 0; row < rows; row++) {
    const count = Math.min(columns, copies - row * columns)
    const usedWidth = count * photoWidth + (count - 1) * gap
    const left = spec.startAtMargin ? margin : margin + Math.floor((usableWidth - usedWidth) / 2)
    for (let column = 0; column < count; column++) {
      const id = placements.length + 1
      const point = spec.positions === undefined
        ? { x: left + column * (photoWidth + gap), y: top + row * (photoHeight + gap) }
        : spec.positions[id - 1]
      if (!point) throw Error('Missing photo position.')
      const x = boundedInteger(point.x, margin, width - margin - photoWidth, 'left position within the margins')
      const y = boundedInteger(point.y, margin, height - margin - photoHeight, 'top position within the margins')
      if (spec.positions && placements.some(p => Math.abs(p.x - x) < photoWidth + gap && Math.abs(p.y - y) < photoHeight + gap)) {
        throw Error('Leave the selected gap between photos. Choose a free space.')
      }
      placements.push(Object.freeze({ id, x, y, width: photoWidth, height: photoHeight }))
    }
  }
  return Object.freeze({ width, height, dpi, placements: Object.freeze(placements) })
}

export function sheetBounds(plan: SheetPlan, selected: number) {
  const group = selected === 0 ? plan.placements : plan.placements.filter(p => p.id === selected)
  if (!group.length) throw Error('Unknown copy.')
  return {
    x: Math.min(...group.map(p => p.x)), y: Math.min(...group.map(p => p.y)),
    right: Math.max(...group.map(p => p.x + p.width)), bottom: Math.max(...group.map(p => p.y + p.height))
  }
}

// Work in integer output pixels, including for the final browser worker.
export function moveSheet(spec: SheetSpec, plan: SheetPlan, selected: number, dx: number, dy: number, clamp: boolean) {
  const box = sheetBounds(plan, selected)
  const margin = sheetPixels(spec.marginUm, spec.dpi)
  if (clamp) {
    dx = Math.max(margin - box.x, Math.min(Math.round(dx), plan.width - margin - box.right))
    dy = Math.max(margin - box.y, Math.min(Math.round(dy), plan.height - margin - box.bottom))
  }
  const positions = plan.placements.map(({ id, x, y }) => selected === 0 || selected === id
    ? { x: x + dx, y: y + dy } : { x, y })
  planPhotoSheet({ ...spec, positions })
  return positions
}

export const defaultFrame = Object.freeze({ zoom: 100, horizontal: 50, vertical: 50 })

export function sheetCrop(width: number, height: number, photo: Pick<SheetPlacement,'width'|'height'>, frame: SheetFrame = defaultFrame) {
  const scale = Math.max(photo.width / width, photo.height / height) * (frame.zoom / 100)
  const sw = Math.min(width, photo.width / scale)
  const sh = Math.min(height, photo.height / scale)
  return { x: (width - sw) * frame.horizontal / 100, y: (height - sh) * frame.vertical / 100, width: sw, height: sh }
}
