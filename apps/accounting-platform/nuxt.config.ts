export default defineNuxtConfig({
  ssr: false,
  // Preserve Vite-reported browser-bundled notices in the exact static output.
  vite: { build: { license: { fileName: '_nuxt/third-party-licenses.json' } } },
  devtools: { enabled: false },
  css: ['@product-platform/design-system/tokens.css'],
  typescript: { strict: true, typeCheck: true },
  sourcemap: { server: false, client: false },
  app: { head: { title: 'Accounting Platform — training candidate', meta: [{ name: 'robots', content: 'noindex,nofollow' }] } }
})
