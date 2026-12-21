import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { build, writingPage } from './build-workspace-review.mjs'
import { directory, footer, header, tools, kit } from '../packages/ui/workspace/components.js'
import { FREE_ROUTES } from '../apps/imgengine-free/scripts/verify-free-static.mjs'

test('every shortcut has a unique home card and a matching menu entry', () => {
  assert.equal(new Set(tools.map(t => t.href)).size, 12)
  const imageTools = tools.filter(t => t.group === 'images')
  assert.equal(imageTools.length, 9)
  const editor = writingPage()
  for (const { group, href } of tools) {
    const link = 'href="' + href + '"'
    assert.ok(header('home').includes(link))
    assert.ok(directory(true).includes(link))
    assert.equal(directory(false).includes(link), group === 'images')
    if (group === 'images') assert.ok(FREE_ROUTES.includes(href.slice(0, -1)))
    else assert.ok(editor.includes('id="' + href.split('#')[1] + '"'))
  }
})

test('both products link directly to Home, including without scripts', () => {
  for (const page of ['home', 'images', 'writing', 'kit', 'about']) {
    const html = header(page)
    assert.match(html, /<a href="\/"[^>]*>Home<\/a>/)
    assert.match(html, /href="\/images\/"/)
    assert.match(html, /href="\/writing\/"/)
    assert.match(html, /aria-controls="ws-nav"/)
    assert.match(html, /data-view="compact"/)
  }
  assert.match(footer(), /href="\/writing\/#release-notices"/)
  assert.match(kit(), /<label for="sample-file">/)
  assert.match(kit(), /accept="image\/jpeg,image\/png"/)
})

test('writing review retains the real editor, print target and notices without offline installation', () => {
  const html = writingPage()
  for (const id of ['editor', 'interface-language', 'print-document', 'notice-privacy', 'notice-terms', 'notice-operator', 'notice-support']) {
    assert.equal(html.split('id="' + id + '"').length, 2)
  }
  assert.match(html, /src="\/writing\/app.js"/)
  assert.doesNotMatch(html, /offline\.js|sw\.js|enable-offline|manifest\.webmanifest/)
})

test('assembly rejects an input without verified public assets', () => {
  assert.throws(() => build(), /Expected/)
  assert.throws(() => build('packages/ui', 'packages/ui'), /Missing pre-rendered|Unapproved|Forbidden/)
})

const source = process.env.WORKSPACE_REVIEW_INPUT
test('composite output contains real tools and resolves all shell links', { skip: !source }, t => {
  const out = mkdtempSync(join(tmpdir(), 'pp-workspace-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const read = path => readFileSync(join(out, path), 'utf8')
  const result = build(source, out)
  assert.equal(result.reviewOnly, true)
  assert.equal(result.shortcuts, 12)
  const files = readdirSync(out, { recursive: true })
  for (const file of files) {
    assert.doesNotMatch(file, /(?:^|\/)(?:_headers|sw\.js|offline\.js|\.env|wrangler.*|.*\.map)$/)
    if (!file.endsWith('.html')) continue
    const html = read(file)
    assert.match(html, /<meta name="robots" content="noindex,nofollow">/)
    assert.doesNotMatch(html, /adsbygoogle|googlesyndication|ca-pub-\d/)
    assert.equal(html.split('id="ws-nav"').length, 2)
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
      const path = url.split(/[?#]/)[0].slice(1)
      assert.ok(files.includes(path) || files.includes(path + 'index.html'), file + ' missing ' + path)
    }
  }
  for (const { href } of tools.filter(t => t.group === 'images')) {
    const file = href + 'index.html'
    const original = readFileSync(join(source, file), 'utf8')
    assert.ok(read(file).includes(original.split('<body>')[1].split('</body>')[0]))
  }
  writeFileSync(join(out, 'keep.txt'), 'keep')
  assert.throws(() => build(source, out), /empty output/)
  assert.equal(read('keep.txt'), 'keep')
})
