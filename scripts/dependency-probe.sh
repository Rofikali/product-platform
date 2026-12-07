#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
source_name="$1"
case "$source_name" in imgengine|language-platform|design-platform) ;; *) exit 1;; esac
manifest="$root/engineering/dependencies/targets.json"
sha="$(jq -er --arg n "$source_name" '.sources[]|select(.name==$n)|.commit' "$manifest")"
subdir="$(jq -r --arg n "$source_name" '.sources[]|select(.name==$n)|.directory' "$manifest")"
pm="$(jq -er '.versions.pnpm' "$manifest")"
nuxt="$(jq -er '.versions.nuxt' "$manifest")"
vue="$(jq -er '.versions.vue' "$manifest")"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/candidate"
cd "$tmp/candidate"
# Retrieve only three already-public dependency configuration files from exact revisions.
# No history, source implementation, credentials, or release files are imported.
prefix="https://raw.githubusercontent.com/Rofikali/$source_name/$sha"
if test -n "$subdir"; then prefix="$prefix/$subdir"; fi
for file in package.json pnpm-lock.yaml; do
  curl -fsS --max-time 30 "$prefix/$file" -o "$file"
done
if test "$source_name" = imgengine; then
  curl -fsS --max-time 30 "$prefix/pnpm-workspace.yaml" -o pnpm-workspace.yaml
fi
for entry in "pnpm@$pm" "nuxt@$nuxt" "vue@$vue"; do
  npm view "$entry" version --registry=https://registry.npmjs.org/
done
# Record registry tags as observations; never substitute a floating version.
npm view pnpm dist-tags --json --registry=https://registry.npmjs.org/
npm view nuxt dist-tags --json --registry=https://registry.npmjs.org/
npm view vue dist-tags --json --registry=https://registry.npmjs.org/
npm install --prefix "$tmp/tool" --no-audit --no-fund "pnpm@$pm"
pnpm_bin="$tmp/tool/node_modules/.bin/pnpm"
actual="$(cd "$tmp/tool" && "$pnpm_bin" --version)"
printf 'Candidate executable version: %s\n' "$actual"
test "$actual" = "$pm"
node "$root/scripts/prepare-dependency-probe.mjs" "$tmp/candidate"
test "$("$pnpm_bin" --version)" = "$pm"
"$pnpm_bin" install --lockfile-only --no-frozen-lockfile --ignore-scripts
"$pnpm_bin" install --frozen-lockfile --ignore-scripts
sha256sum package.json pnpm-lock.yaml
echo "Candidate resolution and frozen install passed; no source build or repository changes."
