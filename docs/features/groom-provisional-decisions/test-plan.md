**Status:** Build checks run 2026-12-01 — all pass; manual walkthrough pending a human QA
**Requirements:** [requirements.md](requirements.md) · **Design:** [design.md](design.md)

Behaviour is mode text, so QA is a manual walkthrough plus build checks. All examples are invented.

## Automated / build checks
| ID | Check | Covers |
|----|-------|--------|
| T-1 | `bash plugins/pai-orbit/build.sh` succeeds for all five adapters | AC-40 |
| T-2 | `bash plugins/pai-orbit/scripts/verify-dist.sh` passes | AC-40 |
| T-3 | `grep -r "Groomed — ready for /design" plugins/pai-orbit/core/modes/groom.md` and each `dist/` groom copy: string present and byte-identical | AC-18, AC-31 |
| T-4 | `decision-states.md` present in claude-code, cursor-plugin, cursor dist; inlined in codex and copilot groom/design/build | AC-40 |
| T-5 | `plugin.json`, `package.json`, `CLAUDE.md`, README header read 1.16.0; README has the migration note | AC-40 |

## Manual walkthrough (invent a feature "export-report")
| ID | Steps → expected | Covers |
|----|------------------|--------|
| M-1 | `/groom` with no statement → presence question after ticket gates, before Phase 1; empty reply re-asks | AC-1 |
| M-2 | Invocation says "decision-maker absent" → only asks who they are and who decides for the team | AC-2 |
| M-3 | Answer "present", no record → session as 1.15.0, no `decision-record.md` | AC-3 |
| M-4 | Absent: finish all phases; record names decision-maker and team decider; scenarios confirmed one at a time | AC-4, AC-5, AC-6 |
| M-5 | Decision settled by a domain doc → final with citation; user-visible threshold with no source → checkpoint; ask to lower a caught checkpoint → declined | AC-7, AC-8 |
| M-6 | Open item without owner refused; with owner + unsafe assumption → blocking, not-ready status, no `/design` suggestion | AC-9, AC-10 |
| M-7 | Third-party item listed apart, "for information" in `reply-request.md`; hand-over is a checkpoint, receiving feature files unchanged | AC-11, AC-12 |
| M-8 | Chosen option differs from first proposal → both shown | AC-13 |
| M-9 | Marks only on REQ/ACs resting on pending/assumed decisions | AC-14 |
| M-10 | Close: one commit with `requirements.md`, `decision-record.md`, `reply-request.md`; status line first with counts (3 to confirm, 1 assumption) | AC-15–AC-17, AC-19 |
| M-11 | Purpose, scope list and every exclusion settled by a citable written source, every other decision final → exact `Groomed — ready for /design`, record still written | AC-18 |
| M-12 | Mark naming an unknown DEC → close fails and returns to phase | AC-20 |
| M-13 | Resume, 5 pending, no reply → "5 pending", nothing written | AC-21 |
| M-14 | Agree to 2 of 5 → 3 pending; "agree to all" → all confirmed; relayed reply records relayer, date, channel | AC-22, AC-28 |
| M-15 | Change → old replaced, new ID, retain/revise/remove/add proposal, file unchanged until approved | AC-23 |
| M-16 | Change without a choice → open item owned by decision-maker | AC-24 |
| M-17 | Change removing a scope item → back to Phase 1b | AC-25 |
| M-18 | Change with `design.md` present → names it stale, unmodified, status "changed after design" | AC-26 |
| M-19 | Unknown ID / "agree only if…" → nothing recorded, team asked | AC-27 |
| M-20 | Open item answered differently from assumption → affected REQ/ACs listed first | AC-29 |
| M-21 | Two resumes adding/replacing → no ID renumbered or reused | AC-30 |
| M-22 | Resume clears everything → exact ready string | AC-31 |
| M-23 | `/design` on first-pass feature → pending list, one acknowledgement, IDs named, `Decision state` line written; not-ready → warn, point to `/groom` | AC-32, AC-34 |
| M-24 | `/build` → one acknowledgement; `[checkpoint]` comment doesn't stop, untagged question does; not-ready or replaced-after-design → stops naming mode | AC-33, AC-34 |
| M-25 | Feature with no record in all three modes → no warning, nothing written | AC-35 |
| M-26 | No ticket → files written, no board call; with ticket → three tags, `transition(groom)` only on ready status | AC-36–AC-38 |
| M-27 | Related open-story change on a feature with a record → logged as a decision | AC-39 |
| M-28 | Four routing cases at the entry gate: no record/present → as before; no record/absent → first pass; record/present and record/absent → Resume, never a new first pass; presence asked once, resume asks only relayer and channel; nothing pending + Related open-story change → logged as a decision | AC-1–AC-3, AC-21, AC-39 |
| M-29 | Same-day replace: `/design` writes `Decision state` with `highest`/`live` IDs; groom replaces a live DEC the same day → `/build` stops naming `/design`; Agree-only resume → no stop, no `changed after design` suffix | AC-26, AC-34 |
| M-30 | Suffix lifecycle: added only on replace/withdraw/add/REQ-AC change with `design.md` present; after `/design` reruns, next `/groom` run removes it and writes exactly `Groomed — ready for /design` | AC-26, AC-31 |
| M-31 | Record layout carries `Chased by`, `Receiving feature`, `Why handed over`, `Assumed meanwhile`; third-party items listed apart; header and status use the same N/M/K | AC-9, AC-11, AC-12, AC-17 |
| M-32 | Confirmed scope list and every exclusion logged even if undebated; Phase 1 assumption → checkpoint, counted in N, `[DEC-n pending]`; hand-over → `[DEC-n pending]`; no per-REQ mark for purpose/scope; mark on a replaced decision fails the audit | AC-7, AC-14, AC-20 |
| M-33 | Absent decision-maker: session asks who decides for the team; present: exactly one new question, the team decider is not asked | AC-3, AC-4 |
| M-34 | Board: no ticket → no `/board` call; checkpoints/assumptions alone → close comment posted; assumption item appears once as `[assumption]`; resume posts one follow-up comment; resume with no reply → no close, comment or commit; resume close edits existing files | AC-36–AC-38, AC-21 |
| M-35 | Reply request: "Questions for you" block with question and working assumption for decision-maker-owned open items, and `no safe assumption; blocking` for a blocking one; Change without a choice → old replaced, new open item with new ID, groom asks for a new working assumption or a blocking mark and never defaults to the rejected old choice | AC-16, AC-24 |
| M-36 | Normal session (present, no record) closing with open gaps behaves as before (blocked); `transition(groom)` runs as in 1.15.0, with no readiness condition; not-ready first-pass close still commits the record, skips the board move; template has no first-pass HTML comments | AC-3, AC-36–AC-38 |
| M-37 | First-pass close with one blocking item and two checkpoints → status is `Groomed — first pass, not ready (1 blocking)` after close (step 3 skipped, not overwritten by the ready string); blockers listed with owners; no `/design` suggestion | AC-10 |
| M-38 | First-pass close with an open item (owner, side, date raised, working assumption, no choice) → audit passes; remove its owner or its `Raised` date → audit fails; a REQ listed under a pending decision's `Drives` without its mark → audit fails; record shows `Question` and `Raised` for open items | AC-6, AC-14, AC-20 |
| M-39 | Feature with ` — changed after design`, `/design` rerun, then `/groom` with no reply (pending items or none, present or absent) → suffix removed, status line edited in place, commit holds `requirements.md` only, no board comment; same run without a suffix → nothing changes | AC-21, AC-31 |
| M-40 | After `/design`, open item answered differently from its assumption → open item marked replaced, answer under a new ID, suffix added, `/build` stops naming `/design`; answered as assumed → keeps its ID, no stop; answered open item that becomes a checkpoint → `assumed` marks become `pending`, `[OPEN DEC-n]` line closed; one resume never both adds and removes the suffix | AC-26, AC-29, AC-34 |
| M-41 | Normal session (present, new file) that blocks on a functional gap → `requirements.md` has no status line; ready close → `**Status:**` is line 1; existing file with its status line elsewhere → edited in place, not moved | AC-3, AC-19 |
| M-42 | Reply covering 2 of 5 IDs → accepted, other 3 listed back; decision-maker changes an already-final decision → handled as a Change (old replaced, new ID); resume follow-up comment keeps `[checkpoint]` / `[assumption]` tags on still-pending lines; `/design` with only the suffix present says once that `/groom` will clear it | AC-22, AC-23, AC-37 |
| M-43 | Blocking item answered after a partial design: first pass closes not ready with one blocking item; `/design` warns and leaves the blocked part undesigned, writing the `Decision state` line; a resume then records the answer → blocking item marked replaced, answer under a new ID, groom proposes the REQ/ACs the answer allows and edits `requirements.md` only after approval, suffix added → `/build` stops and names `/design` | AC-29, AC-34 |
| M-44 | Stale design with no baseline: `design.md` has no `Decision state` line and the status carries ` — changed after design` → `/build` stops and names `/design`; same file without the suffix → `/build` warns once (undated design) and continues; after `/design` re-runs (line written at its session close, not by an abandoned run) the next `/groom` clears the suffix; with the line present and the design current, the suffix alone does not stop `/build` | AC-26, AC-31, AC-34 |

## Results — 2026-12-01 (automated checks)
| ID | Result | Evidence |
|----|--------|----------|
| T-1 | Pass | `build.sh` exit 0, all adapters complete; `git status` clean after rebuild, so committed `dist/` matches `core/` |
| T-2 | Pass | `verify-dist: OK — 34 prompt file(s), 5 instructions file(s)` |
| T-3 | Pass | Exact string in `core/modes/groom.md` and `reference/decision-states.md`; present in claude-code, cursor-plugin, cursor, copilot and codex groom copies (codex and copilot also in design/build) |
| T-4 | Pass | `reference/decision-states.md` in claude-code, cursor-plugin and cursor dist, identical to core; codex and copilot groom/design/build reference it inline |
| T-5 | Pass | `plugin.json`, `package.json`, `CLAUDE.md`, README header at 1.16.0; README has the v1.16.0 migration note; ADR `2026-12-01-groom-first-pass-readiness.md` and `docs/capabilities.md` updated |
| Text spot-check | Pass | `groom.md` contains presence question, `reply-request.md`, `changed after design`, handed-over state and `transition(groom)`; `design.md` and `build.md` contain `Decision state` and checkpoint handling |

Re-run 2026-12-01 after commit 28c78fc (resume records answers one at a time): T-1 to T-5 and the text spot-check pass again; rebuild leaves `git status` clean.

Re-run 2026-12-01 after commit 4b762c2 (/design and /build no longer hide a replaced decision when nothing is pending): T-1 to T-5 pass again — `build.sh` exit 0 with `git status` clean, `verify-dist` OK (34 prompts, 5 instructions), ready string present in all groom copies, `decision-states.md` identical across core and the three file-copy dists, version 1.16.0 everywhere, migration note present. Text check for M-23/M-24: `design.md` keeps the replaced-since-design listing when nothing is pending; `build.md` shows nothing only when nothing is pending, nothing replaced since the design's `Decision state` line and no `changed after design` suffix. (Detection has since moved from that line's date to its IDs — see M-29.)

Re-run 2026-12-01 after the PR-review rework (design D8 ID-based change detection, routing, counts, record fields, board rules, regression scoping): T-1 to T-5 pass (`build.sh` exit 0, `verify-dist` OK with 34 prompts and 5 instructions files, ready string intact in groom); M-28 to M-36 added for the new text.

Re-run 2026-12-01 at dbd1197 (factory test stage): T-1 to T-5 pass again — `build.sh` exit 0, `git status` clean after rebuild, `verify-dist` OK (34 prompts, 5 instructions), ready string in 6 groom copies, `decision-states.md` identical across core and the three file-copy dists, version 1.16.0, migration note present; text spot-check of `groom.md`, `design.md`, `build.md` passes. No failures.

Re-run 2026-12-01 at fbc6725 (review round 1; automated checks only): T-1 to T-5 pass — `build.sh` exit 0, `git status` clean after rebuild, `verify-dist` OK (34 prompts, 5 instructions), secret-scan test exit 0, ready string in core `groom.md` and 6 dist groom copies, `decision-states.md` identical across core and the three file-copy dists and inlined in 3 codex and 3 copilot files, version 1.16.0, migration note present.

Re-run 2026-12-01 at da6af7d (review round 2; automated checks only): T-1 to T-5 pass with the same results — `build.sh` exit 0, `git status` clean after rebuild, `verify-dist` OK (34 prompts, 5 instructions), secret-scan test exit 0.

Re-run 2026-12-01 for the review round 3 commit (build stops on a stale design without a baseline, wording; automated checks only): T-1 to T-5 pass — `build.sh` exit 0, `verify-dist` OK (34 prompts, 5 instructions), secret-scan test exit 0, ready string in core `groom.md` and 6 dist groom copies, `decision-states.md` identical across core and the three file-copy dists, version 1.16.0; the rebuild changed only the groom, design, build and `decision-states.md` copies in `dist/`. The new "no `Decision state` line and the suffix → `/build` stops" sentence is present in all five bundles (claude-code 1 file, cursor-plugin 1, cursor 1, copilot 3, codex 3). M-44 added; manual cases not run.

## Not executed
M-1 to M-44 are interactive mode walkthroughs and need a person to run a live `/groom`, `/design` and `/build` session. They are not run here and no AC is claimed verified by them. AC-1 to AC-39 are covered by the M cases as mapped above; AC-40 is covered by T-1, T-2, T-4 and T-5.

## Sign-off
- [x] All acceptance criteria mapped to a test case
- [ ] Manual checklist (M-1 to M-44) executed
- QA: pending

