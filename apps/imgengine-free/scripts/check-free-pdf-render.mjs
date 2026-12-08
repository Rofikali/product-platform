// Run against the local audited static server. Requires Chromium and Poppler in Ubuntu.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const temp = mkdtempSync(join(tmpdir(), 'free-pdf-render-'))
let browser
try {
  browser = await chromium.launch()
  const page = await browser.newPage()
  const port = Number(process.env.PORT || 3100)
  await page.goto('http://127.0.0.1:' + port + '/image-to-pdf')
  const inputs = await page.evaluate(() => [100, 150].map((width, index) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = 100
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = index ? 'lime' : 'red'
    ctx.fillRect(0, 0, width, 100)
    ctx.clearRect(width / 2, 0, width / 2, 50)
    return canvas.toDataURL('image/png').split(',')[1]
  }))
  await page.getByLabel('Choose JPEG or PNG images', {exact: true}).setInputFiles(inputs.map((data, i) => ({
    name: i + '.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64'),
  })))
  await page.getByRole('button', {name: 'Move page 2 up'}).click()
  await page.getByLabel('Paper', {exact: true}).selectOption('letter')
  await page.getByLabel('Orientation', {exact: true}).selectOption('landscape')
  await page.getByLabel('Margin (points)').fill('36')
  const start = performance.now()
  await page.getByRole('button', {name: 'Create PDF locally'}).click()
  const link = page.getByRole('link', {name: 'Download PDF'})
  await link.waitFor({timeout: 65_000})
  const generationMs = Math.round(performance.now() - start)
  const pending = page.waitForEvent('download')
  await link.click()
  const pdf = join(temp, 'result.pdf')
  await (await pending).saveAs(pdf)
  execFileSync('pdftoppm', ['-r', '72', pdf, join(temp, 'page')])
  assert.deepEqual(readdirSync(temp).sort(), ['page-1.ppm', 'page-2.ppm', 'result.pdf'])
  for (const [i, left, top, color] of [[1, 36, 66, [0,255,0]], [2, 126, 36, [255,0,0]]]) {
    const ppm = readFileSync(join(temp, 'page-' + i + '.ppm'))
    const header = Buffer.from('P6\n792 612\n255\n')
    assert.ok(ppm.subarray(0, header.length).equals(header), 'Letter landscape at 72 DPI')
    assert.equal(ppm.length, header.length + 792 * 612 * 3)
    function pixel(x, y, expected) {
      const offset = header.length + (y * 792 + x) * 3
      expected.forEach((value, c) => assert.ok(Math.abs(ppm[offset + c] - value) < 10, 'page ' + i + ' pixel ' + [x,y,c]))
    }
    const white = [255,255,255]
    pixel(left - 3, 306, white)
    pixel(left + 3, 306, color)
    pixel(250, top - 3, white)
    pixel(250, top + 3, color)
    pixel(510, 180, white)
    pixel(510, 420, color)
  }
  console.log(JSON.stringify({renderer: 'pdftoppm', pages: 2, generationMs, pdfBytes: statSync(pdf).size}))
} finally {
  try { await browser?.close() } finally { rmSync(temp, {recursive: true, force: true}) }
}
