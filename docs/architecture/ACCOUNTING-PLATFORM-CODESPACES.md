# Accounting Platform — private GitHub Codespaces preview

Training candidate only; synthetic documents, no public port, no Cloudflare deployment. Codespaces compute/storage may incur charges if allowance is exhausted. Stop when done and check your usage. This path builds only Accounting, not the three-product unified export.


## Current quick start — 2026-12-16

This is the supported Accounting-only path. Use the Codespace for Rofikali/product-platform, not a Windows terminal. GitHub Codespaces can charge for compute/storage after the included allowance. Check usage/budget, keep port 4173 Private, and stop the Codespace when finished. No public deployment. No actual financial records.

**1. Update clean main.** First inspect `git status --short`. Preserve any untracked nested lock using the recovery instructions below; do not overwrite or discard changes. Then:

```bash
cd /workspaces/product-platform
git switch main
git pull --ff-only origin main
git status --short
```

**2. Set the exact repository toolchain.** If jq is missing, install it inside Codespaces (not the Windows host). Run the following in the same Bash terminal. Stop if a command fails.

```bash
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ ! -s "$NVM_DIR/nvm.sh" ] || . "$NVM_DIR/nvm.sh"
nvm install 24.23.0
nvm use 24.23.0
if [ "$(pnpm --version 2>/dev/null)" != "12.26.0" ]; then
  tool="$(mktemp -d "$HOME/pp-pnpm.XXXXXXXX")"
  npm install --prefix "$tool" --ignore-scripts --no-audit --no-fund pnpm@12.26.0
  export PATH="$tool/node_modules/.bin:$PATH"
fi
node --version
pnpm --version
```

Expected v24.23.0 / 12.26.0. In a new terminal, repeat the toolchain selection if needed. No root pnpm install, product:unified, app-local pnpm install or direct Nuxt dev server is needed. The launcher stages assets through the isolated committed candidate lock, not a direct dev server.

**3. First run (browser system libraries):**

```bash
bash scripts/accounting-candidate-codespaces.sh --install-browser-deps
```

This explicitly permits Chromium system dependency installation in Codespaces. When the system libraries are already installed, run normally instead:

```bash
bash scripts/accounting-candidate-codespaces.sh
```

Look for ACCOUNTING_CANDIDATE_BROWSER_PASS, ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS, ACCOUNTING_CANDIDATE_BUILD_PASS, then the Codespaces browser URL. Keep the terminal running. The full build is deliberate; there are no unrelated product builds in this launcher, though the frozen isolated workspace install includes dependencies. A failed test or dependency audit stops the launcher; do not bypass it. Save the exact private candidate output directory and the sha256 field from ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS separately.

**4. Open:** Ports tab → forward 4173 if missing → ensure Visibility is Private → click Forwarded Address and open in separate browser tab. Use the HTTPS forwarded address, not the random internal test port or localhost on Windows. The server cannot verify GitHub visibility. If a 421 occurs, use only the exact forwarded hostname printed by the launcher; do not relax allowed hosts. If no port appears, inspect terminal failure and whether a previous server owns 4173. Do not launch a second instance on the same port.

**5. Smoke test:** select SHG/VO, upload one or two dummy cash-book images or admitted PDF pages; review receipt/payment cells, check source totals and independently confirm every cell; save and print/PDF or prepare PNG/JPG. CSV is an advanced option; Excel was retired. Bank statement PDFs/images use the separate source-document selector. Check source identity and balance before exports. The optional offline preparation caches static assets, not private documents; use only dummy data. Rebuild/reload may discard unsaved source drafts.

**6. Faster subsequent preview (only after ACC-28 launcher PR merges):** stop the running server with Ctrl+C. Reopen the exact same previously verified checkout without rebuilding or redownloading dependencies, using the absolute directory printed by the initial launch and the independently retained evidence-packet SHA-256:

```bash
read -r -p "Private run directory: " run_dir
read -r -p "Recorded evidence packet SHA-256: " packet_sha
bash scripts/accounting-candidate-codespaces.sh --reuse "$run_dir" "$packet_sha"
```

Expected ACCOUNTING_REUSABLE_CANDIDATE_PASS. This verifies exact current commit, packet hash, separate evidence inventory/template and every served asset. A changed checkout, tampered file, missing evidence, wrong hash, or failed prior browser acceptance refuses reuse. Do not obtain the expected hash from a potentially modified packet to defeat the check. Build again normally after pulling updates. Reuse is not fresh CI or production approval; previous local evidence is unsigned. If the run directory was lost, build again.

**7. Stop:** Ctrl+C, remove the port forward, stop Codespace in GitHub, review usage. Retain private evidence only as needed. Do not commit exports, actual account records or credentials.


## Recovery from observed errors (2026-12-15)

The terminal showed Node 24.22.2 versus required 24.23.0, correct pnpm 12.26.0, and an untracked apps/accounting-platform/pnpm-lock.yaml. The canonical source guard intentionally rejects nested untracked app source. Do not stage it, ignore it globally or edit the source guard. Inspect with git status; if the file is untracked, move it to a fresh private directory outside the checkout, preserving bytes. Never use git clean -fd, git reset --hard, or --force. Pull only fast-forward after preserving local work. The missing dist/unified-products was a downstream error because the unified build stopped; do not try verifying non-existent output.

```bash
cd /workspaces/product-platform
git status --short
git ls-files -- apps/accounting-platform/pnpm-lock.yaml
# Only if the preceding command returns no path, and this is the unwanted local lock:
if [ -f apps/accounting-platform/pnpm-lock.yaml ] && [ -z "$(git ls-files -- apps/accounting-platform/pnpm-lock.yaml)" ]; then
  recovery="$(mktemp -d "$HOME/pp-lock-recovery.XXXXXXXX")"
  mv -- apps/accounting-platform/pnpm-lock.yaml "$recovery/"
  echo "Preserved extra lock: $recovery"
fi
git status --short
git pull --ff-only origin main
```

If there are other local edits or pull conflicts, stop and preserve/review them. Do not overwrite. Use the exact Node pin from engineering/dependencies/dev-targets.json. Codespaces normally includes nvm; initialize it if necessary. Install the pinned pnpm in a fresh user-owned temporary tool directory, not into the repository.

```bash
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ ! -s "$NVM_DIR/nvm.sh" ] || . "$NVM_DIR/nvm.sh"
nvm install 24.23.0
nvm use 24.23.0
tool="$(mktemp -d "$HOME/pp-pnpm.XXXXXXXX")"
npm install --prefix "$tool" --ignore-scripts --no-audit --no-fund pnpm@12.26.0
export PATH="$tool/node_modules/.bin:$PATH"
node --version
pnpm --version
```

If nvm is absent, use the official nvm install instructions (https://github.com/nvm-sh/nvm), then repeat. No toolchain version drift. Ensure jq, curl, git, unzip and browser runtime dependencies are installed in the Codespace (not the host). For missing browser system libraries, install the approved prerequisites in the Codespace; the candidate harness installs the pinned Chromium browser. For the full three-product unified build, also use the exact scanner and Office/PDF requirements in FOUR-SITE-PUBLICATION-RUNBOOK.md. Do not assume a full portfolio build is necessary for Accounting.

## Run Accounting only

After this PR merges and its exact-head checks pass:

```bash
bash scripts/accounting-candidate-codespaces.sh
```

This refuses untracked Accounting source, dirty tracked files, mismatched toolchain and non-Codespaces environments. It builds using existing isolated frozen lock, exports outside repository to a fresh private home directory, independently checks the exact digest from separate local build evidence and serves verified bytes on 127.0.0.1:4173. Default server remains loopback only; explicit Codespaces mode additionally admits the one exact derived app.github.dev Host. No trust in X-Forwarded-Host and no wider listener. Actual GitHub port privacy is not verified by the app. In Codespaces Ports panel, forward 4173 if necessary, confirm visibility Private, open the Forwarded Address in a separate browser tab (not an embedded frame). Use synthetic PNG/JPEG only. Stop Ctrl+C, remove the forward, stop Codespace when finished. Retain exact evidence locally. Do not publish port or use real member data. Actual remote proxy behaviour and user acceptance need observation; automated tests simulate Host only. GitHub guide: https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace

## Three-product verification (optional, separate)

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm run product:root:verify &&
node scripts/current-app-source.mjs --delta &&
node scripts/historical-source-snapshot.mjs &&
pnpm run product:unified &&
pnpm run product:unified:verify
```

Run only with full prerequisites and no existing output. Preserve previous dist/unified-products outside checkout before rebuilding if present; no overwrite. Unified output contains IMGENGINE Free, Language Platform and Design Platform only; existing portal links are loopback and require local forwarding, not a four/five-site public launch. No release approval implied. Accounting remains separate.


### Accounting image-worker preview diagnostics — 2026-12-15
2026-12-15 owner screenshot shows loaded Accounting UI at 127.0.0.1:39257, image preparation `Worker job failed: WORKER_ERROR`, no OCR yet. Existing CI tested generated static output through a separate harness; actual local exported preview HTTP probe did not execute image worker. Add bounded same-origin HEAD diagnosis for trusted bundled worker URL only (HTTP status, JavaScript MIME, unreachable, or execution failure); no image bytes/filenames or raw browser errors sent or persisted. New actual exported-preview Chromium test loads document-sized synthetic PNG/JPEG, injects worker asset 404 and verifies diagnostic/retry without journal posting. Exact cause of owner's browser failure remains unconfirmed; use fresh verified port 4173, not transient/random test port, browser Console/Network sanitized worker request status and MIME if persistent. #172 merged c21d8b16c0f09860b7fc3ecb1bc29346d703f91a, six PR checks passed; main CI pending at observation. No CSP relaxation, shared worker changes, external requests, new dependencies or deployment. Actual owner browser and Codespaces transport still need verification.


### Codespaces Chromium dependency recovery — 2026-12-15
Owner terminal evidence: 59/59 tests, frozen install/audit, Nuxt typecheck and static generation passed on the then-current checkout. Chromium was downloaded but failed to start with missing libatk-1.0.so.0 (exit 127), so the verified export/port 4173 launcher did not reach serve. PR #178 has since merged with six exact-head workflows passed. New launcher candidate supports explicit --install-browser-deps (catalog-pinned Playwright install-deps chromium) and a targeted early ATK runtime diagnostic; no automatic privilege escalation, no CI bypass, no dependency-pin or lock changes. Run the current-main recovery command documented in ACCOUNTING-PLATFORM-CODESPACES.md; after the launcher fix merges, the optional flag combines setup and verified preview. Actual Codespace installation and browser acceptance remain owner-side and unverified; full CI applies to launcher changes under existing scope policy. No release or deployment.

Recovery on current main (before or after the launcher improvement), inside Codespaces only:

```bash
cd /workspaces/product-platform
nvm use 24.23.0
pnpm dlx playwright@1.65.2 install-deps chromium && bash scripts/accounting-candidate-codespaces.sh
```

After the improved launcher merges, use `bash scripts/accounting-candidate-codespaces.sh --install-browser-deps` for first setup. This explicitly permits the Playwright system dependency installer to use the Codespace package manager and sudo if required; never run on the Windows host. Normal subsequent launch needs no option. The ATK diagnostic is targeted, not an exhaustive library test; the actual browser regressions remain mandatory. No automatic apt installation, no native application build, no production deployment. If setup fails, preserve the terminal error and do not skip browser acceptance.


### Private release evidence packet — 2026-12-15

After the release-evidence candidate merges, the normal Accounting-only launcher writes accounting-release-evidence.json into the private evidence directory printed by the launcher (alongside receipt.json and static-inventory.json). Retain that exact directory outside the public repository. Use the SHA-256 printed by ACCOUNTING_RELEASE_EVIDENCE_PACKET_PASS to identify the packet. No owner acceptance or publication is granted by its creation; all owner gates are initially not-observed. Compare the exact candidate, independently reviewed commit/inventory and actual observations using the ASRLM runbook. Do not post the evidence directory publicly or paste credentials or real financial data. Existing private port 4173, toolchain and no-overwrite controls unchanged.


## ACC-40 annual preview (candidate)
Use the same accounting-only launcher, private port and exact version checks. After successful candidate integration, follow the annual steps in the app README and verify the retained ACCOUNTING_BANK_ANNUAL_PASS evidence. Do not upload actual bank documents to Codespaces, and check allowance before starting; prefer the CI artifact plus local Ubuntu Docker Desktop for owner private acceptance. Do not create a second dev environment.
