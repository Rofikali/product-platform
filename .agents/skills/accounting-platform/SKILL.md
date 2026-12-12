---
name: accounting-platform
description: Implement and review the browser-local SHG and VO accounting product, configuration, financial integrity, OCR and reporting within Product Platform.
---

# Accounting Platform skill

Read root AGENTS.md, skills.md, next.md, relevant nested instructions and docs/architecture/ACCOUNTING-PLATFORM.md, ACCOUNTING-PLATFORM-DOMAIN.md, ACCOUNTING-PLATFORM-ASSURANCE.md plus docs/engineering/ACCOUNTING-PLATFORM-ROADMAP.md.

1. Inspect exact main, PRs, current workspace policies, affected packages and required checks. Select eligible ACC milestone; don't expand release registry.
2. Identify domain rule, organisation type, official evidence versus provisional assumptions, acceptance criteria and configuration version.
3. Reuse shared packages after API/rights/parity checks. Add minimal modules only when needed; preserve pure accounting domain and static-only runtime.
4. Validate untrusted files, schema and bounded worker inputs. OCR remains draft; require human verification. Never invent missing amounts or silently alter posted journal. Check debit/credit, cash/bank, member/SHG ledgers and historical carry-forward.
5. Update tests including synthetic golden year, rejected input, config migration, privacy/no-upload and browser acceptance as applicable. Use Ubuntu container and frozen reviewed dependencies; no Windows host installations or native toolchain.
6. Review exact diffs and security/rights, document actual execution and known limitations, update root records and new handoff JSON. PR, required exact-head CI and authorized merge; no deployment or paid service. Continue multiple eligible milestones if authorized, stop at genuine blockers.
