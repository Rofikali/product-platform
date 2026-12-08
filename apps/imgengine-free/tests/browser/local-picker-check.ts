import { expect, type Page } from '@playwright/test'

/** Run inside an existing lifecycle case, after native selection/removal proves hydration. */
export async function checkLocalPickerDrops(page: Page, buffer: Buffer) {
  const input = page.getByLabel('Choose a JPEG or PNG', { exact: true })
  const picker = page.getByRole('group', { name: 'Local image selection' })
  await expect(input).toBeEnabled()
  await expect(input).toBeFocused()
  const requests: string[] = []
  const observe = (request: import('@playwright/test').Request) => {
    if (/^https?:/.test(request.url()) && (request.method() !== 'GET' || request.postData())) requests.push(request.method())
  }
  page.on('request', observe)
  try {
    const drop = (count: number, payload = buffer, textOnly = false) => picker.evaluate((element, { bytes, count, textOnly }) => {
      const transfer = new DataTransfer()
      if (textOnly) transfer.setData('text/plain', 'synthetic non-file drop')
      for (let i = 0; i < count; i++) {
        transfer.items.add(new File([new Uint8Array(bytes)], 'synthetic-' + i + '.png', { type: 'image/png' }))
      }
      element.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }))
    }, { bytes: Array.from(payload), count, textOnly })
    const source = page.getByAltText('Local source image')
    await drop(2)
    await expect(page.getByRole('alert')).toHaveText('Choose or drop one image at a time.')
    await expect(source).toHaveCount(0)
    await drop(1)
    await expect(source).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    const sourceUrl = await source.getAttribute('src')
    expect(sourceUrl).toMatch(/^blob:/)
    for (const textOnly of [false, true]) {
      await drop(0, buffer, textOnly)
      await expect(source).toHaveAttribute('src', sourceUrl!)
      await expect(page.getByRole('alert')).toHaveCount(0)
    }
    await drop(2)
    await expect(page.getByRole('alert')).toHaveText('Choose or drop one image at a time.')
    await expect(source).toHaveAttribute('src', sourceUrl!)
    // A one-file drop is admitted, but its declared MIME is not proof of valid bytes.
    await drop(1, Buffer.from('not an image'))
    await expect(page.getByRole('alert')).toContainText('Cannot open')
    await expect(source).toHaveCount(0)
    await drop(1)
    await expect(source).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await source.getAttribute('src')).toMatch(/^blob:/)
    await page.getByRole('button', { name: 'Remove image' }).click()
    await expect(source).toHaveCount(0)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(input).toBeFocused()
    expect(requests).toEqual([])
  } finally { page.off('request', observe) }
}
