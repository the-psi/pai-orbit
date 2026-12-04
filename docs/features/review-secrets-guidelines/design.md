Status: Design decided — ready for /build
Issue: #67
ADR: `docs/decisions/2026-12-04-review-secrets-guidelines-diff-scope.md`

# Design: Secrets and keys guidelines in `/review` and `security-scan`

## Overview
Issue #67 lists seven guidelines. `security-scan` already covers most; `/review` covers few. Add the diff-checkable guidelines to the shared tick-list in `core/modes/review.md` (one edit serves `/review`, `/review security`, `/review full`), and add the two missing whole-repo checks to `security-scan`. No new mode, flag, hook or file.

## Gap map (verified on `origin/main`, 2026-12-04)
| #67 guideline | `/review` today | `security-scan` today | Action |
|---|---|---|---|
| Role-based access instead of static keys | only "IAM least privilege" | covered (agent-briefs: static keys where a workload identity exists) | add `/review` item (REQ-2) |
| OIDC / workload identity for external systems | missing | covered (CICD agent, report-format) | add `/review` item (REQ-1) |
| Secret + dependency scanning in CI / pre-commit | missing (dependency CVE item only) | passing mention only | `/review` item (REQ-5); `security-scan` finding (REQ-8) |
| Protect unauthenticated / public services | partial (CORS, per-instance rate limit) | partial (anonymous reachability, rate limit) | `/review` item (REQ-6); `security-scan` (REQ-9) |
| Remove and rotate exposed secrets | missing | covered (gotchas, report-format incident table) | add `/review` item (REQ-4) |
| Static creds only via secrets manager; none in images / artifacts | partial (secret manager item) | covered (secrets in image layers) | add `/review` item (REQ-3) |
| Audit logging | money / permission only | covered (IAC agent) | extend `/review` item (REQ-7) |

## Decisions
| # | Decision | Chosen | Why |
|---|---|---|---|
| 1 | Scope rule | `/review` = only what the diff shows; `security-scan` = whole repo, history, live | Matches existing ADR and `/review` reading `git diff main...<branch>` |
| 2 | Where in `/review` | Existing categories (Secrets and credentials, CI/CD and IaC, API hardening, Logging and audit, Cloud / infrastructure); no new category | Keeps the tick-list filter and "Not applicable" reporting unchanged |
| 3 | Item style | One line each, each opening with its trigger ("when the diff touches pipeline files …") | Filter step can drop it with a reason (REQ-10, NFR-2) |
| 4 | Dependencies / CVEs | Existing item unchanged | Already ecosystem-neutral ("or equivalent"); OSV used by the skill |
| 5 | WAF / gateway / audit settings outside the repo | Not checked by `/review`; `security-scan` notes NEEDS-DYNAMIC | Not visible in a diff |
| 6 | Secret found in a diff | Treat as compromised: rotate, check misuse, preventive control | Deleting the line leaves it in git history |
| 7 | Version | Patch bump `1.15.1` → `1.15.2`; sync refs | Text-only change, `dist/` structure unchanged |

## New `/review` tick-list items (draft wording)
- **Secrets and credentials:** `[ ]` A secret in the diff is treated as compromised: removed **and** rotated, misuse checked, a preventive control added (deleting the line is not enough)
- **Secrets and credentials:** `[ ]` No static credentials in source, container images (`ENV`, `COPY`, layers) or build artifacts / bundled config; unavoidable static keys come from a secrets manager at runtime
- **CI/CD and IaC:** `[ ]` Pipelines reach the cloud through OIDC / workload identity federation, not a stored long-lived access key
- **CI/CD and IaC:** `[ ]` CI or pre-commit config runs secret detection and dependency vulnerability scanning; the diff does not remove or bypass them
- **Cloud / infrastructure:** `[ ]` Access comes from roles, managed identities or service accounts, not static access keys (least privilege as above)
- **API hardening:** `[ ]` A new unauthenticated or public endpoint has a gateway, WAF, throttling or equivalent abuse control; per-IP limits alone do not stop distributed abuse
- **Logging and audit:** `[ ]` Audit logging in IaC covers control-plane activity, authentication events and sensitive operations (extends the money / permission item)

## `security-scan` edits
1. `references/coverage-checklist.md` (and the CICD brief in `references/agent-briefs.md`): "no secret or dependency scanning gate in CI / pre-commit" becomes an explicit finding (REQ-8).
2. `references/coverage-checklist.md` item 7 / API-security brief: public or unauthenticated endpoints with no gateway, WAF or throttling evidence; mark NEEDS-DYNAMIC when the control may sit outside the repo (REQ-9).

## Requirement coverage
REQ-1 → item 3; REQ-2 → item 5; REQ-3 → item 2; REQ-4 → item 1; REQ-5 → item 4; REQ-6 → item 6; REQ-7 → item 7; REQ-8/9 → scan edits; REQ-10/11 → decisions 2, 3.

## Build tasks (not implemented here)
1. `core/modes/review.md` — add the 7 items to the existing categories.
2. `core/skills/security-scan/references/coverage-checklist.md` and `agent-briefs.md` — the 2 edits.
3. Bump version to 1.15.2 in `core/plugin.json`, README, CLAUDE.md; `docs/capabilities.md` if it lists review checks.
4. Add the ADR in the same commit.
5. `bash plugins/pai-orbit/build.sh` (never hand-edit `dist/`).
6. Verify: grep each new line in all five `dist/` bundles.

## Irreversible decisions
None. All text; reversible by editing `core/` and rebuilding.

## Open questions
- [x] Exact item wording (draft above) — confirmed by the user 2026-12-04.
- [ ] Should the scan's NEEDS-DYNAMIC note name specific gateways / WAFs, or stay generic? (proposed: generic)
