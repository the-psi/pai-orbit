# pai-orbit · v1.16.0

A structured developer methodology harness for Claude Code, Cursor, GitHub Copilot, and OpenAI Codex (beta) — installed as a plugin in Claude Code and Cursor, and with one command for Copilot and Codex.

pai-orbit gives your project a shared vocabulary for how work gets done — distinct modes for building, designing, planning, and exploring data; operational skills for git, task management, and deployment; and a first-time setup that generates everything project-specific from a short conversation.

> **This repository is a Claude Code marketplace.** The pai-orbit plugin lives at [`plugins/pai-orbit/`](plugins/pai-orbit/). The marketplace currently lists this one plugin; additional plugins can be added alongside it.

## What it is

Software teams waste context constantly: half-designed features get built, build sessions derail into planning debates, agronomic (or domain) questions get answered with guesses. pai-orbit imposes a light discipline: **each slash command puts Claude into a distinct headspace with a defined output destination.** Switching is explicit. Outputs are saved. Nothing important lives only in a conversation.

```
Session start
/catchup         → read-only briefing — what the team shipped, open PRs, what's assigned to you, what to pick next

Backlog
/arch            → architecture declaration — produces docs/architecture/ (system, constraints, stack)
/domain          → domain knowledge — produces docs/domain/
/ux              → user flow and layout design — produces docs/features/*/ux.md

Sprint — recommended order for a new feature
/groom           → feature requirements — produces docs/features/*/requirements.md; asks for a ticket number,
                   reasons about product context, confirms scope, then scenarios → requirements; readiness gate
                   blocks /design until functional gaps are closed; at session close: posts open questions to
                   board, commits file, offers card move and push
/test (write)    → draft test cases from requirements before any code is written — produces docs/features/*/test-plan.md
/design          → technical trade-offs — produces docs/decisions/ and docs/features/*/design.md
/build           → implementation — sets up a branch first; builds only groomed, design-resolved issues;
                   reads docs and constraints, checks task board, ships
/test (run)      → execute test plan; log failures to docs/wip/
/build           → fix logged bugs; repeat test → build until clean
/test (verify)   → final verification pass; confirm all acceptance criteria are met
/review          → code review — checks diff against constraints, CLAUDE.md, ADRs, requirements
/review security → OWASP Top 10 security pass — injection, auth, authz, secrets, input, deps, crypto, cloud/IAM

Release
/release         → guided deployment with preflight checks and post-deploy health verification

Production fast-path
/incident        → triage → BUILD → REVIEW → RELEASE → post-mortem

Hand-off / issue response
check issue      → read response or reviewer feedback
/design          → revise approach if needed — updates design.md or creates a new ADR
/build           → implement the change
/test            → run relevant test cases; log any failures
/release         → ship once the test pass is clean

Workflow skills (callable from any mode)
/git             → commit, branch, PR — reads project branching model
/board           → task creation, card movement, team assignment (GitHub Issues, GitHub Projects v2, Linear, Jira, GitLab, Azure DevOps)
/analysis        → change impact and dependency analysis
/data-model      → schema reference and migration management
/process-map     → to-be L3 process maps across roles and systems — produces docs/processes/
/simplify        → code simplification — remove over-engineering, dead code, abstractions

Planning and maintenance
/plan            → roadmap and prioritisation — consumes docs, moves board cards
/data            → read-only data exploration (SELECT only) — produces docs/reports/
/epic            → epic lifecycle — create, load, update, and list epics in docs/epics/
/setup           → first-time configuration — generates config, agents, hooks, docs scaffold
/suggest-skills  → discover recurring patterns worth encoding as project skills (extends Claude's built-in)
```

## Mode flow

```mermaid
flowchart TD
    subgraph BACKLOG["Backlog"]
        arch["/arch\nArchitecture declaration"]
        domain["/domain\nDomain knowledge"]
        ux["/ux\nUX design"]
        plan["/plan\nPrioritisation"]
    end

    subgraph FEATURE["New Feature"]
        groom["/groom\nRequirements"]
        testwrite["/test (write)\nDraft test cases"]
        design["/design\nTechnical design"]
        build["/build\nImplementation"]
        testrun["/test (run)\nRun & log bugs"]
        testverify["/test (verify)\nFinal verification"]
        review["/review\nCode review"]
    end

    subgraph HANDOFF["Hand-off / Issue Response"]
        issue["Check issue response"]
        design2["/design\nRevise approach"]
        build2["/build\nImplement change"]
        test2["/test\nRun test cases"]
    end

    subgraph RELEASE["Release"]
        release["/release\nDeployment"]
    end

    incident["/incident\nProduction fast-path"]

    arch & domain & ux --> groom
    plan -.->|sequence| groom
    groom --> testwrite
    testwrite --> design
    design --> build
    build --> testrun
    testrun -- bug found --> build
    testrun -- clean --> testverify
    testverify --> review
    review --> release

    issue --> design2
    design2 --> build2
    build2 --> test2
    test2 --> release

    incident --> build
    incident --> release
```

Workflow skills (`/git`, `/board`, `/analysis`, `/data-model`, `/process-map`, `/simplify`) can be invoked from any phase.

> **`/groom` readiness gate** — before handing off to `/design`, `/groom` audits every open question and classifies it as a *functional gap* (what the system does — must be resolved) or a *design question* (how it does it — deferred to `/design`). The feature is not marked groomed until all functional gaps are closed. This prevents half-specified features from entering design.

> **`/review security`** — the security-focused pass is a sub-mode of `/review`. Use `/review` for full code review (it runs the security pass on its own when the diff touches auth, routes, input, outbound calls, CI/CD, IaC or dependencies, or adds or changes secrets or credentials, and first shows a short tick-list of the checks that apply), `/review security` for the security pass only, or `/review full` for both always. After the checklist it offers an opt-in, read-only live check of the changed routes on your local instance. Critical and High findings block merge.

> **v1.16.0 — install tracking per coding agent + project site.** Releases are now created automatically on every version bump, with one download file per coding agent, so GitHub counts downloads for Claude Code, Codex and Copilot (Cursor is tracked by repo clones). Codex and Copilot installs always copy the files bundled with the checkout and also make one request to this repo's GitHub release so GitHub counts the download (installs + updates); nothing from the response is installed, and you can skip the request with `PAI_ORBIT_OFFLINE=1`. Claude Code installs the plugin from the release zip (Claude Code 2.1.224 or later) once a maintainer has merged that release's marketplace update. A new project site with a download-stats dashboard is published daily to GitHub Pages. Update pai-orbit to pick it up (see [Updating](#updating)).

> **Migrating to v1.15.0 — modes now move their own ticket.** `/groom`, `/design`, `/build` and `/review` move the ticket at close-out using a `## Mode transitions` map that `/setup` writes.
> - Re-run `/setup` once — it adds `## Mode transitions` to `.claude/pai-orbit-config.md` (existing sections untouched).
> - Until you do, those modes finish normally and print: "No mode-transition map — re-run /setup to enable automatic board moves."
> - `/build` no longer closes the issue; it moves it (e.g. to In review). The issue closes on merge via `closes #N`.
> - `/review` never moves the issue to Done by default. Done comes from the merge (your board's merge automation or `closes #N`). If your board has an "Approved" or "Ready to merge" column, an approving review moves the issue there.
> - GitHub Projects: run `gh auth refresh -s project` if moves fail with a permission error.

> **v1.14.0 — `/build` handles security findings lists.** Give `/build` a findings tracker (`.xlsx` / `.csv`) or assessment report: it triages each finding against the code, asks the owner once to confirm the plan, fixes by root-cause group with an attack test per `code`-lane finding, lists ops work (key rotation, history purge) in `ops-actions.md`, and writes results to a copy of the tracker. Usage: `/build Goal: fix the findings in <path>`. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.13.0 — `/build` orchestrates parallel streams.** For builds over 3 files, `/build` now splits work into code, tests and docs streams run by the primary agent: dependent tasks in order, independent tasks together, changes reported and reconciled at each layer, then one verification run. Same behaviour on every adapter within the tool's agent cap. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.12.0 — `/catchup` session-start briefing.** A new read-only mode for the start of a work session: it reads the project baseline, reports what the team shipped and what is open, lists what is assigned to you and any reviews waiting on you, and proposes what to pick next. It writes nothing and creates no branch — hand off to `/build` when you pick something. PR and board access go through `/git` and `/board`; handles and keys resolve from `.claude/pai-orbit-config.md` and `.claude/team.md`. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.15.1 — Codex `update` preserves project settings.** `npx github:the-psi/pai-orbit update codex` no longer resets `.codex/pai-orbit-config.md`, `team.md`, `config.toml`, or the lint hooks' `repo=` paths (previously lint silently stopped running). Migration: existing installs upgrade in place; your first update may report `AGENTS.md`/`README.md` conflicts (`*.pai-orbit-new`) and `.pai-orbit-old` backups, and you must re-trust changed hooks with `/hooks`. See [docs/codex-install-and-usage.md](docs/codex-install-and-usage.md).

> **v1.15.2 — Codex agent limits now take effect.** The shipped Codex `config.toml` had `max_threads` and `max_depth` at the top level, where Codex ignores them; they now live in an `[agents]` table. Migration: `npx github:the-psi/pai-orbit update codex` appends an `[agents]` table (defaults `max_threads = 4`, `max_depth = 1`) to your existing `.codex/config.toml` and changes nothing else, so limits that were ignored are now enforced. If you had set `max_threads` or `max_depth` at the top level (e.g. `max_threads = 9`), that value is copied into the new table (the old shipped values 4 and 2 are not copied, so an untouched install gets the current defaults 4 and 1); the old line is kept but still ignored, and newer Codex warns about it at startup — delete it. `max_threads` caps concurrent agents on every runtime; `max_depth` caps nesting on Codex's V1 multi-agent runtime only, and V2 ignores it, so there `/build` stays flat through its instructions, not a Codex limit. See [docs/codex-install-and-usage.md](docs/codex-install-and-usage.md).

> **v1.11.0 — `/arch define` for greenfield architecture.** A new `/arch` sub-mode that *decides* an architecture instead of describing one: measurable drivers (`docs/architecture/drivers.md`, new), a system context diagram, a decomposition derived from domain language and `/process-map` lanes, style selection from a catalogue scored against the ranked drivers (with an ADR), structure, constraints with fitness functions, and stack last. `/arch update` now detects upstream changes — a process map, UX journey, domain knowledge, or drivers changed since the architecture was derived — and assesses their impact. `/arch init` remains the path for existing codebases. Existing `system.md` / `constraints.md` files keep working; the new sections are optional. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.10.0 — `/process-map` skill for to-be process modelling.** Draws true swimlane diagrams (roles and systems as lanes, phases as columns, permanent step IDs) from a JSON spec in a new `docs/processes/` folder, as a high-level solution blueprint for process-driven systems. Rendering uses a small Python 3 script that `/setup` vendors into `docs/processes/_render/`. It reads existing `docs/domain/` docs, so run it any time after `/domain`. `/groom`, `/design`, and `/arch` now read `docs/processes/` when present. Existing projects need no migration: the skill copies the renderer in on first use — re-running `/setup` is optional. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.9.0 — `/groom` checks other consumers of an existing signal.** When a change alters how an existing field, flag, or derived value is read, `/groom` Phase 2 now searches the code (and every declared, locally available repo) for other places that read it, plus an optional `docs/domain/concept-consumers.md` map, and proposes each one as a candidate scenario. The outcome is shown every session and recorded under a new `## Consumer check` section that the session-close audit enforces — so re-grooming a feature whose older `requirements.md` has no such section will return to Phase 2 until it is added. `/groom` also now reads `docs/architecture/constraints.md`. Update pai-orbit to pick it up (see [Updating](#updating)).

> **v1.8.0 — `system_docs_repo` now redirects writes, not just reads.** Every mode/skill/agent that writes to `docs/` now resolves the target through a new shared `reference/docs-path-resolution.md`, shipped with every adapter (inlined into each prompt and skill for Copilot and Codex). If you installed pai-orbit before v1.8.0, update it (see [Updating](#updating)) to pick up both the new `reference/` directory and the fix — until then, `system_docs_repo` writes keep landing in the local repo instead of the configured docs repo.

## Install

### Claude Code (full fidelity)

```bash
# Add the marketplace straight from GitHub
/plugin marketplace add the-psi/pai-orbit

# Install the plugin
/plugin install pai-orbit@the-psi
```

That's it — Claude Code fetches the repo and resolves the plugin from the marketplace listing. The listing points at `plugins/pai-orbit/dist/claude-code/`, which is the committed, built artifact produced by `plugins/pai-orbit/adapters/claude-code/build.sh`. No clone needed for installation.

If you're developing against a local checkout instead:

```bash
git clone https://github.com/the-psi/pai-orbit
/plugin marketplace add /absolute/path/to/pai-orbit
/plugin install pai-orbit@the-psi
```

Once a release's marketplace PR has been merged, a checkout's `marketplace.json` points at the release zip, so this installs the last released version, not your checkout. To try local changes, build (`bash plugins/pai-orbit/build.sh`) and load the folder directly: `claude --plugin-dir plugins/pai-orbit/dist/claude-code`.

### Cursor (plugin — recommended)

Install as a **user-level or team marketplace** plugin (rules, skills, commands, agents, hooks):

| Path | How to install |
|------|----------------|
| Repo root (`.cursor-plugin/marketplace.json`) | Paste `https://github.com/the-psi/pai-orbit` in Cursor — installs `dist/cursor-plugin/pai-orbit/` |
| [`plugins/pai-orbit/dist/cursor-plugin/pai-orbit/`](plugins/pai-orbit/dist/cursor-plugin/pai-orbit/) | Symlink or copy to `~/.cursor/plugins/local/pai-orbit` |

See [`docs/cursor-plugin-install-and-usage.md`](docs/cursor-plugin-install-and-usage.md) and [`plugins/pai-orbit/dist/cursor-plugin/README.md`](plugins/pai-orbit/dist/cursor-plugin/README.md).

**Do not** use the legacy copy-rules install and the plugin together — duplicate mode rules will conflict.

### GitHub Copilot (VS Code)

Copilot users get real invokable slash commands (`/groom`, `/design`, `/build`, `/git`, …) — 30 prompts (15 modes, 6 skills, 7 service-builder agents, 2 named agents: `/docs-writer` and `/cross-repo-impact`) plus 5 auto-attaching instructions files. Install with one command from the project root:

```bash
npx github:the-psi/pai-orbit init copilot
```

This installs the pai-orbit files only. Then run `/setup` in Copilot Chat (Business/Pro tier runs it agentically, proposing file edits you accept). Copilot Free users can pass `--setup` to run the full interview from the terminal instead: `npx github:the-psi/pai-orbit init copilot --setup`. The setup step renders `.copilot/pai-orbit-config.md`, `.copilot/team.md`, `AGENTS.md`, and scaffolds `docs/`. Full adoption guide: [`docs/copilot-install-and-usage.md`](docs/copilot-install-and-usage.md).

**Enforcement is honest:** Copilot has no runtime hook system, so `bash-guard` intent lives as advisory text in `.github/copilot-instructions.md` (Copilot usually obeys); the optional `.husky/pre-commit` adds commit-time lint + weak secret detection, but cannot block `git push --force` or `git add -A`. Details in the adoption page's Hook coverage matrix.

### OpenAI Codex CLI (beta)

Codex users get a native install — 22 skills (7 operational, 15 modes), 2 subagents (`docs-writer`, `cross-repo-impact`), 4 hooks with PowerShell versions for Windows, MCP, and always-on rules. Requires Codex CLI v0.144.6+ and Node.js 18+. Install with one command from the project root:

```bash
npx github:the-psi/pai-orbit init codex
```

Modes are invoked as `$build`, `$groom`, and so on; `plan` and `review` are renamed `$orbit-plan` and `$orbit-review` so they don't clash with Codex's built-in `/plan` and `/review`. After installing, open `codex`, trust the project, run `/hooks` and trust the 4 hooks, then run `$setup`.

**Existing projects:** `init codex` refuses to run if `AGENTS.md`, `README.md`, or `.codex/` already exist. `update codex` installs anyway and keeps your settings: it leaves your config, team file, `AGENTS.md`/`README.md` and lint `repo=` paths alone, and saves anything it replaces as `*.pai-orbit-old` / `*.pai-orbit-new` (see [Updating](#updating)). Full guide: [`docs/codex-install-and-usage.md`](docs/codex-install-and-usage.md).

### Other coding assistants (lossy)

The same plugin source is compiled to per-tool bundles under `plugins/pai-orbit/dist/`.

| Tool | Path | How to install |
|------|------|----------------|
| Cursor (legacy) | [`plugins/pai-orbit/dist/cursor/`](plugins/pai-orbit/dist/cursor/) | Copy `.cursor/` into your project root — use only if you cannot install the plugin |

See [`plugins/pai-orbit/README.md`](plugins/pai-orbit/README.md) for adapter internals and how to rebuild the bundles.

## Updating

| Tool | How to update |
|------|---------------|
| Claude Code | `/plugin marketplace update the-psi`, then in `/plugin` → **Installed** → `pai-orbit` → **Update now**, then `/reload-plugins`. From a shell: `claude plugin marketplace update the-psi`, then `claude plugin update pai-orbit@the-psi`. Third-party marketplaces don't auto-update by default. |
| Cursor plugin | Reinstall or refresh the plugin from `https://github.com/the-psi/pai-orbit`, then reload Cursor. |
| GitHub Copilot | `npx github:the-psi/pai-orbit update copilot` — refreshes pai-orbit files and keeps your `.copilot/` config and `AGENTS.md`. |
| OpenAI Codex CLI | Run `npx github:the-psi/pai-orbit update codex`. It keeps your `.codex/pai-orbit-config.md`, `team.md`, `config.toml` and the lint hooks' `repo=` paths (only new sections/keys are added). If `AGENTS.md` or `README.md` differ from the release, yours is kept and the new one is written beside it as `*.pai-orbit-new`. Replaced files are saved as `*.pai-orbit-old` (earlier backups are kept, newer ones get `.1`, `.2`, …). Re-trust any changed hooks with `/hooks`. No `$setup` re-run needed. See [docs/codex-install-and-usage.md](docs/codex-install-and-usage.md). |
| Cursor (legacy) | Copy `.cursor/` from [`plugins/pai-orbit/dist/cursor/`](plugins/pai-orbit/dist/cursor/) again. |

After updating Claude Code or the Cursor plugin, re-run `/setup` in each project to pick up new templates and config sections. It only changes what's new.

## First run

After installing, run `/setup` in your project directory. It will:

1. Discover your repo structure and tech stack
2. Ask a short set of questions (task board, branching model, deployment, docs home, team, architecture)
3. **Query your live board for its actual column/state taxonomy** — no typing label names by hand:
   - **GitLab**: queries project boards first; presents the board list so you pick which one(s) define your workflow; derives column→label order directly from the board's lists. Falls back to querying all labels only if no boards are configured.
   - **GitHub Projects v2**: runs `gh project field-list` to read Status field options
   - **Linear**: runs `linear team list` to read workflow states
   - **Azure DevOps**: checks Azure CLI, its `azure-devops` extension, and project access; confirms the team's area path and work-item type; discovers work-item states and asks you to confirm their board-column mapping and closing state. Failed or empty state discovery falls back to a manual mapping. Azure settings apply only to Azure boards.
   - **Jira / GitHub Issues / Notion**: prompts you to enter column names manually
4. Generate `.claude/pai-orbit-config.md`, `.claude/team.md`, a `CLAUDE.md` stub, stack-specific agents, a `docs/` scaffold, and a `docs/architecture/` stub
5. Create `.claude/hooks/`, write all safety hook scripts, wire them into `.claude/settings.json`, and validate each hook path — with a clear recovery message if anything is missing
6. Tell you exactly what to fill in by hand

Then run `/arch init` (existing code) or `/arch define` (greenfield) to complete your architecture declaration — a guided interview that writes `docs/architecture/system.md` (service map), `constraints.md` (enforcement rules), and `stack.md`. Once declared, `/build` reads the constraints before generating code and `/review` checks every diff against them.

For a step-by-step Azure test using a disposable work item, see [Azure Boards verification](docs/azure-boards-verification.md).

Re-run `/setup` anytime the stack, board configuration, or team changes significantly. The column→label table in `.claude/pai-orbit-config.md` includes a `# Re-run /setup` comment as a reminder when board labels drift.

## Agents

Two built-in agents ship with pai-orbit; `/setup` generates additional stack-specific agents for your project.

| Agent | Role |
|-------|------|
| `docs-writer` | Writes and updates docs locally; syncs outbound to Confluence/Notion via MCP |
| `cross-repo-impact` | Read-only — searches configured repos for usages of a changed interface and classifies each as breaking, compatible, or unknown |
| Stack agents | One agent per service (FastAPI, Next.js, Django, Express, React/Vite, IaC, generic), generated by `/setup`. Each works only inside its service directory and runs tests before claiming completion. |

> **`/board` — GitLab label resolution**: before any column move, `/board` resolves the target label live against the project's label list. If the configured label is missing it blocks and prints the full label listing — it never guesses or silently uses a wrong label. Stale-but-found labels proceed with a warning so work is not interrupted while labels are being renamed.

## Hooks

Four shell hooks are included. Wire them in Claude Code's settings or copy them to `.claude/hooks/` in your project (done automatically by `/setup`).

| Hook | Event | What it does |
|------|-------|--------------|
| `bash-guard.sh` | PreToolUse | Blocks `git push --force`, bulk staging (`git add .`/`-A`), `--no-verify`, and unsafe `rm` on root/home |
| `lint-python.sh` | PostToolUse | Runs `ruff check` after any `.py` edit. Advisory — never blocks. |
| `lint-ts.sh` | PostToolUse | Runs `eslint --max-warnings 0` after any `.ts`/`.tsx` edit. Advisory — never blocks. |
| `arch-drift-guard.sh` | PostToolUse | Prints an advisory nudge when structural files (`docker-compose.yml`, `package.json`, `go.mod`, etc.) are edited. Suggests `/arch validate`. Never blocks. |

## Docs

- [Process & Practices](docs/process-and-practices.md) — the methodology: why modes, working style, how sessions should flow
- [Capabilities](docs/capabilities.md) — reference for every mode, skill, and agent
- [Getting Started](docs/getting-started.md) — installation, first `/setup` walkthrough, first session
- [Cursor plugin install and usage](docs/cursor-plugin-install-and-usage.md)
- [Copilot install and usage](docs/copilot-install-and-usage.md)
- [Codex install and usage](docs/codex-install-and-usage.md)

## Philosophy

**Producer/consumer.** `/arch` produces the architecture contract. `/domain` produces science. `/groom` produces requirements. `/design` produces feature-level architecture. `/build` produces code. `/plan` consumes all of the above to decide what to work on next. Switch modes when the headspace or output destination changes.

**Local-first docs.** All modes write markdown locally. If your team uses Confluence or Notion, `docs-writer` handles outbound sync. Local is Claude's working copy; the remote platform is the published surface. Edits should flow outward, not inward — bidirectional sync creates conflicts that are hard to resolve cleanly.

**Config over baked-in.** Modes contain methodology, not project specifics. Board URLs, branch naming conventions, deployment targets, and team handles all live in `.claude/pai-orbit-config.md` and `.claude/team.md`. `/setup` generates those; the modes read them.

## License

MIT
