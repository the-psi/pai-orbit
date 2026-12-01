**Status:** Groomed — ready for /design
**Issue:** [#101](https://github.com/the-psi/pai-orbit/issues/101)
**Groomed:** 2026-11-30 (first pass) · confirmed 2026-12-01
**Decision record:** [decision-record.md](decision-record.md)
**Wording aligned:** 2026-12-01 — REQ/AC wording aligned to the built behaviour after review, with no renumbering: REQ-14, REQ-15, REQ-16, REQ-21, REQ-22, REQ-23, REQ-24, REQ-26, REQ-27, REQ-29, REQ-32, REQ-35, REQ-37, REQ-38, REQ-40; AC-3, AC-14, AC-16, AC-21, AC-22, AC-23, AC-24, AC-28, AC-29, AC-34; Scenario 19.

## Epic
<!-- None — standalone enhancement to /groom, tracked as issue #101 -->

## Purpose
When the person who can confirm decisions is not in the grooming session, `/groom` lets the team finish a first pass anyway. The team takes every decision it can, each one is recorded with the options considered, the ones that need the decision-maker's sign-off are marked as checkpoints, and the ones the team cannot take are left open with an owner and a working assumption. `/groom` can later be resumed on the same feature to record the replies and close the open items. This serves delivery teams working for a client, so grooming does not stall waiting for a meeting and nobody mistakes a team assumption for an agreed requirement.

## Scope
What this delivers, as concrete changes:
- `plugins/pai-orbit/core/modes/groom.md` Entry gate — one new question, asked every session: is the person who can confirm decisions in this session, and who are they. "Present" leaves the rest of the session as it is today.
- `plugins/pai-orbit/core/modes/groom.md` Phases 1, 1b, 2, 3 — in a first-pass session, each decision the session takes is logged with an ID, the options considered, the option chosen, and one of four states: final, to confirm (checkpoint), open (owner + working assumption), or handed to another feature.
- `plugins/pai-orbit/core/modes/groom.md` — a checkpoint rule that says which decisions must go to the decision-maker, and a rule for what counts as a decision worth logging.
- A written decision record per feature, in the feature folder, with each decision linked to the REQ/AC IDs it drives; and a visible mark in `requirements.md` on every REQ/AC that rests on an unconfirmed decision or an assumption.
- A plain-text reply request produced at close: Agree or Change per checkpoint ID, with an optional note.
- `plugins/pai-orbit/core/modes/groom.md` — a resume path: re-running `/groom` on a feature with pending items records replies and closes open items. A changed decision is replaced by a new one; the old one is kept and marked replaced.
- `plugins/pai-orbit/core/modes/groom.md` Session close — a new readiness rule for first-pass sessions, new status values with counts, a defined place for the status line in the output format, an audit check on the decision record, and a rule for when the board ticket moves.
- `plugins/pai-orbit/core/modes/groom.md` Session close step 4 — the board comment also lists pending checkpoints and assumption items, tagged apart from open questions.
- `plugins/pai-orbit/core/modes/design.md` and `plugins/pai-orbit/core/modes/build.md` — read the decision states at session start, warn, and ask for one acknowledgement; `/build` stops in two named cases.
- Release work — rebuild all 5 adapters, version bump + migration note, update `docs/capabilities.md` and the other docs that describe groom's gate and the feature folder, one ADR for the changed readiness rule, and a test plan.

What this does NOT include:
- A client-facing HTML page with Agree/Change buttons — follow-up idea.
- Sending the reply request to the decision-maker — groom produces the text; the team sends it.
- Any change to a groom session where the decision-maker is present, other than the one entry question.
- Changes to the product-context reasoning ([groom-product-context](../groom-product-context/requirements.md)) or the consumer check ([groom-shared-signal-consumers](../groom-shared-signal-consumers/requirements.md)), beyond logging the decisions they produce.
- Changes to the `/board` skill — `transition(groom)` ([mode-transitions](../mode-transitions/requirements.md)) and the Related open-story check are used as they are. Only groom's own use of them at close gets a rule.
- Replacing ADRs — the decision record holds requirement decisions; `docs/decisions/` stays for architectural ones. (This feature still ships one ADR of its own.)
- Decision logging in any other mode (`/ux`, `/domain`, `/arch`, `/design`).
- Changes to `/catchup`, `/test`, `/playwright`, `/review`, `/plan` or the `/epic` skill.
- A new mode, skill, agent or hook.
<!-- `## Scope` lists implementation items (what gets built). `## Out of scope` below lists
     scenarios deliberately excluded from this feature. They are different lists — do not merge them. -->

## Scenarios in scope
First pass:
1. A team starts `/groom` and is asked whether the person who confirms decisions is in the session.
2. The decision-maker is present and the feature has no decision record: the session runs as it does today.
3. The decision-maker is absent and the team takes a decision it is entitled to take: logged as final.
4. The team takes a decision the checkpoint rule covers: logged as to confirm.
5. The team cannot take a decision, but a safe working assumption exists: logged as open, with owner and assumption.
6. The team cannot take a decision and no safe assumption exists: logged as open and blocking.
7. The owner of an open item is a third party, neither the team nor the decision-maker.
8. A question belongs to another feature: logged as handed over.
9. The team's choice overrides the option first proposed: both are shown.

Close:
10. The session closes with checkpoints or assumption items pending and nothing blocking.
11. The session closes with a blocking open item.
12. The session closes with the decision-maker absent but nothing pending.
13. The close audit finds the decision record incomplete or inconsistent with the requirements.

Resume:
14. The team re-runs `/groom` on a feature with pending items; no reply has arrived yet.
15. The reply agrees to some or all checkpoints.
16. The reply changes a decision and states the new choice.
17. The reply says Change without a usable new choice.
18. A Change alters the scope list or the scenario list.
19. A Change lands after a design exists.
20. The reply cannot be applied as given (unknown or replaced ID, or an Agree whose note adds a condition).
21. The reply is relayed by a team member, or the decision-maker answers live in the resume session, or the "reply" is really the team changing its own mind.
22. An open item gets its answer.
23. During a resume the team adds a new decision, revises one of its own, or withdraws one that is no longer needed.

Other modes and edge cases:
24. `/design` starts on a feature with pending checkpoints or assumption items.
25. `/build` starts on a feature with pending checkpoints or assumption items.
26. `/design` or `/build` starts on a feature that is not ready, or whose decisions changed after the design.
27. `/groom`, `/design` or `/build` meets a feature with no decision record, or with nothing pending.
28. The session has no ticket, or the board cannot be read.
29. The session closes with a ticket and pending items.
30. A requirement change arrives through the existing Related open-story route on a feature that has a decision record.

## Consumer check
- Signal: groom status line (`Groomed — ready for /design`)
- Classification: Existing — the change adds new status values next to a string other surfaces read.
- Override: none
- Search terms: `Groomed`, `ready for /design`, `Status:`, `status line`, `groomed`, `Ready for Design`
- Repos searched: pai-orbit (`plugins/pai-orbit/core/`, `adapters/`, `build.sh`, `scripts/`, `docs/`, `README.md`, `CLAUDE.md`) · Not reachable: none
- Concept map: no concept map found
- Consumers found:
  - `/build` readiness gate (`core/modes/build.md`) → In scope, Scenarios 25, 26
  - `/design` (`core/modes/design.md`) → In scope, Scenarios 24, 26
  - Board `transition(groom)` at groom close (`core/modes/groom.md` step 6, `core/skills/board/SKILL.md`) → In scope, Scenario 29 (groom's rule only; skill unchanged)
  - `/epic` skill status copy (`core/skills/epic/SKILL.md`) → Excluded, see Out of scope
  - `/catchup` readiness note (`core/modes/catchup.md`) → Excluded, see Out of scope
  - `/plan` (`core/modes/plan.md`) → Excluded, see Out of scope
- Test-only hits: 2 files' worth of lines (feature test plans)
- Map discrepancies: none

- Signal: groom `## Open questions` (and the `[open question]` board tag)
- Classification: Existing — functional open items gain states and an assumption; design questions stay.
- Override: none
- Search terms: `Open questions`, `open question`, `[open question]`, `functional gap`, `design question`, `design deferral`, `assumption`
- Repos searched: pai-orbit (as above) · Not reachable: none
- Concept map: no concept map found
- Consumers found:
  - `/design` reading `## Open questions` (`core/modes/design.md`) → In scope, Scenario 24
  - Groom's own board comment (`core/modes/groom.md` step 4) → In scope, Scenario 29
  - `/catchup` open-question-by-owner fallback (`core/modes/catchup.md`) → Excluded, see Out of scope
  - `/test` writing cases against acceptance criteria (`core/modes/test.md`) → Excluded, see Out of scope
- Test-only hits: 1 file
- Map discrepancies: none

- Signal: `requirements.md` as an input (sections, `REQ-`/`AC-` labels, the feature folder)
- Classification: Existing — a new file appears next to it and REQ/AC lines gain a mark.
- Override: none
- Search terms: `requirements.md`, `Acceptance criteria`, `AC-`, `REQ-`, `Scenarios in scope`, `## Scope`, `docs/features/`
- Repos searched: pai-orbit (as above) · Not reachable: none
- Concept map: no concept map found
- Consumers found:
  - `/design` (`core/modes/design.md`) → In scope, Scenario 24
  - `/build` (`core/modes/build.md`) → In scope, Scenario 25
  - `/board` Related open-story check, step 6 (`core/skills/board/SKILL.md`) → In scope, Scenario 30 (groom's side only; skill unchanged)
  - `/test` (`core/modes/test.md`) → Excluded, see Out of scope
  - `/playwright` (`core/modes/playwright.md`) → Excluded, see Out of scope
  - `/review` (`core/modes/review.md`) → Excluded, see Out of scope
  - `/epic` skill (`core/skills/epic/SKILL.md`) → Excluded, see Out of scope
  - `/process-map trace` (`core/skills/process-map/SKILL.md`) → Excluded, see Out of scope
  - `docs-writer` agent and adapter description strings (`core/agents/docs-writer.md`, `adapters/copilot/build.sh`, `adapters/codex/build.sh`) → In scope as wording updates under release work
- Test-only hits: about 53 lines across 4 files
- Map discrepancies: none

- Signal: re-entry into `/groom` on an existing feature
- Classification: Existing — groom gains a defined resume path where today it has one sentence.
- Override: none
- Search terms: `return to /groom`, `re-groom`, `regroom`, `resum`, `already groomed`, `existing requirements`, `refine existing`, `back to /groom`, `→ /groom`
- Repos searched: pai-orbit (as above) · Not reachable: none
- Concept map: no concept map found
- Consumers found:
  - `/board` Related open-story check routing changes into `/groom` (`core/skills/board/SKILL.md`) → In scope, Scenario 30
  - Copilot board-lookup preamble "prefer refining existing files" (`adapters/copilot/build.sh`) → In scope as a parity check under release work
  - Switch-out routes into `/groom` from `/test`, `/build`, `/design`, `/playwright`, `/catchup`, `/plan` → Excluded, see Out of scope
- Test-only hits: 2 lines (unrelated to groom resume)
- Map discrepancies: none

## User stories / use cases
1. As a team member, I want groom to ask who confirms decisions and whether they are here, so that it never guesses.
2. As an in-house team with the decision-maker present, I want groom to work as it does today, so that this change costs me one answer.
3. As a team member grooming alone, I want our own decisions written down with the options we weighed, so that the reasoning is not lost.
4. As a decision-maker, I want the decisions that affect me marked for my sign-off, so that I know what to look at.
5. As a team member, I want to record a question we cannot answer with what we assume meanwhile, so that work can continue.
6. As a team member, I want a question with no safe assumption to block, so that we do not build on a guess.
7. As a team member, I want third-party questions kept apart, so that the decision-maker is not asked things they cannot answer.
8. As a team member, I want to hand a question to the feature it belongs to, so that it is not decided in the wrong place.
9. As a decision-maker, I want to see what was first proposed when the team chose differently, so that I can judge the change.
10. As a team member, I want to close the first pass with a status that shows what is still pending, so that nobody reads it as agreed.
11. As a team member, I want groom to tell me plainly when the feature is not ready and who must answer what.
12. As a team member, I want the ordinary ready status when nothing is pending, so that the status means what it always meant.
13. As a reviewer, I want the close to fail when the decision record does not match the requirements, so that the record can be trusted.
14. As a team member, I want to re-run groom and see what is still waiting, so that I can chase it.
15. As a decision-maker, I want to agree to several decisions in one short message, so that validation is quick.
16. As a decision-maker, I want to change a decision and have the old one kept, so that the history is visible.
17. As a team member, I want an unclear "Change" to become an open item, so that we do not invent the decision-maker's answer.
18. As a team member, I want a change to scope or scenarios to go back through the normal gates, so that requirements are not patched around it.
19. As a designer or builder, I want to be told when a decision my work used has changed, so that I know what may be stale.
20. As a team member, I want groom to stop and ask when a reply does not fit, so that nothing is recorded on a guess.
21. As a decision-maker, I want it recorded whether I answered directly or someone relayed it, so that confirmations are traceable.
22. As a team member, I want to record an answer to an open item and have the dependent requirements re-checked.
23. As a team member, I want to add, revise or withdraw decisions later without renumbering, so that old references still work.
24. As a designer, I want to be warned which decisions are unconfirmed before I design on them.
25. As a builder, I want to accept the risk once and carry on, so that a pending checkpoint does not stop the build.
26. As a builder, I want the build to stop when the feature is not ready or the design is out of date.
27. As a user of an older feature, I want no new warnings on features groomed before this change.
28. As a team without a ticket, I want everything still written to the files.
29. As someone watching the board, I want the comment to separate open questions, checkpoints and assumptions.
30. As a team member, I want a requirement change that arrives by another route to be added to the decision record, so that the record is never partial.

## Functional requirements
Every decision behind these requirements is confirmed; see the [decision record](decision-record.md).

Entry
1. REQ-1 (Scenario 1): After the ticket and related-story gates and before Phase 1, groom asks whether the person who can confirm decisions for this feature is in the session, unless the invocation already states it.
2. REQ-2 (Scenario 1): Groom never infers presence or absence from silence; it asks again until answered.
3. REQ-3 (Scenario 2): On "present", for a feature with no decision record, groom behaves exactly as in 1.15.0 and writes no decision record.
4. REQ-4 (Scenario 3): On "absent", groom records who the decision-maker is (name or role) and who decides for the team in this session, and announces a first-pass session.

Logging and states
5. REQ-5 (Scenario 3): In a first-pass session the purpose, the scope list and each scenario are still confirmed explicitly by the team member in the session, scenarios one at a time.
6. REQ-6 (Scenario 3): Groom logs each decision the session explicitly took — the purpose, the confirmed scope list (as one decision), every exclusion (one decision each, even when not debated), each scenario exclusion, each consumer exclusion or override, each Phase 1 assumption, and each Phase 3 choice among options — with a stable ID, the options considered (at least two, or the reason only one was viable), the choice, the reason, who took it, the date, and the REQ/AC IDs it drives. It never logs a decision the session did not take, and never logs a how-question.
7. REQ-7 (Scenarios 3, 4): Each decision is classified by a two-question test. If a written source the team can cite already settles it, it is final and the source is cited. Otherwise it is a checkpoint when it (a) changes what an end user sees, can do or is told, (b) affects money, commercial, legal, compliance or privacy terms, (c) sets what is in or out of the feature or who owns something — the purpose, the scope list, every exclusion, every hand-over, (d) contradicts or extends a written source or an earlier statement by the decision-maker, or (e) would be costly or impossible to undo once built. Anything else is final. When in doubt, checkpoint.
8. REQ-8 (Scenario 4): The team may raise any decision to a checkpoint, and may not lower one the rule caught.
9. REQ-9 (Scenario 5): An open item records the question, a named owner and which side they are on (decision-maker, team, third party), the team's working assumption, the REQ/AC IDs resting on it, and the date raised.
10. REQ-10 (Scenarios 5, 6): Groom asks the team whether each assumption is safe — that is, if it is wrong the rework is limited to the listed REQ/ACs and nothing irreversible has happened. An item with no safe assumption is blocking, and no REQ or AC is written as fact on it.
11. REQ-11 (Scenario 7): A third-party open item names the third party and the team member who chases it, and is listed apart from the decision-maker's items.
12. REQ-12 (Scenario 8): A hand-over records the question, the receiving feature, why it belongs there, and what this feature assumes meanwhile. It is always a checkpoint and does not count as open here. Groom does not edit the receiving feature's documents.
13. REQ-13 (Scenario 9): When the chosen option differs from the one first proposed, the record shows both, with the reason.
14. REQ-14 (Scenarios 4–8): Every REQ and AC that rests on a pending checkpoint or a working assumption carries a visible mark in `requirements.md` naming the decision ID. Feature-wide decisions (the purpose, the scope list, exclusions) and blocking items add no per-REQ marks.

Close
15. REQ-15 (Scenario 10): At close groom writes the decision record and the reply request, and commits them in the same commit as `requirements.md`. With nothing pending there is no reply request. Nothing is written before close.
16. REQ-16 (Scenario 10): The reply request's Agree / Change blocks list exactly the pending checkpoint IDs, each with a plain-language summary; a "Questions for you" block lists the open items owned by the decision-maker. It shows third-party items for information only, can be read without the repo, and is never sent by groom.
17. REQ-17 (Scenario 10): A first-pass feature with all phases confirmed and no blocking item is marked with a first-pass ready status that shows the count of pending checkpoints and of assumption items.
18. REQ-18 (Scenario 11): A feature with a blocking open item is given a stated not-ready status; groom lists each blocker with its owner and does not suggest `/design`.
19. REQ-19 (Scenario 12): The existing status `Groomed — ready for /design` keeps its exact text and is used only when no checkpoint and no functional open item is pending. A first-pass session that ends with nothing pending still writes the decision record.
20. REQ-20 (Scenarios 10–12): Groom's output format defines where the status line sits in `requirements.md`. Existing files are not rewritten to match.
21. REQ-21 (Scenario 13): The close audit fails and returns to the relevant phase when any logged decision is incomplete (an open item or a hand-over missing one of its own fields included), any pending decision has no linked REQ/AC or reason for having none, or the marks and the record disagree in either direction: a mark in `requirements.md` names a decision that does not exist or is closed, or a REQ/AC listed under a pending decision carries no mark.

Resume
22. REQ-22 (Scenario 14): When `/groom` is run on a feature that has a decision record (pending items or not), groom reports the counts, lists what is pending, and offers to record replies. With no reply to record it changes nothing, except removing a `changed after design` suffix or logging a Related open-story change.
23. REQ-23 (Scenario 21): Presence is asked once at the entry gate and not again on resume; for a relayed reply groom asks only for the relayer and the channel. A relayed reply counts as confirmation and is recorded with who relayed it, the date and the channel. Groom does not ask for or store the raw message.
24. REQ-24 (Scenario 15): Agree marks the decision confirmed, with who and when. An explicit "agree to all" is accepted and confirms checkpoints only; open items still need an answer. A reply covering only some IDs is accepted; the rest stay pending and are listed. Silence is never agreement.
25. REQ-25 (Scenario 16): Change keeps the old decision, marked replaced, and creates a new decision under a new ID. The new decision is final when the decision-maker's note settles it, otherwise a checkpoint.
26. REQ-26 (Scenario 16): For each REQ and AC linked to a replaced decision — an answered blocking item, or an open item answered differently from its assumption, included: it is replaced and the answer gets a new ID — groom proposes retain, revise, remove or add, with wording, and changes `requirements.md` only after the team approves.
27. REQ-27 (Scenario 17): On a Change with no usable new choice, the decision is marked replaced and a new open item is created under a new ID, owned by the decision-maker; groom asks the team for a new working assumption or a blocking mark.
28. REQ-28 (Scenario 18): A Change that alters the scope list or the scenario list sends groom back to Phase 1b or Phase 2 before any requirement is touched.
29. REQ-29 (Scenario 19): When a design exists (`design.md` is present) and the resume replaced, withdrew or added a decision or changed the wording of a REQ/AC (never on an Agree-only resume), groom names the artifacts that may be stale, does not edit them, and the status shows the feature changed after design.
30. REQ-30 (Scenario 20): For an unknown ID, an already-replaced ID, or an Agree whose note adds a condition, groom reports the problem and asks the team. It never guesses.
31. REQ-31 (Scenario 21): With the decision-maker in the resume session, groom walks the pending items one at a time and records each answer. When the team says a change is its own, groom records a new team decision that stays a checkpoint and confirms nothing.
32. REQ-32 (Scenario 22): An answered open item becomes a decision — final when the decision-maker gave the answer, otherwise classified by REQ-7. An answered blocking item, or an open item answered differently from its assumption, is marked replaced and the answer gets a new ID. REQ/ACs that rested on the assumption are re-checked when the answer differs from it.
33. REQ-33 (Scenario 23): Decisions added during a resume follow the same rules. IDs are unique per feature and never reused or renumbered. A team revision of its own decision follows the replace rule. A decision no longer needed is marked withdrawn with a reason. Nothing is deleted.
34. REQ-34 (Scenarios 15–23): After a resume the status is recomputed from what is still pending.

Other modes and edge cases
35. REQ-35 (Scenario 24): At session start, before any design discussion, `/design` lists the pending checkpoints, the assumption items and any decision replaced, withdrawn or added (compared by ID) since the last design — an open item answered differently from its assumption, or a blocking item answered, included — and proceeds after one acknowledgement. When a design decision rests on a pending item, `/design` names that ID in `design.md`, and says so again when the design decision is irreversible.
36. REQ-36 (Scenario 25): `/build` lists the same items and proceeds after one acknowledgement. Its readiness gate treats tagged checkpoints and assumption items as warn-and-acknowledge; any other open question still stops the build as today.
37. REQ-37 (Scenario 26): `/build` stops when the feature is not ready, or when a decision was replaced, withdrawn or added (compared by ID) after the design — an open item answered differently from its assumption, or a blocking item answered, included — and `/design` has not been re-run, or when `design.md` has no `Decision state` line and the status carries the `changed after design` suffix, and names the mode to run. `/design` on a not-ready feature warns, points to `/groom`, and does not design the parts that rest on the blocking item.
38. REQ-38 (Scenario 27): With no decision record, or with nothing pending, `/groom`, `/design` and `/build` show no new warning and behave as in 1.15.0 — except that with a record and nothing pending `/design` still writes the `Decision state` line and the changed-after-design notices are still shown. Nothing is back-filled.
39. REQ-39 (Scenario 28): Without a ticket, or when the board cannot be read, the decision record, the reply request and the status are still written, and board steps are skipped under the existing rules.
40. REQ-40 (Scenario 29): With a ticket, the close comment lists remaining open questions, pending checkpoints and assumption items under three distinct tags, each with its owner, and its decision ID where it has one (design questions carry none). A resume that records a reply or a change posts exactly one follow-up comment listing what was confirmed, replaced or is still pending; earlier comments are not edited.
41. REQ-41 (Scenario 29): Groom calls `transition(groom)` only when the feature is marked ready, under either ready status. A not-ready close does not move the ticket and says why in one line.
42. REQ-42 (Scenario 30): When a requirement change reaches `/groom` through the Related open-story route on a feature that has a decision record, the change is logged in the record as a decision under the same rules.

Release
43. REQ-43 (all scenarios): The change ships with all five adapters rebuilt, a version bump, a migration note, updated `docs/capabilities.md` and the other docs and adapter strings that describe groom's gate or the feature folder, one ADR, and a test plan.

## Non-functional requirements
- **Adapter parity (constraints rule 6):** the full behaviour is present in all five adapters. No adapter ships the entry question without the resume path, or groom without the `/design` and `/build` warnings.
- **Backward compatibility (constraints rule 7):** features and projects from before this change behave as before with no action required. `Groomed — ready for /design` keeps its exact text and meaning.
- **Confidentiality of examples:** every example in mode text, templates, docs and the ADR is invented and generic — no real client, person, product, amount or feature name.
- **Mode discipline (constraints rule 4):** groom logs only what-and-for-whom decisions. `/design` and `/build` only read, warn and stop; they never edit the decision record or `requirements.md`. Replies are recorded only in `/groom`.
- **Single source (constraints rules 1–2):** authored once in `core/`; `dist/` changes only by rebuild.
- **Readable reply request:** plain language, understandable without the repo, answerable in one short message.
- **No silent state change:** every change of state (confirmed, replaced, withdrawn, status change) is stated in the session and visible in the committed files.
- **Low noise:** one extra question on the present path; one acknowledgement per session, not one per item, in `/design` and `/build`.

## Context
- **Ticket created after grooming.** The session was groomed without a ticket; issue #101 was created the next day (2026-12-01) at the feature owner's request. The Related open-story check was not run, and the board was not consulted beyond a read of open issue titles. No board comment or ticket move was made at close.
- **Classified as an enhancement** by the feature owner, so the capabilities registry and roadmap were not read. `docs/domain/` is empty; the "why" comes from the feature owner in the session.
- **This document is itself a first pass.** The feature owner confirmed the purpose in the session, then delegated the remaining decisions. They were taken by the session with three sub-agents (scope and scenarios, behaviour rules, consumer check) and reconciled; see the [decision record](decision-record.md). The owner confirmed all 12 checkpoints in a resume session on 2026-12-01, answering each one live, so no requirement here rests on an unconfirmed decision.
- **Origin.** The pattern comes from a grooming session run by hand without the decision-maker in the room. No content from that session appears here.
- **Today's gates this change touches:** groom Session close step 2 (blocks on any open functional gap), build's Build-readiness gate (stops on any open question in the issue body or comments), and groom Session close step 6 (moves the ticket with no prompt).
- **Status line has no defined place today.** Existing `requirements.md` files put it first, last, or nowhere. REQ-20 fixes that for new files only.
- **Dependency.** [design-phased-interaction](../design-phased-interaction/requirements.md) is groomed but not built; it changes `design.md` too. Whichever lands second must re-anchor the `/design` warning step.
- **Process maps:** none apply.

## Out of scope
Scenarios deliberately excluded:
- More than one decision-maker, each confirming different checkpoints. One decision-maker per feature; others are owners of open items.
- The decision-maker joining or leaving partway through a session. The team closes the first pass and resumes.
- Reminders, deadlines, or treating silence as agreement after a period.
- Checking that a reply really came from the decision-maker. Groom records who relayed it and when.
- The receiving feature's own groom session surfacing questions handed to it.
- Building a decision record for a feature groomed before this change.
- Saving decisions as the session goes, so an interrupted session loses nothing. Groom still writes only at close.
- A client-facing page with buttons, and sending the reply request.

Consumers found by the consumer check and excluded:
- `/epic` skill copying the status into EPIC.md — it copies whatever string it finds, so the new status appears as written. Its existing mismatches (it looks for a header status and an `Epic:` line groom does not write) are separate, earlier problems.
- `/catchup` readiness note and open-question fallback — a first-pass feature with no blocker is ready for `/design`, so its routing stays right; it will not show pending counts.
- `/plan` — routes ungroomed features to `/groom`; wording only.
- `/test`, `/playwright`, `/review` — they will work against requirements that carry the REQ-14 marks but will not warn by themselves.
- `/process-map trace` — reads step IDs only.
- Switch-out routes into `/groom` from other modes — they inherit the resume behaviour and need no change.

## Open questions
No functional open items. Design questions for `/design`:
- [ ] Where the decision record lives and how it is laid out (own file or part of `requirements.md`). This document uses a separate `decision-record.md` as a working choice. — owner: /design
- [ ] ID prefix and format; must not clash with `REQ-`, `AC-`, scenario numbers, or the `D1…` labels used for design questions in other features. — owner: /design
- [ ] Exact wording of the new status values, how counts and "changed after design" are shown, and where the status line sits. `Groomed — ready for /design` must stay byte-identical. — owner: /design
- [ ] How a REQ or AC is marked as resting on a decision, and whether a revised REQ keeps its number. — owner: /design
- [ ] Exact reply-request text, whether it is saved to a file or only shown, and how "agree to all" and conditional notes are recognised. — owner: /design
- [ ] Board tag names for checkpoints and assumption items, and how build's readiness gate tells them from other open questions. — owner: /design
- [ ] How functional open items stay visible to today's readers of `## Open questions`. — owner: /design
- [ ] How `/groom` recognises a feature as resumable, including ticket-less features, and how `/design` and `/build` detect a record and "replaced since the last design". — owner: /design
- [ ] How `/design`'s and `/build`'s own status lines carry the pending counts forward. — owner: /design
- [ ] Whether the shared rules (states, checkpoint test, tags) go in one `core/reference/` fragment, and what that means for adapter parity and `dist/` structure. — owner: /design
- [ ] Whether the Copilot adapter's "prefer refining existing files" preamble needs to match the core resume rule. — owner: /design
- [ ] Whether "withdrawn" is its own state or a variant of replaced. — owner: /design
- [ ] Version number and migration-note wording. — owner: /design

## Acceptance criteria
- AC-1 (Scenario 1): Given `/groom` with no statement about the decision-maker, the presence question appears after the ticket and related-story gates and before any Phase 1 output; an empty or off-topic reply gets the question again.
- AC-2 (Scenario 1): Given an invocation that states the decision-maker is absent, groom does not ask the presence question and asks only who they are and who decides for the team.
- AC-3 (Scenario 2): Given "present" on a feature with no record, the prompts shown and files written match 1.15.0 apart from the one entry question and the status line's defined place (first line) in newly written files (REQ-20), and no decision record exists after close.
- AC-4 (Scenario 3): Given "absent", the decision record written at close names the decision-maker and the team decider.
- AC-5 (Scenario 3): In a first-pass session, Scenario 2 is not presented until Scenario 1 has an explicit In / Out / Revise answer.
- AC-6 (Scenario 3): Every decision in the record has an ID, at least two options or a stated single-option reason, the choice, the reason, who, the date and linked REQ/AC IDs; the record contains no storage, schema or API choice.
- AC-7 (Scenario 4): The purpose, the scope list, each scenario exclusion, each consumer exclusion and each hand-over appear as checkpoints.
- AC-8 (Scenarios 3, 4): A decision that only restates a rule from a domain doc is final and cites the doc; a decision setting a user-visible threshold with no source is a checkpoint; asked to lower a rule-caught checkpoint to final, groom declines.
- AC-9 (Scenario 5): Groom does not accept an open item without an owner; it asks for a working assumption and whether it is safe, and records an assumption only after the team states or accepts it.
- AC-10 (Scenarios 6, 11): With one open item and no safe assumption, no REQ or AC states the missing answer as fact, groom lists the item with its owner, writes a not-ready status, and does not suggest `/design`.
- AC-11 (Scenario 7): A third-party item appears in its own list in the record, and in the reply request under "for information" with no Agree / Change choice.
- AC-12 (Scenario 8): After a hand-over, the receiving feature's files are byte-identical, the hand-over is listed as a checkpoint, and it is not counted among open items.
- AC-13 (Scenario 9): A decision whose choice differs from the first proposal shows both options and the reason for the change.
- AC-14 (Scenarios 4–8): Each REQ and AC resting on a pending checkpoint or assumption carries a mark naming the decision ID; those resting only on final decisions carry none, and feature-wide decisions (purpose, scope list, exclusions) and blocking items add no per-REQ marks.
- AC-15 (Scenario 10): The close commit contains `requirements.md` and the decision record together; neither is written before close.
- AC-16 (Scenario 10): The reply request's Agree / Change blocks list exactly the pending checkpoint IDs, each with a plain-language summary; a "Questions for you" block lists the open items owned by the decision-maker; and groom makes no attempt to send it.
- AC-17 (Scenario 10): With 3 checkpoints pending, 1 assumption item and no blocker, the status shows first-pass readiness with those two counts and is not the string `Groomed — ready for /design`.
- AC-18 (Scenario 12): A first-pass session that ends with every decision final writes the status `Groomed — ready for /design` exactly, and a decision record exists.
- AC-19 (Scenarios 10–12): A newly written `requirements.md` has its status line in the place the output format defines; an existing file's status line is not moved.
- AC-20 (Scenario 13): With a mark in `requirements.md` naming a decision ID that is not in the record, close fails, names the mismatch, and returns to the relevant phase.
- AC-21 (Scenario 14): `/groom` on a feature with 5 pending checkpoints reports "5 pending", lists them and offers to record replies; when the team says none has arrived, it changes nothing, except removing a `changed after design` suffix or logging a Related open-story change.
- AC-22 (Scenario 15): Given Agree for 2 of 5 checkpoints, those 2 are confirmed with who and when, 3 stay pending and are listed, and the status count drops to 3. Given "agree to all", all 5 are confirmed; "agree to all" confirms checkpoints only.
- AC-23 (Scenario 16): Given Change on a decision (an answered blocking item, or an open item answered differently from its assumption, is replaced the same way and the answer gets a new ID), the record shows the old ID marked replaced and pointing to a new, previously unused ID; groom shows a retain / revise / remove / add proposal for each linked REQ and AC, and `requirements.md` is unchanged until the team approves.
- AC-24 (Scenario 17): Given "Change" with no new choice, the decision is marked replaced and a new open item is created under a new ID, owned by the decision-maker; groom asks the team for a new working assumption or a blocking mark.
- AC-25 (Scenario 18): Given a Change that removes a scope item, groom announces a return to Phase 1b and re-confirms the scope list before editing any requirement.
- AC-26 (Scenario 19): Given a Change on a feature that has `design.md`, groom names `design.md` (and `test-plan.md` if present) as possibly stale, leaves them unmodified, and the status shows changed after design.
- AC-27 (Scenario 20): Given a reply naming an ID that does not exist, or an Agree with "only if …", groom records nothing for that ID and asks the team.
- AC-28 (Scenario 21): Presence is asked once at the entry gate and not again on resume; for a relayed reply groom asks only for the relayer and the channel; a relayed confirmation shows relayer, date and channel in the record; when the team says a change is its own, the new decision is a checkpoint and nothing is recorded as confirmed.
- AC-29 (Scenario 22): Given an answer to an open item that differs from its assumption, or an answer to a blocking item, the item is marked replaced and the answer gets a new ID; groom lists the REQ/ACs that rested on the assumption and proposes changes before editing.
- AC-30 (Scenario 23): After two resume sessions that add and replace decisions, no ID has changed number, no ID is used twice, and withdrawn and replaced decisions are still in the record.
- AC-31 (Scenarios 15–23): After a resume that clears every pending item, the status becomes exactly `Groomed — ready for /design`.
- AC-32 (Scenario 24): `/design` on a first-pass feature lists the pending items before any design option and waits for one acknowledgement; a design decision resting on a pending item names that ID in `design.md`.
- AC-33 (Scenario 25): `/build` on a first-pass feature lists pending items and continues after one acknowledgement; a tagged checkpoint comment on the ticket does not by itself stop the build, and an untagged open question still does.
- AC-34 (Scenario 26): `/build` on a not-ready feature, or on one where a decision was replaced, withdrawn or added (compared by ID) after the design — an open item answered differently from its assumption, or a blocking item answered, included — or on one whose `design.md` has no `Decision state` line while the status carries the `changed after design` suffix, stops and names the mode to run. `/design` on a not-ready feature warns, points to `/groom`, and leaves the blocked area undesigned.
- AC-35 (Scenario 27): `/groom`, `/design` and `/build` on a feature with no decision record show no pending-item warning and write nothing new.
- AC-36 (Scenario 28): In a ticket-less first-pass session the record, reply request and status are written and no board call is made.
- AC-37 (Scenario 29): With a ticket, the close comment shows open questions, checkpoints and assumption items under three distinct tags; on a post failure the error and the permission needed are shown.
- AC-38 (Scenario 29): On a ready close (either status) the ticket is moved by `transition(groom)`; on a not-ready close it is not moved and groom says why in one line.
- AC-39 (Scenario 30): A requirement change approved through the Related open-story route on a feature with a decision record appears in the record as a new decision with its linked REQ/ACs.
- AC-40 (all scenarios): Every `dist/<adapter>/` contains the updated groom, design and build text; `plugin.json` is bumped; a migration note, an ADR and a test plan exist; `docs/capabilities.md` describes the first-pass path; every example in the shipped text is invented.
