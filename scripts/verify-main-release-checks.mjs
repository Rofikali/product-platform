import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

export const REQUIRED_MAIN_WORKFLOWS = Object.freeze([
  'Actual single-lock workspace candidate',
  'Shared workspace CI',
  'Engineering continuity',
  'Migration bootstrap'
])

export const OPTIONAL_MAIN_WORKFLOWS = Object.freeze([
  'Product workspace acceptance',
  'Imported IMGENGINE Free static acceptance'
])

export function assertMainRef(ref, sha, currentMainSha) {
  assert.equal(ref, 'refs/heads/main', 'release workflow must run from main')
  assert.match(sha, /^[a-f0-9]{40}$/, 'invalid workflow commit')
  assert.equal(currentMainSha, sha, 'main advanced; dispatch a new release from the current tip')
}

export function verifyPassingMainRuns(sha, runs) {
  assert.match(sha, /^[a-f0-9]{40}$/)
  assert.ok(Array.isArray(runs))
  const selected = []
  const names = [
    ...REQUIRED_MAIN_WORKFLOWS,
    ...OPTIONAL_MAIN_WORKFLOWS.filter(name => runs.some(run =>
      run.name === name && run.event === 'push' && run.head_branch === 'main' && run.head_sha === sha
    ))
  ]
  for (const name of names) {
    const matching = runs
      .filter(run => run.name === name && run.event === 'push' && run.head_branch === 'main' && run.head_sha === sha)
      .sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
    assert.ok(matching.length, 'missing exact-main workflow: ' + name)
    const latest = matching.at(-1)
    assert.equal(latest.status, 'completed', 'exact-main workflow is still running: ' + name)
    assert.equal(latest.conclusion, 'success', 'exact-main workflow failed: ' + name)
    selected.push({ name, runId: latest.id })
  }
  return selected
}

export async function verifyPublicationGate({ repository, token }, request = fetch) {
  assert.match(repository, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
  assert.ok(typeof token === 'string' && token.length >= 20, 'GitHub read token is missing')
  const response = await request('https://api.github.com/repos/' + repository + '/issues/88', {
    method: 'GET',
    redirect: 'error',
    headers: {
      accept: 'application/vnd.github+json',
      authorization: 'Bearer ' + token,
      'x-github-api-version': '2022-11-28'
    },
    signal: AbortSignal.timeout(15000)
  })
  assert.equal(response.status, 200, 'GitHub could not verify release gate issue #88')
  const issue = await response.json()
  assert.equal(issue.number, 88, 'GitHub returned a different release gate')
  assert.equal(issue.state, 'closed', 'issue #88 must record completed release evidence and exact deployment authorization')
  return { issue: 88, state: issue.state }
}

export async function verifyMainReleaseChecks({ repository, ref, sha, token }, request = fetch) {
  assert.match(repository, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
  assert.ok(typeof token === 'string' && token.length >= 20, 'GitHub read token is missing')
  const publicationGate = await verifyPublicationGate({ repository, token }, request)
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: 'Bearer ' + token,
    'x-github-api-version': '2022-11-28'
  }
  const mainResponse = await request('https://api.github.com/repos/' + repository + '/commits/main', {
    method: 'GET', redirect: 'error', headers, signal: AbortSignal.timeout(15000)
  })
  assert.equal(mainResponse.status, 200, 'GitHub could not verify the current main commit')
  const main = await mainResponse.json()
  assertMainRef(ref, sha, main.sha)
  const runsResponse = await request('https://api.github.com/repos/' + repository + '/actions/runs?head_sha=' + sha + '&per_page=100', {
    method: 'GET', redirect: 'error', headers, signal: AbortSignal.timeout(15000)
  })
  assert.equal(runsResponse.status, 200, 'GitHub could not verify exact-main checks')
  const payload = await runsResponse.json()
  return { sha, publicationGate, workflows: verifyPassingMainRuns(sha, payload.workflow_runs) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyMainReleaseChecks({
      repository: process.env.GITHUB_REPOSITORY,
      ref: process.env.GITHUB_REF,
      sha: process.env.GITHUB_SHA,
      token: process.env.GH_TOKEN
    })
    console.log('EXACT_MAIN_AND_PUBLICATION_GATE_PASS ' + JSON.stringify(result))
  } catch (error) {
    console.error('EXACT_MAIN_RELEASE_CHECKS_FAILED: ' + error.message)
    process.exitCode = 1
  }
}
