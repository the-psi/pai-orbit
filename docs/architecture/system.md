# System Architecture: pai-orbit
Last updated: 2026-09-14
Status: declared

## Services

| Service | Path / Repo | Stack | Purpose |
|---------|-------------|-------|---------|
| core | `plugins/pai-orbit/core/` | Markdown (modes/skills/agents) + bash (hooks) | Tool-agnostic source of truth for all modes, skills, agents, hooks, templates |
| claude-code adapter | `plugins/pai-orbit/adapters/claude-code/` → `dist/claude-code/` | bash build script | Full-fidelity compile of core to the Claude Code plugin format |
| cursor-plugin adapter | `plugins/pai-orbit/adapters/cursor-plugin/` → `dist/cursor-plugin/` | bash build script | Cursor plugin (rules, skills, commands, agents, hooks) |
| cursor adapter (legacy) | `plugins/pai-orbit/adapters/cursor/` → `dist/cursor/` | bash build script | Lossy `.cursor/rules/*.mdc` compile |
| copilot adapter | `plugins/pai-orbit/adapters/copilot/` → `dist/copilot/` | bash build script + Node install CLI | Compiles 31 invokable prompts, 5 auto-attaching instructions files, and the `.github/copilot-instructions.md` rule book, with an `npx` installer; hooks degrade to advisory text + opt-in pre-commit. The installer always copies the bundled `dist/` and makes one request to the `pai-orbit-copilot.tar.gz` release asset so GitHub counts the download (skip with `PAI_ORBIT_OFFLINE=1`) |
| codex adapter | `plugins/pai-orbit/adapters/codex/` → `dist/codex/` | bash build script + Node install CLI | Full-parity native compile (skills, hooks, subagents, `AGENTS.md`) with `npx` installer, which always copies the bundled `dist/` and makes one request to the `pai-orbit-codex.tar.gz` release asset so GitHub counts the download (skip with `PAI_ORBIT_OFFLINE=1`) |
| release + stats workflows | `.github/workflows/release-on-version-bump.yml`, `install-stats.yml` | GitHub Actions | On a version bump, publish `v<version>` with one asset per agent and push a `chore/marketplace-v<version>` branch that points the Claude Code marketplace at `pai-orbit-claude-code.zip` (a person opens and merges that PR); daily, record per-agent download counts and repo clones on the `stats` branch and publish the project site to GitHub Pages: home page `https://the-psi.github.io/pai-orbit/` and the download-stats dashboard with charts at `/install-stats/` (`.github/site/`, `.github/install-stats/`). See [ADR 2026-11-05](../decisions/2026-11-05-install-tracking-via-release-assets.md) |

## Communication

| From | To | Protocol | Notes |
|------|----|----------|-------|
| top-level `build.sh` | each `adapters/*/build.sh` | shell invocation | Discovers and runs every adapter automatically |
| adapter build.sh | `core/` | filesystem read | Reads `${CORE_DIR:-../../core}` |
| adapter build.sh | `dist/<tool>/` | filesystem write | Writes `${DIST_DIR:-../../dist/<tool>}`, which is committed |

## Data Stores

None — this is a static content pipeline (markdown/bash in, markdown/bash out). No database, cache, or queue.

## Data Flow

```mermaid
graph LR
    core[core/ — modes, skills, agents, hooks, templates] --> claudecode[adapters/claude-code/build.sh]
    core --> cursorplugin[adapters/cursor-plugin/build.sh]
    core --> cursor[adapters/cursor/build.sh]
    core --> copilot[adapters/copilot/build.sh]
    core --> codex[adapters/codex/build.sh]
    claudecode --> distcc[dist/claude-code/]
    cursorplugin --> distcp[dist/cursor-plugin/]
    cursor --> distc[dist/cursor/]
    copilot --> distco[dist/copilot/]
    codex --> distcx[dist/codex/]
```

## System Boundaries

**Inside this system:** `core/`, `adapters/*/`, `dist/*/`, and `docs/` in this repo.

**Outside this system (not owned, treated as external):**
- The Claude Code host application/runtime that loads the plugin
- GitHub (Issues, Projects v2) — used as the board, not owned by this repo
- The Claude Code plugin marketplace mechanism (`marketplace.json` resolution)
- Consuming target-project repos — they install `dist/claude-code/` (or another adapter's bundle) and generate their own `.claude/` config via `/setup`; this repo has no visibility into or control over that generated config

## Open Questions

- [x] ~~`constraints.md` rule 6 requires full adapter parity, but `cursor` (legacy) is documented as "lossy" and `codex` as "experimental" today — both are known to fall short. Bring them to parity, or revisit the rule.~~ — **Partially resolved 2026-07-30 by the codex adapter upgrade.** Codex is now full-parity (native skills, hooks, subagents, npx installer) — see `docs/decisions/2026-07-19-codex-adapter-decisions.md`. `cursor` (legacy) remains a documented lossy path retained only for teams that cannot install the `cursor-plugin` build; the Cursor plugin adapter is full-parity and is the recommended install for Cursor users. Rule 6 is now met by all recommended install paths (`claude-code`, `cursor-plugin`, `codex`); the legacy `cursor` fallback is a deliberate documented exception.
- [x] ~~`kiro-power` ships with no agent or hook fidelity — accepted at introduction per `docs/decisions/2026-08-18-add-kiro-power-adapter.md`; revisit when Kiro gains an agent/hook-equivalent primitive.~~ — **Resolved 2026-09-14 by removing the adapter.** Rather than carry the gap indefinitely, `kiro-power` was withdrawn — see `docs/decisions/2026-09-14-remove-kiro-power-adapter.md`. Kiro is no longer a supported target; Kiro users have no pai-orbit install path.
- [ ] `/build` sub-agent worktree isolation is enforced only on `claude-code` (`isolation: "worktree"`); codex, cursor-plugin and copilot have no per-sub-agent worktree flag, so they keep the generic guidance — a recorded rule 6 exception, see `docs/decisions/2026-10-08-claude-code-only-build-subagent-rules.md`. Model tiering is portable and is tracked in #84 for the other adapters. Revisit when another tool adds a per-sub-agent isolation primitive.
