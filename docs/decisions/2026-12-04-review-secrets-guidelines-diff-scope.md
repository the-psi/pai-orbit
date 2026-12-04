---
status: proposed
date: 2026-12-04
deciders: [upneet01]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: Secrets and keys guidelines: `/review` checks what the diff shows, `security-scan` checks the rest

## Context

Issue #67 asks pai-orbit to incorporate seven security guidelines on secrets and keys: role-based access instead of static keys, OIDC workload identity federation for external systems, secret and dependency scanning in CI / pre-commit, protection of unauthenticated public services, rotate exposed secrets, static credentials only via a secrets manager, and audit logging.

`security-scan` already covers most of them (OIDC and static-key findings, gitleaks / trufflehog, OSV and native dependency audits, rotation guidance, audit logging). `/review`, which every PR goes through, covers few. The two commands see different things: `/review` reads `git diff main...<branch>`; `security-scan` reads the whole repo, its git history and optionally a live target. Some guidelines (a WAF, an API gateway, cloud audit settings) are often configured outside the repo, where neither a diff nor a repo scan can see them.

## Decision

In the context of **bringing the #67 guidelines into pai-orbit without duplicating the whole scan into every PR review**,
facing **two commands with different visibility and a tick-list that already filters by what a diff touches**,
we decided **to add only the diff-checkable guidelines to the shared `/review` tick-list, each scoped to the file types that trigger it, and to add only the two missing whole-repo checks to `security-scan`**,
to achieve **earlier findings at PR time with no new mode, flag or command, and one place per check**,
accepting **that console-only controls (WAF, gateway, cloud audit settings) are reported by `security-scan` as NEEDS-DYNAMIC and not checked by `/review`**.

1. **Scope rule.** `/review` (all three forms, one shared tick-list) checks only what the diff shows. History scans, scanner runs and live or console checks stay in `security-scan`.
2. **`/review` additions (seven one-line items, in existing categories):** a secret in the diff is compromised (rotate, not only remove); no static credentials in source, images or build artifacts; pipelines use OIDC workload identity, not stored long-lived keys; CI / pre-commit runs secret and dependency scanning and the diff does not remove it; roles / managed identities over static keys; gateway, WAF or throttling for new public endpoints; audit logging in IaC covers control-plane, authentication and sensitive operations.
3. **`security-scan` additions (two):** a missing CI / pre-commit secret and dependency scanning gate becomes an explicit finding; public endpoints with no gateway / WAF / throttling evidence are reported, NEEDS-DYNAMIC when the control may live outside the repo.
4. **Unchanged:** the existing dependency-CVE item (already ecosystem-neutral); no new hook, mode, flag or output file.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| (chosen) Diff-checkable items in `/review`; whole-repo items in `security-scan` | Each check lives where it can be seen; reuses the filter and "Not applicable" reporting; no new surface | Two files to keep in step by hand; console-only controls are only noted by the scan |
| Leave `/review` unchanged and rely on `security-scan` (raised as a question: "why add these to `/review` at all?") | No work in `/review` | The skill runs only on request, so nothing checks a PR for these before merge |

No other option was weighed in the design discussion.

## Consequences

**Positive:**
- A stored cloud key, a committed secret or a removed CI scan step is caught in the PR, before merge.
- `security-scan` reports the two gaps it did not state explicitly, so #67 is fully covered across both commands.
- No change to `dist/` structure; wording lives once in `core/` and reaches all five adapters through `build.sh`.

**Negative / trade-offs:**
- The `/review` items and the `security-scan` briefs overlap in meaning; a change to one must be checked against the other by hand.
- `/review` cannot see a WAF, gateway or audit setting configured in a console; those stay as scan notes.
- A longer checklist; mitigated because the filter drops items the diff cannot touch, with a reason.

## Related Decisions

- [2026-11-27-review-runs-security-pass-and-live-checks-changed-routes.md](2026-11-27-review-runs-security-pass-and-live-checks-changed-routes.md) — `/review` already runs the security pass from the diff; this extends its checklist.
- [2026-11-25-security-scan-skills-references-network-and-live-testing.md](2026-11-25-security-scan-skills-references-network-and-live-testing.md) — defines the whole-repo scope that stays in `security-scan`.

## Review Date

Revisit after the new items have run on a few real PRs, or if `security-scan` changes how it reports missing CI controls.

## References

- Issue #67 (security guidelines for secrets and keys); `docs/features/review-secrets-guidelines/requirements.md` and `design.md`.
