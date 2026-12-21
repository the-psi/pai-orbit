# OpenAI Codex CLI — Install and Usage

pai-orbit ships a full-parity build for OpenAI Codex CLI: skills, hooks, subagents, MCP, and always-on rules all land natively. This guide covers install, verification, day-to-day usage, and the parity gaps you should know about.

**Requires:** Codex CLI v0.144.6 or later. Older versions are untested — several primitives this adapter uses (multi-agent collaboration tools, `commandWindows` hook overrides, `agents/openai.yaml` policy respect) were confirmed against v0.144.6 during Phase 0.

---

## Install

### Recommended: single command, cross-platform

Run from the root of the project you want to install into:

```bash
npx github:the-psi/pai-orbit init codex
```

That's it. Works on macOS, Linux, WSL, and native Windows PowerShell. **Requires Node.js 18+** on your machine — npx fetches the repo, then a small Node CLI copies files into your project. No `curl`, no shell script, no platform-specific binary.

The CLI always copies the files from the copy npx already fetched (the bundled `dist/codex/`). It also makes one request for the `pai-orbit-codex.tar.gz` asset of the matching GitHub Release (`v<version>`) on this repo, so GitHub counts the download (installs + updates), which is how pai-orbit tracks downloads per coding agent. The response is discarded: nothing from it is written to disk or installed, and no data from you or your project is sent (GitHub sees the request itself, like any download). The request runs alongside the copy and is waited for at most ~3 s at the end; if it fails or times out the install is unaffected. Set `PAI_ORBIT_OFFLINE=1` to skip the request.

### Pin a specific release

Append a git ref (branch, tag, or SHA) with `#`:

```bash
npx github:the-psi/pai-orbit#<tag> init codex
```

```bash
# Install from a pre-merge branch (you get that branch's own dist/):
npx github:the-psi/pai-orbit#feat/codex-adapter init codex
```

A branch, tag or SHA install always copies that ref's bundled `dist/`. The count request still goes to the release for that ref's `package.json` version (it may 404 if no such release exists, which is harmless). Add `PAI_ORBIT_OFFLINE=1` to skip it (PowerShell: `$env:PAI_ORBIT_OFFLINE=1; npx ...`).

### Re-install / upgrade

The `init` subcommand refuses to overwrite ANY existing top-level entry (`AGENTS.md`, `.agents/`, `.codex/`, `README.md`, or any other dist entry that already exists in your project). This protects hand-written project files and other tools that may already own paths like `.agents/`. Use `update` to upgrade:

```bash
npx github:the-psi/pai-orbit update codex
```

`update` refreshes plugin-owned files and **keeps your project settings**. It is idempotent — running it twice changes nothing the second time.

| File | What `update` does |
|---|---|
| `.codex/pai-orbit-config.md`, `.codex/team.md`, `.codex/config.toml` | Never rewritten. Sections/tables added in the new release are appended (with a "fill this in" note); new keys inside an existing `config.toml` table are listed as "new key available". |
| `.codex/hooks/lint-python.sh`, `lint-ts.sh` | New release installed; your `# --- CONFIGURE ... END CONFIGURE ---` block (repo paths) is copied into it. If the old script also differed outside that block, it is saved as `<name>.pai-orbit-old`. If the markers are missing, the new script is installed, the old one is backed up, and you are warned to re-add your paths. |
| `AGENTS.md`, `README.md` | Identical → unchanged. Different → yours is kept and the new release is written to `<name>.pai-orbit-new` for you to compare and merge. An unedited file from an older release is also reported this way. |
| `.codex/hooks.json` | New release installed. If your file differed (for example you added a hook entry), it is saved as `hooks.json.pai-orbit-old` and listed under Backups — copy your entries back by hand. An earlier backup is never overwritten: a later one is written as `.pai-orbit-old.1`, `.2`, … |
| Everything else (skills, agents, other hooks, wrappers, templates) | Overwritten with the new release. |

The installer ends with a summary: preserved, added, migrated, conflicts, backups. If any hook file changed, it lists them and tells you to run `/hooks` in Codex to re-trust them — Codex trust is tied to each script's hash. Nothing is printed about re-trust when no hook changed.

Because your `config.toml` is kept as-is, a weak security value you set stays too. When `approval_policy = "never"` or `sandbox_mode = "danger-full-access"` is set at the top level, `update` prints a **Security warnings** block on every run. It never changes the value and still exits 0. Stricter values, missing keys and commented-out lines produce no warning.

**Upgrading to 1.15.2: agent limits.** Earlier releases shipped `max_threads` and `max_depth` at the top level of `.codex/config.toml`, where Codex ignores them (newer Codex prints `max_threads is ignored` at startup). They now live in an `[agents]` table. `update` appends an `[agents]` table (defaults `max_threads = 4`, `max_depth = 1`) to your existing file and changes nothing else, so the limits are now enforced. If you had set your own value at the top level (for example `max_threads = 9`), it is copied into the new table, except the values earlier releases shipped (`max_threads = 4`, `max_depth = 2`), which cannot be told apart from your own choice and so give way to the current defaults (4 and 1), and the summary notes that the old top-level line is ignored and can be deleted. If you already have an `[agents]` table, or write the keys as `agents.max_threads = ...` or `agents = { ... }`, `update` does not add another table: it keeps yours, lists any missing key as "new key available", and still notes a leftover top-level line.

`max_threads` caps how many agents run at once and works on every Codex runtime we tested. `max_depth` caps how deep agents can nest, but only on Codex's V1 multi-agent runtime; the V2 runtime ignores it (Codex source, openai/codex PR #20180). Which runtime a session uses depends on the model and Codex version, so on V2 the "no agent spawns children" rule in `/build` is an instruction to the model, not a Codex limit.

You do not need to re-run `$setup` after an update.

### Local development install

If you're hacking on pai-orbit itself, run the CLI directly from a checkout:

```bash
git clone https://github.com/the-psi/pai-orbit
cd your-project
node /path/to/pai-orbit/plugins/pai-orbit/adapters/codex/install.js init codex
```

Rebuild the dist after editing anything under `plugins/pai-orbit/core/`:

```bash
bash /path/to/pai-orbit/plugins/pai-orbit/build.sh
```

### Manual install (no npx)

If your team policy forbids running `npx` against a `github:` URL:

```bash
git clone https://github.com/the-psi/pai-orbit
cp -R pai-orbit/plugins/pai-orbit/dist/codex/. your-project/
chmod +x your-project/.codex/hooks/*.sh
```

That places the same files the CLI would.

---

## What lands in your project

```
project-root/
├── AGENTS.md                             # Codex reads at project root — slim rule book with absorbed hook intents
├── .agents/                              # Codex-native skills location (repo-scoped)
│   └── skills/
│       ├── analysis/       SKILL.md      # 7 operational skills — implicit invocation allowed
│       ├── board/          SKILL.md      # (no agents/openai.yaml — Codex default is implicit on)
│       ├── data-model/     SKILL.md
│       ├── epic/           SKILL.md
│       ├── git/            SKILL.md
│       ├── process-map/    SKILL.md
│       ├── simplify/       SKILL.md
│       │
│       ├── arch/           SKILL.md + agents/openai.yaml   # 15 mode skills — explicit only
│       ├── build/          SKILL.md + agents/openai.yaml   # (allow_implicit_invocation: false)
│       ├── data/           SKILL.md + agents/openai.yaml
│       ├── design/         SKILL.md + agents/openai.yaml
│       ├── domain/         SKILL.md + agents/openai.yaml
│       ├── groom/          SKILL.md + agents/openai.yaml
│       ├── incident/       SKILL.md + agents/openai.yaml
│       ├── orbit-plan/     SKILL.md + agents/openai.yaml   # renamed from `plan` (Codex has a built-in /plan)
│       ├── orbit-review/   SKILL.md + agents/openai.yaml   # renamed from `review` (Codex has a built-in /review)
│       ├── release/        SKILL.md + agents/openai.yaml
│       ├── setup/          SKILL.md + agents/openai.yaml
│       ├── suggest-skills/ SKILL.md + agents/openai.yaml
│       ├── test/           SKILL.md + agents/openai.yaml
│       └── ux/             SKILL.md + agents/openai.yaml
│
└── .codex/
    ├── AGENTS.override.md              # (optional) local-dev overrides for AGENTS.md — add to .gitignore
    ├── config.toml                     # approvals, sandbox, multi-agent bounds, [mcp_servers] commented
    ├── pai-orbit-config.md             # template — $setup fills it in
    ├── team.md                         # template — $setup fills it in
    ├── hooks.json                      # 4 registrations, official nested schema, with commandWindows
    ├── hooks/
    │   ├── _extract-touched-paths.py   # shared path-extraction helper (used by all 3 wrappers)
    │   ├── bash-guard.sh               # direct Claude Code port (PreToolUse)
    │   ├── bash-guard.ps1              # native Windows PowerShell equivalent
    │   ├── arch-drift-guard.sh         # core (called by wrapper)
    │   ├── arch-drift-wrapper.sh       # PostToolUse wrapper (stdin bridge)
    │   ├── arch-drift-wrapper.ps1      # Windows entry
    │   ├── lint-python.sh              # core (called by wrapper)
    │   ├── lint-python-wrapper.sh      # PostToolUse wrapper
    │   ├── lint-python-wrapper.ps1     # Windows entry
    │   ├── lint-ts.sh                  # core (called by wrapper)
    │   ├── lint-ts-wrapper.sh          # PostToolUse wrapper
    │   └── lint-ts-wrapper.ps1         # Windows entry
    ├── agents/                         # subagents (Codex-native TOML)
    │   ├── docs-writer.toml
    │   └── cross-repo-impact.toml
    └── templates/                      # scaffolding templates ($setup consumes)
        ├── AGENTS.md.template
        ├── agents/
        ├── docs/
        ├── rules/
        └── skills/
```

---

## First-run steps

Once the installer finishes (or you've copied the dist manually):

### 1. Launch Codex and trust the project

```bash
codex
```

If Codex prompts you to trust the project, accept. `.codex/hooks.json` only loads when the project is trusted. If you don't trust the project, you can still keep hooks in `~/.codex/hooks.json` (user-scope) — they load additively when both layers are trusted, not one-or-the-other.

### 2. Trust the hooks

In the Codex TUI, type:

```
/hooks
```

Four registrations should appear:

- `PreToolUse ^Bash$` → `.codex/hooks/bash-guard.sh` (blocks force-push, bulk staging, hook bypass, destructive rm)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `arch-drift-wrapper.sh` (advisory on structural file edits)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `lint-python-wrapper.sh` (runs `ruff check` on touched `.py`)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `lint-ts-wrapper.sh` (runs `eslint` on touched `.ts`/`.tsx`/`.js`/`.jsx`)

Trust each. **Codex records trust against the current hook-script hash**, so any script edit invalidates trust — you'll need to re-run `/hooks` after every upgrade or manual script change.

### 3. Run `$setup`

```
$setup
```

The setup skill will:

- Ask about your repo structure, task management, branching model, deploy target, docs home, and team.
- Fill `.codex/pai-orbit-config.md` and `.codex/team.md` from the templates.
- Fill the `--- CONFIGURE: add your repo paths here ---` block in `.codex/hooks/lint-python.sh` and `.codex/hooks/lint-ts.sh` with your project's actual repo paths. **Without this, the lint hooks exit early and never run** — this is the single most-important setup step.
- Scaffold `docs/` if it doesn't exist.

### 4. Verify

```
/skills
```

You should see all 23 skills. Seven operational (`analysis`, `board`, `data-model`, `epic`, `git`, `process-map`, `simplify`) plus 16 mode skills. The two renamed modes (`orbit-plan`, `orbit-review`) are in the list; `plan` and `review` are NOT (those would invoke Codex's built-ins).

---

## Day-to-day usage

### Invoking skills

**Operational skills** — invoke two ways:

- **Explicitly:** type `$skill-name` in the composer. E.g., `$git` to run through a commit flow; `$analysis` to run a change-impact assessment.
- **Implicitly:** Codex fires the skill when your natural-language prompt matches its description. E.g., "commit these changes" triggers `$git`; "what would break if I remove this endpoint?" triggers `$analysis`.

**Mode skills** — explicit only. Type `$mode-name`:

| Mode | Type | Purpose |
|------|------|---------|
| `$arch` | Explicit | Declare/maintain system architecture |
| `$build` | Explicit | Implement features and fixes |
| `$data` | Explicit | Explore data before coding |
| `$design` | Explicit | Architect a technical solution |
| `$domain` | Explicit | Capture domain/expert knowledge |
| `$groom` | Explicit | Formalize acceptance criteria |
| `$incident` | Explicit | Investigate a production incident |
| `$orbit-plan` | Explicit | Prioritize and sequence work (renamed from `plan`) |
| `$orbit-review` | Explicit | Review code, PRs, design (renamed from `review`) |
| `$release` | Explicit | Coordinate a release |
| `$setup` | Explicit | First-run scaffolding |
| `$suggest-skills` | Explicit | Recommend a skill for your problem |
| `$test` | Explicit | Write test plans / QA scaffolding |
| `$ux` | Explicit | Define user flows and interface behaviour |

Mode skills ship with `agents/openai.yaml` `allow_implicit_invocation: false`, so Codex will not fire them on description match. Modes are deliberate context switches — you type `$mode-name` when you want that headspace.

### Multi-agent primitives

Codex enables five collaboration tools by default via `features.multi_agent` (stable): `spawn_agent`, `send_input`, `resume_agent`, `wait_agent`, `close_agent`. The primary agent uses these to orchestrate subagents. Type `/agent` in the TUI to switch active agent threads.

`/build` splits work into code, tests and docs streams that the primary agent spawns directly (subagents never spawn children). Codex caps open agent threads and `spawn_agent` errors at the cap instead of queueing, so the orchestrator keeps open agents within the cap, closes finished ones with `close_agent`, and holds excess tasks until a slot frees.

pai-orbit ships two subagents:

- **`docs-writer`** — writes documentation in the project's `docs/` directory. Reads `.codex/pai-orbit-config.md → ## Docs` for the docs home configuration.
- **`cross-repo-impact`** — read-only analysis across multiple repos. Given an interface change, searches all configured repos for usages and classifies each as breaking, compatible, or unknown.

Ask Codex naturally: "Have the docs-writer subagent update the release notes." No special tool call needed.

### AGENTS.override.md

Codex reads `AGENTS.override.md` in preference to `AGENTS.md` in the same directory when both exist. Useful for local-dev overrides without editing the tracked `AGENTS.md` (e.g., an extra rule for your machine, a temporary constraint). Add `AGENTS.override.md` to `.gitignore` if you use it.

---

## Parity vs Claude Code

| Feature | Claude Code | Codex |
|---------|-------------|-------|
| Modes | `/build`, `/design`, ... as slash commands | `$build`, `$design`, ... as explicit skill invocations |
| Operational skills implicit fire | Yes | Yes (via `description` match) |
| Mode skills implicit fire | No | No (`agents/openai.yaml` policy — verified respected on v0.144.6) |
| Hooks | Auto-active on plugin install | Manual `/hooks` trust required; re-trust after every script edit |
| PreToolUse Bash guard | Yes | Yes (direct port; native PowerShell variant included) |
| PostToolUse lint / arch-drift | Yes | Yes (via wrappers that bridge Codex's `apply_patch` payload to the core Claude-shape scripts) |
| Subagents | Yes (Markdown+frontmatter with `tools:`) | Yes (TOML with 3 required + 6 optional fields; `tools:` dropped, tool inheritance from parent) |
| Multi-agent primitives as tools | Task tool (ephemeral) | `spawn_agent`, `send_input`, `resume_agent`, `wait_agent`, `close_agent` (via `features.multi_agent`) |
| Parallel execution | Task tool concurrency | Parallel supported; worktree isolation not officially documented on v0.144.6 |
| MCP servers | Yes | Yes (`[mcp_servers.<name>]` in `.codex/config.toml`) |
| `AGENTS.md` / `CLAUDE.md` | `CLAUDE.md` at project root | `AGENTS.md` at project root (with `AGENTS.override.md` precedence) |
| Slash command mode invocation | `/build`, `/design`, etc. | Removed at Codex 0.117.0 (`~/.codex/prompts/*.md` flat form). A namespaced `/prompts:<name>` form remains but pai-orbit does not use it. |

### What's still lost vs Claude Code (honest list)

1. **Slash-command mode invocation.** Modes are `$mode-name` skills only; there's no `/build`, `/design`, etc. Ergonomic regression from Claude Code (`/build` → `$build`); operational skills recover it via implicit invocation for the 6 operational cases.
2. **Hook auto-load.** Codex requires manual `/hooks` trust on first install and after every script edit. Skipped step = hooks silently disabled.
3. **Per-subagent tool restriction.** Claude Code agents can declare `tools: Read, Grep`. Codex subagents inherit tools from the parent by default; finer scoping via `mcp_servers` / `skills.config` overrides but coarser.
4. **Wrapper coupling.** `lint-python.sh`, `lint-ts.sh`, `arch-drift-guard.sh` cannot run directly on Codex — they run through wrapper scripts that parse touched paths from the `apply_patch` `tool_response` plaintext block or the patch body headers.
5. **Claude Code's interactive `/setup`.** Codex has no equivalent scaffolding UI. `$setup` still works but users hand-edit some steps.
6. **Some hook events.** Claude Code exposes hook events that Codex doesn't currently support (e.g., `Notification` at specific tool phases). None of pai-orbit's four hooks use them, so this is theoretical.

Everything else — skills, hooks (with wrappers), subagents, MCP, always-on rules — lands with real fidelity.

---

## Troubleshooting

**`/skills` doesn't list any pai-orbit skills.**
Check that `.agents/skills/` exists at your project root — this is Codex's skills path (Claude Code's skills path does not apply here). Codex looks at `.agents/skills/` first. Rerun the installer if the directory is missing.

**Skills appear in `/skills` but `$build` (or any `$mode-name`) doesn't do anything.**
The mode skill loaded but its body may be corrupted. Open `.agents/skills/build/SKILL.md` and confirm it has a `name:` and `description:` YAML frontmatter block, followed by the mode body. Reinstall if the file is empty or truncated.

**Hooks don't fire even after trusting them.**
Two common causes:

- The **project is not trusted** in Codex — `.codex/hooks.json` won't load. Trust the project when prompted, or set the trust manually via the CLI.
- A **script was edited after being trusted** — Codex records trust against the hash. Re-run `/hooks` and re-trust each entry.

**`lint-python.sh` fires but `ruff` never runs.**
The `repo=` block inside `.codex/hooks/lint-python.sh` is not filled in. Run `$setup` (or hand-edit the `--- CONFIGURE ---` block) to add your project's repo paths. Same applies to `.codex/hooks/lint-ts.sh` for TypeScript.

**Codex on native Windows: the advisory hooks silently no-op.**
The `.ps1` wrappers shell out to `bash` for the core scripts. If Git Bash / WSL isn't on `PATH`, the wrappers exit cleanly without running lint or arch-drift. `bash-guard.ps1` is a self-contained PowerShell port and works without Bash. Install Git Bash for full parity: `winget install --id Git.Git`.

**`codex exec --sandbox workspace-write` errors: `codex-windows-sandbox-setup.exe not found`.**
Windows-only edge case: the sandbox helper isn't discoverable from certain working directories. Workarounds: run `codex exec` with `--dangerously-bypass-approvals-and-sandbox` for automation contexts, or invoke Codex from a directory inside its install root.

**The installer aborts with `ERROR: refusing to overwrite existing project files.`**
`init codex` refuses to overwrite if ANY top-level dist entry already exists in your project (`AGENTS.md`, `.agents/`, `.codex/`, `README.md`, etc.). The installer prints the full list of conflicting entries. Two ways to proceed:

- **You already have pai-orbit installed** — run `npx github:the-psi/pai-orbit update codex` to upgrade (your settings are kept).
- **A different tool owns one of the conflicts** (e.g. a hand-written `AGENTS.md`, or another tool using `.agents/`) — back up or rename the conflicting entries first, then re-run `init codex`.

This safety guard was added after a review flagged that early versions only checked `.agents/skills/` — meaning a hand-written `AGENTS.md` could be silently clobbered on first install. Every top-level entry is now checked individually.

**I typed `/plan` in Codex and got an unexpected planner.**
That's Codex's **built-in `/plan`** command. pai-orbit's plan mode is `$orbit-plan` on Codex (renamed to avoid this exact collision). Same for `/review` (Codex built-in) vs `$orbit-review` (pai-orbit).

**Skills-list description looks cut off in `/skills`.**
Codex's initial skills-list budget is ~2% of the context window (~8k chars). If the total exceeds that, Codex auto-shortens descriptions. pai-orbit's adapter build enforces a total budget of 8000 chars across all 21 skills (currently ~4988), so you should not see truncation. If you do, check whether you added custom skills without re-running the total-budget check.

---

## Uninstall

Remove everything pai-orbit installed:

**macOS / Linux / WSL:**

```bash
rm -rf AGENTS.md .agents .codex/config.toml .codex/hooks.json .codex/hooks .codex/agents .codex/pai-orbit-config.md .codex/team.md .codex/templates
```

**Windows (PowerShell):**

```powershell
Remove-Item -Recurse -Force AGENTS.md, .agents, .codex\config.toml, .codex\hooks.json, .codex\hooks, .codex\agents, .codex\pai-orbit-config.md, .codex\team.md, .codex\templates
```

Leave `~/.codex/` alone unless you also want to clear user-scope Codex config.

---

## Version compatibility

- **Pinned baseline:** Codex CLI v0.144.6
- **Minimum tested:** v0.144.6
- **Untested / older:** anything below 0.144.6 — several primitives this adapter uses were validated on that pin. Older versions may work partially, but multi-agent primitives, `commandWindows`, and `agents/openai.yaml` respect are all version-dependent.
- **Newer versions:** should work if the primitives above stay stable. When a new Codex release lands, re-run the full checklist under [First-run steps](#first-run-steps) plus the interactive validation described in the adapter's Test plan.
