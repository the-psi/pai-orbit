**Status:** Designed — ready for /build
**Issue:** [#101](https://github.com/the-psi/pai-orbit/issues/101)
**Designed:** 2026-12-01
**Requirements:** [requirements.md](requirements.md) · **Decision record:** [decision-record.md](decision-record.md)
**ADR:** [2026-12-01-groom-first-pass-readiness.md](../../decisions/2026-12-01-groom-first-pass-readiness.md)
**Decision state:** 2026-12-01 · highest: DEC-42 · live: DEC-1…DEC-42 · pending: none · assumed: none

## Context
pai-orbit is a static content pipeline (no services, no data store). "Design" here means: how the mode text, one shared fragment, the written files and the build output fit together. No runtime code is involved. Analysis gate: no existing `docs/wip/analysis-*.md` report. The change touches no API or data-model consumer; the consumers of groom's status line and `## Open questions` were already found and sorted in the requirements' consumer check, so the blast radius is known — **proceeding without a new `/analysis`**. Constraints applied: rule 1–3 (core only, rebuild), 4 (mode discipline), 6 (parity), 7 (backward compatibility → version bump + migration note).

The thirteen open design questions from `requirements.md` are decided below. Every one is a how-question that can be changed later by editing text in `core/`, so each is decided here with a recommendation and its reason rather than put back to the owner. None is irreversible except D3 (status strings), which becomes a read-by-other-tools contract; it gets the ADR.

## Overview

```mermaid
flowchart LR
  F[core/reference/decision-states.md<br/>states, checkpoint test, marks, tags, status strings] --> G[core/modes/groom.md]
  F --> D[core/modes/design.md]
  F --> B[core/modes/build.md]
  G -- writes at close --> R[requirements.md + decision-record.md + reply-request.md]
  R -- read at start --> D
  D -- writes --> DM[design.md with Decision state line]
  R --> B
  DM --> B
  core[core/] --> build[build.sh x5 adapters] --> dist[dist/ regenerated]
```

Groom is the only mode that writes the decision record. `/design` and `/build` read it and warn.

## Decisions

### D1 — Where the record lives (open question 1)
Options: (a) `decision-record.md` beside `requirements.md` ✓ · (b) a section inside `requirements.md` · (c) under `docs/decisions/`.
Choice: **(a)**. It is the file the grooming session already produced; it keeps `requirements.md` readable; it does not mix requirement decisions with ADRs (requirements' Scope excludes replacing ADRs). The layout: header block, states legend, then one `### DEC-n — title` block per decision with *Options / Reason / Effect / Drives / State / Taken* plus, as needed, *Confirmed* (with "relayed by … via …" when relayed), *Question*, *Raised*, *Owner*, *Assumption* (open items), *Chased by* (third-party items, listed apart), *Receiving feature*, *Why handed over*, *Assumed meanwhile* (hand-overs), *Replaced by* / *Replaced on*, *Withdrawn*. The exact layout as built is in `core/reference/decision-states.md`.

### D2 — ID format (Q2)
`DEC-<n>`, numbered from 1 per feature, never reused or renumbered. It cannot clash with `REQ-`, `AC-`, bare scenario numbers or the `D1…` design labels. `DEC-1` is the purpose.

### D3 — Status values and where the line sits (Q3) — irreversible-ish, see ADR
First line of `requirements.md` for newly written files: `**Status:** <value>`. Values (the first is today's string, byte-identical):
- `Groomed — ready for /design`
- `Groomed — first pass, ready for /design (<N> to confirm, <M> assumptions)`
- `Groomed — first pass, not ready (<K> blocking)`
- optional suffix on any of them after a change that landed once `design.md` exists: ` — changed after design`

Counts: N = pending checkpoints (including pending hand-overs, which are always checkpoints); M = open items that carry a working assumption; K = blocking open items. Third-party open items count in M or K like any other open item but are never in the reply request's choices. Why a distinct string: tools that look for the exact existing string keep working, and a first-pass feature is not mistaken for an agreed one. Why not a numeric/machine format: nothing parses it today beyond a substring match for "ready for /design", which the first-pass string deliberately still contains; `/catchup` and `/epic` therefore keep routing correctly (requirements DEC-11).
Existing files are not rewritten (REQ-20); where a file has its status line elsewhere, groom edits it in place.

### D4 — Marking REQ/AC lines (Q4)
A suffix at the end of the line: `[DEC-4 pending]` for a pending checkpoint (a hand-over and a Phase 1 assumption are checkpoints), `[DEC-9 assumed]` for an open item's working assumption; several allowed. Feature-wide decisions (the purpose, the scope list, exclusions) carry no per-REQ marks; they are counted in N and shown in the reply request. When an answered open item becomes a checkpoint its `assumed` marks become `pending`. When a decision is confirmed, groom removes that mark in the same session; the record keeps the history. A revised REQ/AC **keeps its number**, so old references still work; a removed one is struck through with `(removed — DEC-n)` rather than renumbered. Why suffix: it survives copy into the board and does not change the `REQ-n (Scenario n)` prefix other modes read.

### D5 — Reply request (Q5)
Written to `reply-request.md` in the feature folder at close (REQ-15 puts it in the commit) and also shown in the session. Plain text, no repo links, one block per pending checkpoint: `DEC-n — <one-line summary> — Agree / Change`, then a "Questions for you" block with each open item owned by the decision-maker (`DEC-n — <question> — we assume: <working assumption>`, or `— no safe assumption; blocking`; they answer it rather than Agree/Change), then a "For information" list of third-party items, then one line telling the decision-maker how to reply (e.g. "Reply 'Agree to all', or 'DEC-3 Agree, DEC-5 Change: <what you want>'"). Every resume rewrites the file with what is still pending (git keeps the older versions); with nothing pending it is deleted in the same commit.
Recognition: groom reads the reply itself (no parser). It accepts "agree to all" only when the wording is unambiguous, per-ID Agree/Change, a reply covering only some IDs (the rest stay pending and are listed back), and treats a note that adds a condition ("only if…", "as long as…") as unusable → ask the team (REQ-30). Anything unclear is asked, never guessed.

### D6 — Board tags (Q6)
`[checkpoint]` and `[assumption]`, next to the existing `[open question]`, each with ID and owner: `- [checkpoint] DEC-4 <summary> — owner: <decision-maker>`. `/build`'s readiness gate is told: a comment line starting with `[checkpoint]` or `[assumption]` does not stop the build (it feeds the acknowledgement); any other open question, including `[open question]`, stops it as today. Blocking items are written as `[open question]`, so they stop the build without a new rule.

### D7 — Functional open items stay visible (Q7)
They stay in `## Open questions` as `- [ ] <question> — owner: <name> (<side>) — assumption: <text> [OPEN DEC-n]`, or `— BLOCKING [OPEN DEC-n]`. Readers of that section (design, catchup fallback, board comment) still see them. Design questions are unchanged.

### D8 — Recognising a resumable feature, and "replaced since the last design" (Q8)
- Groom, design and build find the record by path: `<docs root>/features/<feature>/decision-record.md`. The feature folder comes from the ticket/feature already resolved in the session; without a ticket the user names the feature. No file → no new behaviour (REQ-38).
- Pending counts are read from the record's header line `**Pending:** <N> to confirm (of which <H> handed over) · <M> open with assumption · <K> blocking`, which groom rewrites on every state change; readers recompute from the DEC blocks when the two disagree and say so.
- Each DEC block carries dated `Taken:`, `Confirmed:` and `Replaced on:` lines (for the human reader). `/design` writes in `design.md`, at its session close (not at start, so an abandoned run does not re-baseline), a line `**Decision state:** <date> · highest: DEC-<n> · live: DEC-… · pending: DEC-… · assumed: DEC-…` whenever a record exists (`none` for an empty list). `highest` is the largest ID in the record at design time; `live` lists the IDs not replaced or withdrawn at that time.
- **"Changed since the design" is decided by IDs, not dates** (a date-only "later than" misses a decision replaced on the day of the design). It is true when a `live` ID is now replaced or withdrawn, or the record holds an ID above `highest` (a decision added or a successor created). Agree-only resumes change no ID, so they never trigger it. An open item answered as its working assumption keeps its ID; one answered differently — or a blocking item, which had no assumption — is marked replaced and the answer is logged under a new ID (handled as a Change), so the ID check catches it. `/build` stops, naming `/design`, when it is true; `/design` re-baselines by rewriting the line. With a record but no `Decision state` line the ID check cannot run: if the status carries the `changed after design` suffix, `/build` stops and names `/design`; without the suffix it treats the design as undated and warns once instead of stopping.
- **The ` — changed after design` suffix** is added by groom only when a resume replaced, withdrew or added a decision, or changed the wording of a REQ/AC (adding, removing or re-pointing a mark is not such a change), and `design.md` exists; never on an Agree-only resume. Groom removes it at the next `/groom` run on that feature — even a run with no reply to record, which then commits `requirements.md` only and posts no board comment, but never a run that itself adds the suffix — once `design.md`'s `Decision state` shows no change since the design (`/design` has rerun), and then writes the exact ready string when nothing is pending (AC-31). `/design` and `/build` never edit the status. When the `Decision state` line exists, `/build` does not stop on the suffix alone (the ID check is authoritative); with no such line and the suffix present it stops and names `/design` — `/design` then writes the line, and the next `/groom` clears the suffix. If the suffix is present while the design is current it says so once and points to `/groom`.
- **Show-nothing condition (same in `/design`, `/build` and `reference/decision-states.md`):** nothing is shown only when there is no record, or when nothing is pending, no decision changed since the design (ID check above) and the status has no `changed after design` suffix.

### D9 — `/design` and `/build` status lines (Q9)
`/design` carries the counts and the `highest`/`live` IDs in the `Decision state` line above and mentions pending IDs next to any design decision resting on them (REQ-35). `/build` writes nothing; it states the counts in its one acknowledgement. They never edit the record or `requirements.md`.

### D10 — Shared fragment (Q10)
New `core/reference/decision-states.md`, referenced by groom, design and build as `reference/decision-states.md`. It holds: the states and their lifecycle, the two-question checkpoint test, the mark and tag formats, the status strings, the record header and block layout, and the "warn once and acknowledge" wording. Why: three modes must read the same rules; duplicating them would drift. Parity: all five build scripts already pick up every file in `core/reference/` (copy for claude-code, cursor-plugin, cursor; inline appendix for codex and copilot, the latter checked by `scripts/verify-dist.sh`). No adapter script change is needed for the fragment; `dist/` gains one reference file (or appendix) per adapter, which is additive.

### D11 — Copilot "prefer refining existing files" preamble (Q11)
It already says to refine an existing `requirements.md` in the same folder, which matches the resume rule. **Parity check only**; one clause is added naming `decision-record.md` as a file to read alongside. Mode descriptions in `adapters/copilot/build.sh` (line ~479) and `adapters/codex/build.sh` (line ~155) get a short phrase on the first-pass path.

### D12 — "Withdrawn" (Q12)
Its own state, not a variant of replaced: *replaced* points to a successor, *withdrawn* has none and carries a reason. Both are closed states, never deleted, never counted as pending.

### D13 — Version and migration (Q13)
**1.16.0** (new behaviour, additive output, no breaking structure). Bump `core/plugin.json`, `package.json`, `CLAUDE.md` header; add `README.md` note: "Migrating to v1.16.0 — `/groom` asks whether the person who confirms decisions is in the session. No action needed: features groomed before this keep working and show no new warnings; update pai-orbit to pick it up." Per constraints rule 7 the note is required because `dist/` gains a file; no re-run of `/setup` is needed.

## Mode changes (what text goes where)
- **`groom.md`**: Entry gate item 6 (presence question, after the related-story gate, skipped if the invocation states it; ask again until answered; on absent, record decision-maker and team decider); a *First-pass session* section after Session flow (what is logged in each phase, with a one-line pointer to the fragment for the test and states); a *Resume* section (read record → report counts → relayed-or-present → apply Agree/Change/open-item answers → recompute status); Session close changes: pre-flight adds a decision-record audit (REQ-21), step 1–3 readiness rule for first-pass, step 4 three tags, step 5 commits `requirements.md`, `decision-record.md`, `reply-request.md` together, step 6 `transition(groom)` only on a ready status; Output format puts the status line on line 1 of newly written files, added at close step 2 or 3 once readiness is decided (the step 0 draft has none). Resume reuses the existing phases for scope/scenario changes (REQ-28).
- **`design.md`**: new start-of-session step after the impact gate: read record, list pending/assumed/replaced, one acknowledgement; warn and point to `/groom` on not-ready without designing the blocked part; write the `Decision state` line at session close.
- **`build.md`**: readiness gate amended per D6; one acknowledgement; stop cases (not ready; replaced, withdrawn or added after design; suffix present with no `Decision state` line). Placed inside the existing "Build-readiness gate" bullet, so the build-orchestrator and security-findings paths are untouched.

## Failure modes and edge cases
- Record and `requirements.md` disagree (mark names an unknown DEC) → close audit fails and returns to the phase (REQ-21); in design/build it is reported as "record inconsistent" and treated as not ready.
- Interrupted session → nothing written (requirements out-of-scope); the team simply re-runs.
- Two feature folders matching a ticket → groom asks; never guesses.
- Dependency [design-phased-interaction](../design-phased-interaction/requirements.md) changes `design.md` too; whichever lands second re-anchors the new `/design` start step. Noted for build.
- Observability: n/a (no runtime); visibility comes from committed files and in-session statements ("no silent state change").

## Test approach
Behavioural text cannot be unit-tested, so: (1) `bash plugins/pai-orbit/build.sh` and `scripts/verify-dist.sh` must pass (parity, appendix inlining); (2) a grep check that `Groomed — ready for /design` is byte-identical in groom and every dist copy; (3) a manual `test-plan.md` walking the 30 scenarios / 40 ACs, with each step stating the prompt the mode should show; (4) a check that all examples are invented.

## Build tasks
1. Write `core/reference/decision-states.md`.
2. Edit `groom.md`, `design.md`, `build.md`.
3. Adapter strings (copilot, codex) and the copilot preamble clause.
4. Version bump, README migration note, `CLAUDE.md` header.
5. Docs: `docs/capabilities.md` (groom/design/build entries and reference list), `docs/process-and-practices.md`, `docs/getting-started.md` where they describe groom's gate or feature folder (confirm by grep).
6. Test plan `test-plan.md`; rebuild; run verify-dist; commit with the ADR.

## Open questions
None blocking. Owner for any wording change after build: feature owner via `/groom`.
