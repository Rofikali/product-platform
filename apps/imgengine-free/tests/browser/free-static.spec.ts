import { expect, test } from '@playwright/test'
import { expectedLocalToolOrigin } from './static-payload'

const freeTools = [
  ['Resize locally — no upload', '/resize-image', 'Resize an image'],
  ['Crop locally — no upload', '/crop-image', 'Crop an image'],
  ['Compress locally — no upload', '/compress-image', 'Compress an image'],
  ['Rotate locally — no upload', '/rotate-image', 'Rotate an image'],
  ['Convert locally — no upload', '/convert-image', 'Convert an image'],
  ['Photo Sheet locally — no upload', '/photo-sheet', 'Photo Sheet Maker'],
  ['Signature locally — no upload', '/signature-maker', 'Signature Maker'],
  ['Application Photo locally — no upload', '/application-photo', 'Application Photo Assistant'],
  ['Image to PDF locally — no upload', '/image-to-pdf', 'Image to PDF'],
] as const


const freeRoutes = ['/', ...freeTools.map(item => item[1]), '/about', '/contact', '/privacy', '/terms', '/support'] as const

// Independent URLs are independent tests: each route receives its own 30 s
// navigation budget instead of competing for one 30 s aggregate loop budget.
for (const route of freeRoutes) {
  test(`Free route ${route} is genuine static HTML with no server UI`, async ({ page, request }) => {
    const response = await request.get(route, { maxRedirects: 0 })
    expect(response.status(), route).toBe(200)
    expect(response.headers()['content-type']).toContain('text/html')
    const tool = freeTools.find(([, path]) => path === route)
    if (tool) {
      const metadata = await page.evaluate(html => {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        return {
          title: doc.title,
          descriptions: Array.from(doc.querySelectorAll('meta[name="description"]'), meta => meta.getAttribute('content')),
          guide: doc.querySelector('main .intro')?.textContent?.trim(),
        }
      }, await response.text())
      expect(metadata.title).toBe(route === '/image-to-pdf' ? 'Image to PDF locally — IMGENGINE' : route === '/application-photo' ? 'Application Photo Assistant locally — IMGENGINE' : route === '/signature-maker' ? 'Signature Maker locally — IMGENGINE' : route === '/photo-sheet' ? 'Photo Sheet Maker locally — IMGENGINE' : tool[0].split(' ')[0] + ' an image locally — IMGENGINE')
      expect(metadata.guide).toContain('download')
      expect(metadata.descriptions).toEqual([metadata.guide])
    }
    const errors: string[] = []
    const origin = new URL(response.url()).origin
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', req => {
      if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== origin) errors.push(req.url())
    })
    await page.goto(route, { waitUntil: 'networkidle' })
    expect(errors).toEqual([])
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByText('Server print layouts (uploads on Render)')).toHaveCount(0)
    await expect(page.getByText('Create printable photo layouts.')).toHaveCount(0)

    // F6-00: synthetic cold-page evidence from this existing static test.
    // No image content, filenames, resource URLs, cookies or visitor telemetry.
    // Local HTTP transfer and browser timings are not production field CWV.
    const baseline = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      const encodedBytes = { css: 0, js: 0 }
      let assetRequests = 0
      let assetTransferBytes = 0
      let assetDecodedBodyBytes = 0
      for (const entry of resources) {
        const url = new URL(entry.name)
        if (url.origin !== location.origin) continue
        const extension = /\.(css|m?js)$/i.exec(url.pathname)?.[1]
        if (!extension) continue
        const kind = extension.toLowerCase() === 'css' ? 'css' : 'js'
        encodedBytes[kind] += entry.encodedBodySize
        assetRequests++
        assetTransferBytes += entry.transferSize
        assetDecodedBodyBytes += entry.decodedBodySize
      }
      return {
        navigation: navigation ? {
          domContentLoadedMs: navigation.domContentLoadedEventEnd,
          loadMs: navigation.loadEventEnd,
          documentTransferBytes: navigation.transferSize,
        } : null,
        assetRequests,
        assetTransferBytes,
        assetEncodedBodyBytes: encodedBytes.css + encodedBytes.js,
        assetDecodedBodyBytes,
        encodedBytes,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
      }
    })
    expect(baseline.navigation, 'Navigation timing entry must exist').not.toBeNull()
    for (const value of Object.values(baseline.navigation ?? {})) {
      expect(Number.isFinite(value) && value >= 0).toBe(true)
    }
    expect(baseline.viewportWidth).toBeGreaterThan(0)
    expect(baseline.documentWidth, route).toBeLessThanOrEqual(baseline.viewportWidth)
    console.log('F6_STATIC_BASELINE ' + JSON.stringify({
      route, project: test.info().project.name, ...baseline,
    }))
    // Sample the configured profile above before resizing for the reflow check.
    await page.setViewportSize({ width: 320, height: 720 })
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320)
    const overflow = () => page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth)
    await expect.poll(overflow, { message: route + ' at 320 CSS pixels' }).toBeLessThanOrEqual(0)
    if (route === '/') {
      const bar = page.getByRole('navigation', { name: 'Site navigation' })
      for (const name of ['Products', 'Tools']) {
        const toggle = bar.locator('summary').filter({ hasText: name })
        await toggle.focus()
        await toggle.press('Space')
        await expect(toggle.locator('..')).toHaveJSProperty('open', true)
        await expect(bar.locator('details[open]')).toHaveCount(1)
        await expect.poll(overflow, { message: name + ' disclosure at 320 CSS pixels' }).toBeLessThanOrEqual(0)
      }
      const toolsToggle = bar.locator('summary').filter({ hasText: 'Tools' })
      await page.keyboard.press('Tab')
      await expect(bar.getByRole('link', { name: 'Resize', exact: true })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(toolsToggle).toBeFocused()
      await expect(bar.locator('details[open]')).toHaveCount(0)
    }
  })
}

test('Free landing page links to exactly nine local tools', async ({ page }) => {
  test.slow() // One deliberate SPA journey through all nine tools.
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Free image tools that run in your browser.' })).toBeVisible()
  const header = page.getByRole('navigation', { name: 'Site navigation' })
  const productToggle = header.getByText('Products', { exact: true })
  await productToggle.click()
  const products = header.getByRole('group', { name: 'Product availability' })
  await expect(products.getByRole('link', { name: 'Free — available' })).toHaveAttribute('href', '/')
  await expect(products.getByText('Pro — planned', { exact: true })).toBeVisible()
  await expect(products.getByText('Studio — planned', { exact: true })).toBeVisible()
  await expect(products.getByRole('link')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(productToggle).toBeFocused()
  const toggle = header.locator('summary').filter({ hasText: 'Tools' })
  if (await toggle.isVisible()) {
    await toggle.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(header.getByRole('link', { name: 'Resize', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
  }
  await header.getByRole('link', { name: 'Home', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(header.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page')
  const nav = page.getByRole('navigation', { name: 'Free image tools' })
  await expect(nav.getByRole('link')).toHaveCount(9)
  await expect(page.getByRole('heading', { level: 2, name: 'Choose an image tool' })).toBeVisible()
  // Check the actual layout at representative CSS viewport widths, not a screenshot.
  const originalViewport = page.viewportSize()
  if (!originalViewport) throw new Error('Free static profile must define a viewport')
  for (const [width, columns] of [[320, 1], [640, 2], [800, 2], [1023, 2], [1024, 3]] as const) {
    await page.setViewportSize({ width, height: originalViewport.height })
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width)
    await expect.poll(() => nav.evaluate(element => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length)).toBe(columns)
    // Compact Tools navigation stays available throughout tablet widths.
    const desktopLinks = header.locator('a.desktop-tool')
    await expect(desktopLinks).toHaveCount(9)
    if (width < 1024) {
      await expect(toggle).toBeVisible()
      for (const link of await desktopLinks.all()) await expect(link).toBeHidden()
    } else {
      await expect(toggle).toBeHidden()
      for (const link of await desktopLinks.all()) await expect(link).toBeVisible()
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  }
  await page.setViewportSize(originalViewport)
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(originalViewport.width)
  // Decorative, local SVGs must not change the link name or keyboard order.
  await expect(nav.locator('svg.tool-icon[aria-hidden="true"][focusable="false"]')).toHaveCount(9)
  for (const card of await nav.getByRole('link').all()) {
    await expect(card.locator('svg.tool-icon path')).toHaveAttribute('d', /\S+/)
    await expect(card.locator('svg.tool-icon')).toBeVisible()
  }
  // Capture the existing dark palette before the planned semantic token refactor.
  // An intentional theme change must update this reviewed baseline.
  for (const card of await nav.getByRole('link').all()) {
    await expect(card).toHaveCSS('background-color', 'rgb(18, 33, 57)')
    await expect(card).toHaveCSS('border-top-color', 'rgb(53, 77, 110)')
  }
  await expect(page.getByRole('region', { name: 'Private by design' })).toHaveCSS('background-color', 'rgb(16, 32, 56)')
  const firstCard = nav.getByRole('link').first()
  await expect(firstCard.locator('span').first()).toHaveCSS('color', 'rgb(192, 207, 226)')
  // Programmatic focus alone does not establish keyboard modality in every browser.
  // Traverse adjacent links with the keyboard, then assert real focus-visible styling.
  await firstCard.focus()
  await page.keyboard.press('Tab')
  await expect(nav.getByRole('link').nth(1)).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(firstCard).toBeFocused()
  await expect(firstCard).toHaveCSS('background-color', 'rgb(24, 44, 72)')
  await expect(firstCard).toHaveCSS('border-top-color', 'rgb(137, 182, 255)')
  await page.keyboard.press('Tab')
  await expect(nav.getByRole('link').nth(1)).toBeFocused()
  await expect(firstCard).toHaveCSS('background-color', 'rgb(18, 33, 57)')
  for (const [name, path, heading] of freeTools) {
    await expect(nav.getByRole('link', { name: new RegExp('^' + name.split(' ')[0] + ' ') })).toHaveAttribute('href', path)
    await nav.getByRole('link', { name: new RegExp('^' + name.split(' ')[0] + ' ') }).click()
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await productToggle.click()
    await products.getByRole('link', { name: 'Free — available' }).click()
    await expect(nav).toBeVisible()
    await expect(header.locator('details[open]')).toHaveCount(0)
  }
})
test('forbidden dynamic endpoints are true HTTP 404, never SPA fallback success', async ({ request }) => {
  for (const endpoint of ['/api', '/api/render', '/api/layout-render', '/api/sheet-render', '/api/v2/sheet-render', '/server/api/render', '/does-not-exist']) {
    const response = await request.get(endpoint, { maxRedirects: 0 })
    expect(response.status(), endpoint).toBe(404)
    expect((await response.text()).slice(0, 300)).not.toContain('Create printable photo layouts.')
  }
})
// Each independently sharded route gets a fresh browser/server lifetime in
// Firefox. CI demonstrated that even separate Pages in one six-route test
// sometimes stall on the fifth/sixth full-load navigation despite 200 responses.
// Do not weaken the privacy assertions or the load event to hide this failure.
const privacyRoutes = ['/', ...freeTools.map(([, path]) => path)] as const
for (const route of privacyRoutes) {
  test(`Free privacy audit on ${route}: no image, filename or server-bound requests`, async ({ context }) => {
    const requests: string[] = []
    context.on('request', request => {
      if (!request.url().startsWith('http')) return
      const url = new URL(request.url())
      if (url.origin !== expectedLocalToolOrigin() ||
          request.method() !== 'GET' ||
          request.postData() ||
          url.pathname.startsWith('/api/')) requests.push(request.url())
    })

    const page = await context.newPage()
    try {
      // Check full load on the committed document using its own navigation timing.
      // loadEventEnd is positive only after its load handlers have finished.
      await page.goto(route, { waitUntil: 'commit' })
      await page.waitForFunction(() => {
        const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
        return navigation && navigation.loadEventEnd > 0
      })
      await expect(page.getByRole('main')).toBeVisible()
      expect(await page.evaluate(async () => [
        localStorage.length, sessionStorage.length, (await indexedDB.databases()).length,
      ]), 'No persistent browser storage on ' + route).toEqual([0, 0, 0])
      expect(await context.cookies(), 'No cookies on ' + route).toEqual([])
      expect(requests, 'No outbound, upload or server-bound requests on ' + route).toEqual([])
    } finally {
      await page.close()
    }
  })
}


for (const [route, heading] of [
  ['/about', 'About IMGENGINE Free'],
  ['/contact', 'Contact IMGENGINE Free'],
  ['/privacy', 'Privacy notice'],
  ['/terms', 'Terms of use'],
  ['/support', 'Support and contact'],
] as const) {
  test(`Free information page ${route} is available without a server flow`, async ({ page, request }) => {
    const response = await request.get(route, { maxRedirects: 0 })
    expect(response.status(), route).toBe(200)
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    if (route !== '/about') await expect(page.getByRole('link', { name: 'alirofikr@gmail.com' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'About, support, privacy and legal' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Create printable photo layouts.' })).toHaveCount(0)
    await expect(page.getByText('Server print layouts (uploads on Render)')).toHaveCount(0)
    const links = page.getByRole('navigation', { name: 'About, support, privacy and legal' })
    for (const [name, href] of [['About', '/about'], ['Contact', '/contact'], ['Privacy', '/privacy'], ['Terms', '/terms'], ['Support', '/support']] as const) {
      await expect(links.getByRole('link', { name })).toHaveAttribute('href', href)
    }
  })
}

for (const [, route] of freeTools) {
  test(`Free tool ${route} links to the other editors, home and legal notices`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    const alternatives = page.getByRole('navigation', { name: 'Other Free tools' })
    await expect(alternatives.getByRole('link')).toHaveCount(9)
    for (const [label, path] of freeTools) {
      if (path === route) continue
      const name = label.split(' — ')[0]
      await expect(alternatives.getByRole('link', { name, exact: true })).toHaveAttribute('href', path)
    }
    await expect(alternatives.getByRole('link', { name: 'All Free tools', exact: true })).toHaveAttribute('href', '/')
    const nav = page.getByRole('navigation', { name: 'About, support, privacy and legal' })
    await expect(nav.getByRole('link')).toHaveCount(6)
    await expect(nav.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    await expect(nav.getByRole('link', { name: 'Licenses' })).toHaveAttribute('href', '/_nuxt/third-party-licenses.txt')
    await expect(page.getByRole('navigation', { name: 'Free tools in footer' }).getByRole('link')).toHaveCount(9)
  })
}

for (const route of freeRoutes) {
  test(`Free route ${route} enforces CSP and Cloudflare response headers`, async ({ page, request }) => {
    const response = await request.get(route, { maxRedirects: 0 })
    expect(response.status(), route).toBe(200)
    const headers = response.headers()
    const csp = headers['content-security-policy']
    expect(csp, route).toContain("default-src 'none'")
    expect(csp, route).toContain("script-src 'self'")
    expect(csp, route).toContain("connect-src 'self' blob:")
    expect(csp, route).toContain("frame-ancestors 'none'")
    expect(csp, route).not.toContain('unsafe-eval')
    const scriptDirective = csp?.split('script-src ')[1]?.split(';')[0] ?? ''
    expect(scriptDirective).not.toContain('unsafe-inline')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['x-robots-tag']).toContain('noindex')
    await page.addInitScript(() => {
      const store = window as Window & { __imgengineCspViolations?: string[] }
      store.__imgengineCspViolations = []
      document.addEventListener('securitypolicyviolation', event => {
        store.__imgengineCspViolations?.push(event.violatedDirective + ': ' + event.blockedURI)
      })
    })
    await page.goto(route) // Full load intentionally required for CSP observation.
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.locator('link[rel~="prefetch"]')).toHaveCount(0)
    const violations = await page.evaluate(() => (window as Window & { __imgengineCspViolations?: string[] }).__imgengineCspViolations ?? [])
    expect(violations, route).toEqual([])
    expect((await request.get('/_headers')).status()).toBe(404)
  })
}
