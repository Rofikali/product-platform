# Engineering continuity and evidence standard

Owner direction, 2026-12-08: document substantive completed work, ongoing work, planned work, decisions, evidence, risks and handoffs so any authorized future engineer or agent can resume independently. This standard applies to Product Platform; imported products retain their own applicable instructions. It does not authorize source transfer, deployment, paid services or native development.

## Start here, in order

1. Read root AGENTS.md, then relevant nested instructions. README.md is the project and architecture map; skills.md is the verification playbook; next.md is the active task registry. Check the latest structured records under handoff/ and their linked evidence, not conversation memory.
2. Inspect actual main, open PRs/issues, current source pins, CI status, and the scope/permissions available. Reconcile stale observations and changed source before modifying anything. Do not assume a clean CI result is a release decision.
3. Pick the highest-priority eligible task from next.md. If blocked, identify the exact prerequisite, accountable role, acceptance condition and existing issue; do not generate speculative work merely to show activity.
4. Read applicable architecture, security, product and release records; preserve existing working behavior and rollback path.

## Record lifecycle

Use a unique lowercase kebab-case JSON filename in docs/engineering/handoff/ for each substantive work unit. The record is a concise index, not a substitute for specifications, tests, ADRs, issue threads or release records. Retain historical records; append a new record for later material outcomes or corrections instead of rewriting historical observations. A record may document a checkpoint with blocked follow-ups. Review dates are UTC calendar dates. Use the template below, including explicit unknowns and not-run items rather than invented results.

```json
{
  "id": "example-work-unit",
  "date": "2026-12-08",
  "status": "proposed",
  "scope": "Bounded scope and exclusions",
  "baseline": "Exact observed starting commit or evidence reference",
  "objective": "User or engineering objective",
  "changes": ["Planned change; label clearly as planned"],
  "decisions": [{"decision": "Proposed choice", "reason": "Hypothesis, alternatives and tradeoffs"}],
  "verification": [{"status": "not-run", "claim": "Acceptance test", "evidence": "Not run; reason"}],
  "risks": ["Residual security, operational, legal, financial or compatibility risks"],
  "rollback": "Safe reversal and limitations",
  "next": [{"task": "Next eligible action", "status": "pending", "owner": "Responsible role", "acceptance": "Observable completion condition"}]
}
```

Record statuses: proposed, in-progress, verified, blocked, superseded. Verification statuses: passed, failed, not-run, unavailable, pending. Next-action statuses: pending, eligible, blocked, completed. A verified record needs at least one passed evidence item; this does not imply every future action is completed. Use links, exact commits, CI run/job IDs, tested environment and relevant measured outcomes. A PR cannot include its own final commit SHA without circularity: record exact input revisions and pending acceptance in the PR, then append actual exact-head/merge evidence after verification in a follow-up record, next.md or the linked issue. Never write a false passed state to satisfy CI.

## What to document and where

| Information | Authoritative location |
|---|---|
| Product scope, features, current architecture and onboarding | README.md and applicable product/architecture docs |
| Mandatory constraints and permissions | AGENTS.md and nested instructions |
| Engineering method, test commands and verification skills | skills.md and relevant runbooks |
| Prioritized work, dependencies, acceptance and blockers | next.md and linked GitHub issues |
| Work rationale, changes, verification, risks, rollback and next owner | handoff JSON records and linked PR |
| HLD/LLD, interfaces, schemas, performance and design tradeoffs | docs/architecture/ and relevant contracts |
| Threat models, data flows, trust boundaries, dependency and licensing evidence | applicable security/rights docs; sensitive evidence stays external |
| Financial and management review | handoff decisions/risks; explicit free-tier limits, cost impact and owner authorization |
| Release and operations | exact artifact digests, independent acceptance, deploy/rollback procedures, release notes |

For nontrivial implementation changes, update the four root documents and at least one new handoff record in the same PR, and update affected contracts and tests. Material documentation-only decisions also require a record; minor spelling/link corrections do not require one. Never duplicate large source code, raw logs, personal data, credentials, private keys, customer files or private evidence into public records. Store sensitive reviews in approved private storage and reference only safe identifiers/digests. Do not include hidden reasoning; record the decision, supporting evidence and rationale needed for engineering review.

## CI and definition of done

The Engineering continuity workflow validates record structure and ensures implementation changes in PRs update root guidance, roadmap and a new handoff record. This is a documentation-presence and structure gate, not truth verification, security clearance or approval. Review factual accuracy, completeness, test quality and privacy manually. Require actual applicable CI at exact head, merge only after checks pass, and record integrated main verification when available. A failed or unavailable test remains explicitly identified. Do not bypass repository rules or weaken tests to make documentation pass. Documentation automation uses only existing Node and Git, no paid service or native toolchain.

## Current critical path

See [issue #39](https://github.com/Rofikali/product-platform/issues/39), [migration execution runbook](../architecture/MIGRATION-EXECUTION-RUNBOOK.md), [reuse-first cutover](../architecture/REUSE-FIRST-CUTOVER.md) and [checkpoint record](handoff/private-migration-checkpoint.json). Existing products are not yet imported. Owner-controlled private visibility, actual historical credential classification/remediation, exact selected-source rights/security/closure, reviewed owner signing and scoped transfer remain prerequisites. Resume actual migration when evidence arrives; do not turn this documentation mandate into repetitive speculative PRs.

## Active public operating mode (2026-12-08)
Owner declines private visibility and paid GitHub plans. Read [public operating mode](../architecture/PUBLIC-FREE-OPERATING-MODE.md) and the [public portfolio handoff](handoff/public-free-portfolio.json). The earlier private transfer checkpoint remains historical/deferred; do not repeatedly request privacy. Independently scoped original-product work remains possible, with its own governance. Public consolidation requires separate publication review and approval.
