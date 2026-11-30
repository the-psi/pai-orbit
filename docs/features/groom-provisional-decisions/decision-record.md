# Decision record: groom-provisional-decisions

**Feature:** [requirements.md](requirements.md)
**First pass:** 2026-11-30
**Decision-maker:** the feature owner (confirmed the purpose in the session, then delegated the rest)
**Decided for the team:** the grooming session, using three sub-agents (scope and scenarios, behaviour rules, consumer check); where two reports disagreed, the session chose and says so below
**Pending:** 12 to confirm · 0 open · 0 handed to another feature

States: **Final** — the team's call, or already confirmed. **To confirm** — taken by the team, needs the decision-maker's sign-off. **Open** — not taken; has an owner and a working assumption. **Handed over** — belongs to another feature. **Replaced** — kept for history; points to its replacement.

In the option lists, ✓ marks the option chosen and "(first proposed)" marks the option on the table before the sub-agents reviewed it.

## To confirm

### DEC-2 — The scope list
- Options: ✓ the list in `requirements.md` → Scope, which is the list first shown to the owner with these changes: "no change when the decision-maker is present" now reads "no change other than the one entry question"; "no board changes" now reads "no change to the `/board` skill, but groom's own use of it at close gets a rule"; a test plan, a defined place for the status line, and an audit check on the record are added · the list as first shown (first proposed)
- Reason: the first list contradicted itself in two places (an entry question on every session, and a board comment that changes) and left the record optional in practice.
- Drives: the Scope section; every REQ.

### DEC-3 — The entry question is asked in every groom session
- Options: ✓ one question every session, skipped when the invocation already answers it (first proposed) · only when the user opts in with a flag · inferred from context
- Reason: the ticket entry gate already works this way and already says never to infer from silence. A flag would be forgotten; inference is how a team assumption becomes a requirement.
- Effect: adds one question to every existing groom session, including in-house teams where the answer is always "present".
- Drives: REQ-1, REQ-2, AC-1, AC-2.

### DEC-4 — Which decisions are checkpoints
- Options: ✓ a two-question test: a decision settled by a written source the team can cite is final; otherwise it is a checkpoint when it changes what users see or do, affects money or legal terms, sets what is in or out or who owns something, contradicts a written source or an earlier statement, or is costly to undo; when in doubt, checkpoint · the team's free judgement · everything is a checkpoint · "user-facing behaviour, money, ownership, or overriding source documents" (first proposed)
- Reason: a closed list plus a tie-break is what makes two people tag the same decision the same way. The first proposal had no "already settled in writing" exit, so it over-tagged.
- Effect: decides what the decision-maker is asked to look at. The purpose, the scope list, every exclusion and every hand-over are always checkpoints.
- Drives: REQ-7, REQ-8, AC-7, AC-8.

### DEC-5 — A first pass can be marked ready for `/design` with items pending
- Options: keep today's rule: any open functional gap blocks · ready only when no checkpoint is pending · ✓ in first-pass sessions only, ready when every functional gap has either a logged team decision or an open item with an owner and a safe assumption; an open item with no safe assumption still blocks (first proposed)
- Reason: the purpose is to stop grooming stalling on a meeting.
- Effect: loosens groom's existing close gate. Unchanged: the pre-flight audit, all phase confirmations, the deferral of design questions, blocking when the decision-maker is present, and the meaning of `Groomed — ready for /design`.
- Drives: REQ-17, REQ-18, REQ-19, AC-17, AC-18.

### DEC-6 — What `/design` and `/build` do on a feature with pending items
- Options: proceed silently · warn only (first proposed) · ✓ `/design` warns and asks for one acknowledgement, and names the pending decision wherever a design decision rests on one; `/build` warns and asks for one acknowledgement, and stops when the feature is not ready or a decision was replaced after the design; on a not-ready feature `/design` warns, points to `/groom`, and leaves the blocked area undesigned · block both until everything is confirmed
- Reason: build's readiness gate stops today on any open question in the ticket; without a carve-out, DEC-5 would be pointless. Warn-only for `/build` would let a build run on a design that is known to be out of date.
- Effect: changes two other modes and loosens build's gate. The two reports differed on `/design` and a blocking item (one said "leave the area undesigned", the other "send the user to `/groom`"); this keeps both.
- Drives: REQ-35, REQ-36, REQ-37, AC-32, AC-33, AC-34.

### DEC-7 — When the board ticket moves at a first-pass close
- Options: move as today on every close (first proposed) · do not move until every item is closed · ask each time · ✓ move when the feature is marked ready under either status; do not move on a not-ready close, and say why in one line
- Reason: a first-pass feature with no blocker is ready for `/design` under DEC-5, so the "ready for design" column is true for it; a not-ready feature is not. The reports disagreed (one said never move until closed, the other said always move); this follows the readiness rule instead.
- Effect: changes when groom calls an existing automatic step. The `/board` skill is unchanged. A first-pass feature sits in the same column as a fully groomed one; the comment and status line tell them apart.
- Drives: REQ-40, REQ-41, AC-37, AC-38.

### DEC-8 — A reply relayed by a team member counts as confirmation
- Options: only the decision-maker, present in the session, can confirm · ✓ a team member may relay; groom asks present-or-relayed and records who relayed it, the date and the channel; a team change of mind never confirms anything · relay allowed only with the reply pasted in full
- Reason: there is no login in pai-orbit, so groom cannot verify who is typing; attribution is the control available. Requiring presence would bring back the stall this feature removes. Pasting the reply would put the client's own words into the repo.
- Effect: this is the rule under which a team assumption becomes an agreed requirement.
- Drives: REQ-23, REQ-31, AC-28.

### DEC-9 — Handing a question to another feature
- Options: leave it open in this feature · ✓ record it here with the receiving feature, the reason and what this feature assumes meanwhile; always a checkpoint; groom never edits the other feature · also make the receiving feature's next groom surface it · write it into the other feature's requirements
- Reason: the board skill already stops one mode changing another story's acceptance criteria. The reports disagreed on the third option; it is left out to keep this feature inside `/groom`'s own session, and listed under Out of scope.
- Effect: nothing forces the receiving feature to pick the question up. The only safeguard is that the decision-maker sees every hand-over.
- Drives: REQ-12, AC-12.

### DEC-10 — One home for each open item
- Options: two parallel lists (the record and `## Open questions`) · ✓ functional open items are carried in the decision record with owner and assumption; design questions stay in `## Open questions`; today's readers of that section must still be able to see both
- Reason: groom already offers "assumption under Context, or open question with an owner" in Phase 1; a third place would make the lists drift.
- Effect: changes what an existing section holds. How the items stay visible to existing readers is a design question.
- Drives: REQ-9, REQ-10.

### DEC-11 — Other modes that read groom's output and are not changed
- Options: change all of them now · ✓ change only `/design` and `/build`; leave `/catchup`, `/test`, `/playwright`, `/review`, `/plan`, the `/epic` skill and `/process-map trace` as they are, and park them as follow-ups
- Reason: each would be a change to another mode. The marks on REQ/ACs and the distinct status are visible to anyone reading the file. The consumer check listed `/epic` and `/catchup` as "would behave wrongly"; on review, `/epic` copies whatever status string it finds, and `/catchup`'s routing stays correct because a first-pass feature with no blocker is ready for `/design`.
- Effect: `/test` and `/review` will work against unconfirmed acceptance criteria without warning by themselves.
- Drives: Out of scope → excluded consumers.

### DEC-12 — No client-facing page, and groom does not send the reply request
- Options: ship the page in this feature · ✓ plain text in this feature, page as a follow-up (first proposed) · never
- Reason: plain text works in email, chat and all five adapters. A rendered page needs a renderer every adapter can run.
- Drives: REQ-16; Scope exclusions.

### DEC-13 — Scenarios left out
- Options: include · ✓ exclude: more than one decision-maker; the decision-maker joining or leaving mid-session; reminders or silence-as-agreement; checking who really sent a reply; back-filling a record for older features; saving decisions before close
- Reason: each has a workable manual route today (close and resume; record who relayed it) or changes groom's rules for everyone (saving before close).
- Effect: an interrupted first-pass session loses its decisions, as an interrupted groom session loses its work today.
- Drives: Out of scope.

## Final

| ID | Decision | Options considered | Chosen | Source or reason |
|----|----------|--------------------|--------|------------------|
| DEC-1 | Purpose statement | the statement in `requirements.md` | as written | Confirmed by the feature owner in the session, 2026-11-30 |
| DEC-14 | What counts as a decision to log | every confirmation · only real choices · team's discretion | only real choices (the list in REQ-6) | Keeps the record short enough to be read |
| DEC-15 | Who confirms in the session when the decision-maker is absent | drop confirmations · bulk-accept · the team member confirms each step, scenarios one at a time | the team member confirms each step | `groom.md` Phase 2 step 4: one at a time "to prevent silent bulk-approval" |
| DEC-16 | Behaviour when the decision-maker is present | always log decisions · unchanged apart from the entry question | unchanged; no record is written | The owner's scope: groom behaves as today when the decision-maker is present |
| DEC-17 | What an open item carries | question and owner only · plus a mandatory assumption · plus an explicit "no safe assumption" outcome | the third | `groom.md` Phase 1 step 3: "do not proceed on an unstated assumption" |
| DEC-18 | An open item with no safe assumption | force an assumption · blocking, nothing written as fact | blocking | Today's functional-gap rule, kept |
| DEC-19 | Third-party owners | mixed in with checkpoints · listed apart, named chaser, shown to the decision-maker for information only · always blocking | listed apart | `groom.md` Behaviour: open questions carry an owner (person or role) |
| DEC-20 | A choice that overrides the first proposal | show only the choice · show both with the reason | show both | The decision-maker needs to see what changed |
| DEC-21 | Status values | reuse the one string · three values: not ready, first pass ready with counts, the existing string · one value per count | three values; the existing string keeps its text and meaning | constraints.md rule 7 |
| DEC-22 | Where the status line sits | leave undefined as today · define it in groom's output format, for new files only | define it | Consumer check: existing files put it first, last or nowhere |
| DEC-23 | Audit check on the record at close | none · fail the close when the record is incomplete or disagrees with the requirements | fail the close | Same discipline as the existing consumer-check audit |
| DEC-24 | Re-running groom on a feature with pending items | start over · show what is pending and offer to record replies | show and offer | `groom.md` close step 2 says "return to `/groom`" but defines no path |
| DEC-25 | Agree | per ID only · also accept an explicit "agree to all" | accept both; silence is never agreement | `groom.md`: "Do not assume silence means agreement" |
| DEC-26 | A changed decision | edit in place · new ID, old kept and marked replaced | new ID | Keeps the history readable |
| DEC-27 | Requirements driven by a changed decision | groom rewrites them · groom proposes retain / revise / remove / add and waits · groom also edits `design.md` | propose and wait; design and build artifacts are named as stale, not edited | Board skill, Related open-story check step 6; constraints.md rule 4 |
| DEC-28 | Change with no new choice | keep the old choice · becomes an open item owned by the decision-maker | becomes open | Never invent the decision-maker's answer |
| DEC-29 | Change that alters scope or scenarios | patch the requirements · return to Phase 1b or 2 | return | `groom.md` Phase 3 step 4 |
| DEC-30 | Partial reply, or none | wait for all · record what arrived, list the rest, nothing expires | record what arrived | Validation runs alongside the work |
| DEC-31 | A reply that cannot be applied | best guess · report and ask | report and ask | Flag ambiguity rather than assume |
| DEC-32 | The decision-maker changes a decision the team marked final | refuse · allow | allow | The decision-maker outranks the team's tag |
| DEC-33 | An answered open item | always final · final when the decision-maker answered, otherwise by the checkpoint test | the second | A third party's answer can still need sign-off |
| DEC-34 | Decision IDs | renumber each session · stable per feature, never reused · unique across all features | stable per feature | Replies and REQ/AC links refer to IDs weeks later |
| DEC-35 | New, revised or withdrawn decisions during a resume | forbid · allow under the same rules; withdrawn is marked with a reason; nothing is deleted | allow | The record must stay complete |
| DEC-36 | A feature with no decision record | require back-fill · warn · behave exactly as today | as today, no warning | constraints.md rule 7 |
| DEC-37 | When groom writes files | save as the session goes · at close only, record in the same commit as the requirements | at close only | `groom.md` Phase 1 step 7 and close step 5 |
| DEC-38 | The record and ADRs | fold into ADRs · separate; this feature ships one ADR for the changed readiness rule | separate | `.claude/rules/decisions.md` |
| DEC-39 | Board comment at close | open questions only · also pending checkpoints and assumption items, distinctly tagged · the whole record | the second; a follow-up comment after each resume | Distinct tags are what let build's gate tell them apart |
| DEC-40 | No ticket, or board unreadable | block · proceed; files still written, board steps skipped | proceed | `groom.md` entry gate opt-out and Behaviour |
| DEC-41 | A requirement change arriving by the Related open-story route | leave it out of the record · log it as a decision | log it | Otherwise the record goes partial the first time that route is used |
| DEC-42 | Release work | as scoped · as scoped plus a test plan | plus a test plan | Earlier groom features each shipped one |

## Open
None.

## Handed to another feature
None.

## Not decided here (for `/design`)
The how-questions are listed in `requirements.md` → Open questions. The largest is where the record lives; the separate file used here is a working choice.

## Risks noted while deciding
1. **Build gate collision.** If the tags (DEC-39) or the carve-out (DEC-6) are imprecise, build either stops every first-pass feature or lets a real open question through.
2. **Rework.** Teams may design and build on decisions the decision-maker later changes. This feature makes that visible; it does not prevent it.
3. **Checkpoint rule tuned wrong.** Too broad and the decision-maker stops reading; too narrow and a real scope change ships unconfirmed.
4. **Relayed replies cannot be verified.** A mistaken relay becomes "agreed".
5. **Hand-overs can be lost.** Nothing makes the receiving feature pick them up.
6. **Lost first pass.** A long session interrupted before close loses its decisions.
7. **Prompt size.** `groom.md` is already long; more rules risk weaker adherence to the existing ones.
8. **Client detail in committed files.** Decision summaries may carry commercial detail into the repo and onto the board comment.
9. **Two changes to `design.md`.** design-phased-interaction touches the same file.

## Reply request

Feature: groom-provisional-decisions. Please answer Agree or Change for each line; add a note where you want something different.

```
DEC-2:  Scope list as written, with a test plan, a defined status-line place and a record audit added.
DEC-3:  Groom asks "is the person who confirms decisions here?" in every session.
DEC-4:  Checkpoint rule: settled in writing = final; otherwise user-facing, money/legal, in/out/ownership, contradicts a source, or hard to undo = checkpoint.
DEC-5:  A first pass can be marked ready for /design with checkpoints and safe assumptions pending. No safe assumption still blocks.
DEC-6:  /design warns once. /build warns once, and stops if the feature is not ready or the design is out of date.
DEC-7:  The board ticket moves when the feature is ready (either status), and stays put when it is not.
DEC-8:  A reply relayed by a team member counts as confirmation, recorded with who, when and how.
DEC-9:  A question for another feature is recorded here and shown to you; the other feature is not edited or notified.
DEC-10: Functional open items live in the decision record; design questions stay in Open questions.
DEC-11: Only /design and /build change. /catchup, /test, /playwright, /review, /plan and /epic are left for later.
DEC-12: Plain-text reply now; a page with buttons later. Groom never sends anything.
DEC-13: Left out: several decision-makers, joining mid-session, reminders, checking who replied, back-filling old features, saving before close.
```
