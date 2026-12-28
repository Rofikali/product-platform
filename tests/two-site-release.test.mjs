import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { assertMainRef, REQUIRED_MAIN_WORKFLOWS, OPTIONAL_MAIN_WORKFLOWS, verifyPassingMainRuns, verifyPublicationGate } from '../scripts/verify-main-release-checks.mjs'
import { prepareWorkerConfigs, workerConfig, inspectWorker, RELEASE_PRODUCTS } from '../scripts/workspace-worker-release.mjs'
import { reserveSharedWritingCache } from '../scripts/build-workspace-release.mjs'

const sha = '6f43e4f1f68ccc3091b077584eb963d6d221f703'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const auth = { accountId: '0123456789abcdef0123456789abcdef', apiToken: 'x'.repeat(32) }

function releaseFixture() {
  const base = mkdtempSync(join(tmpdir(), 'two-site-release-'))
  const rows = {}
  for (const id of RELEASE_PRODUCTS) {
    mkdirSync(join(base, id))
    const names = id === 'imgengine-free' ? ['index.html', '404.html', '_headers'] : ['index.html', '_headers']
    rows[id] = names.map((name, index) => {
      const bytes = Buffer.from(id + ':' + name + ':' + index)
      writeFileSync(join(base, id, name), bytes)
      return { name, bytes: bytes.length, sha256: digest(bytes) }
    })
  }
  writeFileSync(join(base, 'inventory.json'), JSON.stringify({
    home: '/', version: 'language-platform-shell-v35',
    images: rows['imgengine-free'], writing: rows['language-platform']
  }))
  return base
}

test('shared release reserves v35 from exactly one current writing cache generation', () => {
  for (const version of [34, 36, 38]) {
    const source = "export const CACHE_NAME=CACHE_PREFIX+'v" + version + "';"
    assert.equal(reserveSharedWritingCache(source), "export const CACHE_NAME=CACHE_PREFIX+'v35';")
  }
  assert.throws(() => reserveSharedWritingCache('no cache expression'), /exactly one/)
  assert.throws(() => reserveSharedWritingCache("CACHE_PREFIX+'v36' + CACHE_PREFIX+'v38'"), /exactly one/)
})

test('release configs name only the two existing static Workers', () => {
  assert.deepEqual(RELEASE_PRODUCTS, ['imgengine-free', 'language-platform'])
  assert.deepEqual(workerConfig('imgengine-free'), {
    name: 'imgengine-free', compatibility_date: '2026-11-26', workers_dev: true, preview_urls: false,
    assets: { directory: './imgengine-free', html_handling: 'auto-trailing-slash', not_found_handling: '404-page' }
  })
  assert.deepEqual(workerConfig('language-platform'), {
    name: 'language-platform', compatibility_date: '2026-11-26', workers_dev: true, preview_urls: false,
    assets: { directory: './language-platform', html_handling: 'auto-trailing-slash', not_found_handling: 'none' }
  })
  assert.throws(() => workerConfig('design-platform'))
})

test('config preparation checks the full inventory and writes configs outside public trees', () => {
  const base = releaseFixture()
  try {
    prepareWorkerConfigs(base)
    assert.deepEqual(
      ['imgengine-free', 'inventory.json', 'language-platform', 'workers-imgengine-free.json', 'workers-language-platform.json'].sort(),
      readdirSync(base).sort()
    )
    const config = JSON.parse(readFileSync(join(base, 'workers-imgengine-free.json'), 'utf8'))
    assert.deepEqual(config, workerConfig('imgengine-free'))
    assert.throws(() => prepareWorkerConfigs(base), /unexpected workspace release entries/)
  } finally { rmSync(base, { recursive: true, force: true }) }
})

test('config preparation rejects a changed asset before writing a target config', () => {
  const base = releaseFixture()
  try {
    writeFileSync(join(base, 'language-platform', 'index.html'), 'tampered')
    assert.throws(() => prepareWorkerConfigs(base), /asset byte count changed|digest changed/)
  } finally { rmSync(base, { recursive: true, force: true }) }
})

test('publication is blocked until issue 88 records the completed release gate', async () => {
  const request = async () => new Response(JSON.stringify({ number: 88, state: 'closed' }), { status: 200 })
  assert.deepEqual(await verifyPublicationGate({ repository: 'Rofikali/product-platform', token: 'x'.repeat(32) }, request), {
    issue: 88, state: 'closed'
  })
  await assert.rejects(verifyPublicationGate({ repository: 'Rofikali/product-platform', token: 'x'.repeat(32) }, async () =>
    new Response(JSON.stringify({ number: 88, state: 'open' }), { status: 200 })
  ), /issue #88 must record completed release evidence/)
  await assert.rejects(verifyPublicationGate({ repository: 'Rofikali/product-platform', token: 'x'.repeat(32) }, async () =>
    new Response(JSON.stringify({ number: 87, state: 'closed' }), { status: 200 })
  ), /different release gate/)
})

test('requires current core checks and validates optional product checks when emitted', () => {
  assert.deepEqual(REQUIRED_MAIN_WORKFLOWS, [
    'Actual single-lock workspace candidate',
    'Shared workspace CI',
    'Engineering continuity',
    'Migration bootstrap'
  ])
  assert.deepEqual(OPTIONAL_MAIN_WORKFLOWS, [
    'Product workspace acceptance',
    'Imported IMGENGINE Free static acceptance'
  ])
  const core = REQUIRED_MAIN_WORKFLOWS.map((name, i) => ({
    id: i + 1, name, event: 'push', head_branch: 'main', head_sha: sha, status: 'completed', conclusion: 'success'
  }))
  assert.equal(verifyPassingMainRuns(sha, core).length, 4)
  const optional = {
    id: 20, name: OPTIONAL_MAIN_WORKFLOWS[0], event: 'push', head_branch: 'main', head_sha: sha,
    status: 'completed', conclusion: 'success'
  }
  assert.equal(verifyPassingMainRuns(sha, [...core, optional]).length, 5)
  assert.throws(() => verifyPassingMainRuns(sha, [...core, { ...optional, conclusion: 'failure' }]), /failed/)
})

test('main workflow checks must be latest exact-main push successes', () => {
  const runs = REQUIRED_MAIN_WORKFLOWS.map((name, i) => ({
    id: i + 1, name, event: 'push', head_branch: 'main', head_sha: sha, status: 'completed', conclusion: 'success'
  }))
  assert.equal(verifyPassingMainRuns(sha, runs).length, REQUIRED_MAIN_WORKFLOWS.length)
  assert.throws(() => verifyPassingMainRuns(sha, runs.slice(1)), /missing exact-main workflow/)
  assert.throws(() => verifyPassingMainRuns(sha, runs.map((run, i) => i ? run : { ...run, conclusion: 'failure' })), /failed/)
  assert.throws(() => verifyPassingMainRuns(sha, [...runs, { ...runs[0], id: 100, status: 'in_progress', conclusion: null }]), /still running/)
  assert.throws(() => verifyPassingMainRuns(sha, runs.map(run => ({ ...run, event: 'pull_request' }))), /missing exact-main workflow/)
})

test('main guard rejects another branch or a moved main tip', () => {
  assert.doesNotThrow(() => assertMainRef('refs/heads/main', sha, sha))
  assert.throws(() => assertMainRef('refs/heads/release', sha, sha), /must run from main/)
  assert.throws(() => assertMainRef('refs/heads/main', sha, 'd9fb2fb9aa773459592509a948be0d4ac5f3c79e'), /main advanced/)
})

test('target preflight confirms the exact existing Worker and rejects mismatched settings', async () => {
  let requestUrl, headers
  const target = await inspectWorker('imgengine-free', auth, async (url, init) => {
    requestUrl = url; headers = init.headers
    return new Response(JSON.stringify({
      success: true,
      result: {
        id: 'worker-id', name: 'imgengine-free',
        subdomain: { enabled: true, previews_enabled: false, url: 'https://imgengine-free.alirofikr.workers.dev' }
      }
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  })
  assert.equal(target.origin, 'https://imgengine-free.alirofikr.workers.dev')
  assert.match(requestUrl, /\/workers\/workers\/imgengine-free$/)
  assert.equal(headers.authorization, 'Bearer ' + auth.apiToken)
  await assert.rejects(inspectWorker('design-platform', auth, async () => new Response('{}', { status: 404 })), /only the two approved Workers/)
  await assert.rejects(inspectWorker('language-platform', auth, async () => new Response(JSON.stringify({
    success: true,
    result: { id: 'worker-id', name: 'language-platform', subdomain: { enabled: true, previews_enabled: true, url: 'https://language-platform.alirofikr.workers.dev' } }
  }), { status: 200 })), /preview URLs must remain disabled/)
  await assert.rejects(inspectWorker('language-platform', { ...auth, accountId: 'bad' }, async () => new Response('{}')), /missing or invalid/)
})
