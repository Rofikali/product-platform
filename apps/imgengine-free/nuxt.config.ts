import { fileURLToPath } from 'node:url'

// F5-STATIC-01: build-time isolation. Never use this flag to authorize upload.
const freeStatic = process.env.IMGENGINE_FREE_STATIC_BUILD === '1'
const releaseSource = freeStatic ? process.env.IMGENGINE_FREE_SOURCE_SHA : undefined
if (releaseSource !== undefined && !/^[a-f0-9]{40}$/.test(releaseSource)) throw Error('Invalid Free release source SHA')
const freeToolPaths = ['/', '/resize-image', '/crop-image', '/compress-image', '/rotate-image', '/convert-image', '/photo-sheet', '/signature-maker', '/application-photo', '/image-to-pdf']
const freeInfoPaths = ['/about', '/contact', '/privacy', '/terms', '/support']
const freePaths = [...freeToolPaths, ...freeInfoPaths]
const allowedFreePaths = new Set(freePaths)

export default defineNuxtConfig({
  ...(releaseSource && {buildId: [releaseSource.slice(0, 8), releaseSource.slice(8, 12), releaseSource.slice(12, 16), releaseSource.slice(16, 20), releaseSource.slice(20, 32)].join('-')}),
  // The ordinary server-backed P12/Studio code and routes remain in Git.
  // For Free, Nitro must NOT discover the normal server/api directory.
  serverDir: freeStatic ? fileURLToPath(new URL('./free-static/empty-server/', import.meta.url)) : undefined,
  hooks: freeStatic ? {
    'pages:extend'(pages) {
      const unknown = pages.filter(page => !allowedFreePaths.has(page.path))
      if (unknown.length || pages.length !== freeToolPaths.length) {
        throw new Error('Free static build encountered unexpected or missing routes: ' + pages.map(p => p.path).join(', '))
      }
      const home = pages.find(page => page.path === '/')
      if (!home) throw new Error('Free static homepage is missing')
      home.file = fileURLToPath(new URL('./free-static/pages/landing.vue', import.meta.url))
      for (const route of freeInfoPaths) {
        pages.push({
          name: 'free-' + route.slice(1),
          path: route,
          file: fileURLToPath(new URL('./free-static/pages/' + route.slice(1) + '.vue', import.meta.url)),
        })
      }
    },
  } : {},
  nitro: freeStatic ? {
    prerender: {
      crawlLinks: false,
      routes: freePaths,
      failOnError: true,
    },
  } : {},
  runtimeConfig: {
    public: { imgengineFreeStatic: freeStatic },
    // The Rust render credential is held only by the Nuxt server proxies
    // for P5, P8, and P12. Never inject a value in the Free static build.
    imgengineApiBase: freeStatic ? '' : process.env.IMGENGINE_API_BASE ?? 'http://localhost:8000',
    imgengineRenderApiKey: freeStatic ? '' : process.env.IMGENGINE_RENDER_API_KEY ?? '',
  },
  // Free-only CSP retains default-src 'none'; avoid speculative NuxtLink
  // asset prefetch (which may fall back to default-src across browsers).
  // Normal server-backed Nuxt behavior remains unchanged.
  experimental: freeStatic ? { defaults: { nuxtLink: { prefetch: false } } } : {},
  vite: freeStatic ? {
    build: { license: { fileName: '_nuxt/third-party-licenses.txt' } },
    plugins: [{
      name: 'free-payload-relative-url-base',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/nuxt/dist/app/composables/payload.js')) return
        // Nuxt uses a synthetic origin to parse relative paths and check their host.
        return code.replaceAll('"http://localhost"', '"https://payload.invalid"')
          .replaceAll('"localhost"', '"payload.invalid"')
      },
    }],
  } : {},
  devtools: { enabled: !freeStatic },
  typescript: { strict: true },
})
