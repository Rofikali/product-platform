import { expect, test, type Page, type Locator } from '@playwright/test'
import { waitForFreeVueHydration } from './static-payload'

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'networkidle' })
  await waitForFreeVueHydration(page)
  const pixels = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 200
    const context = canvas.getContext('2d')!
    context.fillStyle = '#2288ee'
    context.fillRect(0, 0, 400, 200)
    context.fillStyle = '#dd3561'
    context.fillRect(200, 0, 200, 200)
    return canvas.toDataURL().split(',')[1]!
  })
  const picker = page.getByRole('group', { name: 'Local image selection' })
  await expect(picker).toContainText('Drop one image here')
  await page.getByLabel('Choose a JPEG or PNG', { exact: true }).setInputFiles({
    name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(pixels, 'base64')
  })
  await expect(page.getByAltText('Local source image')).toBeVisible()
  await expect(picker).toContainText('Image loaded · 400 × 200 px')
  await expect(picker).not.toContainText('test.png')
}

async function drag(page: Page, handle: Locator, dx: number, dy: number, touch: boolean) {
  await handle.scrollIntoViewIfNeeded()
  const bounds = (await handle.boundingBox())!
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally { await cdp.detach() }
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
  }
}

test('drag resize, unlock axes, change by keyboard and export exact pixels', async ({ page, isMobile }) => {
  await open(page, '/resize-image')
  const width = page.getByLabel('Width', { exact: true })
  const height = page.getByLabel('Height', { exact: true })
  await drag(page, page.locator('[data-edge="se"]'), -44, -22, isMobile)
  const w = Number(await width.inputValue())
  expect(w).toBeLessThan(400)
  expect(w).toBeGreaterThan(1)
  await expect(height).toHaveValue(String(Math.round(w / 2)))
  await page.getByLabel('Maintain aspect ratio').uncheck()
  await drag(page, page.locator('[data-edge="s"]'), 0, -18, isMobile)
  await expect(width).toHaveValue(String(w))
  expect(Number(await height.inputValue())).toBeLessThan(Math.round(w / 2))
  await page.getByRole('button', { name: '50%', exact: true }).click()
  await expect(height).toHaveValue('100')
  await page.getByRole('group', { name: 'Resize preview' }).press('Shift+ArrowRight')
  await expect(width).toHaveValue('210')
  await page.getByRole('button', { name: 'Resize locally', exact: true }).click()
  const output = page.getByAltText('Resized PNG preview')
  await expect(output).toBeVisible()
  await expect.poll(() => output.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([210, 100])
  await drag(page, page.locator('[data-edge="e"]'), -15, 0, isMobile)
  await expect(output).toHaveCount(0)
})

test('corner crop fixes opposite edges and square mode preserves the shape', async ({ page, isMobile }) => {
  await open(page, '/crop-image')
  const value = async (label: string) => Number(await page.getByLabel(label, { exact: true }).inputValue())
  await drag(page, page.locator('[data-edge="nw"]'), 36, 22, isMobile)
  expect(await value('Left')).toBeGreaterThan(0)
  expect(await value('Top')).toBeGreaterThan(0)
  expect(await value('Left') + await value('Width')).toEqual(400)
  expect(await value('Top') + await value('Height')).toEqual(200)
  await page.getByLabel('Aspect ratio').selectOption('square')
  await drag(page, page.locator('[data-edge="se"]'), -30, -30, isMobile)
  const side = await value('Width')
  expect(side).toBeLessThan(200)
  expect(await value('Height')).toEqual(side)
  await page.getByRole('button', { name: 'Crop locally', exact: true }).click()
  const output = page.getByAltText('Cropped PNG preview')
  await expect(output).toBeVisible()
  await expect.poll(() => output.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([side, side])
})

test('application photo guide and magnification update the exact fields', async ({ page, isMobile }) => {
  await open(page, '/application-photo')
  await page.getByRole('slider', { name: 'Adjust magnification' }).press('ArrowRight')
  await expect(page.getByLabel('Zoom (%)')).toHaveValue('101')
  await drag(page, page.locator('.application-frame'), 38, 0, isMobile)
  expect(Number(await page.getByLabel('Horizontal position (%)').inputValue())).toBeGreaterThan(50)
  await page.getByLabel('Zoom (%)').fill('180')
  await expect(page.getByRole('slider', { name: 'Adjust magnification' })).toHaveValue('180')
})

test('compression and signature sliders stay paired with numeric entries', async ({ page }) => {
  await open(page, '/compress-image')
  const slider = page.getByRole('slider', { name: 'Adjust JPEG detail' })
  await slider.press('ArrowRight')
  await expect(page.getByLabel('Quality', { exact: true })).toHaveValue('81')
  await page.getByLabel('Quality', { exact: true }).fill('55')
  await expect(slider).toHaveValue('55')
  await page.goto('/signature-maker', { waitUntil: 'networkidle' })
  await waitForFreeVueHydration(page)
  const removal = page.getByRole('slider', { name: 'Adjust background removal' })
  await removal.press('Home')
  await expect(page.getByLabel('Background cutoff', { exact: true })).toHaveValue('128')
  await page.getByLabel('Background cutoff', { exact: true }).fill('232')
  await expect(removal).toHaveValue('232')
})
