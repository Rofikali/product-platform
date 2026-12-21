import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPage, sitemapPreview } from './search-readiness.mjs'

const page = '<html lang="en"><title>Example</title><meta name="description" content="Unique task"><h1>Task</h1></html>'
test('preview sitemap is restricted to the selected HTTPS origin and approved routes', () => {
  assert.match(sitemapPreview('https://photos.example', ['/crop-image']), /<loc>https:\/\/photos.example\/crop-image<\/loc>/)
  for (const origin of ['http://photos.example', 'https://user@photos.example', 'https://photos.example/?result=yes']) {
    assert.throws(() => sitemapPreview(origin, ['/']))
  }
  assert.throws(() => sitemapPreview('https://photos.example', ['/components']))
})
test('discovery review detects duplicate headings and third-party scripts', () => {
  assert.equal(checkPage(page, '/').title, 'Example')
  assert.throws(() => checkPage(page + '<h1>Duplicate</h1>', '/'))
  assert.throws(() => checkPage(page + '<script src="https://tracking.example/ad.js"></script>', '/'))
})
