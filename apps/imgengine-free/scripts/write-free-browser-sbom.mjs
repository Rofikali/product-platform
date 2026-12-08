import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// stdout is detached evidence. Hash the exact report accepted by the compiled-output guard.
const root = resolve(process.argv[2] || '.output/public')
execFileSync(process.execPath, [fileURLToPath(new URL('./check-free-publication-ready.mjs', import.meta.url)), root])
const report = readFileSync(join(root, '_nuxt/third-party-licenses.txt'))
const components = []
for (const heading of report.toString('utf8').split('\n').filter(line => line.startsWith('## '))) {
  const fields = /^## (.+) - ([^ ]+) \((.+)\)$/.exec(heading) ||
    /^## PDF worker dependency: (.+)@([^ ]+) \((.+)\)$/.exec(heading)
  if (!fields) throw Error('Unrecognized reviewed license heading')
  const [, name, version, expression] = fields
  components.push({type: 'library', name, version, licenses: [{expression}]})
}
console.log(JSON.stringify({
  bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
  metadata: {
    component: {type: 'application', name: 'imgengine-free', version: '1.0.0'},
    properties: [{name: 'imgengine:distributed-license-report:sha256', value: createHash('sha256').update(report).digest('hex')}],
  },
  components,
}, null, 2))
