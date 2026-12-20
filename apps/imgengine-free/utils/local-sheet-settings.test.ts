import { expect, it } from 'vitest'
import { defaultSheetFields, parseSheetFields, SHEET_PAPERS, PHOTO_SIZES, matchingPhotoSize } from './local-sheet-settings'
import { planPhotoSheet } from './local-sheet'

it('defaults to a valid twelve-copy A4 sheet at 300 DPI', () => {
  const plan = planPhotoSheet(parseSheetFields(defaultSheetFields()))
  expect([plan.width, plan.height, plan.placements.length]).toEqual([2480, 3508, 12])
})

it('converts decimal millimetres exactly and permits zero margin and gap', () => {
  const fields = { ...defaultSheetFields(), paperWidth: '101.6', paperHeight: '152.4', photoWidth: '35.125', margin: '0', gap: '0.001', copies: '2' }
  const spec = parseSheetFields(fields)
  expect(spec).toMatchObject({ paperWidthUm: 101600, paperHeightUm: 152400, photoWidthUm: 35125, marginUm: 0, gapUm: 1 })
  expect(Object.isFrozen(spec)).toBe(true)
})

it('rejects malformed, fractional-copy, unsupported-DPI and impossible layouts', () => {
  const fields = defaultSheetFields()
  for (const value of ['', 'NaN', '1e2', '-1', '1.0001', ' 35', '35mm', '10000']) {
    expect(() => parseSheetFields({ ...fields, photoWidth: value })).toThrow()
  }
  for (const copies of ['0', '1.5', '65', '99']) expect(() => parseSheetFields({ ...fields, copies })).toThrow()
  expect(() => parseSheetFields({ ...fields, dpi: '600' })).toThrow()
  expect(() => parseSheetFields({ ...fields, paperWidth: '1' })).toThrow()
})

it('keeps all paper presets immutable and usable with a single photo', () => {
  for (const [width, height] of Object.values(SHEET_PAPERS)) {
    expect(() => parseSheetFields({ ...defaultSheetFields(), paperWidth: String(width), paperHeight: String(height), copies: '1' })).not.toThrow()
  }
  expect(Object.isFrozen(SHEET_PAPERS)).toBe(true)
  expect(Object.values(SHEET_PAPERS).every(Object.isFrozen)).toBe(true)
})

it('keeps physical presets editable and computes actual print pixels', () => {
  const expected = { '35x45': [413, 531], '30x40': [354, 472], '25x35': [295, 413], '2x2in': [600, 600] }
  for (const [name, [photoWidth, photoHeight]] of Object.entries(PHOTO_SIZES)) {
    const fields = { ...defaultSheetFields(), photoWidth, photoHeight, copies: '1' }
    expect(matchingPhotoSize(fields)).toBe(name)
    const photo = planPhotoSheet(parseSheetFields(fields)).placements[0]!
    expect([photo.width, photo.height]).toEqual(expected[name as keyof typeof expected])
    expect(matchingPhotoSize({ ...fields, photoHeight: '37.5' })).toBe('')
  }
})
