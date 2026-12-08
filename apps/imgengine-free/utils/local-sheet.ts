/** Browser-local sheet geometry only. No decoding, canvas allocation, I/O or printing. */
export const SHEET_MAX_EDGE = 4096
export const SHEET_MAX_PIXELS = 10_000_000
export const SHEET_MAX_COPIES = 64
const MAX_PHYSICAL_UM = 1_000_000

export type SheetDpi = 150 | 300
export interface SheetSpec {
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
  const columns = Math.min(copies, capacityColumns)
  const rows = Math.ceil(copies / columns)
  const usedHeight = rows * photoHeight + (rows - 1) * gap
  const top = margin + Math.floor((usableHeight - usedHeight) / 2)
  const placements: SheetPlacement[] = []
  for (let row = 0; row < rows; row++) {
    const count = Math.min(columns, copies - row * columns)
    const usedWidth = count * photoWidth + (count - 1) * gap
    const left = margin + Math.floor((usableWidth - usedWidth) / 2)
    for (let column = 0; column < count; column++) {
      placements.push(Object.freeze({
        id: placements.length + 1,
        x: left + column * (photoWidth + gap),
        y: top + row * (photoHeight + gap),
        width: photoWidth,
        height: photoHeight,
      }))
    }
  }
  return Object.freeze({ width, height, dpi, placements: Object.freeze(placements) })
}
