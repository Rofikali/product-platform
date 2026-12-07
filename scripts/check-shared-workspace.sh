#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
test "$(node --version)" = "v$(jq -er .node engineering/dependencies/dev-targets.json)"
test "$(pnpm --version)" = "$(jq -er .versions.pnpm engineering/dependencies/targets.json)"
node --test scripts/workspace-impact.test.mjs
node scripts/verify-shared-workspace.mjs
if test "$#" = 1 && test "$1" = --all; then
  set -- browser-storage browser-wasm design-system file-validation image-tools ui web-workers
fi
if test "$#" = 0; then
  echo 'No shared runtime checks affected; graph verification passed.'
  exit 0
fi
pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
git diff --exit-code -- package.json pnpm-workspace.yaml pnpm-lock.yaml
node scripts/verify-shared-workspace.mjs --installed
pnpm exec playwright install chromium
for id in "$@"; do
  case "$id" in
    browser-wasm)
      node --test packages/browser-wasm/index.test.mjs
      node scripts/browser-wasm-smoke.mjs fixtures/wasm/add.wat
      node scripts/browser-wasm-package-smoke.mjs packages/browser-wasm/index.mjs
      ;;
    design-system) node scripts/design-system-browser.mjs "$PWD" ;;
    file-validation)
      node --test packages/file-validation/index.test.mjs
      node scripts/file-validation-browser.mjs packages/file-validation/index.mjs
      ;;
    ui)
      pnpm exec vue-tsc --noEmit -p tsconfig.shared-ui.json
      node scripts/shared-ui-browser.mjs
      ;;
    web-workers)
      node --test packages/web-workers/index.test.mjs
      node scripts/web-workers-browser.mjs
      ;;
    browser-storage)
      node --test packages/browser-storage/index.test.mjs
      node scripts/browser-storage-browser.mjs
      ;;
    image-tools)
      node --test packages/image-tools/index.test.mjs packages/image-tools/worker-protocol.test.mjs
      node scripts/image-tools-browser.mjs
      node scripts/image-tools-worker-browser.mjs
      ;;
    *) echo 'Unknown package check'; exit 1 ;;
  esac
done
