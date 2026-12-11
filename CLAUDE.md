# pai-orbit

A structured developer methodology harness for Claude Code that enforces disciplined working modes, prevents context loss, and produces local-first documentation at every stage of development.

**Author:** Pratham Software (PSI) | **License:** MIT | **Version:** 1.15.2

---

## What This Is

pai-orbit is a Claude Code plugin — a collection of slash commands, skills, agents, hooks, and templates. It is not a library or a build tool. It imposes a **mode-driven workflow** where each command puts Claude into a specific headspace with defined inputs, outputs, and destination files.

The core problem it solves: knowledge lives only in chat conversations and disappears. pai-orbit forces every meaningful output into versioned markdown files in the repo.

---

## Directory Structure

This repo is a **Claude Code marketplace**. The pai-orbit plugin lives under `plugins/pai-orbit/` with a tool-agnostic `core/` and per-tool `adapters/` that compile to `dist/`.

```
pai-orbit/                          # repo = marketplace
├── .claude-plugin/
│   └── marketplace.json            # Claude Code marketplace → dist/claude-code/
├── .cursor-plugin/
│   └── marketplace.json            # Cursor marketplace → dist/cursor-plugin/pai-orbit/
├── plugins/
│   └── pai-orbit/
│       ├── core/                   # tool-agnostic source of truth
│       │   ├── plugin.json
│       │   ├── modes/              # /arch, /build, /catchup, /design, /domain, /groom, /plan, /playwright, /ux, /data
│       │   ├── skills/             # analysis, board, data-model, epic, git, process-map, security-scan, security-scan-retest, simplify
│       │   ├── agents/             # docs-writer, cross-repo-impact
│       │   ├── hooks/              # bash-guard, lint-python, lint-ts, arch-drift-guard
│       │   ├── reference/          # shared instruction fragments read by modes/skills/agents at runtime
│       │   └── templates/          # /setup scaffolds (agents, docs, ADR, CLAUDE.md template, …)
│       ├── adapters/
│       │   ├── claude-code/        # full fidelity
│       │   ├── cursor-plugin/      # Cursor plugin (rules, skills, commands, agents, hooks)
│       │   ├── cursor/             # lossy legacy; .cursor/rules/*.mdc
│       │   ├── copilot/            # full; .github/prompts/, instructions/, copilot-instructions.md
│       │   └── codex/              # full parity; .agents/skills/, .codex/agents/, hooks, npx install.js
│       ├── dist/                   # COMMITTED build outputs (one subdir per adapter)
│       ├── build.sh                # runs every adapter
│       └── README.md               # plugin-level README
├── factory/                        # Agentic Factory — runtime service that runs the modes unattended
│   ├── bin/factory.js              # operator CLI (run, once, status, pause, stop, preflight)
│   ├── contract/                   # unattended contract + stage-result schema (no mode text)
│   ├── src/                        # scheduler/pipeline, boards, code hosts, runners, notifiers
│   ├── test/                       # node:test suite (no model, no network)
│   └── Dockerfile, docker-compose.yml
└── docs/                           # framework documentation (this repo)
    ├── capabilities.md             # reference: every mode, skill, agent, hook
    ├── process-and-practices.md    # methodology philosophy and session flow
    └── getting-started.md          # install walkthrough and first-run guide
```

**Where to edit what:**
- Modify a mode, skill, agent, hook, or template → edit `plugins/pai-orbit/core/...` and run `bash plugins/pai-orbit/build.sh`.
- Change how a particular tool gets the plugin → edit the corresponding `plugins/pai-orbit/adapters/<tool>/build.sh`.
- Never hand-edit `plugins/pai-orbit/dist/` — it is regenerated.
- Change how modes run unattended → edit `factory/` (see `factory/README.md`). It reads `dist/claude-code/` only and must never contain a copy of mode text. Run `node --test factory/test/*.test.js`.

---

## Architecture

The pai-orbit plugin is a static content pipeline, not a running service: `core/` is the single source of
truth for every mode, skill, agent, hook, and template; each of the 5 adapters compiles `core/`
into its own `dist/<tool>/` bundle, which is committed to git and is what consumers actually
install. The plugin has no data stores, no runtime auth, and no API surface — the only "deploy" is a
version bump + rebuild + commit. The one runtime in this repo is the Agentic Factory (`factory/`,
proposed): a Node service that runs the modes unattended from backlog to release by starting the
Claude Code CLI headless with `dist/claude-code/` loaded. Full declaration, trust boundaries, and hard constraints
(including the full-adapter-parity and `dist/` backward-compatibility rules enforced by `/build`
and `/review`): [docs/architecture/system.md](docs/architecture/system.md),
[docs/architecture/constraints.md](docs/architecture/constraints.md).

```mermaid
graph LR
    core[core/ — modes, skills, agents, hooks, templates] --> claudecode[adapters/claude-code]
    core --> cursorplugin[adapters/cursor-plugin]
    core --> cursor[adapters/cursor — lossy legacy]
    core --> copilot[adapters/copilot — full]
    core --> codex[adapters/codex — full parity]
    claudecode --> distcc[dist/claude-code/]
    cursorplugin --> distcp[dist/cursor-plugin/]
    cursor --> distc[dist/cursor/]
    copilot --> distco[dist/copilot/]
    codex --> distcx[dist/codex/]
    distcc --> consumer[consumer / target project]
```

---

## Core Concepts

### Modes (Commands)

Each `/command` locks Claude into a distinct headspace. Modes do not bleed into each other — no design debates inside `/build`, no implementation inside `/design`.

| Mode | Purpose | Primary Output |
|------|---------|----------------|
| `/arch` | Define (greenfield), declare (existing), and maintain system architecture | `docs/architecture/`, `docs/decisions/YYYY-MM-DD-*.md` |
| `/domain` | Capture expert domain knowledge | `docs/domain/*.md` |
| `/ux` | Define user flows and interface behavior | `docs/features/*/ux.md` |
| `/groom` | Formalize acceptance criteria | `docs/features/*/requirements.md` |
| `/design` | Architect technical solutions, record trade-offs | `docs/features/*/design.md`, `docs/decisions/YYYY-MM-DD-*.md` |
| `/build` | Implement features and fixes | Code + updated docs |
| `/test` | Write test plans, run QA | `docs/features/*/test-plan.md` |
| `/playwright` | Implement Playwright automation from a test plan | e2e specs, Page Objects, fixtures (e2e dir only) |
| `/plan` | Prioritize and sequence work | `docs/plans/*.md` |
| `/catchup` | Read-only session-start briefing: what shipped, what's open, what's yours, what next | None (conversation only) |

### Skills

Skills are multi-step procedures callable from any mode. Each skill lives in `plugins/pai-orbit/core/skills/<name>/`.

Key skills: `/git`, `/board`, `/analysis`, `/data-model`, `/epic`, `/process-map`, `/security-scan`, `/security-scan-retest`, `/simplify`.

### Agents

Named sub-agents spawned for parallel or specialized work:
- **docs-writer** — writes documentation, optionally syncs to Confluence/Notion
- **cross-repo-impact** — read-only analysis across repos; never modifies files
- **Stack builder agents** — generated by `/setup` from `templates/agents/`, one per service (FastAPI, Django, Express, Next.js, React/Vite, infra, or generic)

### Producer / Consumer Contract

Every mode declares what it reads and what it writes. This is the discipline that prevents context loss:

```
/arch   → define consumes domain + processes + ux → produces docs/architecture/ (drivers.md, system.md, constraints.md, stack.md) + ADRs
/domain → produces docs/domain/*.md
/ux     → consumes domain docs → produces docs/features/*/ux.md
/process-map (skill) → consumes domain + architecture → produces docs/processes/ (JSON spec → swimlane SVG + narrative)
/groom  → consumes ux + domain + architecture (+ product-capabilities + roadmap for new features) → produces requirements.md
/design → consumes requirements + domain + architecture → produces design.md + ADRs
/build  → consumes all docs + constraints.md + board → produces code + updated docs
/test   → consumes requirements → produces test-plan.md
/catchup → consumes all docs + board + git history → produces nothing (briefing in conversation only)
/playwright → consumes test-plan.md + requirements → produces e2e specs, Page Objects, fixtures (e2e dir only; no docs)
```

---

## Configuration Files (Generated by `/setup`)

These live in the **target project**, not in this repo:

| File | Purpose |
|------|---------|
| `.claude/pai-orbit-config.md` | Board type, git model, deploy targets, docs home |
| `.claude/team.md` | Team roster for assignments |
| `CLAUDE.md` | Project architecture, stack, key files, data model, auth |
| `.claude/agents/<service>-builder.md` | Service-specific builder agent |
| `.claude/hooks/*.sh` | Safety and linting hooks |
| `docs/` | Full documentation scaffold |

---

## Hooks

Hooks are shell scripts wired to Claude Code tool use events. They run outside Claude's context.

- **`bash-guard.sh`** (PreToolUse) — blocks `git push --force`, `git add .`, `git add -A`, and `rm -rf` with unsafe patterns
- **`lint-python.sh`** (PostToolUse) — runs `ruff check` after file edits in Python projects
- **`lint-ts.sh`** (PostToolUse) — runs `eslint` after file edits in TypeScript/JavaScript projects
- **`arch-drift-guard.sh`** (PostToolUse, advisory) — prints a one-line nudge when structural files are edited (docker-compose, package.json, go.mod, etc.); never blocks

---

## Documentation Structure (in Target Projects)

```
docs/
├── domain/       Expert knowledge, business rules (produced by /domain)
├── processes/    To-be swimlane maps: specs/*.json → svg/, narratives, INDEX.md (produced by /process-map)
├── features/     One subfolder per feature, each with ux.md, requirements.md, design.md, test-plan.md
├── decisions/    Architecture Decision Records (ADRs)
├── epics/        Epic tracking files
├── plans/        Planning and prioritization notes
├── ops/          Human-owned operational files — Claude does not modify these
├── backlog/      feature-ideas.md parking lot
├── reports/      Data analysis outputs
└── wip/          Ephemeral: session captures, reviews, post-mortems
```

---

## Installation

End users install directly from GitHub — no clone required:

```bash
/plugin marketplace add the-psi/pai-orbit
/plugin install pai-orbit@the-psi
```

For local development against a checkout:

```bash
git clone https://github.com/the-psi/pai-orbit
/plugin marketplace add /absolute/path/to/pai-orbit
/plugin install pai-orbit@the-psi
```

Marketplace.json points at `plugins/pai-orbit/dist/claude-code/`, which is the committed build output. To rebuild it after editing `core/`, run `bash plugins/pai-orbit/build.sh`.

Then run `/setup` in your target project to generate all config and scaffold files.

For Cursor, install the plugin from `plugins/pai-orbit/dist/cursor-plugin/pai-orbit/` per [docs/cursor-plugin-install-and-usage.md](docs/cursor-plugin-install-and-usage.md).

For OpenAI Codex CLI (v0.144.6+, full parity), single command cross-platform (requires Node.js 18+):

```bash
npx github:the-psi/pai-orbit init codex
```

Pin a ref with `#<branch|tag|sha>`; re-install with `update codex` in place of `init codex`. See [docs/codex-install-and-usage.md](docs/codex-install-and-usage.md) for the full walkthrough (hook trust flow, `$setup`, `orbit-plan` / `orbit-review` renames, parity notes).

For GitHub Copilot (VS Code), single command from the project root (requires Node.js 18+):

```bash
npx github:the-psi/pai-orbit init copilot
```

Installs 34 invokable prompts, 5 auto-attaching instructions files, and the rule book at `.github/copilot-instructions.md`. Also supports `update copilot` and `migrate copilot`. See [docs/copilot-install-and-usage.md](docs/copilot-install-and-usage.md) for the full walkthrough (Business vs Free tier behaviour, `/setup` in Chat, pre-commit hook templates).

---

## Working in This Repo

### Adding a New Mode (slash command)

1. Create `plugins/pai-orbit/core/modes/<name>.md` following the pattern in existing files (headspace declaration, input/output contract, step list, output format).
2. Run `bash plugins/pai-orbit/build.sh` to regenerate `dist/`.
3. Update `docs/capabilities.md` reference table.

### Adding a New Skill

1. Create `plugins/pai-orbit/core/skills/<name>/` directory with a `SKILL.md` file.
2. Follow the trigger/skip pattern from existing skills (when to invoke, when not to).
3. Run `bash plugins/pai-orbit/build.sh`.
4. Update `docs/capabilities.md`.

### Adding an Agent Template

1. Add to `plugins/pai-orbit/core/templates/agents/<stack>-builder.md`.
2. Update `plugins/pai-orbit/core/skills/setup/` to reference it during scaffolding.
3. Run `bash plugins/pai-orbit/build.sh`.
4. Document in `docs/capabilities.md`.

### Modifying Hooks

Hooks in `plugins/pai-orbit/core/hooks/` are shell scripts. Test changes locally before committing — a broken hook blocks the entire tool-use flow for anyone using the plugin. The Claude Code adapter restores the exec bit on every hook in dist, so source permissions don't matter for distribution.

### Adding an Adapter

To target another tool (e.g., Continue, Aider, Windsurf):

1. Create `plugins/pai-orbit/adapters/<tool>/build.sh`.
2. Read from `${CORE_DIR:-../../core}`; write to `${DIST_DIR:-../../dist/<tool>}`.
3. Emit a `dist/<tool>/README.md` documenting what was lossy.
4. The top-level `build.sh` discovers it automatically via `adapters/*/build.sh`.

### Adding a File to the Codex Adapter's `dist/`

If a new file shipped in `dist/codex/` can hold project settings, add it to the ownership sets in `plugins/pai-orbit/adapters/codex/install.js` (`KEEP_AND_APPEND`, `CONFLICT_SIDE_FILE`, or `SPLICE_CONFIGURE`) and to the list in `adapters/codex/test/install.test.js`. Otherwise `update codex` overwrites the user's copy. See the ADR `2026-11-24-codex-update-preserve-project-settings`.

---

## Key Design Principles

- **Mode discipline** — Never mix headspaces. If the conversation drifts, switch modes explicitly.
- **Written outputs** — Nothing important lives only in chat. If it matters, it goes to a file.
- **Local-first docs** — Markdown is the source of truth; Confluence/Notion are publishing surfaces.
- **Config over baked-in** — Project specifics (board, branch model, deploy targets, team) live in `.claude/` config, not in this framework.
- **Human-owned ops** — `docs/ops/` and `docs/backlog/` are human decisions. Claude can read them, not overwrite them.
- **Flag ambiguity** — "I don't know" is better than a confident guess. Modes should surface uncertainty explicitly.
- **Blast radius first** — Before any refactor of a shared interface, run `/analysis`. Before any merge touching auth or input handling, run `/security-review`.
