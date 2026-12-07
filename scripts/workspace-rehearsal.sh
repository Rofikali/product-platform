#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
manifest="$root/engineering/dependencies/targets.json"
pm="$(jq -er .versions.pnpm "$manifest")"
test "$(node --version)" = v24.23.0
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/workspace/apps"
while IFS=$'\t' read -r name sha dir; do
  case "$name" in imgengine|language-platform|design-platform) ;; *) exit 1;; esac
  mkdir -p "$tmp/workspace/apps/$name"
  prefix="https://raw.githubusercontent.com/Rofikali/$name/$sha"
  if test -n "$dir"; then prefix="$prefix/$dir"; fi
  curl -fsS --max-time 30 "$prefix/package.json" -o "$tmp/workspace/apps/$name/package.json"
  if test "$name" = imgengine; then
    curl -fsS --max-time 30 "$prefix/pnpm-workspace.yaml" -o "$tmp/imgengine-workspace.yaml"
    test "$(grep -vE '^[[:space:]]*(#|$)' "$tmp/imgengine-workspace.yaml")" = "$(printf 'allowBuilds:\n  esbuild: true')" || { echo 'Source build policy changed'; exit 1; }
  fi
done < <(jq -r '.sources[]|[.name,.commit,.directory]|@tsv' "$manifest")
for package in typescript vitest vue-tsc playwright @playwright/test; do
  printf '%s registry latest: ' "$package"
  npm view "$package" dist-tags.latest --registry=https://registry.npmjs.org/
done
npm install --prefix "$tmp/tool" --ignore-scripts --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
test "$(cd "$tmp/tool" && "$pnpm_bin" --version)" = "$pm"
node "$root/scripts/prepare-workspace-rehearsal.mjs" "$tmp/workspace"
cd "$tmp/workspace"
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts
"$pnpm_bin" install --frozen-lockfile --ignore-scripts
for app in imgengine design-platform; do
  test "$(realpath "apps/$app/node_modules/@platform/ui-probe")" = "$tmp/workspace/packages/ui-probe"
  for pkg in vue nuxt; do
    actual="$(node -p "require('./apps/$app/node_modules/$pkg/package.json').version")"
    expected="$(jq -er --arg p "$pkg" '.versions[$p]' "$manifest")"
    test "$actual" = "$expected"
    printf '%s: %s %s and workspace link verified\n' "$app" "$pkg" "$actual"
  done
done
test ! -e apps/language-platform/node_modules/@platform/ui-probe
sha256sum pnpm-workspace.yaml pnpm-lock.yaml
echo 'One shared lockfile and local package linking verified; no application source or builds.'
