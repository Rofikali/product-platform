import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expectedLocalToolOrigin, isApprovedStaticNuxtPayload, waitForFreeVueHydration } from './static-payload'

test('draws a local signature, undoes a stroke and exports PNG', async ({ page }, testInfo) => {
  await page.goto('/signature-maker', { waitUntil: 'domcontentloaded' })
  await waitForFreeVueHydration(page)
  const pad = page.getByRole('img', { name: 'Signature drawing pad' })
  await pad.scrollIntoViewIfNeeded()
  const box = await pad.boundingBox()
  if (!box) throw Error('Drawing pad unavailable')
  if (testInfo.project.name === 'mobile-chromium') {
    const cdp = await page.context().newCDPSession(page)
    const touchPoint = (fraction: number) => ({
      x: box.x + box.width * (.2 + .5 * fraction),
      y: box.y + box.height * (.3 + .3 * fraction),
      radiusX: 1, radiusY: 1, force: 1, id: 1,
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touchPoint(0)] })
    for (let step = 1; step <= 8; step++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [touchPoint(step / 8)] })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  } else {
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * .3)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * .7, box.y + box.height * .6, { steps: 8 })
    await page.mouse.up()
  }
  await page.getByRole('button', { name: 'Create signature locally' }).click()
  const output = page.getByAltText('Generated signature image')
  await expect(output).toBeVisible()
  const drawn = await output.evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0)
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    return { width: c.width, height: c.height, ink: data.some((v, i) => i % 4 === 3 && v > 0), clear: data[3] }
  })
  expect(drawn).toEqual({ width: 400, height: 150, ink: true, clear: 0 })
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download signature' }).click()
  expect((await download).suggestedFilename()).toBe('imgengine-signature.png')
  await page.getByRole('button', { name: 'Undo stroke' }).click()
  await expect(output).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create signature locally' })).toBeDisabled()
})

test('imports synthetic ink, trims blank margins, exports transparency and target JPEG locally', async ({ page, context }) => {
  test.slow()
  const requests: string[] = []
  context.on('request', req => {
    if (!/^https?:/.test(req.url())) return
    const url = new URL(req.url())
    if (url.origin !== expectedLocalToolOrigin() || req.method() !== 'GET' || req.postData()
      || url.pathname.startsWith('/api') || url.href.includes('private-signature-fixture')
      || (url.search && !isApprovedStaticNuxtPayload(url))) requests.push(req.url())
  })
  await page.goto('/signature-maker', { waitUntil: 'domcontentloaded' })
  await waitForFreeVueHydration(page)
  await page.getByRole('combobox', { name: 'Source mode', exact: true }).selectOption('import')
  const buffer = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 100; c.height = 50
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 100, 50)
    ctx.fillStyle = '#000'; ctx.fillRect(30, 20, 40, 10)
    return c.toDataURL('image/png').split(',')[1]!
  }), 'base64')
  await page.getByLabel('Choose a JPEG or PNG').setInputFiles({ name: 'private-signature-fixture.png', mimeType: 'image/png', buffer })
  await expect(page.getByAltText('Local source image')).toBeVisible()
  await page.getByRole('button', { name: 'Create signature locally' }).click()
  const output = page.getByAltText('Generated signature image')
  await expect(output).toBeVisible()
  const pixels = await output.evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0)
    return [ctx.getImageData(0, 0, 1, 1).data[3], ctx.getImageData(200, 75, 1, 1).data[3]]
  })
  expect(pixels).toEqual([0, 255])
  await page.getByRole('combobox', { name: 'Format', exact: true }).selectOption('jpeg')
  await expect(output).toHaveCount(0)
  await page.getByLabel('Maximum size (KB, optional)').fill('20')
  await page.getByRole('button', { name: 'Create signature locally' }).click()
  await expect(output).toBeVisible()
  const jpeg = await output.evaluate(async (img: HTMLImageElement) => {
    const blob = await (await fetch(img.src)).blob()
    await img.decode()
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0)
    return { type: blob.type, size: blob.size, width: c.width, height: c.height,
      corner: ctx.getImageData(0, 0, 1, 1).data[0], center: ctx.getImageData(200, 75, 1, 1).data[0] }
  })
  expect(jpeg.type).toBe('image/jpeg')
  expect([jpeg.width, jpeg.height]).toEqual([400, 150])
  expect(jpeg.corner).toBeGreaterThanOrEqual(245)
  expect(jpeg.center).toBeLessThanOrEqual(10)
  expect(jpeg.size).toBeGreaterThan(0); expect(jpeg.size).toBeLessThanOrEqual(20000)
  expect((await new AxeBuilder({ page }).include('.local-editor-workspace-card').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Clear signature' }).click()
  await expect(output).toHaveCount(0)
  await expect(page.getByAltText('Local source image')).toHaveCount(0)
  expect(requests).toEqual([])
})
