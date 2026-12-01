# Decision states — shared rules for `/groom`, `/design` and `/build`

Used when the person who can confirm decisions was not in a grooming session (a "first pass"). Only `/groom` writes the decision record and `requirements.md`. `/design` and `/build` read, warn and stop; they never edit either file. A feature with no `decision-record.md` has none of this behaviour — show no warning and write nothing.

## The record

File: `<docs root>/features/<feature>/decision-record.md`, beside `requirements.md`. Layout:

```
# Decision record: <feature>

**Feature:** [requirements.md](requirements.md)
**First pass:** <date>
**Decision-maker:** <name or role>
**Decided for the team:** <who decided for the team in the session>
**Pending:** N to confirm · M open · K handed to another feature

States legend (one line each).

### DEC-n — <title>
- Options: ✓ <chosen> · <other> · <first proposed, if different> (first proposed)
- Reason: <why>
- Effect: <what changes for users or the team>
- Drives: REQ-…, AC-…
- State: final | to confirm | open | handed over | replaced | withdrawn
- Taken: <date, by whom>
- Confirmed: <date, by whom; "relayed by <name> via <channel>" when relayed>
- Owner: <name> (<decision-maker | team | third party>)        # open items
- Assumption: <text>                                             # open items
- Replaced by: DEC-m · Replaced on: <date>                       # replaced
- Withdrawn: <reason>                                            # withdrawn
```

IDs are `DEC-<n>`, numbered from 1 per feature, never reused or renumbered. Nothing is deleted. Replaced (points to a successor) and withdrawn (no successor, has a reason) are closed states, never counted as pending. Groom rewrites the `Pending` header on every state change; if a reader finds it disagrees with the DEC blocks, recompute from the blocks and say so.

Log only what-and-for-whom decisions the session explicitly took (purpose, debated scope inclusions/exclusions, scenario exclusions, consumer exclusions/overrides, Phase 1 assumptions, Phase 3 choices among options), each with at least two options or the reason only one was viable. Never log a how-question (storage, schema, API) and never a decision the session did not take.

## States

- **final** — the team's call, or already confirmed.
- **to confirm** (checkpoint) — taken by the team, needs the decision-maker's sign-off.
- **open** — not taken; has a named owner, a side (decision-maker, team, third party) and a working assumption. With no safe assumption it is **blocking**.
- **handed over** — belongs to another feature; always a checkpoint; does not count as open.

## Checkpoint test

1. If a written source the team can cite already settles it, it is **final**; cite the source.
2. Otherwise it is a **checkpoint** when it (a) changes what an end user sees, can do or is told, (b) affects money, commercial, legal, compliance or privacy terms, (c) sets what is in or out or who owns something — the purpose, the scope list, every exclusion, every hand-over, (d) contradicts or extends a written source or an earlier statement by the decision-maker, or (e) would be costly or impossible to undo once built.
3. Anything else is final. When in doubt, checkpoint. The team may raise a decision to a checkpoint, never lower one the rule caught.

An assumption is **safe** only if, when wrong, the rework is limited to the listed REQ/ACs and nothing irreversible has happened. Ask the team; record it only after they state or accept it.

## Marks and tags

- In `requirements.md`, a suffix at the end of each REQ/AC line: `[DEC-4 pending]` (pending checkpoint), `[DEC-9 assumed]` (working assumption); several allowed. Remove a mark in the session that confirms the decision. A revised REQ/AC keeps its number; a removed one is struck through with `(removed — DEC-n)`.
- Functional open items stay in `## Open questions`: `- [ ] <question> — owner: <name> (<side>) — assumption: <text> [OPEN DEC-n]`, or `— BLOCKING [OPEN DEC-n]`.
- Board comment tags: `[open question]`, `[checkpoint]`, `[assumption]`, each with ID and owner, e.g. `- [checkpoint] DEC-4 <summary> — owner: <decision-maker>`. Blocking items are written as `[open question]`.

## Status strings

First line of a newly written `requirements.md`: `**Status:** <value>`. Existing files are not rewritten; edit an existing status line in place.

- `Groomed — ready for /design` — exact text, unchanged; only when no checkpoint and no functional open item is pending.
- `Groomed — first pass, ready for /design (<N> to confirm, <M> assumptions)` — N = pending checkpoints including pending hand-overs; M = open items carrying a working assumption.
- `Groomed — first pass, not ready (<K> blocking)` — K = blocking open items.
- Optional suffix after a change landed once `design.md` exists: ` — changed after design`.

## Reading the record in `/design` and `/build`

Read it by path. List: pending checkpoints (IDs + one-line summary), assumption items, and decisions replaced since the last design ("replaced since the last design" = any `Replaced on:` date later than the date in `design.md`'s `**Decision state:** <date> · pending: DEC-… · assumed: DEC-…` line). Ask for **one** acknowledgement per session, not one per item. If the record and `requirements.md` disagree (a mark names an unknown DEC), report "record inconsistent" and treat the feature as not ready. Say nothing only when there is no record, or when nothing is pending **and** no decision was replaced since the design's `Decision state` date **and** the status has no `changed after design` suffix; a replaced decision is listed even when nothing is pending. `/design` always writes the `Decision state` line when a record exists, using `pending: none · assumed: none` if empty.

- Not ready (status `first pass, not ready`, or a blocking item): `/design` warns, points to `/groom`, and does not design the blocked part; `/build` stops and names `/groom`.
- Replaced after the design: `/build` stops and names `/design`. With a record but no `Decision state` line, treat the design as undated and warn once instead of stopping.

## Replies (groom resume only)

Before recording any reply, ask whether the decision-maker is in the session or the reply is relayed. Agree confirms (who, when); "agree to all" is accepted only when unambiguous; silence is never agreement. Change keeps the old decision as replaced and creates a new one under a new ID (final if the note settles it, otherwise a checkpoint); a Change with no usable choice becomes an open item owned by the decision-maker. An unknown or replaced ID, or an Agree whose note adds a condition ("only if…"), is recorded for nobody: report it and ask the team. When the decision-maker is in the session, go through the pending items one at a time and record each answer. An answered open item becomes a decision: final when the decision-maker gave the answer; an answer from a third party or the team is classified by the checkpoint test and never logged as final without it.

The reply request is plain text with no repo links: one block per pending checkpoint `DEC-n — <one-line summary> — Agree / Change`, a "For information" list of third-party items (no choice), and one line telling how to reply (e.g. "Reply 'Agree to all', or 'DEC-3 Agree, DEC-5 Change: <what you want>'"). Groom never sends it.
