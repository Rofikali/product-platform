import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { buildFreeHeaders, parseFreeHeaders, stripFreeSpeculativePrefetch, assertNoFreeSpeculativePrefetch } from './free-security-headers.mjs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { FREE_ROUTES } from './verify-free-static.mjs'
import { inflateSync } from 'node:zlib'

const folder = fileURLToPath(new URL('../.output/public/', import.meta.url))
if (!existsSync(folder)) throw Error('Nuxt did not generate .output/public')
const spaFallback = fileURLToPath(new URL('../.output/public/200.html', import.meta.url))
// Nuxt can emit this fallback. Cloudflare must return a genuine 404 for
// missing /api URLs, not silently serve the Vue router with HTTP 200.
if (existsSync(spaFallback)) {
  rmSync(spaFallback)
  console.log('Removed generated SPA 200.html fallback')
}
if (!existsSync(fileURLToPath(new URL('../.output/public/404.html', import.meta.url)))) {
  throw Error('Free static build requires an explicit 404.html')
}

const licenseFile = new URL('../.output/public/_nuxt/third-party-licenses.txt', import.meta.url)
if (!/^## .+/m.test(readFileSync(licenseFile, 'utf8'))) throw Error('Free bundle license report is empty')

// Worker bundles may not be covered by the main Vite license report.
const pdfLicenses = new Map([
  ['pdf-lib',['1.17.1','MIT','LICENSE.md']],
  ['@pdf-lib/standard-fonts',['1.0.0','MIT','LICENSE.md']],
  ['@pdf-lib/upng',['1.0.1','MIT','LICENSE']],
  ['pako',['1.0.11','(MIT AND Zlib)','LICENSE']],
  ['tslib',['1.14.1','0BSD','LICENSE.txt']],
])
const inspected = new Set()
const notices = []
let fontNotices
function inspectPdfLicense(name, req) {
  let file
  try { file = req.resolve(name + '/package.json') }
  catch {
    let dir = dirname(req.resolve(name))
    for (;;) {
      const candidate = join(dir,'package.json')
      if (existsSync(candidate) && JSON.parse(readFileSync(candidate,'utf8')).name === name) { file = candidate; break }
      const parent = dirname(dir)
      if (parent === dir) throw Error('PDF package manifest missing: '+name)
      dir = parent
    }
  }
  if (inspected.has(file)) return
  const pkg = JSON.parse(readFileSync(file,'utf8'))
  const expected = pdfLicenses.get(name)
  if (!expected || pkg.version !== expected[0] || pkg.license !== expected[1]) throw Error('PDF dependency/license inventory changed: '+name)
  inspected.add(file)
  const text = readFileSync(join(dirname(file),expected[2]),'utf8')
  if (!text.trim()) throw Error('Empty PDF license: '+name)
  notices.push('## PDF worker dependency: '+name+'@'+pkg.version+' ('+pkg.license+')\n'+text)
  if (name === '@pdf-lib/standard-fonts') {
    const root = dirname(file)
    const readme = readFileSync(join(root, 'README.md'), 'utf8')
    const original = readme.match(/^## Original Repo's License\s+([\s\S]+)$/m)
    if (!original) throw Error('Missing upstream AFM attribution')
    const fontDir = join(root, 'lib')
    const metrics = readdirSync(fontDir).filter(f => f.endsWith('.compressed.json') && f !== 'all-encodings.compressed.json').sort()
    if (metrics.length !== 14) throw Error('Unexpected font metric inventory')
    const entries = metrics.map(f => {
      const compressed = Buffer.from(JSON.parse(readFileSync(join(fontDir, f), 'utf8')), 'base64')
      const data = JSON.parse(inflateSync(compressed, {maxOutputLength: 1024 * 1024}))
      if (f !== data.FontName + '.compressed.json' || !data.Notice?.trim()) throw Error('Missing font data notice for ' + f)
      return data.FontName + ': ' + data.Notice
    })
    fontNotices = ['Font metrics and upstream attribution', original[1].trim(), ...entries].join('\n\n')
  }
  for (const extra of ['NOTICE','NOTICE.txt','CopyrightNotice.txt']) {
    const path = join(dirname(file),extra)
    if (existsSync(path)) notices.push(readFileSync(path,'utf8'))
  }
  for (const dep of Object.keys(pkg.dependencies??{})) inspectPdfLicense(dep,createRequire(file))
}
inspectPdfLicense('pdf-lib',createRequire(import.meta.url))
if (inspected.size !== pdfLicenses.size) throw Error('Incomplete PDF worker license inventory')
writeFileSync(licenseFile,readFileSync(licenseFile,'utf8')+'\n\n'+notices.join('\n\n')+'\n')
if (!fontNotices) throw Error('Missing font metrics notices')
writeFileSync(licenseFile, '\n' + fontNotices + '\n', {flag: 'a'})
copyFileSync(new URL('../free-static/licenses/Adobe-Core14-MustRead.html', import.meta.url), join(folder, '_nuxt/Adobe-Core14-MustRead.html.txt'))
const strippedPrefetch = stripFreeSpeculativePrefetch(folder)
if (process.env.IMGENGINE_FREE_SOURCE_SHA !== undefined) {
  const epoch = Number(process.env.SOURCE_DATE_EPOCH) * 1000
  if (!Number.isSafeInteger(epoch) || epoch <= 0) throw Error('Set SOURCE_DATE_EPOCH to the frozen commit timestamp')
  // Nuxt stores a devalue index into the payload array for prerenderedAt.
  // Preserve the serializer's original HTML escaping and change only this number.
  function normalizePayload(text) {
    const payload = JSON.parse(text)
    const value = payload[payload[0].prerenderedAt]
    if (!Number.isSafeInteger(value) || value <= 0 || text.split(String(value)).length !== 2) throw Error('Unexpected Nuxt prerender timestamp')
    return text.replace(String(value), String(epoch))
  }
  for (const route of [...FREE_ROUTES, '404.html']) {
    const errorPage = route === '404.html'
    const html = join(folder, route, errorPage ? '' : 'index.html')
    const page = readFileSync(html, 'utf8')
    let count = 0
    const normalized = page.replace(/(<script\b[^>]*\bdata-nuxt-data=[^>]*>)([^<]+)(<\/script>)/g, (_, open, data, close) => {
      count++
      return open + normalizePayload(data) + close
    })
    if (count !== 1) throw Error('Unexpected Nuxt hydration script count on ' + route)
    writeFileSync(html, normalized)
    if (!errorPage) {
      const payload = join(folder, route, '_payload.json')
      writeFileSync(payload, normalizePayload(readFileSync(payload, 'utf8')))
    }
  }
  const latest = join(folder, '_nuxt/builds/latest.json')
  const info = JSON.parse(readFileSync(latest, 'utf8'))
  if (!/^[a-f0-9-]{36}$/.test(info.id) || info.id.replaceAll('-', '') !== process.env.IMGENGINE_FREE_SOURCE_SHA.slice(0, 32)) throw Error('Unexpected Nuxt build ID')
  for (const file of [latest, join(folder, '_nuxt/builds/meta', info.id + '.json')]) {
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    if (manifest.timestamp !== info.timestamp || manifest.id !== info.id) throw Error('Inconsistent Nuxt build metadata')
    writeFileSync(file, JSON.stringify({...manifest, timestamp: epoch}))
  }
}
assertNoFreeSpeculativePrefetch(folder)
console.log('Removed ' + strippedPrefetch + ' Nuxt speculative prefetch hints from Free HTML')
const headers = buildFreeHeaders(folder)
parseFreeHeaders(headers)
writeFileSync(fileURLToPath(new URL('../.output/public/_headers', import.meta.url)), headers, { mode: 0o644 })
console.log('Free static security headers generated from compiled HTML')
