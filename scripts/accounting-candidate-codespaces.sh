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
# Explicit reuse is a verified serve-only path, not a build/test bypass:
# requires the same checkout and the previously recorded evidence packet hash.
if [[ ${1:-} == --reuse ]]; then
  [[ $# -eq 3 ]] || { echo "Usage: bash scripts/accounting-candidate-codespaces.sh --reuse ABSOLUTE_RUN_DIR RECORDED_PACKET_SHA256" >&2; exit 2; }
  commit="$(git rev-parse HEAD)"
  receipt="$(node scripts/accounting-candidate-static-verify.mjs --reuse "$2" "$commit" "$3")"
  echo "$receipt"
  digest="$(printf '%s\n' "${receipt#ACCOUNTING_REUSABLE_CANDIDATE_PASS }" | jq -er .inventorySha256)"
  echo "Reopening exact previously accepted local candidate; no new build or browser tests."
  echo "Keep port 4173 Private in Codespaces Ports. Never use actual financial records."
  exec node scripts/accounting-candidate-local-serve.mjs "$2/candidate" "$commit" "$digest" 4173 --codespaces
fi
# Optional explicit system setup; never request elevated privileges silently.
# Use the exact reviewed Playwright catalog pin, not the registry's latest.
playwright_version="$(sed -nE 's/^[[:space:]]*"playwright": "([0-9]+\.[0-9]+\.[0-9]+)",?[[:space:]]*$/\1/p' pnpm-workspace.yaml)"
[[ "$playwright_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Cannot read exact Playwright catalog pin." >&2; exit 1; }
if [[ $# -gt 1 || ( $# -eq 1 && "$1" != --install-browser-deps ) ]]; then
  echo "Usage: bash scripts/accounting-candidate-codespaces.sh [--install-browser-deps] | --reuse ABSOLUTE_RUN_DIR RECORDED_PACKET_SHA256" >&2
  exit 2
fi
if [[ ${1:-} == --install-browser-deps ]]; then
  pnpm dlx "playwright@$playwright_version" install-deps chromium
fi
# Catch the observed missing ATK runtime before the expensive verified build.
# This is a targeted diagnostic, not a replacement for actual browser acceptance.
if command -v ldconfig >/dev/null 2>&1; then
  if libraries="$(ldconfig -p 2>/dev/null)" && [[ "$libraries" != *libatk-1.0.so.0* ]]; then
    echo "Chromium system dependency missing: libatk-1.0.so.0." >&2
    echo "Run: bash scripts/accounting-candidate-codespaces.sh --install-browser-deps" >&2
    exit 1
  fi
fi
work="$(mktemp -d "$HOME/accounting-codespaces.XXXXXXXX")"
chmod 700 "$work"
export ACCOUNTING_LOCAL_STATIC_EXPORT="$work/candidate"
export ACCOUNTING_CANDIDATE_EVIDENCE_DIR="$work/evidence"
echo "Private candidate output: $work"
bash scripts/accounting-candidate-build.sh
commit="$(git rev-parse HEAD)"
digest="$(jq -er .inventorySha256 "$work/evidence/static-inventory.json")"
node scripts/accounting-candidate-static-verify.mjs "$work/candidate" "$commit" "$digest"
echo "Retain the private run directory and ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS sha256 separately for optional verified reuse."
echo "Keep port 4173 Private in Codespaces Ports. Never use actual financial records."
exec node scripts/accounting-candidate-local-serve.mjs "$work/candidate" "$commit" "$digest" 4173 --codespaces
