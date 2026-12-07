#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
awk -F '\t' 'NF != 3 || $2 !~ /^[0-9a-f]+$/ || length($2)!=40 || $3 !~ /^[0-9a-f]+$/ || length($3)!=40 {exit 1} {if (seen[$1]++) exit 1} END {if (NR != 3) exit 1}' migration/sources.tsv
while IFS=$'\t' read -r name sha tree; do
  case "$name" in imgengine|language-platform|design-platform) ;; *) exit 1;; esac
  test "$(git rev-parse "$sha^{tree}")" = "$tree"
  test "$(git rev-parse "HEAD:products/$name")" = "$tree"
  git merge-base --is-ancestor "$sha" HEAD
  printf '%s: exact tree and commit ancestry verified\n' "$name"
done < migration/sources.tsv
git fsck --full --no-dangling
