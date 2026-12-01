---
status: accepted
date: 2026-12-01
last-updated: 2026-12-01
deciders: [feature owner (confirmed in the groom resume session, 2026-12-01)]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: A groom first pass can be marked ready for `/design` with unconfirmed items pending

## Context

Until now `/groom` marked a feature `Groomed — ready for /design` only when no functional gap was open, and `/build` stopped on any open question in the ticket. When the person who can confirm decisions is not in the session, that rule stalls grooming until a meeting. Teams then either wait, or finish by hand and lose track of which decisions were only the team's assumptions.

The feature requirements ([requirements.md](../features/groom-provisional-decisions/requirements.md), decision DEC-5) loosen the gate. That changes a rule other modes and tools read, so a future reader needs to know why.

## Decision

In the context of **grooming without the decision-maker present**,
facing **a close gate that blocks on every open functional gap**,
we decided **that in first-pass sessions only, a feature is marked ready when every functional gap has either a logged team decision, or an open item with an owner and a safe working assumption — and that the status says so**,
with these supporting choices (full text in [design.md](../features/groom-provisional-decisions/design.md)):
- a new status string `Groomed — first pass, ready for /design (<N> to confirm, <M> assumptions)` and a not-ready string; `Groomed — ready for /design` keeps its exact text and means "nothing pending";
- the rules live once in `core/reference/decision-states.md`, read by `/groom`, `/design` and `/build`;
- `/design` and `/build` warn and take one acknowledgement; `/build` stops when the feature is not ready or a decision was replaced, withdrawn or added after the design;
- board comments use `[checkpoint]` and `[assumption]` tags next to `[open question]`, and `/build`'s readiness gate lets the first two through;
- version 1.16.0 with a migration note; nothing is back-filled,
to achieve **a first pass that does not wait on a meeting while nobody can mistake a team assumption for an agreed requirement**,
accepting **a looser gate (features can enter design with unconfirmed decisions), one extra question in every groom session, and rework risk on the REQ/ACs that rest on an assumption**.

## Options Considered

| Option | Why not chosen |
|--------|----------------|
| Keep today's rule (any open gap blocks) | Defeats the purpose: grooming stalls on the meeting. |
| Ready only when no checkpoint is pending | Same stall; the decision-maker's sign-off is exactly what is missing. |
| A separate "provisional" mode or skill | Duplicates groom's phases; the requirements ask for a path inside `/groom` and the record's rules must be shared with two other modes. |
| Put the rules inline in each of the three modes | They would drift; a shared `core/reference/` fragment is already supported by all five adapters. |
| Record decisions inside `requirements.md` | Makes the requirements file long and mixes the decision history into the document other modes read as the spec. |

## Consequences

- Features and projects from before 1.16.0 behave as before; no re-run of `/setup` is needed (constraints rule 7). `dist/` gains one reference file (or appendix) per adapter — additive.
- Any tool that matches the exact string `Groomed — ready for /design` now sees it only when nothing is pending; the first-pass string still contains `ready for /design`, so substring readers (`/catchup`, `/epic`) keep routing correctly but do not show counts.
- The `/build` readiness gate is looser for tagged comments only; an untagged open question still stops the build.
- If the status strings change later, every reader of them must be re-checked — this ADR is the pointer.
- Dependency: `design-phased-interaction` also edits `/design`; whichever lands second re-anchors the start-of-session step.

## References

- [requirements.md](../features/groom-provisional-decisions/requirements.md), [decision-record.md](../features/groom-provisional-decisions/decision-record.md) (DEC-3 to DEC-7), [design.md](../features/groom-provisional-decisions/design.md)
- Issue [#101](https://github.com/the-psi/pai-orbit/issues/101)
- [docs/architecture/constraints.md](../architecture/constraints.md) rules 4, 6, 7
