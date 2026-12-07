#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
manifest="$root/engineering/dependencies/wasm-targets.json"
pm="$(jq -er .versions.pnpm "$root/engineering/dependencies/targets.json")"
wabt="$(jq -er .wabt "$manifest")"
pw="$(jq -er .playwright "$manifest")"
test "$(node --version)" = "v$(jq -er .node "$manifest")"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/probe"
cd "$tmp/probe"
npm view "wabt@$wabt" version --registry=https://registry.npmjs.org/
npm install --prefix "$tmp/tool" --ignore-scripts --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
test "$(cd "$tmp/tool" && "$pnpm_bin" --version)" = "$pm"
jq -n --arg pm "$pm" --arg wabt "$wabt" --arg pw "$pw" '{name:"wasm-smoke",private:true,type:"module",packageManager:("pnpm@"+$pm),devDependencies:{wabt:$wabt,playwright:$pw}}' > package.json
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" exec playwright install chromium
cp "$root/scripts/browser-wasm-smoke.mjs" .
node browser-wasm-smoke.mjs "$root/fixtures/wasm/add.wat"
cp "$root/scripts/browser-wasm-package-smoke.mjs" .
node browser-wasm-package-smoke.mjs "$root/packages/browser-wasm/index.mjs"
sha256sum pnpm-lock.yaml
