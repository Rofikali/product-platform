#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
test "$(node --version)" = "v$(jq -er .node engineering/dependencies/dev-targets.json)"
test "$(pnpm --version)" = "$(jq -er .versions.pnpm engineering/dependencies/targets.json)"
node scripts/accounting-candidate-source.mjs
node --test apps/accounting-platform/tests/core.test.ts
test -z "$(git status --porcelain --untracked-files=no)"
before="$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
git archive HEAD | tar -x -C "$tmp"
(
 cd "$tmp"
 node --input-type=module - <<'NODE'
 import assert from 'node:assert/strict';
 import {readFileSync,writeFileSync} from 'node:fs';
 const policy=JSON.parse(readFileSync('pnpm-workspace.yaml','utf8'));
 assert.deepEqual(policy.packages,['packages/*','apps/imgengine-free','apps/design-platform/web','apps/language-platform']);
 policy.packages.push('apps/accounting-platform');
 writeFileSync('pnpm-workspace.yaml',JSON.stringify(policy,null,2)+'\n');
NODE
 pnpm install --lockfile-only --ignore-scripts --strict-peer-dependencies
 lock_before="$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 pnpm audit --audit-level low
 pnpm --filter @product-platform/accounting-platform run typecheck
 pnpm --filter @product-platform/accounting-platform run build:static
 test -s apps/accounting-platform/.output/public/index.html
 test -z "$(find apps/accounting-platform/.output/public -type f -name '*.map' -print -quit)"
 pnpm exec playwright install chromium
 node scripts/accounting-candidate-browser.mjs
 test "$lock_before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
 printf 'ACCOUNTING_CANDIDATE_LOCK %s\n' "$(sha256sum pnpm-lock.yaml)"
 if [[ -n "${ACCOUNTING_CANDIDATE_EVIDENCE_DIR:-}" ]]; then
   mkdir -p -- "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR"
   cp -- pnpm-lock.yaml pnpm-workspace.yaml "$ACCOUNTING_CANDIDATE_EVIDENCE_DIR/"
 fi
)
test "$before" = "$(sha256sum pnpm-lock.yaml pnpm-workspace.yaml)"
echo 'ACCOUNTING_CANDIDATE_BUILD_PASS — isolated lock and static browser smoke; no release approval'
