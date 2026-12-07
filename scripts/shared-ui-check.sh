#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
targets="$root/engineering/dependencies/targets.json"
dev="$root/engineering/dependencies/dev-targets.json"
pm="$(jq -er .versions.pnpm "$targets")"
vue="$(jq -er .versions.vue "$targets")"
ts="$(jq -er .versions.typescript "$dev")"
vt="$(jq -er '.versions["vue-tsc"]' "$dev")"
pw="$(jq -er .versions.playwright "$dev")"
test "$(node --version)" = "v$(jq -er .node "$dev")"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/probe"
cd "$tmp/probe"
npm install --prefix "$tmp/tool" --ignore-scripts --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
test "$(cd "$tmp/tool" && "$pnpm_bin" --version)" = "$pm"
jq -n --arg pm "$pm" --arg vue "$vue" --arg ts "$ts" --arg vt "$vt" --arg pw "$pw" '{name:"shared-ui-check",private:true,type:"module",packageManager:("pnpm@"+$pm),dependencies:{vue:$vue},devDependencies:{"@vue/compiler-sfc":$vue,typescript:$ts,"vue-tsc":$vt,playwright:$pw}}' > package.json
cp -R "$root/packages" "$root/fixtures" .
cp "$root/scripts/shared-ui-browser.mjs" .
printf '%s\n' '{"compilerOptions":{"strict":true,"target":"ES2022","module":"ESNext","moduleResolution":"Bundler","lib":["ES2022","DOM"],"skipLibCheck":true,"noEmit":true},"include":["packages/ui/**/*.ts","packages/ui/**/*.vue","fixtures/ui/**/*.vue"]}' > tsconfig.json
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
"$pnpm_bin" exec vue-tsc --noEmit
"$pnpm_bin" exec playwright install chromium
node shared-ui-browser.mjs
