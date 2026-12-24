import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { snapshot, parseHeaders } from './product-preview.mjs'
import { checkHostedTarget } from './hosted-target-verification.mjs'

export const WORKERS_SUBDOMAIN = 'alirofikr'
export const COMPATIBILITY_DATE = '2026-11-26'
export const RELEASE_PRODUCTS = Object.freeze(['imgengine-free', 'language-platform'])
const recordVersion = 'language-platform-shell-v35'
const hex = /^[a-f0-9]{64}$/

function digest(bytes) { return createHash('sha256').update(bytes).digest('hex') }
function directory(path) {
  const info = lstatSync(path)
  assert.ok(info.isDirectory() && !info.isSymbolicLink(), 'expected a regular release directory')
}
function originFor(id) {
  assert.ok(RELEASE_PRODUCTS.includes(id), 'only the two approved Workers are supported')
  return 'https://' + id + '.' + WORKERS_SUBDOMAIN + '.workers.dev'
}

export function workerConfig(id) {
  assert.ok(RELEASE_PRODUCTS.includes(id), 'only the two approved Workers are supported')
  return {
    name: id,
    compatibility_date: COMPATIBILITY_DATE,
    workers_dev: true,
    preview_urls: false,
    assets: {
      directory: './' + id,
      html_handling: 'auto-trailing-slash',
      not_found_handling: id === 'imgengine-free' ? '404-page' : 'none'
    }
  }
}

function assetRows(record, id) {
  return id === 'imgengine-free' ? record.images : record.writing
}

function assertReleaseTree(base, allowConfigs = false) {
  const dir = resolve(base)
  directory(dir)
  const names = readdirSync(dir).sort()
  const expectedNames = [...RELEASE_PRODUCTS, 'inventory.json']
  if (allowConfigs) expectedNames.push(...RELEASE_PRODUCTS.map(id => 'workers-' + id + '.json'))
  assert.deepEqual(names, expectedNames.sort(), 'unexpected workspace release entries')
  if (allowConfigs) {
    for (const id of RELEASE_PRODUCTS) {
      const configPath = join(dir, 'workers-' + id + '.json')
      const info = lstatSync(configPath)
      assert.ok(info.isFile() && !info.isSymbolicLink() && info.size <= 8192)
      assert.deepEqual(JSON.parse(readFileSync(configPath, 'utf8')), workerConfig(id), 'Worker config changed')
    }
  }
  const recordPath = join(dir, 'inventory.json')
  const recordInfo = lstatSync(recordPath)
  assert.ok(recordInfo.isFile() && !recordInfo.isSymbolicLink() && recordInfo.size <= 1024 * 1024)
  const record = JSON.parse(readFileSync(recordPath, 'utf8'))
  assert.equal(record.home, '/', 'only the approved root Home layout is supported')
  assert.equal(record.version, recordVersion, 'Language Platform must use the reserved v35 shell')
  for (const id of RELEASE_PRODUCTS) {
    const folder = join(dir, id)
    directory(folder)
    const rows = assetRows(record, id)
    assert.ok(Array.isArray(rows) && rows.length > 0 && rows.length <= 256)
    const { files } = snapshot(folder)
    assert.equal(files.size, rows.length, id + ' inventory file count changed')
    const expected = new Map(rows.map(row => [row.name, row]))
    assert.equal(expected.size, rows.length, id + ' inventory has duplicate paths')
    for (const [path, bytes] of files) {
      const name = path.slice(1)
      const row = expected.get(name)
      assert.ok(row, id + ' has an unrecorded asset')
      assert.equal(row.bytes, bytes.length, id + ' asset byte count changed: ' + name)
      assert.match(row.sha256, hex)
      assert.equal(digest(bytes), row.sha256, id + ' asset digest changed: ' + name)
    }
    assert.ok(files.has('/index.html'), id + ' is missing its root page')
    assert.ok(files.has('/_headers'), id + ' is missing its header policy')
    if (id === 'imgengine-free') assert.ok(files.has('/404.html'), 'IMGENGINE Free is missing its custom 404')
  }
  return { dir, record }
}

export function prepareWorkerConfigs(base) {
  const { dir, record } = assertReleaseTree(base)
  const configs = {}
  for (const id of RELEASE_PRODUCTS) {
    const path = join(dir, 'workers-' + id + '.json')
    const config = workerConfig(id)
    writeFileSync(path, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    configs[id] = { path, config, sha256: digest(readFileSync(path)) }
  }
  return { checkoutCommit: record.baseline?.checkoutCommit ?? null, configs }
}

function credentials(value) {
  assert.ok(value && /^[a-f0-9]{32}$/i.test(value.accountId), 'Cloudflare account ID is missing or invalid')
  assert.ok(typeof value.apiToken === 'string' && value.apiToken.length >= 20 && value.apiToken.length <= 512, 'Cloudflare API token is missing or invalid')
}

export async function inspectWorker(id, { accountId, apiToken }, request = fetch) {
  assert.ok(RELEASE_PRODUCTS.includes(id), 'only the two approved Workers are supported')
  credentials({ accountId, apiToken })
  const expectedOrigin = originFor(id)
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + accountId + '/workers/workers/' + id
  const response = await request(url, {
    method: 'GET',
    redirect: 'error',
    cache: 'no-store',
    headers: { authorization: 'Bearer ' + apiToken, accept: 'application/json' },
    signal: AbortSignal.timeout(15000)
  })
  assert.equal(response.status, 200, 'Cloudflare did not confirm the existing ' + id + ' Worker')
  const body = await response.json()
  assert.equal(body.success, true, 'Cloudflare did not confirm the existing ' + id + ' Worker')
  const worker = body.result
  assert.ok(worker && worker.name === id && typeof worker.id === 'string', 'Cloudflare returned a different Worker')
  assert.ok(worker.subdomain && worker.subdomain.enabled === true, 'the existing workers.dev origin is disabled')
  assert.equal(worker.subdomain.url, expectedOrigin, 'the existing Worker origin does not match the approved target')
  assert.equal(worker.subdomain.previews_enabled, false, 'preview URLs must remain disabled')
  return { worker: id, origin: expectedOrigin, workerId: worker.id }
}

export async function verifyWorkspaceWorker(base, id, auth, request = fetch) {
  const target = await inspectWorker(id, auth, request)
  const { dir, record } = assertReleaseTree(base, true)
  const configPath = join(dir, 'workers-' + id + '.json')
  const configInfo = lstatSync(configPath)
  assert.ok(configInfo.isFile() && !configInfo.isSymbolicLink() && configInfo.size <= 8192)
  const config = JSON.parse(readFileSync(configPath, 'utf8'))
  assert.deepEqual(config, workerConfig(id), 'Worker configuration changed after preflight')
  const folder = join(dir, id)
  const { files } = snapshot(folder)
  const headersBytes = files.get('/_headers')
  assert.ok(headersBytes, 'missing product header policy')
  const summary = await checkHostedTarget({
    origin: target.origin,
    subdomain: WORKERS_SUBDOMAIN,
    files,
    config,
    headers: parseHeaders(headersBytes.toString('utf8'))
  }, request)
  assertReleaseTree(dir, true)
  const rows = assetRows(record, id)
  const headerBytes = rows.find(row => row.name === '_headers')?.bytes ?? 0
  return {
    product: id,
    origin: target.origin,
    staticFiles: rows.length - 1,
    staticBytes: rows.reduce((total, row) => total + row.bytes, 0) - headerBytes,
    workerId: target.workerId,
    ...summary
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, arg1, arg2] = process.argv.slice(2)
  try {
    if (command === 'prepare' && arg1 && !arg2) {
      const result = prepareWorkerConfigs(arg1)
      console.log('TWO_SITE_WORKER_CONFIGS_PREPARED ' + JSON.stringify({
        products: RELEASE_PRODUCTS.map(id => ({ product: id, configSha256: result.configs[id].sha256 })),
        publicationAuthorized: false
      }))
    } else if (command === 'inspect' && RELEASE_PRODUCTS.includes(arg1) && !arg2) {
      const target = await inspectWorker(arg1, {
        accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
        apiToken: process.env.CLOUDFLARE_API_TOKEN
      })
      console.log('EXISTING_WORKER_TARGET_CONFIRMED ' + JSON.stringify(target))
    } else if (command === 'verify' && arg1 && RELEASE_PRODUCTS.includes(arg2)) {
      const result = await verifyWorkspaceWorker(arg1, arg2, {
        accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
        apiToken: process.env.CLOUDFLARE_API_TOKEN
      })
      console.log('WORKSPACE_WORKER_BYTE_READBACK_PASS ' + JSON.stringify(result))
    } else {
      throw new Error('expected prepare DIRECTORY, inspect PRODUCT, or verify DIRECTORY PRODUCT')
    }
  } catch (error) {
    console.error('TWO_SITE_WORKER_RELEASE_FAILED: ' + error.message)
    process.exitCode = 1
  }
}
