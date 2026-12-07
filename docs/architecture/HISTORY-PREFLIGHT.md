# History preflight and local rehearsal

Destination privacy was independently verified on 2026-12-07, and the three source main revisions still match migration/sources.tsv. The read-only runner fetches only pinned public source histories, uses a version-pinned Gitleaks scanner with redaction, checks historical Git links and rehearses non-squashed subtree imports locally. No source build scripts are executed, no secrets or source artifacts uploaded, no write token and no production deployment. Scanner failures must be reviewed, not ignored. A successful rehearsal proves tree/ancestry parity in the runner, not publication or full licence clearance. A separate reviewed import step is required.

GitHub Actions consumption is subject to the private repository's included minutes and billing settings; no paid services authorized. Run is bounded to 15 minutes. Original repositories remain canonical.
