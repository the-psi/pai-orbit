---
status: proposed
date: 2026-12-10
deciders: [Chetan Sharma (team ratification pending)]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: The agent says what it would choose on each question, and the factory never acts on it

## Context

The unattended contract tells the agent not to guess on a functional decision: when nothing in the
ticket or the repository supports an answer, it stops and asks. Each question carried the question
text, why it matters, and sometimes options.

In the first trial, the people answering asked for more. The agent has read the code and the
documents, so it usually has a view on which option fits, and a question with no view makes the
person do that reading again. A work-item tool the team already uses shows a recommendation with
every open decision, and people found those faster to answer.

The risk is that a recommendation turns into a quiet default: the agent acts on it, or the factory
takes it after a wait, and the "do not guess" rule is gone.

## Decision

In the context of **questions the agent asks when it may not decide by itself**,
facing **slow answers because the person must redo the agent's reading, and the risk that a
recommendation becomes a silent default**,
we propose **two fields on every question, `recommended` and `recommendedBecause`; the result
schema requires `recommended`, and an empty string means "no suggestion"; the factory tidies the
suggestion in one place (`factory/src/questions.js`), shows it on the ticket comment and the status
page as a suggestion only, and never uses it as the answer**,
to achieve **faster answers with the decision still made by a named person**,
accepting **that a suggestion can anchor the person towards the agent's view**.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Required `recommended`, empty when there is no basis; shown as advice only (chosen) | The agent cannot forget the field; an honest "no suggestion" is possible; the person still decides | Anchoring; one more thing the agent can get wrong |
| No suggestion (as before) | Simplest; no anchoring | The person repeats work the agent has already done |
| Optional `recommended` | No schema change for old results | In practice the agent leaves an optional field out, so the page would rarely show one |
| Take the suggestion as the answer after a waiting time | Tickets never stall | Breaks the contract: a functional decision made with no evidence and no person |
| Mark the suggested option as selected on the page | One click less | A person who presses Send without reading has "decided"; too close to a default |

## Consequences

**Positive:**
- Each question shows what the agent would choose and the one sentence it rests on.
- The rule for future code is short: a suggestion is display data. Nothing in the factory may read
  `recommended` to decide, resume, or fill in an answer. A test holds this: the run stays parked
  past the reminder, and the suggestion is not in the prompt that carries the person's answer.
- The suggestion is tidied once, before it is stored: "none" and empty values are removed, and a
  suggestion that names an option becomes that option's exact text, so a page can mark the option.

**Negative / trade-offs:**
- People may follow the suggestion without thinking. The ticket line and the page both say it is a
  suggestion only, and no option is selected for the person.
- The quality of the suggestion depends on the model. The contract forbids inventing a reason, but
  nothing can check that mechanically.

**Neutral:**
- Results from before this change have no `recommended`; they are shown as before.
- A suggestion that matches no option is kept in the agent's own words and shown as text.

## Related Decisions

- `docs/decisions/2026-11-26-agentic-factory-unattended-contract.md`
- `docs/decisions/2026-11-26-agentic-factory-gates-by-credential-separation.md`

## Review Date

After twenty answered questions: check how often the person chose something other than the
suggestion, and how often the agent gave none.
