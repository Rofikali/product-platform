// Exercise the actual two release directories on separate local origins with their own headers.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, join, extname } from 'node:path'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { auditFreeStatic } from '../apps/imgengine-free/scripts/verify-free-static.mjs'
import { buildIntegrity } from '../apps/language-platform/infra/shell-integrity.mjs'
import { PUBLIC_FILES } from '../apps/language-platform/public/static-assets.js'

const { chromium } = createRequire(new URL('../apps/imgengine-free/package.json', import.meta.url))('@playwright/test')
const dir = resolve(process.argv[2])
const record = JSON.parse(readFileSync(join(dir, 'inventory.json')))
const images = join(dir,'imgengine-free'), writing = join(dir,'language-platform')
const read = (path, name) => readFileSync(join(path,name))
const digest = data => createHash('sha256').update(data).digest('hex')
assert.deepEqual(auditFreeStatic(images), record.imageAudit)
assert.deepEqual(readdirSync(writing).sort(), [...PUBLIC_FILES].sort())
assert.equal(await buildIntegrity(record.version,p => read(writing,p === '/' ? 'index.html' : p)), read(writing,'shell-integrity.js').toString())
const mime = { '.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.txt':'text/plain' }
const servers = []
async function serve(path, rows) {
  const names = new Set(rows.map(row => row.name))
  for (const entry of rows) {
    const bytes = read(path,entry.name)
    assert.equal(entry.bytes,bytes.length)
    assert.equal(entry.sha256,digest(bytes))
  }
  const headers = {}
  for (const line of read(path,'_headers').toString().split('\n')) {
    if (line.startsWith('  ')) headers[line.slice(2,line.indexOf(':'))] = line.slice(line.indexOf(':')+1).trim()
  }
  const server = createServer((req,res) => {
    const pathname = new URL(req.url,'http://localhost').pathname.slice(1)
    const name = pathname === '' || pathname.endsWith('/') ? pathname + 'index.html' : pathname
    if (req.method !== 'GET' || name === '_headers' || !names.has(name)) return res.writeHead(404,headers).end()
    res.writeHead(200,{...headers,'Content-Type':mime[extname(name)] || 'application/octet-stream'})
    res.end(read(path,name))
  })
  servers.push(server)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return 'http://127.0.0.1:' + server.address().port
}

let browser
try {
  const a = await serve(images,record.images), b = await serve(writing,record.writing)
  browser = await chromium.launch()
  for (const width of [1280,390,320]) {
    const context = await browser.newContext({ viewport:{width,height:850}, isMobile:width < 500, hasTouch:width < 500 })
    const errors = []
    context.on('request',req => {
      if (/^https?:/.test(req.url()) && (! [a,b].includes(new URL(req.url()).origin) || req.method() !== 'GET' || req.postData())) errors.push('unexpected network request')
    })
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    for (const url of [a + record.home, a + (record.home === '/' ? '/images/' : '/'), a + '/about-platform/',
        ...record.imageAudit.routes.slice(1).map(path => a + path + '/'), b + '/']) {
      const response = await page.goto(url)
      assert.equal(response.status(),200)
      if (await page.locator('#__nuxt').count()) await page.waitForFunction(() => document.querySelector('#__nuxt').__vue_app__)
      assert.equal(await page.locator('h1').count(),1,url)
      assert.equal(await page.locator('.ws-brand').getAttribute('href'),url.startsWith(b) ? 'https://imgengine-free.' + process.argv[3] + '.workers.dev' + record.home : record.home)
      assert.equal(await page.locator('[href*="/components/"]').count(),0)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width + ' ' + url)
      if (url === a + record.home) {
        assert.equal(await page.locator('.ws-panel.ws-writing').getAttribute('href'),'https://language-platform.' + process.argv[3] + '.workers.dev/')
        await page.locator('.ws-layout summary').click()
        await page.locator('[data-view=compact]').click()
        await page.locator('#ws-search').fill('sheet')
        assert.equal(await page.locator('.ws-card:visible').count(),1)
        assert.equal(await page.locator('.ws-card:visible').getAttribute('href'),'/photo-sheet/')
      }
      if (url === a + '/photo-sheet/') {
        const pixel = await page.evaluate(() => {
          const c = document.createElement('canvas')
          c.width=40; c.height=40
          const ctx = c.getContext('2d')
          ctx.fillStyle='#d72055'; ctx.fillRect(0,0,40,40)
          return c.toDataURL().split(',')[1]
        })
        await page.locator('#sheet-file').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(pixel,'base64')})
        await page.getByRole('button',{name:'Start at top left'}).click()
        await page.getByLabel('Top (mm)').fill('25.4')
        await page.getByRole('button',{name:'Create sheet locally'}).click()
        const img=page.getByAltText('Generated photo sheet')
        await img.waitFor()
        const channels = await img.evaluate(async node => {
          await node.decode()
          const canvas = document.createElement('canvas')
          canvas.width=node.naturalWidth;canvas.height=node.naturalHeight
          const ctx=canvas.getContext('2d')
          ctx.drawImage(node,0,0)
          return [canvas.width,canvas.height,...[[58,300],[59,299],[59,300]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[0])]
        })
        assert.deepEqual(channels,[2480,3508,255,255,215])
      }
      assert.deepEqual(errors,[],url + ': ' + errors.slice(0,2).join(', '))
    }
    await page.locator('#editor').fill('অসমীয়া')
    const [download] = await Promise.all([page.waitForEvent('download'),page.locator('#download').click()])
    assert.match(readFileSync(await download.path(),'utf8'),/অসমীয়া/)
    await page.locator('#enable-offline').click()
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    assert.deepEqual(await page.evaluate(() => caches.keys()),[record.version])
    await page.reload()
    await context.setOffline(true)
    await page.reload()
    await page.locator('#editor').waitFor()
    assert.equal(await page.locator('#editor').inputValue(),'')
    assert.deepEqual(errors,[])
    await context.close()
    console.log('Passed ' + width + 'px: 18 pages, placement PNG, editor TXT, offline reload')
  }
} finally {
  await browser?.close()
  for (const server of servers) server.close()
}
