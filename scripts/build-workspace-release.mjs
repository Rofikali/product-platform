// Compose two independent, assets-only candidates. No provider calls or private review assets.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync, lstatSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { header, footer, directory, tools } from '../packages/ui/workspace/components.js'
import { auditFreeStatic, FREE_ROUTES } from '../apps/imgengine-free/scripts/verify-free-static.mjs'
import { buildFreeHeaders } from '../apps/imgengine-free/scripts/free-security-headers.mjs'
import { PUBLIC_FILES } from '../apps/language-platform/public/static-assets.js'
import { buildIntegrity, checkIntegrity } from '../apps/language-platform/infra/shell-integrity.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(path, 'utf8')
const workspace = name => read(join(root, 'packages/ui/workspace', name))
const digest = data => createHash('sha256').update(data).digest('hex')
const styles = ['tokens.css','workspace.css'].map(name => read(join(root, 'packages/design-system', name))).join('\n')

function once(input, pattern, replacement) {
  assert.equal(input.split(pattern).length, 2, 'Unexpected template at ' + pattern)
  return input.replace(pattern, () => replacement)
}

export function reserveSharedWritingCache(data) {
  const expressions = [...data.matchAll(/CACHE_PREFIX\+'v\d+'/g)].map(([value]) => value)
  assert.equal(expressions.length, 1, 'Expected exactly one writing shell cache generation')
  return data.replace(expressions[0], "CACHE_PREFIX+'v35'")
}
function write(path, data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data, { flag: 'wx' })
}
function files(dir) {
  return readdirSync(dir, { recursive: true }).sort().filter(name => {
    const info = lstatSync(join(dir, name))
    assert.ok(info.isFile() || info.isDirectory())
    return info.isFile()
  })
}
function inventory(dir) {
  return files(dir).map(name => {
    const data = readFileSync(join(dir, name))
    return { name, bytes: data.length, sha256: digest(data) }
  })
}

// Retain the visual switch, with no browser storage and no component demo in production.
function client() {
  const code = workspace('client.js').split('const sample =')[0]
    .replace(/^const key = .*$/m, '')
    .replace(/^try \{ layout\(localStorage.*$/m, "layout('gallery')")
    .replace(/^.*localStorage\.setItem.*$/m, '')
  assert.doesNotMatch(code, /localStorage|sessionStorage|sample-file/)
  return code
}
function origin(value) {
  const url = new URL(value)
  assert.ok(value === url.origin && url.protocol === 'https:' && !url.port && /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname))
  return value
}

export async function release(input, output, account, home = '/') {
  assert.match(account, /^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/)
  assert.ok(home === '/' || home === '/home/')
  const imageHost = origin('https://imgengine-free.' + account + '.workers.dev')
  const writingHost = origin('https://language-platform.' + account + '.workers.dev')
  const source = resolve(input)
  const destination = resolve(output)
  const baseline = auditFreeStatic(source)
  await checkIntegrity()
  const writing = join(root, 'apps/language-platform/public')
  assert.deepEqual(files(writing), [...PUBLIC_FILES].sort())
  assert.ok(!destination.startsWith(source + '/') && !destination.startsWith(writing + '/'))
  mkdirSync(destination, { recursive: true })
  assert.ok(lstatSync(destination).isDirectory() && !readdirSync(destination).length, 'Use an empty directory')
  const photos = join(destination, 'imgengine-free'), text = join(destination, 'language-platform')
  const imagesPath = home === '/' ? '/images/' : '/'
  function links(markup, writer = false) {
    return markup.replace(/<a href="\/components\/">UI kit<\/a>/g, '').replace(/href="(\/[^"]*)"/g, (_, path) => {
      if (path.startsWith('/writing/')) {
        const hash = path.slice(9)
        return 'href="' + (writer ? (hash || '#ws-main') : writingHost + '/' + hash) + '"'
      }
      const route = path === '/' ? home : path === '/images/' ? imagesPath : path
      return 'href="' + (writer ? imageHost : '') + route + '"'
    })
  }
  const foot = footer().replace('<a href="/privacy/">', '<a href="/about/">Image notices</a> <a href="/contact/">Contact</a> <a href="/privacy/">')
  const bundle = client()
  const js = '/_nuxt/workspace-' + digest(bundle).slice(0,16) + '.js'
  const css = '/_nuxt/workspace-' + digest(styles).slice(0,16) + '.css'
  const assets = '<link rel="icon" href="/workspace/mark.svg"><link rel="stylesheet" href="' + css + '"><script type="module" src="' + js + '"></script>'
  const shell = (key, target) => '<body class="pp-ui ws-review" data-app="' + key + '">' + links(header(key, target))
  function landing(path, key, title, description, html) {
    const page = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex,nofollow"><title>' + title + '</title><meta name="description" content="' + description + '">' +
      assets + '</head>' + shell(key, 'ws-main') + '<main class="ws-wrap ws-main" id="ws-main" tabindex="-1">' +
      links(html) + '</main>' + links(foot) + '</body></html>'
    write(join(photos, path, 'index.html'), page)
  }
  for (const name of files(source)) {
    if (['index.html','_headers','_payload.json'].includes(name)) continue
    const file = join(source, name)
    if (!name.endsWith('/index.html')) { write(join(photos, name), readFileSync(file)); continue }
    assert.ok(FREE_ROUTES.includes('/' + dirname(name)))
    let page = once(read(file), '</head>', assets + '</head>')
    page = once(page, '<body>', shell('images', 'free-content'))
    write(join(photos, name), once(page, '</body>', links(foot) + '</body>'))
  }
  write(join(photos, js), bundle)
  write(join(photos, css), styles)
  for (const name of ['mark.svg','prints.svg','writing.svg']) write(join(photos,'workspace',name), workspace(name))
  landing(home, 'home', 'Product Platform · Photo and writing tools', 'Prepare photos and documents locally with IMGENGINE Free and Language Platform.', directory(true))
  landing(imagesPath, 'images', 'IMGENGINE Free · Image tools', 'Resize, crop, compress and print photos in your browser.', directory(false))
  landing('/about-platform/', 'about', 'About Product Platform', 'Learn how the photo and writing tools process your files and how to save your work.',
    '<div class="ws-heading"><h1>About Product Platform</h1></div><div class="ws-box"><h2>Two workspaces, one Home</h2>' +
    '<p>Use <a href="/images/">IMGENGINE Free</a> for photos and print sheets, or <a href="/writing/">Language Platform</a> for Assamese and English documents.</p>' +
    '<h3>Save before switching</h3><p>Download the result before leaving a tool. Finish customer clears the active image editor. Manage downloaded files separately on shared computers.</p>' +
    '<h3>Privacy and offline use</h3><p>Files are processed in your browser. The host receives normal page requests. The writing editor offers optional offline installation on its own site. Home and the image tools need a connection.</p>' +
    '<a href="/privacy/">Image privacy</a> · <a href="/writing/#release-notices">Writing notices</a></div>')
  write(join(photos,'_headers'), buildFreeHeaders(photos))
  const imageAudit = auditFreeStatic(photos)

  // Preserve the editor's exact offline path set. No cross-origin assets or new cache scope.
  const mark = workspace('mark.svg').replace('<svg ', '<svg aria-hidden="true" width="36" height="36" ')
  const bar = links(header('writing').replace(/<img [^>]*mark\.svg[^>]*>/, mark), true)
  let editor = once(read(join(writing,'index.html')), '<body><main>', '<body class="pp-ui ws-review" data-app="writing">' + bar + '<main id="ws-main" tabindex="-1">')
  editor = once(editor, '</body>', links(foot, true) + '</body>')
  for (const t of tools.filter(tool => tool.group === 'writing')) assert.ok(editor.includes('id="' + t.href.split('#')[1] + '"'))
  const version = 'language-platform-shell-v35'
  for (const file of PUBLIC_FILES) {
    if (file === 'shell-integrity.js') continue
    let data = read(join(writing, file))
    if (file === 'index.html') data = editor
    // Use the native select arrow to keep the writing CSP free of data URLs.
    if (file === 'style.css') data += '\n' + styles.replace(/appearance: none;\s*background: #fff url\("data:image\/svg\+xml,[^"]+"\)[^}]+/g, 'appearance: auto; background: white; ')
    if (file === 'app.js') data += '\n;(() => {\n' + bundle + '\n})();\n'
    if (file === 'offline-policy.js') data = reserveSharedWritingCache(data)
    write(join(text, file), data)
  }
  const integrity = await buildIntegrity(version, path => readFileSync(join(text, path === '/' ? 'index.html' : path)))
  write(join(text,'shell-integrity.js'), integrity)
  assert.deepEqual(files(text), [...PUBLIC_FILES].sort())
  assert.doesNotMatch(read(join(text,'style.css')), /url\("data:/)
  const records = { baseline, imageAudit, home, version, images:inventory(photos), writing:inventory(text) }
  write(join(destination,'inventory.json'), JSON.stringify(records,null,2) + '\n')
  return records
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { imageAudit, version, writing } = await release(...process.argv.slice(2))
  console.log(imageAudit.staticTreeSha256, imageAudit.fileCount, version, writing.length)
}
