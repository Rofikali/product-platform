export default defineNuxtConfig({
  ssr: false,
  devtools: { enabled: false },
  css: ['@product-platform/design-system/tokens.css'],
  typescript: { strict: true, typeCheck: true },
  sourcemap: { server: false, client: false },
  app: { head: { title: 'Accounting Platform — training candidate', meta: [{ name: 'robots', content: 'noindex,nofollow' }] } }
})
