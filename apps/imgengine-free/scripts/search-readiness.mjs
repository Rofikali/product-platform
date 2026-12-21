// Offline planning only. Never edit a verified export, contact Google or switch on indexing.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { auditFreeStatic, FREE_ROUTES } from './verify-free-static.mjs'

export function sitemapPreview(origin, routes) {
  const url = new URL(origin)
  assert.ok(origin === url.origin && url.protocol === 'https:' && !url.port, 'Expected a bare HTTPS origin without credentials or a path')
  const entries = routes.map(path => {
    assert.ok(FREE_ROUTES.includes(path), 'Unexpected public route')
    return '  <url><loc>' + url.origin + path + '</loc></url>'
  })
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>'].join('\n')
}

export function checkPage(html, route) {
  const only = pattern => {
    const matches = [...html.matchAll(pattern)]
    assert.equal(matches.length, 1, 'Unexpected number of matches on ' + route + ' for ' + pattern)
    return matches[0][1].trim()
  }
  const title = only(/<title>([^<]+)<\/title>/gi)
  const description = only(/<meta\s+name="description"\s+content="([^"]+)"\s*\/?>/gi)
  assert.ok(title && description && only(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi), 'Missing page identity')
  assert.match(html, /<html\s+[^>]*lang="en"/i)
  assert.doesNotMatch(html, /<(?:script|iframe)\b[^>]*\bsrc=["'](?:https?:)?\/\/|adsbygoogle|googlesyndication|doubleclick\.net|ca-pub-\d/i)
  return { route, title, description, guide: html.includes('id="field-guide-title"') }
}

export function review(root) {
  const { staticTreeSha256 } = auditFreeStatic(root)
  const headers = readFileSync(join(root, '_headers'), 'utf8')
  assert.match(headers, /X-Robots-Tag:\s*noindex, nofollow/i)
  assert.ok(!existsSync(join(root, 'ads.txt')), 'Review any new seller declaration separately')
  const pages = FREE_ROUTES.map(path => checkPage(readFileSync(join(root, path, 'index.html'), 'utf8'), path))
  for (const key of ['title', 'description']) {
    assert.equal(new Set(pages.map(page => page[key])).size, pages.length, 'Duplicate ' + key)
  }
  const guides = pages.filter(page => page.guide).map(page => page.route)
  assert.equal(guides.length, 9, 'Each tool needs an example')
  return { staticTreeSha256, pages: pages.length, guides, indexing: 'blocked by release header', adRequestsEnabled: false, publish: false }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = review(process.argv[2] ?? '.output/public')
  console.log(process.argv[3] ? sitemapPreview(process.argv[3], ['/', ...result.guides, '/about', '/support']) : JSON.stringify(result, null, 2))
}
