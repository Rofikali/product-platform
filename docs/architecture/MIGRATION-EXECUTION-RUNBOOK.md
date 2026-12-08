# MIG-08 — Local migration execution runbook

This is a controlled handoff, not permission to run actual transfer today. Destination remains public per owner. PR #26 merged 609e83817062d87b23a73690bd61fa4a8ec35612 (10/10 checks, 14 synthetic CLI cases). Existing original repositories stay canonical. No source imported, no real signing key generated.

## 1. Trusted Ubuntu environment

Inside your Ubuntu 24.04 Docker container (or approved private Codespaces environment), keep checkout and approval directory on a private Linux filesystem, not a public share. Use a persistent private volume for evidence and owner key, or keep key offline. Use Git, authenticated gh, Node 24.23.0, OpenSSL with Ed25519, and reviewed Gitleaks 8.24.2. Install from trusted official distributions with independently verified checksums/signatures where available. No automated unverified binary installer; no C/Rust/Cargo builds. Do not mount Docker socket or pass access tokens on command lines. Authenticate gh using its interactive login with least necessary access; do not paste credentials into chat or logs. Check GitHub account entitlement, billing and private repo access separately.

```bash
set -euo pipefail
umask 077
git --version
gh --version
gh auth status
test "$(node --version)" = v24.23.0
test "$(gitleaks version)" = 8.24.2
openssl version
```

Use a clean trusted checkout of latest reviewed main. No command here makes the repo private. Only once the owner has done so, verify before starting actual work:

```bash
test "$(gh api repos/Rofikali/product-platform --jq .private)" = true
git clone https://github.com/Rofikali/product-platform.git
cd product-platform
git switch -c migration/reviewed-import
test -z "$(git status --porcelain --untracked-files=all)"
node --test scripts/scoped-transfer*.test.mjs
REVIEW="$HOME/product-platform-migration-review"
mkdir -m 700 "$REVIEW"
mkdir -m 700 "$REVIEW/evidence"
```

If directories already exist, inspect them rather than reuse blindly. Confirm branch checks/collaborators in GitHub settings; original protection endpoint was unavailable. Use no paid services without authorization.

## 2. Actual review and explicit selection

Before signing anything, complete the four review records externally: scope.txt (exact selected sources, paths, provenance), rights.txt (actual ownership and applicable third-party notices), security.txt (classify the four historical potential findings privately, rotate/revoke actual exposed credentials, current selected content scan and dependency review), dependencyClosure.txt (resolved runtime/build/test/asset/notice graph and held path decisions). Never include raw tokens, secrets or private customer data in evidence. Use original pinned source and the three partial closure ledgers; they are not complete reviews. No whole-history import. Review on a trusted isolated workstation and keep inspected source outside public checkout. Resolve Design validation/storage issues explicitly. Sign only once all gates are actually cleared. Owner or qualified reviewer supplies evidence; scripts cannot determine truth or legal clearance.

Create selection.json outside checkout with explicit sources and exact file paths using migration/scope/selection.example.json solely as format reference. The example is one illustrative path, not a valid application or reviewed selection. Retained held paths need actual resolution references. No blanket candidate selection. Then:

```bash
node scripts/scoped-transfer-review.mjs draft "$REVIEW/selection.json" "$REVIEW/plan.json"
```

This writes only a non-authorizing draft with exact inventory and dependency review digests, commits, trees, modes and blob IDs. No fetching blobs, signing, or marking approved. Review draft against the evidence. After actual review, the owner manually edits plan.json: set evidence values to lowercase SHA-256 of each exact corresponding external evidence file; set approval.issuedAt and expiresAt to canonical UTC ISO timestamps (maximum seven days, not future issuance); set status to reviewed-for-local-transfer. Never set status simply to pass a test. Print evidence digests locally using:

```bash
for item in scope rights security dependencyClosure; do
  sha256sum "$REVIEW/evidence/$item.txt"
done
```

## 3. Owner-only approval

On the owner's trusted environment, if an appropriate signing key does not already exist, generate it offline with a passphrase and protect backups. The following is for the owner only, after verifying tools and the destination. Do not run as an agent or replace existing keys. Use separate owner-controlled signing and transfer environments if possible.

```bash
umask 077
test ! -e "$REVIEW/owner-private.pem"
test ! -e "$REVIEW/owner-public.pem"
openssl genpkey -algorithm ED25519 -aes-256-cbc -out "$REVIEW/owner-private.pem"
openssl pkey -in "$REVIEW/owner-private.pem" -pubout -out "$REVIEW/owner-public.pem"
openssl pkey -pubin -in "$REVIEW/owner-public.pem" -outform DER | sha256sum
```

Record that fingerprint independently and securely. Do not trust a fingerprint supplied by the plan or an untrusted key. Keep the private key offline and outside the checkout. Once personally satisfied with the exact plan and review evidence, sign exact bytes, do not modify plan afterward:

```bash
test ! -e "$REVIEW/plan.sig"
openssl pkeyutl -sign -rawin -inkey "$REVIEW/owner-private.pem" -in "$REVIEW/plan.json" -out "$REVIEW/plan.sig"
test "$(wc -c < "$REVIEW/plan.sig")" = 64
```

## 4. Transfer, verify and inspect

Transfer environment needs only external reviewed plan, detached signature, owner public key, independently trusted fingerprint and four evidence files. No private key. Enter the trusted fingerprint (not derived from an untrusted received key). Run:

```bash
read -r -p 'Independently trusted owner SPKI SHA-256: ' OWNER_KEY_SHA256
test "$(gh api repos/Rofikali/product-platform --jq .private)" = true
node scripts/scoped-transfer.mjs "$REVIEW/plan.json" "$REVIEW/plan.sig" "$REVIEW/owner-public.pem" "$OWNER_KEY_SHA256" "$REVIEW/evidence"
node scripts/scoped-transfer-review.mjs verify-receipt "$REVIEW/plan.json" "$REVIEW/plan.sig" "$REVIEW/owner-public.pem" "$OWNER_KEY_SHA256" "$REVIEW/evidence"
git status --short --untracked-files=all
```

Receipt verification requires still-valid approval, exact current inventory/review bytes and exact snapshot; verifies signed plan identity, receipt identity/digests/modes/counts, but receipt is not itself a signed scanner attestation or a fresh scan. Do not run product scripts before baseline review. Stage only apps and receipt after inspecting all paths. Check for ignored paths, index byte/mode parity (Git filters and line ending conversion can change bytes) and no additional staged files, especially evidence or key material. Review private visibility again immediately before any authorized push. Do not publish or deploy. If interrupted between apps promotion and receipt write, stop and inspect; do not blindly delete or rerun. No automatic commit or push. If approval expires before verification, obtain actual renewed approval and review, do not roll back clock.

## 5. After baseline import

Language first, then IMGENGINE Free, then Design. Separate changes for static configuration, root lock reconciliation, original test preservation, native-free validation, offline integrity, notice/SBOM generation, product acceptance and independent exact-artifact release authorization. See REUSE-FIRST-CUTOVER.md. CI in this PR verifies draft and receipt helpers with synthetic local data, not live scanner/approval/actual import. No new dependencies. Further preparatory milestones should address concrete blockers rather than create repetitive paperwork; actual source transfer still requires private destination and evidence.

MIG-09A: before actual transfer, also run node scripts/scoped-transfer-real-scanner.acceptance.mjs with the reviewed Gitleaks binary. See REAL-SCANNER-ACCEPTANCE.md for scope and limitations. This is separate from the mocked transfer tests.

MIG-09B resolves preapproval scan sequencing: after drafting explicit selection and before signing, use the [local preapproval source scan](PREAPPROVAL-SOURCE-SCAN.md). Include actual report digest in reviewed security evidence; historical findings separately require classification/remediation. Do not run actual source review in public CI.
