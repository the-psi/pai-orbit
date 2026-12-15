---
status: proposed
date: 2026-12-15
deciders: [Chetan Sharma (team ratification pending)]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: An ask level — decide with written evidence, and ask the rest once

## Context

Commands such as `/groom` and `/design` ask and confirm each point in turn. That is safe, but it
is slow for a team whose documents already answer most points: the person confirms what the
domain documents, the decision records or the code already say.

Two things must be true before a command may take such a decision itself:

- **The decision must be right.** A wrong guess on a business rule is worse than a question.
- **A person must not be asked in parts.** Questions that arrive one stage at a time stop the
  same person several times for one feature.

An existing project must not change behaviour because it upgraded the plugin.

## Decision

In the context of **commands that ask a person to choose or confirm**,
facing **slow sessions where the documents already hold the answer, and the risk of wrong guesses
if a command decides alone**,
we propose **one setting, the ask level, and one shared rule file,
`core/reference/decide-or-ask.md`, read by every command that asks**,
to achieve **decisions a reviewer can check, and one round of questions in the normal case**,
accepting **more reading before each decision, one extra agent run for the second check, and a
second round of questions in some cases**.

### The setting

`.claude/pai-orbit-config.md → ## Decision style → Ask level`:

| Value | Behaviour |
|-------|-----------|
| `one-by-one` | The command runs as written: it asks and confirms each point in turn. This is the level when the section is missing, so an upgrade changes nothing. |
| `decide-first` | The command decides what the evidence supports, writes each decision with its source, and asks everything else once. |

A command file does not branch on who runs it. It says: collect the open points, then follow the
shared rule. `/setup` asks which level a new project wants.

### The rule at `decide-first`

1. **Look in a fixed order before deciding:** answers people already gave (`decisions-log.md`),
   the ticket text, domain documents, architecture documents and `constraints.md`, decision
   records, then the code and its tests. Two sources that disagree are a question.
2. **Decide by how strong the evidence is.** A source that states the answer: decide. A similar
   case: decide, and mark it "check at approval". Nothing: ask. Business rules (money, tax, legal,
   security, deleting data, what a user experiences) need a direct source; a similar case is not
   enough. A gap is never filled with a common default.
3. **Write down every decision with its source** under `## Assumptions` in the command's output.
   A decision with no source is not allowed there; it becomes a question.
4. **Ask everything once.** The command finishes reading first, adds the business questions the
   next commands will need, and asks all of them in one message, each with a recommended answer.
   A second round is allowed only when an answer overturns an assumed one. Two rounds at most.
5. **A second check.** Before grooming or design ends, a reader that did not write the
   `## Assumptions` table (the `assumption-checker` agent) checks each row against its source. A
   row that fails becomes a question. This is a setting, on by default at `decide-first`.
6. **Keep the answers** in `decisions-log.md`, so a question is not asked twice. An answer that
   reads like a rule for the whole product is suggested for a domain document, never written
   there by the command.

Permission for an action (push, move a card, deploy, delete), the command's own gates, and what a
command may write do not change at any level.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| One shared rule file and one setting (chosen) | One place to fix a rule; the default keeps today's behaviour | Every asking command is edited once; five adapters to rebuild |
| Two files per command, one for each style | Each file is simple to read | A fix in one copy is forgotten in the other; ten copies across the adapters |
| Three levels (everything, important only, minimum) | Finer control | The third level differed only in how questions are delivered, not in what is decided |
| Decide everything, never ask | Fastest | Wrong business rules reach the code |
| A numeric confidence score with a threshold | Looks precise | The number is the agent's own guess; three plain levels are easier to review |
| No second check | Cheaper | Nothing challenges a weak assumption before a person sees it |
| Write answers straight into domain documents | Later features learn faster | The agent would write business rules without a person's approval |

## Consequences

**Positive:**
- A team can let commands decide what its documents already answer, and see every such decision
  with its source in one list.
- A question answered once is not asked again on the same feature.
- Existing projects keep `one-by-one` until they choose otherwise.

**Negative / trade-offs:**
- Accepting every recommendation with one reply brings back part of the risk that one-by-one
  confirmation was built to stop. The `one-by-one` level stays available, and business rules
  without a direct source are always asked.
- Looking ahead can produce questions a later command would have settled alone. Only business
  questions are carried forward to limit this.
- The second check adds one agent run to grooming and to design.
- One round cannot be promised: an answer to an early point can change later ones.

**Neutral:**
- A recommended answer stays advice. The command does not act on it until a person answers.
- There is no baseline yet for how often a self-made decision is sent back at approval.

## Review Date

After twenty features run at `decide-first`: look at the number of question rounds per feature,
the share of assumptions sent back at approval, and whether every row in `## Assumptions` has a
source.
