# Accounting Platform: GitHub CI → Ubuntu Docker Desktop → Chrome

Status: proposed, not release approval. Windows 11 hosts Docker Desktop and Chrome only; run Git, gh and Docker commands from the Ubuntu WSL2 terminal with Docker Desktop WSL integration enabled. The application runtime runs in an Ubuntu 24.04 Linux container. No project Node, pnpm, Chromium or test installation on Windows or local Ubuntu is needed. Git and authenticated GitHub CLI plus Docker CLI in Ubuntu are prerequisites.

## One-time setup

In Docker Desktop settings enable WSL 2 engine and integration with your Ubuntu distribution. Start Ubuntu, then check `docker info`, `git --version`, `gh --version`, `gh auth status`. If missing, install git and gh inside Ubuntu using its package manager (not Windows), then authenticate with `gh auth login --web`. Never mount GitHub tokens in the preview container.

## Exact main preview (after this PR is merged and its main CI succeeds)

Run from Ubuntu, not PowerShell. For an existing clone, use its directory instead of cloning. Do not discard or stash unrelated changes automatically. The run must be a successful main push for the exact checked-out commit; no PR merge-ref artifact substitution. Artifacts expire in three days. If expired, use GitHub Actions to rerun the corresponding exact main run and verify its success. Check other required main workflows separately before reporting release readiness.

```bash
set -euo pipefail
mkdir -p "$HOME/workspaces"
cd "$HOME/workspaces"
if [ ! -d product-platform/.git ]; then
  git clone https://github.com/Rofikali/product-platform.git
fi
cd product-platform
test -z "$(git status --porcelain)"
git switch main
git pull --ff-only origin main
commit="$(git rev-parse HEAD)"
repo=Rofikali/product-platform
run="$(gh run list --repo "$repo" --workflow accounting-candidate.yml \
  --event push --branch main --commit "$commit" --status success \
  --limit 10 --json databaseId,headSha --jq '.[0].databaseId // empty')"
test -n "$run" || { echo 'No successful exact-main candidate CI run yet'; exit 1; }
gh run view "$run" --repo "$repo" --json headSha,headBranch,event,conclusion \
  --jq '[.headSha,.headBranch,.event,.conclusion] | @tsv' |
  grep -Fx "$(printf '%s\tmain\tpush\tsuccess' "$commit")"
# Take the evidence digest from the successful CI log, not the downloaded file.
packet="$(gh run view "$run" --repo "$repo" --log |
  sed -nE 's/.*ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS \{.*"sha256":"([a-f0-9]{64})".*/\1/p' | sort -u)"
[[ "$packet" =~ ^[a-f0-9]{64}$ ]]
work="$(mktemp -d "$HOME/accounting-preview.XXXXXXXX")"
chmod 700 "$work"
gh run download "$run" --repo "$repo" --name accounting-preview --dir "$work"
printf 'Commit: %s\nRun: %s\nPacket SHA256: %s\nArtifact: %s\n' "$commit" "$run" "$packet" "$work"
bash scripts/accounting-candidate-docker.sh "$work" "$packet"
```

Open **http://127.0.0.1:4173/** in Windows Chrome. Do not substitute localhost: the server accepts the exact loopback host and port only. Ctrl+C stops the container; alternatively run `docker stop accounting-preview` in a second Ubuntu terminal. On same clean commit, reuse the saved absolute artifact directory and independently recorded packet digest with the same launcher. On changed commit download its new CI artifact. If port busy identify the owner; do not kill unrelated processes.

## Engineering design and CI gates

Existing accounting-candidate CI performs domain tests, exact source scan, isolated frozen lock, audit, typecheck, static build, synthetic OCR/PDF and export browser tests, static integrity and offline acceptance. A new Docker CI step uses the same generated candidate, compares served index bytes, asserts host-only port mapping and rejection of foreign Host, POST and private metadata. Preserve full-workspace parity when existing classifier selects full (including workflow/infra changes); pure admitted accounting changes retain fast lane. Do not weaken any gate. Main and PR CI must pass separately. The artifact contains only public-source static candidate and synthetic technical evidence; public repository artifacts are not private storage.

Local launcher performs integrity validation only, not automated tests. It reuses the existing exact-commit packet verifier, then reads and validates every asset before serving. Docker publishes container 4173 only to Windows 127.0.0.1; the container listener is explicitly widened only in Docker mode. Existing Codespaces and default loopback paths are unchanged. Read-only root and bind mounts, no capabilities, no credential or Docker socket mount. Other containers on the default bridge may reach the internal listener; avoid untrusted sibling containers. Use synthetic data only. Base image tags and apt packages are not immutable; record image IDs/digests and introduce reviewed digest pins in a later PR. No production deploy, paid services, external OCR, native development or actual financial records in Git.

## Next milestones

1. Review PR diff, exact-head CI and Docker smoke evidence; merge only if applicable checks pass. Verify exact main CI and download artifact.
2. Owner performs actual Windows Chrome acceptance with synthetic PDF/image upload, bank particulars Assamese suggestions, receipt/payment review, PDF and PNG/JPEG export, offline behavior and physical print. Report actual results and sanitized failures.
3. Improve Assamese/English recognition and review suggestions against representative consented synthetic handwriting; never invent amounts or auto-post. Record separate metrics for OCR and human correction.
4. Verify SHG/VO journal, balances and official layout against source and independent accounting review; keep actual records outside Git. Preserve manual review and reconciliation.
5. Review runtime image digest pinning, artifact retention/quotas and rights/privacy before any separate release request.


## ACC-40 annual candidate acceptance (2026-12-17)
After the candidate is merged and exact-main Accounting CI succeeds, use the same artifact verification/loopback launcher above. In Chrome, upload a synthetic bank PDF once, reconcile and review every row, enter explicit coverage and Jan/Apr start, confirm 12 months and four/five weekly sections, download annual and selected-month PDF and selected PNG/JPEG; check coverage flags and unknown cash, print A4, revoke review and check export disappears. The normal synthetic PDF is expected to be 24 pages; actual CI marker ACCOUNTING_BANK_ANNUAL_PASS and manual printer acceptance must be independently observed. Do not download an unverified PR artifact or use real records in public evidence. The supported URL is 127.0.0.1:4173, not localhost, due to existing strict Host validation.
