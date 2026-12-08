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
function micrometres(value: string) {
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
