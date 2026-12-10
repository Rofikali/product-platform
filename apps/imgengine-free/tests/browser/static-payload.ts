import type { Page } from '@playwright/test'

// Only Nuxt's predictable, same-origin prerender payload requests are allowed
// in the browser-local privacy assertions. This does not allow arbitrary GETs.
const freeRoutes = new Set(['/', '/resize-image', '/crop-image', '/compress-image', '/rotate-image', '/convert-image', '/photo-sheet', '/signature-maker', '/application-photo', '/image-to-pdf', '/about', '/contact', '/privacy', '/terms', '/support'])
export function isApprovedStaticNuxtPayload(url: URL): boolean {
  if (process.env.IMGENGINE_STATIC_E2E !== '1') return false
  const suffix = '/_payload.json'
  if (!url.pathname.endsWith(suffix)) return false
  const route = url.pathname.slice(0, -suffix.length) || '/'
  if (!freeRoutes.has(route)) return false
  const keys = [...url.searchParams.keys()]
  if (keys.length !== 1 || keys[0] !== '_b') return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url.searchParams.get('_b') || '')
}

// Only the opt-in isolated static test lane may select another loopback origin.
// Never infer the trusted origin from an observed network request.
export function expectedLocalToolOrigin(): string {
  const port = process.env.IMGENGINE_STATIC_TEST_PORT
  if (port === undefined) return 'http://127.0.0.1:3100'
  if (process.env.IMGENGINE_STATIC_E2E !== '1' || process.env.IMGENGINE_STATIC_PARALLEL_EXPERIMENT !== '1' || (port !== '3100' && port !== '3101')) throw Error('Invalid static experiment origin')
  return `http://127.0.0.1:${port}`
}

/** Wait until Vue has attached to the prerendered root before testing an early user action. */
export async function waitForFreeVueHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const root = document.querySelector('#__nuxt') as (Element & { __vue_app__?: unknown }) | null
    return root?.__vue_app__ !== undefined
  })
}
