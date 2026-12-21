import { planPhotoSheet, type SheetSpec } from './local-sheet'

export const SHEET_PAPERS = Object.freeze({
  A4: Object.freeze([210, 297] as const),
  A5: Object.freeze([148, 210] as const),
  A6: Object.freeze([105, 148] as const),
  '4x6': Object.freeze([101.6, 152.4] as const),
})
export type SheetFields = {
  paperWidth: string, paperHeight: string, photoWidth: string, photoHeight: string,
  margin: string, gap: string, dpi: string, copies: string,
}
export function defaultSheetFields(): SheetFields {
  return { paperWidth: '210', paperHeight: '297', photoWidth: '35', photoHeight: '45', margin: '5', gap: '2', dpi: '300', copies: '12' }
}
export function micrometres(value: string) {
  // At most three fractional digits; decimal text is converted exactly.
  if (!/^\d{1,4}(?:\.\d{1,3})?$/.test(value)) throw Error('Use millimetres with up to three decimal places.')
  const [whole, fraction = ''] = value.split('.')
  return Number(whole) * 1000 + Number(fraction.padEnd(3, '0'))
}
export function parseSheetFields(fields: SheetFields): SheetSpec {
  if (fields.dpi !== '150' && fields.dpi !== '300') throw Error('Choose 150 or 300 DPI.')
  if (!/^\d{1,2}$/.test(fields.copies)) throw Error('Enter a whole-number copy count.')
  const spec: SheetSpec = {
    paperWidthUm: micrometres(fields.paperWidth), paperHeightUm: micrometres(fields.paperHeight),
    photoWidthUm: micrometres(fields.photoWidth), photoHeightUm: micrometres(fields.photoHeight),
    marginUm: micrometres(fields.margin), gapUm: micrometres(fields.gap),
    dpi: fields.dpi === '150' ? 150 : 300, copies: Number(fields.copies),
  }
  planPhotoSheet(spec)
  return Object.freeze(spec)
}

// Physical dimensions only. Application authorities choose their own requirements.
export const PHOTO_SIZES = Object.freeze({
  '35x45': Object.freeze(['35', '45'] as const),
  '30x40': Object.freeze(['30', '40'] as const),
  '25x35': Object.freeze(['25', '35'] as const),
  '2x2in': Object.freeze(['50.8', '50.8'] as const),
})

export function matchingPhotoSize(fields: Pick<SheetFields, 'photoWidth' | 'photoHeight'>): string {
  return Object.entries(PHOTO_SIZES).find(([, [width, height]]) =>
    fields.photoWidth === width && fields.photoHeight === height)?.[0] ?? ''
}
