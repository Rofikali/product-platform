#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
test "${CODESPACES:-}" = true
test "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" = app.github.dev
test "$(node --version)" = "v$(jq -er .node engineering/dependencies/dev-targets.json)"
test "$(pnpm --version)" = "$(jq -er .versions.pnpm engineering/dependencies/targets.json)"
# Refuse all unexpected source paths and dirty tracked files; never delete them.
node scripts/accounting-candidate-source.mjs
test -z "$(git status --porcelain --untracked-files=no)"
work="$(mktemp -d "$HOME/accounting-codespaces.XXXXXXXX")"
chmod 700 "$work"
export ACCOUNTING_LOCAL_STATIC_EXPORT="$work/candidate"
export ACCOUNTING_CANDIDATE_EVIDENCE_DIR="$work/evidence"
echo "Private candidate output: $work"
bash scripts/accounting-candidate-build.sh
commit="$(git rev-parse HEAD)"
digest="$(jq -er .inventorySha256 "$work/evidence/static-inventory.json")"
node scripts/accounting-candidate-static-verify.mjs "$work/candidate" "$commit" "$digest"
echo "Keep port 4173 Private in Codespaces Ports. Never use actual financial records."
exec node scripts/accounting-candidate-local-serve.mjs "$work/candidate" "$commit" "$digest" 4173 --codespaces
