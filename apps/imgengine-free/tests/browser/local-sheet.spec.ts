import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expectedLocalToolOrigin, isApprovedStaticNuxtPayload, waitForFreeVueHydration } from './static-payload'

async function choose(page: Page) {
  const fixture = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 8; canvas.height = 8
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ff0000'; context.fillRect(0, 0, 8, 8)
    return canvas.toDataURL('image/png').split(',')[1]!
  }), 'base64')
  await page.getByLabel('Choose a JPEG or PNG', { exact: true }).setInputFiles({
    name: 'private-sheet-fixture.png', mimeType: 'image/png', buffer: fixture,
  })
  await expect(page.getByAltText('Local source image')).toBeVisible()
}

test('real sheet worker renders exact pixels and white margins, downloads locally and passes axe', async ({ page, context }) => {
  test.slow()
  const requests: string[] = []
  context.on('request', request => {
    if (!/^https?:/.test(request.url())) return
    const url = new URL(request.url())
    if (url.origin !== expectedLocalToolOrigin() || request.method() !== 'GET' || request.postData()
      || url.pathname.startsWith('/api') || url.href.includes('private-sheet-fixture')
      || (url.search && !isApprovedStaticNuxtPayload(url))) requests.push(request.url())
  })
  await page.goto('/photo-sheet', { waitUntil: 'domcontentloaded' })
  await choose(page)
  await page.getByLabel('Paper size').selectOption('custom')
  await page.getByLabel('Paper width (mm)').fill('50.8')
  await page.getByLabel('Paper height (mm)').fill('50.8')
  await page.getByLabel('Photo width (mm)').fill('25.4')
  await page.getByLabel('Photo height (mm)').fill('25.4')
  await page.getByLabel('Margin (mm)').fill('2.54')
  await page.getByLabel('Gap (mm)').fill('0')
  await page.getByLabel('Resolution').selectOption('150')
  await page.getByLabel('Copies').fill('1')
  await page.getByRole('button', { name: 'Create sheet locally' }).click()
  const image = page.getByAltText('Generated photo sheet')
  await expect(image).toBeVisible({ timeout: 35_000 })
  const result = await image.evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight
    const context = canvas.getContext('2d')!
    context.drawImage(img, 0, 0)
    const pixel = (x: number, y: number) => Array.from(context.getImageData(x, y, 1, 1).data)
    return { width: canvas.width, height: canvas.height, center: pixel(150, 150), margin: pixel(0, 0), before: pixel(74, 150), edge: pixel(75, 150) }
  })
  expect(result).toEqual({ width: 300, height: 300, center: [255, 0, 0, 255], margin: [255, 255, 255, 255], before: [255, 255, 255, 255], edge: [255, 0, 0, 255] })
  const density = await image.evaluate(async (img: HTMLImageElement) => {
    const bytes = new DataView(await (await fetch(img.src)).blob().then(blob => blob.slice(33, 54).arrayBuffer()))
    return [bytes.getUint32(4), bytes.getUint32(8), bytes.getUint32(12), bytes.getUint8(16)]
  })
  expect(density).toEqual([0x70485973, 5906, 5906, 1])
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download PNG' }).click()
  expect((await download).suggestedFilename()).toBe('imgengine-photo-sheet.png')
  expect((await new AxeBuilder({ page }).include('.local-editor-workspace-card').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.getByLabel('Copies').fill('2')
  await expect(image).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create sheet locally' })).toBeDisabled()
  expect(requests).toEqual([])
})

test('sheet editor cancels a pending worker and releases local preview on removal', async ({ page }) => {
  await page.addInitScript(() => {
    const urls = new Set<string>()
    const create = URL.createObjectURL.bind(URL), revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = value => { const url = create(value); urls.add(url); return url }
    URL.revokeObjectURL = url => { urls.delete(url); revoke(url) }
    let active = 0
    window.Worker = class {
      onmessage = null; onerror = null; onmessageerror = null
      constructor() { active++ }
      postMessage() {}
      terminate() { active-- }
    } as unknown as typeof Worker
    Object.defineProperty(window, 'sheetResources', { get: () => [urls.size, active] })
  })
  await page.goto('/photo-sheet', { waitUntil: 'domcontentloaded' })
  await choose(page)
  await page.getByRole('button', { name: 'Create sheet locally' }).click()
  const resources = () => page.evaluate(() => (window as unknown as { sheetResources: number[] }).sheetResources)
  await expect.poll(resources).toEqual([1, 1])
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(resources).toEqual([1, 0])
  await expect(page.getByAltText('Generated photo sheet')).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove image' }).click()
  await expect.poll(resources).toEqual([0, 0])
  await expect(page.getByLabel('Choose a JPEG or PNG', { exact: true })).toBeFocused()
})

test('A4 300 DPI uses exact dimensions and embedded physical density on a real worker', async ({ page }) => {
  test.slow()
  await page.goto('/photo-sheet', { waitUntil: 'domcontentloaded' })
  await choose(page)
  const started = Date.now()
  await page.getByRole('button', { name: 'Create sheet locally' }).click()
  const image = page.getByAltText('Generated photo sheet')
  await expect(image).toBeVisible({ timeout: 35_000 })
  const result = await image.evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const blob = await (await fetch(img.src)).blob()
    const header = new DataView(await blob.slice(33, 54).arrayBuffer())
    return { width: img.naturalWidth, height: img.naturalHeight, bytes: blob.size,
      density: [header.getUint32(4), header.getUint32(8), header.getUint32(12), header.getUint8(16)] }
  })
  expect([result.width, result.height]).toEqual([2480, 3508])
  expect(result.density).toEqual([0x70485973, 11811, 11811, 1])
  expect(result.bytes).toBeGreaterThan(0)
  expect(result.bytes).toBeLessThanOrEqual(48 * 1024 * 1024)
  console.log('FREE_SHEET_A4_SYNTHETIC ' + JSON.stringify({ project: test.info().project.name, elapsedMs: Date.now() - started, bytes: result.bytes }))
})

test('shop presets, custom sizing and confirmed customer reset cancel the active sheet worker', async ({ page }) => {
  await page.addInitScript(() => {
    let active = 0
    window.Worker = class {
      constructor() { active++ }
      postMessage() {}
      terminate() { active-- }
    } as unknown as typeof Worker
    Object.defineProperty(window, 'activeSheetWorkers', { get: () => active })
  })
  await page.goto('/photo-sheet', { waitUntil: 'domcontentloaded' })
  await waitForFreeVueHydration(page)
  const workers = () => page.evaluate(() => (window as unknown as { activeSheetWorkers: number }).activeSheetWorkers)
  const preset = page.getByLabel('Photo size preset')
  await page.getByText('Phone photo too large or sideways?', { exact: true }).click()
  await expect(page.getByText(/Keep the original\./)).toBeVisible()
  await choose(page)
  await preset.selectOption('2x2in')
  await expect(page.getByLabel('Photo width (mm)')).toHaveValue('50.8')
  await expect(page.getByText(/600 × 600 pixels/)).toBeVisible()
  await page.getByLabel('Photo height (mm)').fill('37.5')
  await expect(preset).toHaveValue('')
  await page.getByRole('button', { name: 'Create sheet locally' }).click()
  await expect.poll(workers).toBe(1)
  const finish = page.getByRole('button', { name: 'Finish customer' })
  await finish.click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(page.getByLabel('Photo height (mm)')).toHaveValue('37.5')
  await expect(page.getByAltText('Local source image')).toBeVisible()
  await finish.click()
  await page.getByRole('button', { name: 'Reset this tool' }).click()
  await expect.poll(workers).toBe(0)
  await expect(page.getByAltText('Local source image')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveCount(0)
  await expect(preset).toHaveValue('35x45')
  await expect(page.getByRole('button', { name: 'Create sheet locally' })).toBeDisabled()
  await expect(finish).toBeFocused()
  await choose(page)
})
