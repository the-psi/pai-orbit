---
status: proposed
date: 2026-12-10
deciders: [Chetan Sharma (team ratification pending)]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: One ticket page on the status page, in place of the side panel and the review screen

## Context

The status page had two views of a ticket. A click on a card opened a narrow side panel with the
timeline; a ticket that waited for a person opened a separate full-screen review with tabs
(Questions, the document, Agent's decisions, other documents, Ticket).

In the trial this was hard to read. The questions a person must answer and the decisions the agent
took by itself were on different tabs with similar names, the state of the ticket was not on the
review screen at all, and answers to several questions went into one free-text box. People asked
for one place that shows where the ticket is, what they must do, and everything else on request.

## Decision

In the context of **reading a ticket and deciding on it from the status page**,
facing **two views with overlapping content and no clear "what do I do now"**,
we propose **one ticket page with three fixed parts: where it is (a bar that stays at the top:
title, state, cost, progress line), what you must do (only when the ticket waits for a person),
and details (Decisions, Acceptance criteria, Documents, History), each a one-line row that opens
a side reader; the decision buttons stay in a bar at the bottom**,
to achieve **a page that reads the same for every ticket in every state, and a decision that is
never pushed off the screen by a long document**,
accepting **a larger page file, and two style sheets in it of which only one is on at a time**.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| One ticket page with three parts and a side reader (chosen) | One mental model; the state and the action are always visible; long documents open beside the page | The biggest change; the page file grows |
| Keep the panel and the review screen, rename the tabs | Smallest change | Still two views; questions and agent decisions stay apart |
| A separate HTML page per ticket, served at its own address | Smaller files; plain links | A second file to serve and secure; the page must stay one self-contained file with a strict content policy |
| A front-end framework and a build step | Components, less hand-written DOM code | The factory has no dependencies and no build; adding them for one page is not worth it |

## Consequences

**Positive:**
- Questions and decisions are one numbered list: open ones to answer, then those decided by a
  person, then those the agent took by itself with their basis.
- Each question is answered on its own, by an option or in words. The page puts the answers
  together into the one answer the factory already accepts, so the server and the ticket comment
  format did not change.
- A returned ticket shows the step it stopped at, and says when its code is already merged.

**Negative / trade-offs:**
- The board and the ticket page each have their own style sheet in the same file (`boardcss`,
  `ticketcss`), and the page switches between them. Class names may therefore repeat across the
  two; a rule added for one view must go in that view's sheet.
- The ticket page has no dark colours yet; the board has.
- Decision numbers on the page are positions in the list, not stored ids. They can change when a
  stage runs again.

**Neutral:**
- The address of a ticket is `/#t=<id>`. `/#review=<id>`, used when coming back from sign-in,
  opens the same page.
- No route, role check or stored data changed. The page still builds every element itself and
  never inserts ticket text as HTML.

## Related Decisions

- `docs/decisions/2026-12-10-agentic-factory-agent-suggestion-on-questions.md`
- `docs/decisions/2026-11-27-agentic-factory-setup-page.md`

## Review Date

After the first customer trial of the status page.
