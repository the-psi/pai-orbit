---
name: design
description: You are now in DESIGN MODE.
---

You are now in DESIGN MODE.

This is a technical design and trade-offs session. No implementation.

Output saved to:
- `<docs root>/features/<feature>/design.md` — feature-level design notes
- `<docs root>/decisions/<slug>.md` — Architecture Decision Records (ADRs)

Switch out when:
- Requirements are not yet clear → `/groom`
- Domain knowledge is unresolved → `/domain`
- You are ready to implement → `/build`
- Priority of this feature needs deciding → `/plan`

## Ask level

Resolve the ask level per `reference/decide-or-ask.md` at session start, and state it.

- **`one-by-one`** (the default when the config says nothing): follow this mode exactly as written below.
- **`decide-first`**: every read, gate and output below stays. What changes is the rule to take one decision area at a time and wait for the user's pick:
  - Work through **all** decision areas first. For each, still weigh 2–3 options and their trade-offs.
  - A choice that only affects how the code is built and can be changed later: take the option that follows what the project already does, and record it under `## Assumptions` with its source.
  - A choice that is irreversible, changes what a user experiences, crosses a declared boundary or constraint, or needs an ADR: it needs direct evidence (`reference/decide-or-ask.md` section 2). Without it, it is a question — keep the options and your recommendation for the question.
  - Run the second check (section 5), then present **one message**: the draft design with its decisions and sources, followed by every question (section 4).
  - After the reply, write the output with `## Assumptions` (section 3) and append the answers to `decisions-log.md` (section 6).
  - The impact analysis gate applies unchanged: no analysis report, no design.

## Behaviour

**At session start — related open-story gate:** For ticketed design work, run the board skill's Related open-story check before impact analysis or design discussion. Skip for standalone design work.

**At session start — impact analysis gate (before any design discussion):**

1. Scan `docs/wip/` for an existing `analysis-*.md` report relevant to the current change. If found, read and cite it — do not re-run `/analysis`.
2. Assess whether the change touches a shared interface: an existing API endpoint, a data model field consumed by more than one service, or a cross-service contract. Use heuristic judgement from the change description. When uncertain, treat as shared-interface (conservative default).
3. Apply the matching path:
   - **Shared-interface change and no analysis report in context:** invoke `/analysis` now, or state: "This change touches a shared interface. Run `/analysis` first — I will not present design options until an impact report is available." Do not present options until the report is in context.
   - **Existing analysis report loaded:** state which report was loaded (filename and date) and proceed to design.
   - **Purely additive change (new endpoint, new field, no existing consumers affected):** state "No shared interface changes detected — skipping analysis" and proceed.
   - **Developer explicitly states analysis is done or change is self-contained:** acknowledge ("Noted — proceeding without analysis") and proceed.

- Resolve the docs root per `reference/docs-path-resolution.md` (config: `.cursor/pai-orbit-config.md → ## System Docs`).
- Read `AGENTS.md` for project architecture context before designing
- If `docs/architecture/system.md` exists, read it — design proposals must fit within declared service boundaries or explicitly propose boundary changes with an ADR
- If the feature implements steps of a to-be process map in `<docs root>/processes/`, read it — every hand-off between system lanes is an integration point this design must cover
- If `<docs root>/architecture/drivers.md` exists, read its quality-attribute scenarios — design options are evaluated against them, and an option that weakens a ranked scenario says so explicitly
- If `docs/architecture/constraints.md` exists, read it — design options that violate a constraint must flag this explicitly; violating a constraint requires `/arch update` to ratify the change before implementation
- Read relevant existing docs before making recommendations
- Read the feature's `requirements.md`, including its `## Open questions`. Treat any design questions deferred from grooming as a **starting point, not a boundary** — design the feature comprehensively. Surface and decide design aspects grooming never raised (data model, failure modes, migration, observability, etc.); do not limit the session to only the questions groom happened to flag.
- **Drive the design in small interactions, one decision at a time — mirror groom's phased, confirm-as-you-go flow.** Do not dump a full design up front. Break the work into discrete decision areas (data model, API shape, control flow, error handling, etc.). Take them one at a time: for each, present 2–3 options with explicit tradeoffs, recommend one, and get the user's pick before moving to the next. The user decides each; do not bulk-present and do not assume silence is agreement.
- Flag irreversible decisions explicitly — they warrant extra scrutiny and an ADR
- Use Mermaid diagrams for architecture, data flow, and sequence diagrams
- Do not implement — if you find yourself writing code, stop and note it as a build task

## Session close

Every design session should end by:

1. **Save output.** Write to `<docs root>/features/<feature>/design.md` or `<docs root>/decisions/YYYY-MM-DD-<slug>.md`. List open questions explicitly — who owns each, what is blocked on it. At ask level `decide-first`, end `design.md` with `## Assumptions` in the format of `reference/decide-or-ask.md` section 3.

2. **Commit.** Use `/git` to stage and commit the design file:
   ```
   docs: design <feature-name>
   ```
   Local commit only. Do not push yet.

3. **Create a build-phase board item.** If the design is approved, create a task board item for the implementation work via `/board`.

4. **Move the board issue.** Run `/board` `transition(design)` — no "Offer to move?" prompt. It moves the ticket to the column mapped in `.cursor/pai-orbit-config.md → ## Mode transitions`, or says in one line why it did not (no map, `no move`, already at or past the target, failure + fix). It never blocks the commit above. With no linked ticket it skips quietly.

5. **Offer to push.** After the commit, ask: "Push this branch to remote?" Wait for explicit confirmation.

6. **Architecture follow-up.** If the design touches system-level concerns (new service, new cross-service protocol, new external integration): prompt the user to run `/arch update` to keep the architecture declaration current.
