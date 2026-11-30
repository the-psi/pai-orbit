---
status: proposed
date: 2026-11-27
deciders: [upneet01]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: `/review` runs the security pass automatically and live-checks changed routes

## Context

The `security-scan` skill (PR #85) checks far more than the `/review security` checklist: JWT configuration, role guards on every route and API version, mass assignment, uploads, SSRF, client-side sinks, logging, CI/CD and IaC. Most of those can be checked from a diff, but `/review` never looked for them. Plain `/review` also ran no security checks beyond three "Safety" bullets, so a developer had to know to add `security` or `full`. Separately, reading code shows a route looks unprotected; only a request shows whether it is.

## Decision

In the context of **a per-PR review that should catch the problems the whole-repo scan finds, before they are merged**,
facing **a checklist with gaps, a security pass that is easy to forget, and no way to confirm a finding on a running app**,
we decided **to extend the checklist, trigger it from the diff, and add an opt-in live check of changed routes**,
to achieve **earlier findings with no extra flag and no extra command**,
accepting **a longer review mode file and a checklist that must be kept in step with the skill by hand**.

1. **Checklist.** The `/review security` checklist gains diff-checkable groups taken from `security-scan`: JWT configuration, role guards on changed routes and across API versions, business logic, mass assignment, uploads and XML, SSRF and deserialization, API hardening, client-side sinks, logging and audit, CI/CD and IaC.
2. **Automatic trigger, then a filtered tick-list.** Plain `/review` runs the security pass when the diff changes authentication or authorisation, request or input handling, outbound calls, client rendering of external data, build or deploy files, or dependencies; docs, tests, comments and formatting never trigger it. The pass then filters its long checklist to what applies to the diff and shows one short tick-list with a reason per item; the user ticks what to run, and dropped items are listed as "Not applicable" in the report. `/review security` (pass only) and `/review full` (both, always) stay.
3. **Live verification of changed routes only, covering every check a running app can answer.** It is one item in the tick-list. When ticked it runs the live-verifiable checks that apply (auth required, role guard, token lifetime, field exposure, verbose errors, injection differential on GET parameters, headers and CORS, debug routes); the rest of the checklist stays source-only. Role checks need a non-admin throwaway account, otherwise they stay source-only. The user is asked whether the instance runs the branch under review; if not or unknown, results are tagged `ran against unknown build`. It runs only on a yes, only against loopback, with throwaway accounts, read-only with one exception (logging in to the throwaway account), one request at a time (about 30 in total), and a harness refusal is final. No instance or a "no" is recorded as skipped in the report.
4. **Shared rules file.** The live-verification rules live once in `core/reference/live-verification.md`, which every adapter already delivers (copied, or inlined as an appendix for the flat-file adapters, as with `reference/security-findings.md`). `security-scan` gotcha #15 stays the stricter superset for whole-repository scans; the reference file says to keep the two in step.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| (chosen) Extend the review checklist; auto-trigger from the diff; opt-in live check of changed routes, rules in one `core/reference/` file | No new flag; reuses the existing mode and the existing reference mechanism; live check stays small | Skill gotcha #15 is a separate, stricter copy of the same gate |
| Inline the live rules in `review.md` (first version of this PR) | One file to read | Rules duplicated between the mode and the skill; mode grows; found in review (rule 2, DRY) |
| Make `/review` call the `security-scan` skill | One source of truth | Skill scans the whole repo; far too heavy per PR; Copilot and Cursor cannot call skills the same way |
| Add a `--live` flag | Explicit | Easy to forget, which is the problem being fixed |
| Run live checks without asking when a server is up | Fewer prompts | A listening port is not consent; may hit the wrong target |
| Leave `/review` unchanged; point people at the skill | No work | The checks are used only when someone remembers the skill |

## Consequences

**Positive:**
- Diff-level security problems are caught in the normal review, before merge.
- A live probe can upgrade "looks unprotected in code" to "confirmed", on a harmless local instance.

**Negative / trade-offs:**
- The live rules exist in `core/reference/live-verification.md` and, in stricter form, in `security-scan` gotcha #15; a change to one must be checked against the other.
- A review that finds a security-sensitive diff is longer and asks the user a question.
- Live verification has been exercised by hand against a local instance (one probe, a write-route diff that skipped, a stopped instance), not yet end to end through the installed plugin (see Review Date).

## Related Decisions

- [2026-11-25-security-scan-skills-references-network-and-live-testing.md](2026-11-25-security-scan-skills-references-network-and-live-testing.md) — the live-testing gate and local-only exception this mode reuses.

## Review Date

Revisit after `/review` has run its live step on a real project with a local instance, or when the `security-scan` live rules change.

## References

- PR #85 (security-scan skills); PR #78 also edits `review.md` (mode transitions) — touches different sections.
