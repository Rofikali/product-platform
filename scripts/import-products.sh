#!/usr/bin/env bash
set -euo pipefail
die(){ printf 'STOP: %s\n' "$*" >&2; exit 1; }
mode="$*"
# Whole-tree source import is superseded by the web-only owner scope.
# Keep read-only preflight available; do not import native source into active tree.
if test "$mode" = --import-reviewed; then
  die "Whole-tree import suspended; reviewed web-only scope manifest required."
fi
case "$mode" in
  --preflight|--import-reviewed) ;;
  *) die "Use --preflight or --import-reviewed (after documented licence/history review).";;
esac
cd "$(git rev-parse --show-toplevel)"
test -z "$(git status --porcelain --untracked-files=all)" || die "Use a clean checkout."
test "$(git rev-parse --is-shallow-repository)" = false || die "Full Git clone required."
case "$(git remote get-url origin)" in
  https://github.com/Rofikali/product-platform.git|https://github.com/Rofikali/product-platform|git@github.com:Rofikali/product-platform.git) ;;
  *) die "Unexpected destination origin.";;
esac
command -v gh >/dev/null || die "Install/authenticate GitHub CLI."
command -v gitleaks >/dev/null || die "Install verified Gitleaks (current v8 git subcommand)."
test "$(gh repo view Rofikali/product-platform --json visibility --jq .visibility)" = PRIVATE || die "Destination must be PRIVATE."
test ! -e products || die "Products already exist; do not rerun import over them."
awk -F '\t' 'NF != 3 || $2 !~ /^[0-9a-f]+$/ || length($2)!=40 || $3 !~ /^[0-9a-f]+$/ || length($3)!=40 {exit 1} {if (seen[$1]++) exit 1} END {if (NR != 3) exit 1}' migration/sources.tsv
# Fetch explicit source refs only; no source writes or tag imports.
while IFS=$'\t' read -r name sha tree; do
  case "$name" in imgengine|language-platform|design-platform) ;; *) die "Unexpected source";; esac
  git fetch --no-tags "https://github.com/Rofikali/$name.git" "refs/heads/main:refs/remotes/migration-source/$name"
  test "$(git rev-parse "refs/remotes/migration-source/$name")" = "$sha" || die "$name main advanced; refresh baseline and review."
  test "$(git rev-parse "$sha^{tree}")" = "$tree" || die "$name tree mismatch."
  git ls-tree -r "$sha" | awk '$1=="160000"{bad=1} END{exit bad}' || die "$name has submodules; review separately."
  # Detect current LFS pointer files and historical pointer introductions.
  if git grep -I -l -e '^version https://git-lfs.github.com/spec/v1$' "$sha" -- >/dev/null; then
    die "$name contains LFS pointers."
  else
    test "$?" = 1 || die "$name LFS scan failed."
  fi
  test -z "$(git log -1 --format=%H -G '^version https://git-lfs.github.com/spec/v1$' "$sha" --)" || die "$name historical LFS pointer detected."
  git rev-list --objects "$sha" | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' | awk '$1=="blob" && $2>100*1024*1024 {bad=1} $1!="blob" && $1!="tree" && $1!="commit" && $1!="tag" {bad=1} END{exit bad}' || die "$name oversized or missing Git object."
  # Scan exactly the imported ancestry, not unrelated source branches.
  gitleaks git --redact=100 --log-opts="$sha" . || die "$name history scan failed or detected secrets."
  printf '%s: pinned-tree/history preflight passed (automated checks only)\n' "$name"
done < migration/sources.tsv
git fsck --full --no-dangling
if test "$mode" = --preflight; then
  printf 'Preflight complete. No source tree imported or remote ref written.\n'
  exit 0
fi
# Operator must have reviewed licences, historical submodules, sensitive content and external assets.
test "$(git branch --show-current)" != main || die "Do not import directly on main."
test -n "$(git branch --show-current)" || die "Use a named migration branch."
test "$(gh repo view Rofikali/product-platform --json visibility --jq .visibility)" = PRIVATE || die "Visibility changed."
while IFS=$'\t' read -r name sha tree; do
  git subtree add --prefix="products/$name" "$sha"
done < migration/sources.tsv
bash scripts/verify-import.sh
printf 'LOCAL import verified. Review before pushing; no push or deployment performed.\n'
