#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
pm="$(jq -er .versions.pnpm "$root/engineering/dependencies/targets.json")"
pw="$(jq -er .versions.playwright "$root/engineering/dependencies/dev-targets.json")"
test "$(node --version)" = "v$(jq -er .node "$root/engineering/dependencies/dev-targets.json")"
node --test "$root/packages/file-validation/index.test.mjs"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
npm install --prefix "$tmp/tool" --ignore-scripts --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
test "$(cd "$tmp/tool" && "$pnpm_bin" --version)" = "$pm"
mkdir probe; cd probe
jq -n --arg pm "$pm" --arg pw "$pw" '{name:"file-validation-check",private:true,type:"module",packageManager:("pnpm@"+$pm),devDependencies:{playwright:$pw}}' > package.json
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" exec playwright install chromium
cp "$root/scripts/file-validation-browser.mjs" .
node file-validation-browser.mjs "$root/packages/file-validation/index.mjs"
