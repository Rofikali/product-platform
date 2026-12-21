// Compose a disposable design review. No Worker config, publishing or changes to product outputs.
import { copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditFreeStatic, FREE_ROUTES } from '../apps/imgengine-free/scripts/verify-free-static.mjs'
import { about, directory, footer, header, kit, tools } from '../packages/ui/workspace/components.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const editor = join(root, 'apps/language-platform/public')
const assets = `<link rel="icon" href="/workspace/mark.svg">
<link rel="stylesheet" href="/workspace/tokens.css">
<link rel="stylesheet" href="/workspace/workspace.css">
<script type="module" src="/workspace/client.js"></script>`

function replaceOnce(source, pattern, value) {
  const hits = source.split(pattern)
  if (hits.length !== 2) throw Error('Unexpected review template at ' + pattern)
  return hits.join(value)
}

function wrap(html, page, target) {
  const robots = html.includes('name="robots"') ? '' : '<meta name="robots" content="noindex,nofollow">'
  const head = replaceOnce(html, '</head>', robots + assets + '</head>')
  const body = replaceOnce(head, '<body>', `<body class="pp-ui ws-review" data-app="${page}">${header(page, target)}`)
  return replaceOnce(body, '</body>', footer() + '</body>')
}

export function writingPage() {
  let html = readFileSync(join(editor, 'index.html'), 'utf8')
  // Never register a product service worker on the shared review origin.
  html = replaceOnce(html, /<link rel="manifest"[^>]*>.*?<script type="module" src="\/offline.js"><\/script>/, '')
  html = replaceOnce(html, /<a href="#offline-heading".*?<\/a>/, '')
  html = replaceOnce(html, /<section aria-labelledby="offline-heading"[\s\S]*?<\/section>/,
    '<p lang="en">Offline installation is disabled in this preview.</p>')
  html = replaceOnce(html, '<main>', '<main id="ws-main">')
    .replace('href="./style.css"', 'href="/writing/style.css"')
    .replace('src="./app.js"', 'src="/writing/app.js"')
  if (/offline\.js|manifest\.webmanifest|sw\.js/.test(html)) throw Error('Unexpected offline integration')
  return wrap(html, 'writing')
}

function page(key, title, body) {
  return wrap(`<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${title} · Product Platform</title></head><body>
  <main id="ws-main" class="ws-wrap ws-main" tabindex="-1">${body}</main></body></html>`, key)
}

export function build(input, output) {
  if (!input || !output) throw Error('Expected an IMGENGINE public directory and an empty review directory')
  const source = resolve(input)
  const destination = resolve(output)
  const audit = auditFreeStatic(source)
  mkdirSync(destination, { recursive: true })
  if (!lstatSync(destination).isDirectory() || readdirSync(destination).length) throw Error('Use a new empty output directory')
  function path(name) {
    const out = join(destination, name)
    mkdirSync(dirname(out), { recursive: true })
    return out
  }
  function copy(from, name) {
    if (!lstatSync(from).isFile()) throw Error('Expected regular public file ' + name)
    copyFileSync(from, path(name))
  }

  for (const name of ['client.js', 'mark.svg', 'prints.svg', 'writing.svg']) {
    copy(join(root, 'packages/ui/workspace', name), 'workspace/' + name)
  }
  for (const name of ['tokens.css', 'workspace.css']) {
    copy(join(root, 'packages/design-system', name), 'workspace/' + name)
  }

  // Keep the original hydration root, payloads and worker chunks at their original routes.
  for (const name of readdirSync(join(source, '_nuxt'), { recursive: true })) {
    if (name === 'builds' || name === 'builds/meta') continue
    if (!/^(?:builds\/(?:latest|meta\/[0-9a-f-]+)\.json|[\w.-]+\.(?:js|css)|Adobe-Core14-MustRead\.html\.txt|third-party-licenses\.txt)$/.test(name)) throw Error('Review new Nuxt asset ' + name)
    copy(join(source, '_nuxt', name), '_nuxt/' + name)
  }
  for (const route of FREE_ROUTES.filter(route => route !== '/')) {
    const name = route.slice(1)
    const html = readFileSync(join(source, name, 'index.html'), 'utf8')
    if (!html.includes('id="__nuxt"') || !html.includes('id="free-content"')) throw Error('Unexpected IMGENGINE template')
    writeFileSync(path(name + '/index.html'), wrap(html, 'images', 'free-content'))
    copy(join(source, name, '_payload.json'), name + '/_payload.json')
  }

  for (const name of ['app.js', 'text.js', 'keyboard.js', 'transliteration.js', 'documents.js',
    'docx-export.js', 'document-templates.js', 'document-search.js', 'style.css']) {
    copy(join(editor, name), 'writing/' + name)
  }
  writeFileSync(path('writing/index.html'), writingPage())
  writeFileSync(path('index.html'), page('home', 'Home', directory(true)))
  writeFileSync(path('images/index.html'), page('images', 'IMGENGINE Free', directory(false)))
  writeFileSync(path('about-platform/index.html'), page('about', 'About', about()))
  writeFileSync(path('components/index.html'), page('kit', 'UI kit', kit()))

  for (const { href } of tools) {
    const [route, id] = href.split('#')
    const html = readFileSync(join(destination, route, 'index.html'), 'utf8')
    if (id && !html.includes(`id="${id}"`)) throw Error('Missing writing shortcut ' + href)
  }
  return { reviewOnly: true, imageSource: audit, shortcuts: tools.length }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(build(...process.argv.slice(2)))
}
