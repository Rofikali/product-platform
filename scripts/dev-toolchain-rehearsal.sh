#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
test "$(node --version)" = v24.23.0
pm="$(jq -er .versions.pnpm "$root/engineering/dependencies/targets.json")"
mkdir -p "$tmp/probe"
node "$root/scripts/prepare-dev-toolchain.mjs" "$tmp/probe"
cd "$tmp/probe"
npm install --prefix "$tmp/tool" --ignore-scripts --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
test "$(cd "$tmp/tool" && "$pnpm_bin" --version)" = "$pm"
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" exec tsc --version
"$pnpm_bin" exec vue-tsc --noEmit
"$pnpm_bin" exec vitest run
"$pnpm_bin" exec playwright --version
"$pnpm_bin" exec playwright install chromium
"$pnpm_bin" exec playwright test --config playwright.config.ts
sha256sum pnpm-lock.yaml
echo 'Synthetic TypeScript, Vue typecheck, unit and browser compatibility verified; no original application builds.'
