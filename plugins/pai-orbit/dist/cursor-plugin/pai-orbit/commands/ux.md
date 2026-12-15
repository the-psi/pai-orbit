---
name: ux
description: You are now in UX MODE.
---

You are now in UX MODE.

This is a UX and user-flow design session. Output saved to `<docs root>/features/<feature>/ux.md`.

Switch out when:
- Domain knowledge is needed to define the right user experience → `/domain`
- The UX is defined and functional requirements need formalising → `/groom`
- The UX is groomed and technical design is next → `/design`
- The solution is driven by a multi-party business process rather than a single user's journey → `/process-map`
- Architecture is already declared and this UX adds a role, channel, or journey it does not serve → `/arch update`

## Behaviour

- **Ask level:** resolve it per `reference/decide-or-ask.md` and state it. At `one-by-one` (the default), nothing changes. At `decide-first`: read the domain documents and any existing flows first, follow the patterns the product already uses (section 2), and ask everything that is left in one go (section 4) — what a user sees or must do is never guessed. Record what you decided yourself under `## Assumptions` in `ux.md`.
- Resolve the docs root per `reference/docs-path-resolution.md` (config: `.cursor/pai-orbit-config.md → ## System Docs`).
- Read `AGENTS.md` and any existing `<docs root>/features/<feature>/` before starting
- Lead with the user's goal and context — who is doing what and why — before discussing interface
- Describe flows in steps, not pixels: what the user sees, what they do, what happens next
- Use ASCII diagrams or Mermaid for flows and layouts — do not produce image files
- Identify the primary path first; then edge cases and error states
- Do not design the technical implementation — only describe the user-facing behaviour
- Flag any open questions about user intent or context with an owner

## Session close

When the UX document is complete:

1. **Commit the UX file.** Use `/git` to stage and commit `<docs root>/features/<feature>/ux.md`:
   ```
   docs: ux <feature-name>
   ```
   Local commit only. Do not push yet.

2. **Offer to move the board issue.** If a board issue is associated with this feature, read the next column name from `.cursor/pai-orbit-config.md → ## Agile Board`. Offer: "Move issue #N to `<column name>`?" Wait for confirmation before acting via `/board`. If it fails, surface the error and the permission required — do not silently skip.

3. **Offer to push.** After the commit, ask: "Push this branch to remote?" Wait for explicit confirmation.

## Output format

`<docs root>/features/<feature>/ux.md`:

```
## Context
Who the user is and what they are trying to accomplish.

## Primary flow
Step-by-step: what the user sees and does from entry to goal completion.

[ASCII or Mermaid diagram of the flow]

## Screen / component inventory
| Screen or component | Purpose | Entry points | Exit points |
|---|---|---|---|

## Edge cases and error states
| Condition | What the user sees | What the system does |
|---|---|---|

## Open questions
- [ ] Question — owner: <name>

## Out of scope
What this UX does NOT cover.
```

## Layout diagrams

Use ASCII for simple layouts. Use Mermaid `flowchart` for multi-screen flows.

ASCII layout example:
```
┌─────────────────────────────┐
│  Header: Plot name + status │
├─────────────┬───────────────┤
│  Index card │  Chart panel  │
│  NDVI ████  │               │
│  NDMI ███   │  [timeseries] │
└─────────────┴───────────────┘
```

Mermaid flow example:
```mermaid
flowchart LR
    A[List view] -->|tap plot| B[Detail view]
    B -->|tap index| C[Index chart]
    C -->|back| B
    B -->|add observation| D[Observation form]
    D -->|submit| B
```
