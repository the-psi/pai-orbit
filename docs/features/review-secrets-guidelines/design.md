Status: Approved (Upneet Singh)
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
| 2 | Item style | One line each, no trigger prefix; the existing filter step ("Select the checks") drops items the diff does not touch and lists them under "Not applicable" with a reason | Matches existing items, which have no prefix; the filter already does the dropping (REQ-10) |
| 3 | WAF / gateway / audit settings outside the repo | Not checked by `/review`; `security-scan` notes NEEDS-DYNAMIC | Not visible in a diff |
| 4 | Secret found in a diff | Treat as compromised: rotate, check misuse, preventive control | Deleting the line leaves it in git history |
| 5 | Automatic trigger | Add "adds or changes secrets or credentials" to the list in step 3 of `review.md` that makes plain `/review` run the security pass | A secret in a plain source file matches none of the current triggers (decided with the user 2026-12-04) |

## New `/review` tick-list items (draft wording)
- **Secrets and credentials:** `[ ]` A secret in the diff is treated as compromised: removed **and** rotated, misuse checked, a preventive control added (deleting the line is not enough)
- **Secrets and credentials:** `[ ]` No static credentials in source, container images (`ENV`, `COPY`, layers) or build artifacts / bundled config; unavoidable static keys come from a secrets manager at runtime
- **CI/CD and IaC:** `[ ]` Pipelines reach the cloud through OIDC / workload identity federation, not a stored long-lived access key
- **CI/CD and IaC:** `[ ]` CI or pre-commit config runs secret detection and dependency vulnerability scanning; the diff does not remove or bypass them
- **Cloud / infrastructure:** `[ ]` Access comes from roles, managed identities or service accounts, not static access keys
- **API hardening:** `[ ]` A new unauthenticated or public endpoint has a gateway, WAF, throttling or equivalent abuse control; per-IP limits alone do not stop distributed abuse
- **Logging and audit:** `[ ]` Audit logging in IaC covers control-plane activity, authentication events and sensitive operations

## `security-scan` edits
1. CICD brief in `references/agent-briefs.md` only: "no secret or dependency scanning gate in CI / pre-commit" becomes an explicit finding (REQ-8). Not repeated in `coverage-checklist.md`: the CICD agent runs on every scan, and the checklist is only a completeness list.
2. IAC brief in `references/agent-briefs.md` (runs on every scan that has IaC), plus a sub-bullet under item 7 of `references/coverage-checklist.md`: public or unauthenticated endpoints with no gateway, WAF or throttling evidence; mark NEEDS-DYNAMIC when the control may sit outside the repo (REQ-9). The AUTH brief only runs in the extended deep-dive tier, so it was not used.

## Requirement coverage
REQ-1 → item 3; REQ-2 → item 5; REQ-3 → item 2; REQ-4 → item 1; REQ-5 → item 4; REQ-6 → item 6; REQ-7 → item 7; REQ-8/9 → scan edits; REQ-10/11 → decision 2; REQ-12 → decision 5.

## Build tasks (not implemented here)
1. `core/modes/review.md` — add the 7 items under the existing checklist headings (they all fit one); add "adds or changes secrets or credentials" to the step 3 trigger list.
2. `core/skills/security-scan/references/agent-briefs.md` (CICD and IAC briefs) and `coverage-checklist.md` (item 7 sub-bullet) — the 2 edits.
3. `docs/capabilities.md` — update if it lists review checks.
4. Add the ADR in the same commit.
5. `bash plugins/pai-orbit/build.sh` (never hand-edit `dist/`).
6. Verify: grep each new line in all five `dist/` bundles.

## Irreversible decisions
None. All text; reversible by editing `core/` and rebuilding.

## Open questions
None open. (Item wording confirmed by the user 2026-12-04; scan note stays generic.)
