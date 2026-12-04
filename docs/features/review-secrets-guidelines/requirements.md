## Epic
<!-- Standalone — no parent epic -->

## Purpose
Bring the secrets-and-keys security guidelines of issue #67 into pai-orbit so that a pull request is checked against them before merge (`/review`, `/review security`, `/review full`), and so that the whole-repo `security-scan` skill covers the two guidelines it still misses. The `/review` checks apply only to what the diff touches; whole-repo and cloud-console concerns stay in `security-scan`.

## Scenarios in scope
1. A diff adds or edits a pipeline or deploy file (`.github/workflows`, deploy script, CI config) that logs in to a cloud with a stored long-lived key.
2. A diff adds or edits IaC, Kubernetes manifests or app config that grants access through a static key, or through a role with wildcard permissions.
3. A diff adds a static credential to source, a container image or build artifact (Dockerfile `ENV`/`COPY`, bundled config).
4. A diff contains a secret (key, token, password).
5. A diff touches CI config or pre-commit config.
6. A diff adds or exposes an unauthenticated or public endpoint, or edits gateway / WAF / throttling config.
7. A diff touches audit-logging config in IaC (CloudTrail, flow logs, service audit settings).
8. A whole-repo `security-scan` runs on a project with no secret or dependency scanning in CI, or with public endpoints and no gateway / WAF / abuse control.

## User stories / use cases
- As a **reviewer**, I want `/review` to flag a stored cloud key in a pipeline and point to OIDC / workload identity, so the key never lands in `main`.
- As a **reviewer**, I want a secret found in a diff treated as compromised (rotate, then remove), so deleting the line is never accepted as the fix.
- As a **team lead**, I want the scan skill to say when CI has no secret or dependency scanning gate, so the gap is visible in the report.
- As a **developer**, I want checks that do not apply to my diff skipped with a reason, so the review stays short.

## Functional requirements
1. REQ-1 (Scenario 1): `/review` flags a long-lived cloud access key used by a pipeline in the diff and recommends OIDC-based workload identity federation (or the equivalent short-lived identity). Applies only when the diff touches pipeline or deploy files.
2. REQ-2 (Scenario 2): `/review` flags access granted through a static key where a role, managed identity or service account is available, in addition to the existing least-privilege item. Applies only when the diff touches IaC, manifests or app config that grant access.
3. REQ-3 (Scenario 3): `/review` flags static credentials in source, container images (Dockerfile, layers) and build artifacts or bundled config.
4. REQ-4 (Scenario 4): `/review` states that a secret present in the diff is compromised: remove it **and** rotate it, check for misuse, and add a preventive control. Deleting the line alone is not accepted.
5. REQ-5 (Scenario 5): `/review` checks that the CI config or pre-commit config in the diff runs secret detection and dependency vulnerability scanning, and flags a diff that removes or bypasses them. Applies only when the diff touches those files.
6. REQ-6 (Scenario 6): `/review` flags a new unauthenticated or public endpoint with no gateway, WAF, throttling or equivalent abuse control, and notes that per-IP limits alone do not stop distributed abuse. Applies only when the diff adds such an endpoint or edits that config.
7. REQ-7 (Scenario 7): `/review` checks audit-logging config visible in IaC (control-plane audit trail, authentication events, sensitive operations), extending the existing money / permission-change item. Applies only when the diff touches that config.
8. REQ-8 (Scenario 8): `security-scan` reports the absence of a CI / pre-commit secret and dependency scanning gate as a finding, not only a passing mention.
9. REQ-9 (Scenario 8): `security-scan` reports public or unauthenticated endpoints with no gateway, WAF or throttling evidence, marking it NEEDS-DYNAMIC or "not in repo" when the control may live outside the repo.
10. REQ-10: Every new `/review` item goes through the existing filter step: an item the diff cannot touch is dropped and listed under "Not applicable" with a reason.
11. REQ-11: One tick-list edit covers `/review`, `/review security` and `/review full`; no new mode, flag or command.

## Non-functional requirements
- **NFR-1 (Parity):** Wording lives once in `core/`; all five adapters get it via `build.sh`, no adapter-specific text.
- **NFR-2 (Size):** Each new `/review` item is one line, matching the existing tick-list style.
- **NFR-3 (Backward compatibility):** No change to `dist/` structure, file names, or output file naming (`security-review-<branch>-<date>.md`).

## Context
- `/review` reads `git diff main...<branch>` only; whole-repo and live concerns belong to `security-scan` (ADR 2026-11-27-review-runs-security-pass-and-live-checks-changed-routes).
- `security-scan` already covers OIDC federation, static cloud keys, secret scanners (gitleaks, trufflehog), OSV / native dependency audits, history and rotation guidance, and audit logging. `/review` lacks most of these.
- Source issue: #67 (seven guidelines). Mapping and gaps: see `design.md`.

## Out of scope
- A WAF, gateway or cloud audit configured outside the repo (console settings): not visible to `/review`; stays a `security-scan` NEEDS-DYNAMIC note.
- Git-history scanning inside `/review` (stays in `security-scan`).
- Running secret or dependency scanners from `/review` (it reads the diff only).
- New hooks or a new secret-scanning hook.

## Open questions
<!-- Q: Same checks in /review and security-scan? → A: No. /review: only diff-visible items. security-scan: whole-repo; needs only the CI/pre-commit gate and gateway/WAF additions. -->
- [ ] Does the existing "no new dependency with high/critical CVEs" item stay unchanged? (proposed: yes)

## Acceptance criteria
- AC-1 (REQ-1): Given a diff adds a workflow that uses a stored cloud access key, the review reports it and recommends OIDC federation.
- AC-2 (REQ-2): Given a diff grants access via a static key where a role exists, the review reports it and recommends a role / managed identity.
- AC-3 (REQ-3): Given a diff copies a key or credential file into an image or build artifact, the review reports it.
- AC-4 (REQ-4): Given a diff contains a secret, the review states rotate-and-remove, not remove only.
- AC-5 (REQ-5): Given a diff touches CI or pre-commit config, the review checks for secret and dependency scanning steps.
- AC-6 (REQ-6): Given a diff adds a public unauthenticated endpoint, the review asks for gateway / WAF / throttling or flags its absence.
- AC-7 (REQ-7): Given a diff touches audit-logging IaC, the review checks audit trail, auth events and sensitive operations.
- AC-8 (REQ-8, REQ-9): A `security-scan` report lists the missing CI scanning gate and the missing gateway / WAF evidence as findings with the stated confidence.
- AC-9 (REQ-10): A diff touching none of these files shows the new items under "Not applicable" with reasons.
- AC-10 (REQ-11, NFR-1): After `build.sh`, `/review`, `/review security` and `/review full` text in all five `dist/` bundles carries the new items.

---
Status: Groomed — ready for /design
