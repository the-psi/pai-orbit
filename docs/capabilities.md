# Capabilities

Reference for every mode, skill, and agent in pai-orbit.

**Tool Support**: pai-orbit works with Claude Code (full fidelity), Cursor (plugin), GitHub Copilot (instructions), and OpenAI Codex CLI (experimental).

---

## Adapter parity matrix

pai-orbit is a plugin marketplace with per-tool adapters. Each adapter compiles a common core into that tool's native primitives. Below is the current state:

| Adapter | Support level | Skills | Hooks | Subagents | Slash-command modes | Notes |
|---------|---------------|--------|-------|-----------|--------------------|-------|
| **Claude Code** | Full (canonical) | Native | Native (auto-active) | Native | `/build`, `/design`, `/plan`, ... | Reference implementation. Everything else is measured against this. |
| **Cursor (plugin)** | Full | Native | `beforeShellExecution` / `afterFileEdit` | Cursor subagents | `/build`, `/design`, ... as commands | See [docs/cursor-plugin-install-and-usage.md](cursor-plugin-install-and-usage.md). |
| **OpenAI Codex CLI** | Full (near-parity) | Native (`.agents/skills/`) | Native (manual `/hooks` trust) | Native TOML (`.codex/agents/`) | Explicit `$mode-name` only (`/plan`, `/review` renamed to `$orbit-plan`, `$orbit-review` to avoid Codex built-ins) | See [docs/codex-install-and-usage.md](codex-install-and-usage.md). Requires Codex CLI v0.144.6+. |
| **Cursor (legacy)** | Lossy | Concatenated skills.mdc | Not supported | Not supported | Rule documents only | Use only if Cursor plugin format is unavailable. |
| **GitHub Copilot** | Lossy | Reference text only | Not supported | Not supported | Reference text only | `.github/copilot-instructions.md` bundle. |

---

## Modes

Modes are entered with a slash command. They change Claude's headspace and output destination for the session. Switch explicitly when the work type changes.

### `/domain` — Domain Mode

**Headspace:** Domain knowledge production  
**Reads:** Domain expert input, existing docs/domain/  
**Writes:** docs/domain/*.md  
**Switch to:** `/groom` when knowledge informs a feature, `/design` when it informs architecture, `/process-map` when a multi-party process needs its to-be shape drawn

Distinguishes established knowledge, working hypotheses, and unknowns. Does not implement.

---

### `/ux` — UX Mode

**Headspace:** User experience and flow design  
**Reads:** CLAUDE.md, docs/features/ (existing), docs/domain/  
**Writes:** docs/features/*/ux.md  
**Switch to:** `/domain` for unresolved domain questions, `/groom` to formalise requirements, `/design` when ready for technical design

Leads with the user's goal and context before discussing interface. Describes flows in steps (what the user sees, does, and what happens next). Uses ASCII or Mermaid diagrams. Does not design the technical implementation.

---

### `/groom` — Groom Mode

**Headspace:** Feature requirements  
**Reads:** CLAUDE.md, docs/domain/, docs/features/ (existing), docs/epics/, ux.md; task board for ticketed story checks; for new-feature issues also docs/domain/product-capabilities.md and docs/plans/
**Writes:** docs/features/*/requirements.md  
**Switch to:** `/domain` for unresolved expert knowledge, `/design` when ready, `/plan` for priority decisions

Before Phase 1, an entry gate resolves the session's ticket number: checks context for one already referenced, otherwise asks the user directly and waits for an answer. For ticketed sessions, Groom checks open stories for requirement changes, overlaps, or duplicates before drafting and pauses for the developer to classify plausible matches. Standalone/exploratory grooming with no ticket requires an explicit, confirmed opt-out — never inferred from silence. A resolved ticket becomes the parent board issue used later for posting open questions and offering a column move; an opted-out session skips those two steps.

Runs in three gated phases with explicit transitions, with a scope gate (Phase 1b) closing Phase 1. **Phase 1** classifies the issue first (new feature vs bug/small enhancement, from labels or by asking), reads product context to match — always CLAUDE.md, domain docs, `ux.md` and the parent epic; for new features also the capabilities registry (`docs/domain/product-capabilities.md`, falling back to `docs/features/*`) and both roadmap sources — then reasons about the *why* **before** drafting anything, asking direct why-questions when context is sparse and offering a stated-assumption-vs-open-question choice when it is genuinely undocumented. Overlaps and conflicts name the specific epic, feature, plan file, or board item and block until resolved. **Phase 1b** produces a discrete list of what will be changed or newly implemented and requires explicit confirmation. **Phase 2** opens with a **consumer check**: groom names each signal the change touches and classifies it New / Existing / Unclear (Unclear runs the check; only Unclear may be overridden, with a recorded reason). For Existing or Unclear signals it searches every locally reachable declared repo (the `CLAUDE.md` Sub-projects table merged with `docs/architecture/system.md` services) for other consuming surfaces, using casing variants, derived names and aliases, and reads the optional concept map `docs/domain/concept-consumers.md` (table: `| Concept | Aliases | Consumer | Repo |`, one row per consumer) — taking the union with the code search, flagging discrepancies by direction, and never editing the map. Each consumer found becomes a candidate scenario; a visible `🔎 Consumer check` outcome line is shown every session, unsearchable code is stated and asked about (never "none found"), and the result is recorded under `## Consumer check` in `requirements.md`. It is a completeness check, not a breakage assessment. Phase 2 then confirms each scenario in scope with examples (granularity: distinct if acceptance criteria differ); **Phase 3** analyzes requirements with traceability mapping. Roadmap precedence is per-field — board for status/ownership/existence, `docs/plans/*.md` for sequencing rationale; an unreachable board degrades to plans-only with the caveat recorded, never a failed phase. Reads `docs/architecture/constraints.md` at session start when present. Session-close pre-flight blocks groomed status if purpose, scope, scenarios, or the consumer-check record are incomplete; new scenarios in Phase 3 return to Phase 2. Scopes to minimal deliverable. Captures open questions with owners. Does not design solutions.

---

### `/arch` — Architecture Mode

**Headspace:** System-wide structure — services, boundaries, data flow, constraints  
**Reads:** CLAUDE.md, docs/architecture/, docs/decisions/, docs/domain/, docs/processes/, docs/features/*/ux.md, system_docs_repo (if configured)  
**Writes:** docs/architecture/system.md, docs/architecture/constraints.md, docs/architecture/stack.md, docs/architecture/drivers.md, docs/decisions/YYYY-MM-DD-*.md, docs/wip/arch-validate-*.md, CLAUDE.md → ## Architecture  
**Switch to:** `/design` for feature-level technical decisions, `/build` when ready to implement

Five sub-modes:
- `/arch define` — greenfield: decide the architecture in confirmed phases — drivers (measurable quality scenarios, constraints, team capability) → system context (people and external systems, derived from process-map lanes and UX roles) → decomposition (domain language + process lanes, per `reference/architecture-decomposition.md`) → architectural style (deployment topology, interaction style, internal structure, scored against ranked drivers from `reference/architecture-styles.md`, recorded as an ADR) → structure → constraints and fitness functions → stack → risks. Records the inputs it was derived from
- `/arch init` — existing codebase: guided interview to declare services, communication, data stores, constraints, and trust boundaries for the first time
- `/arch view` — render a summary of the current declaration (no writes)
- `/arch update` — amend the declaration when structure changes, or when an upstream input changed since the architecture was derived (process map, UX, domain, drivers); assesses impact per change and creates an ADR for decision changes
- `/arch validate` — compare recent code changes against the declaration; checks fitness functions; classifies findings as constraint violations (blocking), ADR conflicts (blocking), unrecorded evolution (advisory), or upstream drift (advisory); writes `docs/wip/arch-validate-<date>.md`

`constraints.md` is the enforcement contract — `/build` reads it before generating code; `/review` checks every diff against it.

---

### `/design` — Design Mode

**Headspace:** Technical trade-offs  
**Reads:** CLAUDE.md, docs/architecture/, docs/features/, docs/decisions/, docs/domain/; task board for ticketed design
**Writes:** docs/features/*/design.md, docs/decisions/YYYY-MM-DD-*.md  
**Switch to:** `/groom` for unclear requirements, `/arch` for system-level boundary changes, `/build` when ready to implement

Before design discussion for ticketed work, checks open stories for requirement changes, overlaps, or duplicates and pauses for the developer to classify plausible matches. No implementation. Reads `requirements.md`'s open questions as a starting point, not a boundary — designs the feature comprehensively, surfacing decision areas grooming never raised. Drives the session in small interactions, one decision area at a time (mirroring `/groom`'s phased flow): presents 2–3 options with tradeoffs, recommends, and gets the user's pick before moving on. Flags irreversible decisions. Reads `docs/architecture/constraints.md` — design options that violate a constraint are flagged explicitly. Uses Mermaid diagrams. Ends every session by listing open questions with owners.

---

### `/build` — Build Mode

**Headspace:** Implementation  
**Reads:** CLAUDE.md, docs/features/, docs/decisions/; task board for ticketed builds
**Writes:** Code (in sub-repos), docs/domain/product-capabilities.md  
**Switch to:** `/design` for non-trivial design questions, `/groom` for unclear requirements, `/plan` for priority questions

Before branch setup and code edits for ticketed work, checks open stories for requirement changes, overlaps, or duplicates and pauses for the developer to classify plausible matches. Reads CLAUDE.md and relevant docs before starting. Checks the task board. For builds over 3 files the primary agent orchestrates parallel code / tests / docs streams (per repo; dependent tasks in order, independent tasks together, change reports reconciled at each layer, one verification run after merge); ≤ 3 files run without an orchestrator. Works on every adapter, within each tool's agent cap (excess tasks wait; tools without parallel agents run the same order sequentially). Before switching modes mid-session, saves a handoff note to `docs/wip/session-capture-<date>.md`. After shipping: moves the board item via `/board` `transition(build)` (does not close it — the issue closes on merge), creates issues for newly discovered tasks, updates product-capabilities.md, records design choices as ADRs.

**Security findings:** given a security findings file (a security assessment report, or a `.xlsx` / `.csv` tracker of security findings; it asks first if unclear), `/build` triages each against the code, asks the owner once to confirm the plan, fixes by root-cause group on a branch with a PR, with an attack test per `code`-lane finding (failing before, passing after) and the suite run after each group, marks fixes that change login, access or tokens `Fixed - owner review required`, lists ops work (credential rotation, history purge) as a checklist, and writes results to a **copy** of the tracker. Working files go to `docs/wip/security-fix-<date>/`. The rules, and a bundled `secret_scan.py` that checks produced files and the staged diff (including `.xlsx`, `.docx`, `.pptx` and other binary files) for leaked secret values without printing them, and reports content it knows it could not read instead of calling it clean (its known blind spots are listed in the script), live in `core/reference/security-findings.md`.

Usage: `/build Goal: fix the findings in <path-to-findings.xlsx or .csv>`. Add "fix everything, don't ask" to skip the confirmation; the plan is still written to `triage.md`, and the owner confirms it in the PR review. Afterwards, complete `ops-actions.md` (e.g. rotate leaked keys) and run `/review security` in a fresh session (or have a person review); findings stay "Fixed - pending verification" until then, and the PR is not merged until the owner approves the fixes listed under "Do not merge" and the independent review passes. Working files stay uncommitted unless the owner says so.

---

### `/plan` — Plan Mode

**Headspace:** Roadmap and prioritisation  
**Reads:** All docs, task board state  
**Writes:** docs/plans/*.md, board card moves  
**Switch to:** `/groom` for ungroomed features, `/design` for technical uncertainties

Presents 2–3 options before recommending. Grounds recommendations in shipped capabilities and actual blockers. Does not close board items autonomously.

---

### `/catchup` — Catchup Mode

**Headspace:** Session-start orientation — read-only  
**Reads:** CLAUDE.md, `.claude/rules/`, `.claude/pai-orbit-config.md`, `.claude/team.md`, docs/architecture/, docs/decisions/, docs/plans/, docs/epics/, docs/domain/, docs/wip/session-capture-\*.md, git history, task board (via `/board`), PRs (via `/git`)  
**Writes:** Nothing — briefing is printed to the conversation  
**Switch to:** `/build` when the developer picks an item, `/groom` if it is ungroomed, `/design` if it has open design questions, `/plan` if priorities need rework

Orients both Claude and the developer at the start of a session. Three phases: silently read the project baseline; report the project pulse (merges to the main branch, open and recently merged PRs, notable ADRs — last 7 days); then identify the developer from git identity + `team.md`, list their recent work, their open PRs, reviews waiting on them, items assigned to them on the board (falls back to `docs/plans/` + `docs/epics/` and says which source it used), and anything in flight. Ends with a ranked "suggested next" — finish in-flight PRs, unblock teammates' reviews, resume the last session capture, then sprint/priority/unblocked/smallest — and stops. Never creates a branch or starts work. Variants: `/catchup yesterday`, `/catchup me`.

---

### `/data` — Data Mode

**Headspace:** Data exploration and analysis  
**Reads:** CLAUDE.md (schema, access patterns), database  
**Writes:** docs/reports/*.md  
**Switch to:** `/domain` for domain interpretation, `/groom` for feature implications

Shows query before running. Prefers read-only. Flags data quality issues explicitly.

---

### `/setup` — Setup Mode

**Headspace:** Project configuration  
**Reads:** Repo root (stack detection), live board API  
**Writes:** `.claude/pai-orbit-config.md`, `.claude/team.md`, `CLAUDE.md` stub, `.claude/agents/<service>-builder.md`, `.claude/hooks/*.sh`, `.claude/settings.json`, docs scaffold  
**Switch to:** `/arch init` when setup is complete

Discovers repo structure and tech stack, asks targeted questions in one block, queries the live board API for actual column/label taxonomy and IDs, proposes and confirms a mode→column map (`## Mode transitions`), generates all config and scaffold files. Creates and validates `.claude/hooks/` with all safety hooks wired into `.claude/settings.json`. Re-run when the stack or team changes significantly.

---

### `/test` — Test Mode

**Headspace:** QA and test planning  
**Reads:** docs/features/\*/requirements.md, CLAUDE.md, docs/decisions/; task board for ticketed test planning and execution
**Writes:** docs/features/\*/test-plan.md, docs/wip/test-failure-\*.md  
**Switch to:** `/build` for code bug fixes, `/groom` for requirements gaps, `/design` for architecture issues

Before reading ticketed requirements as current or preparing/running tests, checks open stories for requirement changes, overlaps, or duplicates and pauses for the developer to classify plausible matches. Reviews a feature's requirements for testability, produces a structured test plan with test cases (happy path, edge cases, failure paths), maps each acceptance criterion to a test case ID, and distinguishes automated vs manual coverage. Runs a release readiness check. When a test run fails, classifies the failure (code bug / requirements gap / test setup) and hands off to `/build` or `/groom` with a failure doc as context.

---

### `/playwright` — Playwright Mode

**Headspace:** Test automation  
**Reads:** docs/features/\*/test-plan.md, docs/features/\*/requirements.md, CLAUDE.md, docs/decisions/  
**Writes:** The project's e2e directory only (specs, Page Objects, fixtures, e2e config) — never app code or docs  
**Switch to:** `/build` for product bugs (developer fixes), `/test` for plan gaps, `/groom` for requirements gaps

Implements Playwright automation from a generated test plan — the automation counterpart of `/build` for test work. Generates specs (via Playwright MCP when available), one `test()` per automated case in Arrange–Act–Assert form, titled `[ticket·AC-k][TC-ID]`, using Page Objects, saved `storageState` sessions, per-test unique data, and hard assertions only. Classifies failures as test bug (fix in spec), product bug (report, never fix), or harness gap (report as blocked). Enforces a write boundary: the e2e directory only.

---

### `/review` — Review Mode

**Headspace:** Code review  
**Reads:** Branch diff, CLAUDE.md, docs/architecture/constraints.md, docs/decisions/, docs/features/\*/  
**Writes:** docs/wip/review-\*.md, docs/wip/security-review-\*.md  
**Switch to:** `/build` for fixes, `/design` for architecture decisions

Sub-modes and targets:
- `/review` — full review: architecture conformance against `constraints.md`, conventions from CLAUDE.md, requirements match, safety. Runs the security pass automatically when the diff touches auth, routes, input, uploads, outbound calls, logging, CI/CD or IaC, or adds or changes secrets or credentials — no flag needed
- `/review security` — security-focused pass: OWASP checklist (injection, auth incl. JWT config, authorisation incl. role guards on every changed route and API version, business logic, secrets, input validation incl. mass assignment and uploads, SSRF and deserialization, API hardening, client-side, logging, CI/CD and IaC, dependencies, cryptography, cloud/IAM), with the LLM first filtering the checklist to what applies to the diff and showing you a short tick-list. Live verification is one item on it: it runs every check a running app can answer (auth required, role guard, token lifetime, field exposure, verbose errors, injection differential on GET parameters, headers and CORS) on the changed routes only, against a local instance with throwaway accounts — rules in `core/reference/live-verification.md`, run only after a yes. Critical and High findings block merge.
- `/review full` — both passes, always
- `/review <PR number | PR URL>` — review that specific PR (looked up across the repos of the setup; never guessed from the current branch)

Produces sign-off documents the architect or tech lead can reference as an approval record.

---

### `/release` — Release Mode

**Headspace:** Deployment  
**Reads:** `.claude/pai-orbit-config.md → ## Deploy`  
**Writes:** Deployment outputs (stdout); no doc writes  
**Switch to:** `/test` before deploying if tests haven't run, `/build` if a fix is needed, `/incident` if a post-deploy outage occurs

Guided deployment with preflight (auth check, project guard, dirty working tree check, test confirmation) and post-deploy health check verification. Deploys multi-service projects in dependency order. Stops on first failure — never silently continues.

---

### `/incident` — Incident Mode

**Headspace:** Production incident response  
**Reads:** Error logs, git log, board state  
**Writes:** docs/wip/postmortem-\*.md  
**Switch to:** `/build` for fast-path fix, `/review` for fast-path approval, `/release` for fast-path deploy

Production fast-path: triage → BUILD → REVIEW → RELEASE → post-mortem. Bypasses GROOM and DESIGN for speed. Use only when something is broken in production right now. P1/P2 incidents require a post-mortem with timeline, root cause, fix, and follow-up items.

---

### `/suggest-skills` — Suggest Skills Mode

**Headspace:** Harness improvement  
**Reads:** CLAUDE.md, git log, docs/wip/ session captures, docs/ops/, existing .claude/skills/  
**Writes:** `.claude/skills/<name>/SKILL.md` (on scaffolding request)  
**Switch to:** N/A — session ends after scaffolding

Extends Claude Code's built-in suggest-skills capability with project-specific pattern analysis. Scans git log commit types, session captures, and ops docs for recurring, multi-step, error-prone workflows. Scaffolds selected skills using `templates/skills/domain-operational.template.md`.

---

## Skills

Skills are invoked with a slash command and perform a defined operation.

### `/epic`

Epic lifecycle management — create, load, update, and list epics in `docs/epics/`. An epic is a container for related features sharing a goal and success metric.

- `/epic create <name>` — scaffolds `docs/epics/<name>/EPIC.md` from template, prompts for owner and summary, then opens a board item via `/board`
- `/epic load <name>` — reads the epic, scans `docs/features/` for linked features, and refreshes the Features table
- `/epic update <name>` — reviews session history, proposes a diff, writes on confirmation
- `/epic list` — prints all epics with Status, Owner, and Last Updated

Features link to an epic via the `## Epic` field in `requirements.md`. `/plan` reads `docs/epics/` for multi-feature sequencing.

---

### `/git`

Git operations following the project's configured branching model. Covers commit conventions, branch naming, PR process, PR listing (open and recently merged), and safety rules (no force-push, no bulk staging, no hook bypass). Reads from `.claude/pai-orbit-config.md → ## Git`.

---

### `/board`

Task management — scan open stories for requirement changes, overlaps, and duplicates before creating stories or starting/resuming ticketed workflows; create issues, move cards, assign work, and close on ship. Records scan checkpoints in stable per-board, per-ticket files and resumes incrementally when the board supports a reliable complete query, otherwise running a full scan. Reports candidate status, assignee, evidence, requirement delta, impacted acceptance criteria, and confidence. For confirmed requirement changes, routes to `/groom` to propose exact acceptance-criteria edits classified as retain, revise, remove, or add; waits for developer approval before updating tickets or linking/commenting. Also exposes `transition(mode)` (with `resolve_ticket()`): at close-out `/groom`, `/design`, `/build` and `/review` call it to move their ticket to the column mapped in `.claude/pai-orbit-config.md → ## Mode transitions` (written by `/setup`) — never backwards, never to Done from review, `no move` and missing-map cases reported in one line. Only these four modes move the ticket automatically; `/ux`, `/test`, `/arch` and `/domain` still offer the move and wait for confirmation. Reads board config from `.claude/pai-orbit-config.md → ## Agile Board` and team roster from `.claude/team.md`. Supports GitHub Issues, GitHub Projects v2, Linear, Jira, GitLab, and Azure DevOps.

---

### `/analysis`

Change impact and dependency analysis — assess the blast radius of a proposed change before building, or evaluate the effect of a shipped change after the fact. Classifies each consumer as owned, external, or cascading. Produces `docs/wip/analysis-<slug>-<date>.md` with a migration path recommendation.

---

### `/data-model`

Schema reference and change management — read the current schema for any table, propose new columns or tables, draft migrations with rollback, and assess query/API impact. Documents schema decisions as ADRs. Enforces safety rules: no dropping columns without deprecation, no NOT NULL without default or backfill, no editing applied migrations.

---

### `/process-map`

To-be business process modelling — true swimlane diagrams (roles, teams, and systems as lanes; phases as columns) as a high-level solution blueprint for process-driven systems (back-office, multi-party workflows, integrations). Reads existing `docs/domain/` and `docs/architecture/system.md` rather than re-interviewing. A JSON spec per process (`docs/processes/specs/<slug>.json`) is the source of truth; the vendored renderer `docs/processes/_render/swimlane.py` (Python 3, standard library) validates it and generates the SVG, a Mermaid preview, the step table with permanent step IDs (e.g. `OTC-3`), and `docs/processes/INDEX.md`. Steps carry Agreed / Proposed / Open confidence, shown in the border style.

- `/process-map create <name> [source]` — extracts hierarchy, trigger, outcome, and lanes from domain docs, confirms them, walks the happy path and exceptions, then derives solution implications: integration points (→ `/design`), architecture gaps (→ `/arch update`), automation points, and feature slices (→ `/groom`)
- `/process-map update <name>` — proposes a numbered diff; retires steps instead of renumbering
- `/process-map trace <name>` — read-only: which features cite which step IDs, and which steps nothing implements

`/groom` cites the step IDs a feature implements; `/design` treats system-lane hand-offs as integration points; `/arch` treats `new` system lanes as architecture gaps.

---

### `/simplify`

Code simplification pass — reviews recently changed code for over-engineering, dead code, unnecessary abstractions, and duplication, then fixes what's found. Runs the test suite after to confirm no behaviour change. Reports a summary of what was removed and why.

---

### `/security-scan`

Whole-repository security assessment — runs an adaptive set of parallel subagents (dependencies per ecosystem with native audit plus OSV.dev cross-check, app code, CI/CD, IaC, secrets sweep; an extended tier adds auth, upload, business logic, client, data, and live DAST against an authorized target) and consolidates one severity-ranked report. Findings are CONFIRMED or PLAUSIBLE, each with `file:line`; the report also lists what passed and what was out of scope. Deep reviews add an adversarial verification wave and a mandatory self-audit. Output goes to `security-assessment/` in the target project (`FINDINGS.md` as source, rendered to HTML/PDF with Playwright). Broader than `/review security`, which checks only a branch diff (and live-checks only the routes that diff changed, on a local instance).

---

### `/security-scan-retest`

Remediation validation — checks a dev team's fix tracker against the original assessment report, the current code, and non-destructive live re-tests on a test environment. Gives each finding a verdict (fixed — live confirmed / code only, partially fixed, still vulnerable, mitigated not resolved, inconclusive, open) backed by verbatim code quotes or live observations. Live HTTP requests are made one at a time by the orchestrator, never by subagents. Produces technical and plain-English reports, a rebuttal report if findings are disputed, and a stakeholder email (PDFs via `wkhtmltopdf`).

---

## Agents

Agents are spawned by modes (primarily `/build`) for parallel work across repos and code / tests / docs streams; the primary agent spawns them directly (no nesting).

### `docs-writer`

Writes and updates documentation. Knows the docs directory structure. Supports local write and outbound sync to Confluence/Notion via MCP. Does not modify `docs/ops/` without explicit instruction.

---

### `cross-repo-impact`

Read-only. Given a proposed change (endpoint removed, type renamed, interface altered), searches all configured repos for usages and classifies each as breaking, compatible, or unknown. Returns `file:line` locations.

---

### Stack agents (generated by `/setup`)

One agent per service, generated from the templates in `templates/agents/`. Each agent:
- Works only inside its service directory
- Reads the service's CLAUDE.md before starting
- Runs the service's test suite before claiming completion
- Does not touch other repos

Available templates: FastAPI, Next.js, Django, Express/Node, React/Vite, Infrastructure/IaC, generic.

---

## Hooks

Hooks run automatically on tool events.

### `arch-drift-guard.sh` (PostToolUse, async)

Fires after Edit/Write on structural files (`docker-compose.yml`, `package.json`, `go.mod`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `fly.toml`, `main.py`, `index.ts`, etc.). Prints a one-line advisory: "Consider running `/arch validate` after this session to check architecture alignment." Never blocks.

---

### `bash-guard.sh` (PreToolUse)

Blocks force-push, bulk git staging, hook bypass (`--no-verify`), and destructive `rm` on root/home. Project-specific blocks can be added at the bottom of the script.

### `lint-python.sh` (PostToolUse, async)

Runs `ruff check` on any `.py` file after Edit/Write. Advisory only — never blocks. Fails open if ruff is not installed.

### `lint-ts.sh` (PostToolUse, async)

Runs `eslint --max-warnings 0` on any `.ts` or `.tsx` file after Edit/Write. Advisory only — never blocks. Fails open if eslint is not available.

---

## Agentic Factory

The factory is not a mode, skill, agent or hook, and it is not part of the plugin. It is a separate
service in `factory/` that runs the modes above with no person at the keyboard, on a server or in
Docker. It is Claude Code only. Full guide: [`factory/README.md`](../factory/README.md).

**Status:** first version, proposed. Proven on a local board with the real Claude CLI and with
simulated agents; not yet run against GitHub. See
[`docs/features/agentic-factory/test-plan.md`](features/agentic-factory/test-plan.md).

**What it does:** picks up tickets labelled `factory-ready`, then runs `/groom`, `/design`, `/build`,
`/test`, optionally `/playwright`, and `/review`, opens a pull request, merges after a person
approves, and runs `/release` after a person approves. When a mode would ask a question, the factory
posts it on the ticket and waits.

**What it never does without a person:** merge, and release. These two gates cannot be switched
off. Two more gates, after requirements and after design, are optional.

**What it does not run:** `/ux`, `/domain`, `/arch`, `/setup`, `/incident`, `/data`, `/process-map`,
`/epic`. A ticket that needs one of these is escalated as a question or declined.

**How it reuses the modes:** it loads `plugins/pai-orbit/dist/claude-code/` unchanged and appends one
instruction file, `factory/contract/unattended.md`. No mode text is copied.

```
node factory/bin/factory.js preflight     check the setup
node factory/bin/factory.js run           start and keep polling
node factory/bin/factory.js status        what every ticket is doing and what it has cost
```

