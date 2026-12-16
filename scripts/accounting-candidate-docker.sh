#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
[[ $# -eq 2 ]] || { echo 'Usage: bash scripts/accounting-candidate-docker.sh ABSOLUTE_RUN_DIR CI_PACKET_SHA256' >&2; exit 2; }
work="$(realpath -- "$1")"
[[ "$1" == "$work" && -d "$work" && "$2" =~ ^[a-f0-9]{64}$ ]] || { echo 'Invalid artifact path or digest' >&2; exit 2; }
test -z "$(git status --porcelain --untracked-files=no)"
commit="$(git rev-parse HEAD)"
docker build --tag accounting-preview:node24.23.0-ubuntu24.04 - < scripts/accounting-candidate-preview.Dockerfile
# The container binds internally, while Docker publishes only to Windows loopback.
# Do not attach any other container to the preview network or mount credentials.
exec docker run --rm --name accounting-preview --network bridge \
  --publish 127.0.0.1:4173:4173 --read-only --cap-drop ALL \
  --security-opt no-new-privileges --user "$(id -u):$(id -g)" \
  --mount "type=bind,src=$root/scripts,dst=/scripts,readonly" \
  --mount "type=bind,src=$work,dst=/run-data,readonly" \
  accounting-preview:node24.23.0-ubuntu24.04 sh -ec '
    receipt="$(node /scripts/accounting-candidate-static-verify.mjs --reuse /run-data "$1" "$2")"
    printf "%s\n" "$receipt"
    digest="$(node -e "console.log(JSON.parse(require(\"fs\").readFileSync(\"/run-data/evidence/accounting-release-evidence.json\",\"utf8\")).inventorySha256)")"
    exec node /scripts/accounting-candidate-local-serve.mjs /run-data/candidate "$1" "$digest" 4173 --docker
  ' sh "$commit" "$2"
