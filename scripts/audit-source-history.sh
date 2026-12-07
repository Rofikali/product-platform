#!/usr/bin/env bash
set -Eeuo pipefail
trap 'printf "Audit stopped at line %s (exit %s)\n" "$LINENO" "$?" >&2' ERR
name="$1"
case "$name" in imgengine|language-platform|design-platform) ;; *) exit 1;; esac
manifest="$(git rev-parse --show-toplevel)/migration/sources.tsv"
row="$(awk -F '\t' -v n="$name" '$1==n' "$manifest")"
IFS=
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
git init -q "$tmp/repo"
cd "$tmp/repo"
git fetch --no-tags "https://github.com/Rofikali/$name.git" refs/heads/main:refs/heads/audit-source
test "$(git rev-parse audit-source)" = "$sha"
test "$(git rev-parse "$sha^{tree}")" = "$tree"
git fsck --full --no-dangling
failed=0
git log --format= --raw --no-renames -m "$sha" -- | awk '/^:/ && ($1==":160000" || $2=="160000"){bad=1} END{exit bad}' || { echo "Historical gitlink requires review"; failed=1; }
if git grep -I -l -e '^version https://git-lfs.github.com/spec/v1$' "$sha" -- >/dev/null; then
  echo "Current LFS pointer requires review"; failed=1
else
  test "$?" = 1 || exit 1
fi
if test -n "$(git log -1 --format=%H -G '^version https://git-lfs.github.com/spec/v1$' "$sha" --)"; then
  echo "Historical LFS pointer requires review"; failed=1
fi
git rev-list --objects "$sha" | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' | awk '$1=="blob" && $2>100*1024*1024 {bad=1} $1!="blob" && $1!="tree" && $1!="commit" && $1!="tag" {bad=1} END{exit bad}' || { echo "Oversized or missing object"; failed=1; }
# Use an external temporary report, not an uploaded artifact. Emit only
# metadata, never Match/Secret or original scanner output.
set +e
gitleaks git --redact=100 --log-opts="$sha" --report-format=json --report-path="$tmp/findings.json" . >"$tmp/scan.log" 2>&1
rc=$?
set -e
printf '%s: commits reachable = %s; scanner exit = %s\n' "$name" "$(git rev-list --count "$sha")" "$rc"
if test -f "$tmp/findings.json"; then
  jq -c 'map({RuleID,File,StartLine,Commit})' "$tmp/findings.json"
fi
if test "$rc" != 0; then echo "Scanner gate blocked; review findings or scanner error"; failed=1; fi
if test "$failed" = 0; then echo "$name: historical automated checks passed"; fi
exit "$failed"
\t' read -r label sha tree <<< "$row"
test "$label" = "$name" || { echo 'Manifest source mismatch'; exit 1; }
printf '%s: pinned manifest loaded\n' "$name"
visibility="$(gh api repos/Rofikali/product-platform --jq .private)"
test "$visibility" = true || { echo 'Destination private check failed'; exit 1; }
echo 'Destination privacy confirmed'
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
git init -q "$tmp/repo"
cd "$tmp/repo"
git fetch --no-tags "https://github.com/Rofikali/$name.git" refs/heads/main:refs/heads/audit-source
test "$(git rev-parse audit-source)" = "$sha"
test "$(git rev-parse "$sha^{tree}")" = "$tree"
git fsck --full --no-dangling
failed=0
git log --format= --raw --no-renames -m "$sha" -- | awk '/^:/ && ($1==":160000" || $2=="160000"){bad=1} END{exit bad}' || { echo "Historical gitlink requires review"; failed=1; }
if git grep -I -l -e '^version https://git-lfs.github.com/spec/v1$' "$sha" -- >/dev/null; then
  echo "Current LFS pointer requires review"; failed=1
else
  test "$?" = 1 || exit 1
fi
if test -n "$(git log -1 --format=%H -G '^version https://git-lfs.github.com/spec/v1$' "$sha" --)"; then
  echo "Historical LFS pointer requires review"; failed=1
fi
git rev-list --objects "$sha" | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' | awk '$1=="blob" && $2>100*1024*1024 {bad=1} $1!="blob" && $1!="tree" && $1!="commit" && $1!="tag" {bad=1} END{exit bad}' || { echo "Oversized or missing object"; failed=1; }
# Use an external temporary report, not an uploaded artifact. Emit only
# metadata, never Match/Secret or original scanner output.
set +e
gitleaks git --redact=100 --log-opts="$sha" --report-format=json --report-path="$tmp/findings.json" . >"$tmp/scan.log" 2>&1
rc=$?
set -e
printf '%s: commits reachable = %s; scanner exit = %s\n' "$name" "$(git rev-list --count "$sha")" "$rc"
if test -f "$tmp/findings.json"; then
  jq -c 'map({RuleID,File,StartLine,Commit})' "$tmp/findings.json"
fi
if test "$rc" != 0; then echo "Scanner gate blocked; review findings or scanner error"; failed=1; fi
if test "$failed" = 0; then echo "$name: historical automated checks passed"; fi
exit "$failed"
