---
name: "setup"
description: "Interactive first-run scaffolding. Generates .codex/pai-orbit-config.md, .codex/team.md, .codex/config.toml, docs/ scaffold; fills lint hook repo paths and stack-builder agents. Explicit invocation only."
---

You are now in SETUP MODE.

Configure `pai-orbit` for this project. Run once when starting, re-run when the stack or team changes significantly.

Switch out when:
- Setup is complete → return to whatever you were doing, or run `/arch init` next
- Architecture needs to be declared → `/arch init`

---

## Re-run safety (Codex — read before Step 1)

`$setup` may be run on a project that is already configured (for example after `update codex`). Before asking anything, read the existing `.codex/pai-orbit-config.md`, `.codex/team.md`, and the `repo=` blocks inside `.codex/hooks/lint-python.sh` and `.codex/hooks/lint-ts.sh`. Ask only about fields that are empty or still placeholders (`{{...}}`, `repo=""`). **Never overwrite a value that is already configured** — show it and keep it unless the user explicitly asks to change it.

## Step 1 — Discover

Before asking anything, read what already exists:

- Scan the repo root for `package.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, `pom.xml` — infer languages and frameworks
- Check for `docker-compose.yml`, `Makefile`, cloud config files (`fly.toml`, `vercel.json`, `app.yaml`) — infer deployment
- Look for existing `AGENTS.md`, `.codex/pai-orbit-config.md`, `.codex/team.md` — note what is already configured
- Count top-level directories that look like services (api/, frontend/, backend/, app/, etc.)
- Check if this is a monorepo or multi-repo workspace
- Look for `.github/`, `.gitlab/`, `linear.json`, `jira-config` — infer task management platform

Report a brief summary of what was found before asking any questions.

## Step 2 — Ask (only what can't be inferred)

Ask all unresolved questions in a single block — do not ask one at a time. Cover:

1. **Repo structure** (if ambiguous): monorepo with these services, or separate repos?
2. **Tech stack** (per service, if not clear from files): language + framework?
3. **Task management**: GitHub Issues / GitHub Projects v2 / Linear / Jira / GitLab / Azure DevOps / Notion / none? Provide board URL(s). Do **not** ask for label taxonomy here — the board interview in Step 2b will query it from the API.
4. **Branching model**: GitHub Flow (feature branches → main) / GitFlow (develop + release branches) / trunk-based (direct to main with flags)?
5. **Deployment**: cloud provider + target (Cloud Run, Vercel, Railway, AWS ECS, bare VPS, etc.)? One command or per-service?
6. **Docs home**: in-repo `docs/` / dedicated docs repo (provide path) / Confluence (provide space URL) / Notion (provide workspace)?
7. **Multi-repo project?**: Does this service repo belong to a larger multi-repo project with a separate repo for system-level docs (cross-cutting ADRs, epics spanning services, system-wide domain knowledge)? If yes, what is the path or git URL to that system docs repo?
8. **Architecture (optional — can be done later with `/arch init`):** What services exist and how do they communicate? Any hard constraints — things that must never happen across the codebase? (e.g., "services must not share DBs", "frontend talks only to api-gateway")
9. **Team**: names, roles, and handles (GitHub username / Linear ID / Jira user ID / Azure DevOps identity (email) as relevant). Who is the default assignee for code issues? Who owns domain/expert decisions?
10. **MCP servers (optional)**: do you have any MCP servers configured for this project? Answer for each category — enter the server name or "none":
    - **Git**: GitHub MCP / GitLab MCP / none
    - **Board**: GitHub Projects MCP / Linear MCP / Jira MCP / none
    - **Docs**: Confluence MCP / Notion MCP / none
11. **How should commands ask you questions?** (`reference/decide-or-ask.md`)
    - **`decide-first`** — a command decides what the documents and code support, writes down each decision with its source, and asks everything else in one message.
    - **`one-by-one`** — a command asks and confirms each point in turn. This is how pai-orbit worked before this setting existed.

    Ask this on a first setup. On a re-run, when `.codex/pai-orbit-config.md` already exists and has no `## Decision style` section, do **not** add one and do not ask: the project keeps `one-by-one` until the team adds the section itself. Mention the setting once in the summary so they know it exists.

    If MCP servers are configured, they will be preferred over CLI shell commands at runtime (with shell as fallback). If none are configured, all operations use shell commands — no MCP setup is required.

## Step 2b — Board Column Discovery (after Step 2 answers arrive)

Once the user confirms the task-management platform, run only that platform's discovery below. Query the live board for its actual label/state taxonomy. Do **not** assume any column names or label patterns.

For every platform, adapt shell examples to the user's active shell. Bash continuations, loops, `/dev/null`, and `||` are not portable to Windows PowerShell 5.1. Use a single-line command or native shell syntax, inspect each command's exit status, and report failures before using its output. If a JSON helper such as `jq` is unavailable, read the CLI's JSON output directly.

### GitLab

First, query the project's boards:

```bash
# Replace <namespace/project> with the project path from the board URL
glab api /projects/<encoded-namespace%2Fproject>/boards \
  | jq -r '.[] | "\(.id): \(.name)"'
```

**If boards exist**, present the list and ask:

> "Which board(s) define your team's workflow? You can select one or more (e.g. `1` or `1,3`). If you select multiple, their lists will be merged in the order you list them."

For each selected board, fetch its lists (each list maps directly to a column label):

```bash
glab api /projects/<encoded-namespace%2Fproject>/boards/<board_id>/lists \
  | jq -r '.[] | "\(.position): \(.label.name) (color: \(.label.color))"'
```

The lists are already ordered by `position`. Present the merged, ordered column→label table to the user and ask them to confirm or reorder before writing config. Do not ask the user to type label names — derive them directly from the board lists.

**If no boards exist** (empty array), fall back to querying all labels:

```bash
glab api /projects/<encoded-namespace%2Fproject>/labels --paginate \
  | jq -r '.[] | "\(.name) (color: \(.color))"'
```

Present the full label list — **include every label, not just scoped `workflow::*` ones**. Standalone labels like `To Do`, `Design`, and `Blocked` are valid column markers and must be captured.

Then ask:

> "No boards found. Which of these labels represent board columns? List them in the order they appear on the board (left → right), separated by commas. Include both scoped (e.g. `workflow::In Progress`) and standalone (e.g. `To Do`) labels."

After the user confirms the ordered list, fetch all labels with `glab api /projects/<encoded-namespace%2Fproject>/labels --paginate`. Check the command's exit status before reading its JSON output; if it fails, report the error and stop. Compare each confirmed label with the returned names using exact matches.

If any label is missing, warn: "Label '<name>' does not exist on this project. Create it in GitLab first, or correct the name, then confirm again." Do not write the config until all labels are confirmed present.

When writing the `## Agile Board → columns` table in the generated config, include **all** confirmed column labels (both scoped and standalone) and append this comment directly above the table:

```
# Re-run /setup or update this table if labels change on the board.
```

### GitHub Projects v2

```bash
# Replace <owner> and <number> with values from the board URL
gh project field-list <number> --owner <owner> --format json \
  | jq -r '.fields[] | select(.name == "Status") | "field \(.id)", (.options[] | "\(.id): \(.name)")'

# Project node ID (needed for moves)
gh project view <number> --owner <owner> --format json | jq -r '.id'
```

Present the Status field options and ask the user to confirm their column order (they are already ordered but may want to exclude terminal states like "Done" from active workflow). Keep the project ID, Status field ID and each option ID for the mode transition map below.

If `gh project field-list` fails (classic Projects), fall back to asking the user to list column names manually.

### Linear

```bash
linear team list
# or via the Linear MCP if available
```

Present the team's workflow states and ask the user to confirm the ordered column list. If the CLI is unavailable, ask the user to copy the state names from their Linear workspace settings. Keep the team ID and each workflow state ID for the mode transition map below — via the Linear MCP, or ask the user to copy them from Linear's settings if neither MCP nor CLI exposes them.

### Azure DevOps

Run this section only when the selected board type is **Azure DevOps**. Infer organisation, project, and team from the board URL and existing config where possible; ask the user to confirm unresolved values together. Also confirm the work-item type used on that board (for example, User Story or Product Backlog Item); never assume a type or use its states for another type.

Before querying Azure, run the **Azure preflight** in `/board` (CLI, extension, and project access checks). If it fails, report the remedy and stop; a manual list must not bypass a failed access check.

Use the confirmed team to discover its areas:

```text
az boards area team list --org "https://dev.azure.com/<org>" --project "<project>" --team "<team>" -o json
```

Present the team's default and available area paths and ask the user to confirm the path for new work items. If the query fails or returns no usable areas, ask for the exact area path from that team's Azure Board settings; do not silently substitute the project root. Save the confirmed `Team` and `Area path` only in the Azure config block. Team selects the area settings during setup; Area path is passed when creating work items. An area is not a sprint/iteration, so do not derive `--iteration` from either value.

Next, discover the service resource for work-item states. `az devops invoke`'s `--area`/`--resource` values are internal location-service names, not literal REST path segments. Fetch the listing without a case-sensitive name filter:

```text
az devops invoke --org "https://dev.azure.com/<org>" -o json
```

Inspect the returned resources for area `wit` and resource name `workitemtypestates`, comparing names case-insensitively. Use the exact returned area/resource spelling for the call below. If the command fails, the listing is empty, no matching resource exists, or the pair is ambiguous, stop discovery and use the manual state-mapping fallback below. Never invoke a resource with empty or guessed values.

```text
az devops invoke --org "https://dev.azure.com/<org>" --area "<area-from-discovery>" --resource "<resourceName-from-discovery>" --route-parameters "project=<project>" "type=<work-item-type>" --api-version 7.1 --query "value[].name" -o tsv
```

Check both exit status and output. A non-zero exit, empty state list (`[]`, null, or blank output), or malformed result means discovery failed, even if the command exited successfully.

Present the discovered states and ask the user to confirm the board's column order and each column's corresponding state. Process states are not necessarily the board's displayed columns; do not assume the API's order is the board order. If discovery failed, ask the user to copy the exact column-to-state mapping for the selected work-item type from Azure Board settings. Never guess or save empty/example values.

Save `Work-item type`, the confirmed `columns` mapping, and a separate `Closing state` in the Azure config block. Confirm the closing state even if the user excludes it from the active columns; never hardcode `Closed` or infer that the last active column is terminal. If multiple columns map to one state, explain that state-only updates cannot distinguish those columns and board placement may need to be done manually.

Keep the work-item type and each column's confirmed work-item state for the mode transition map below.

### Jira

Ask the user to provide their workflow stages (column names) in order as a comma-separated list. Then resolve each status ID — via the Jira MCP if configured, otherwise:

```bash
jira issue list --project <key> --plain --columns status --no-headers | sort -u   # sanity check names
# status IDs: the Jira MCP, or ask the user to copy them from Project settings → Workflows
```

Keep the project key and each status ID for the mode transition map below.

### GitHub Issues / Notion / none


No API query needed. Ask the user to provide their workflow stages (column names) in order as a comma-separated list.

### Mode transition map (every board type)

After the columns are confirmed, build the map that tells `groom`, `design`, `build` and `review` where to move their ticket at close-out. The board skill's `transition(mode)` reads it.

**Boards with no column to move** (GitHub Issues, Notion, none): write every row as `no move` and tell the user why ("this board type has no columns to move between"). Skip the rest of this step.

**1. Suggest a target per mode**, in order groom → design → build → review. Match each mode's synonyms **case-insensitively as substrings** against the confirmed column names, in priority order; first match wins. Only suggest columns that exist on the board.

| Mode | Synonyms (priority order) | Previous target |
|------|---------------------------|-----------------|
| groom | Ready for Design, Design, Groomed, Refined, Ready | the board's first column |
| design | Ready for Build, Build, Ready for Dev, To do, Ready | groom's target |
| build | In review, Review, Code review, QA, Testing | design's target, else groom's |
| review | Approved, Ready to merge, Ready for release | build's target |

- **No synonym matches** → name the gap ("no review-like column found"), then suggest the next column after the previous target in board order. Offer another real column or `no move` as alternatives.
- **Review never falls back.** No synonym match → suggest `no move`. Never suggest Done for review — Done comes from the merge. The user may still pick Done by hand.
- **Collapse rule:** a suggestion at or before the previous mode's target becomes `no move` (e.g. design matching the same "Ready" column groom already moves to).

Example — columns Backlog, Ready, In progress, In review, Done: groom → Ready; design → Ready → collapses to `no move`; build → In review; review → `no move`.

**2. Confirm.** Show the full map (mode, target column, column ID) and get confirmation of **every row** before saving. The user may change any row to another real column or `no move`.

**3. Re-run on a project that already has `## Mode transitions`.** Compare each saved row with the live board **by ID**:

| Saved row vs live board | Action |
|-------------------------|--------|
| ID present, same name | keep — no question |
| ID present, name changed | flag as renamed; suggest updating the name, keep the ID |
| ID gone | flag as broken; re-run the suggestion for that mode |
| A new column matches a mode's synonyms better | flag as an optional change; default keeps the saved row |

Show only the flagged rows; keep every row the user does not change. A table with non-standard headers (hand-written) is read by position — mode, target, ID — and rewritten with the canonical headers, rows kept. If the section is absent (a project set up before 1.15.0), run the full flow above.

---

## Step 3 — Generate

Create the following files. Tell the user what was created and what they need to fill in by hand.

### `.codex/pai-orbit-config.md`

Use the template at `templates/pai-orbit-config.md.template`. Fill all sections from the answers above and the board discovery in Step 2b.

For the `## Agile Board → columns` table, use **only** the column names and labels confirmed in Step 2b — never write placeholder or example values. Delete the tool-specific comment blocks that don't apply to the chosen board type.

For the `## Decision style` section: write `Ask level` with the answer to question 11, and `Second check: on` when the answer is `decide-first`. On a re-run where the existing config has no such section, leave it out (see question 11).

For the `## Mode transitions` section, write the map confirmed in Step 2b with the real board IDs and column IDs — never placeholders. Keep only the board-IDs header that matches the board type.

For the `## System Docs` section:
- If the user answered **no** to the multi-repo question: omit the `## System Docs` section entirely from the generated file (do not write it with blank values).
- If the user answered **yes** and provided a **relative path**: check whether that directory exists before writing. If it does not exist, warn the user ("System docs path not found — writing the pointer anyway; ensure the repo is cloned before running commands") and write it as given.
- If the user answered **yes** and provided a **git URL**: write it as-is. Do not attempt to clone or validate — note that the user must clone the repo locally before commands can read from it.

### `.codex/team.md`

Use the template at `templates/team.md.template`. Populate from team answers.

### `AGENTS.md`

Use the template at `templates/AGENTS.md.template`. Fill in:
- Project name and one-line description
- Sub-projects / services table (name, path, stack, purpose)
- Commands section (dev server, build, test for each service)
- Leave architecture section with clear `<!-- TODO: fill in by hand -->` markers

### Stack agents

For each service, pick the closest agent template from `templates/agents/`:
- FastAPI → `fastapi-builder.md`
- Next.js → `nextjs-builder.md`
- Django → `django-builder.md`
- Express/Node → `express-builder.md`
- React/Vite (frontend only) → `react-vite-builder.md`
- Anything else → `generic-service-builder.md`

Write the generated agent to `.codex/agents/<service>-builder.md`. Replace all `{{PLACEHOLDER}}` markers with actual values.

### Project rules

Copy `templates/rules/decisions.md` to `.codex/rules/decisions.md`.

This file defines when an ADR is required and how to create one. It is read by every session via the rules directory so the obligation applies regardless of which skill or agent is active.

### Hooks

**Step A — Create the hooks directory:**

```bash
mkdir -p .codex/hooks
```

**Step B — Write the safety hooks.** Use the Write tool to create each file with the exact content from the plugin's `hooks/` directory:

- Write `.codex/hooks/bash-guard.sh` — content from `hooks/bash-guard.sh`
- Write `.codex/hooks/arch-drift-guard.sh` — content from `hooks/arch-drift-guard.sh`

For each language detected, write the linting hooks:
- Python detected → write `.codex/hooks/lint-python.sh` from `hooks/lint-python.sh`; update any repo-specific paths
- TypeScript/JavaScript detected → write `.codex/hooks/lint-ts.sh` from `hooks/lint-ts.sh`; update any repo-specific paths

**Step C — Set exec bit on all hooks:**

```bash
chmod +x .codex/hooks/*.sh
```

**Step D — Generate `.codex/config.toml`.**

First, resolve the absolute path to the project root so that hook paths in `settings.json` are not relative (relative paths break when Claude runs from a subdirectory):

```bash
git rev-parse --show-toplevel 2>/dev/null || pwd
```

Use the output as `<PROJECT_ROOT>` in the hook commands below.

If `.codex/config.toml` already exists, read it first and merge the `hooks` key in — do not overwrite unrelated keys. If it does not exist, create it. The hooks block to write (replace `<PROJECT_ROOT>` with the resolved absolute path):

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash", "hooks": [{ "type": "command", "command": "<PROJECT_ROOT>/.codex/hooks/bash-guard.sh", "timeout": 10 }] }
    ],
    "PostToolUse": [
      { "matcher": "Edit|Write", "hooks": [
        { "type": "command", "command": "<PROJECT_ROOT>/.codex/hooks/lint-python.sh", "timeout": 30, "async": true },
        { "type": "command", "command": "<PROJECT_ROOT>/.codex/hooks/lint-ts.sh", "timeout": 60, "async": true },
        { "type": "command", "command": "<PROJECT_ROOT>/.codex/hooks/arch-drift-guard.sh", "timeout": 5, "async": true }
      ]}
    ]
  }
}
```

Omit `lint-python.sh` from the PostToolUse array if Python was not detected. Omit `lint-ts.sh` if TypeScript/JavaScript was not detected.

**Step E — Validate hook paths.** Run the following and warn if any hook is missing or not executable (use the absolute path resolved in Step D):

```bash
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
for hook in bash-guard.sh arch-drift-guard.sh; do
  [ -x "$PROJECT_ROOT/.codex/hooks/$hook" ] \
    && echo "✅ $PROJECT_ROOT/.codex/hooks/$hook" \
    || echo "⚠️  $PROJECT_ROOT/.codex/hooks/$hook — not found or not executable"
done
```

If any hook is missing, re-run Steps B–C before proceeding. Do not continue to Step 4 with a broken hook configuration — a missing `bash-guard.sh` will cause a non-blocking error on every Bash tool call.

### MCP configuration

If the user provided MCP server answers in Step 2, write an `## MCP` section to `.codex/pai-orbit-config.md`:

```markdown
## MCP

git: {{GIT_MCP_SERVER}}
<!-- Choose one: github | gitlab | none -->

board: {{BOARD_MCP_SERVER}}
<!-- Choose one: github | linear | jira | none -->

docs: {{DOCS_MCP_SERVER}}
<!-- Choose one: confluence | notion | none -->
```

Omit the `## MCP` section entirely if all three answers are "none" — do not write a section with all-none values.

### Docs scaffold

If `docs/` does not exist, copy the scaffold from `templates/docs/` to the configured docs path.
If a dedicated docs repo path was given, create the scaffold there.
If Confluence or Notion: skip the scaffold, note the MCP setup required (see Getting Started).

This includes `templates/docs/domain/product-capabilities.md`, the file `/build` appends to
after every ship. Replace its placeholder surfaces in the Contents table and `##` sections with
this product's actual surfaces — the axis that stays stable as the product grows. Leave its
"How to maintain it" header intact: `/build` reads those rules to decide where a new entry goes,
and without them the file drifts into a reverse-chronological build log.

### Architecture scaffold

Copy `templates/docs/architecture/system.md`, `constraints.md`, `stack.md`, and `drivers.md` to `docs/architecture/` (replacing `{{PROJECT_NAME}}` and `{{DATE}}`).

Populate `stack.md` from the language and framework info discovered in Step 1.

If the user answered the architecture question (Step 2, item 8), pre-populate the service table in `system.md` and the rules in `constraints.md` from those answers. Otherwise leave as stubs.

Tell the user: "Run `/arch init` to complete your architecture declaration. Once declared, `/build` and `$orbit-review` will read `constraints.md` to enforce architectural rules automatically."

## Step 4 — Report

List every file created. For each:
- ✅ Complete — no action needed
- ⚠️ Stub — what the human needs to fill in

Architecture files:
- ⚠️ Stub — `docs/architecture/system.md` — run `/arch init` to complete
- ⚠️ Stub — `docs/architecture/constraints.md` — run `/arch init` to define rules
- ✅ Generated — `docs/architecture/stack.md` (populated from detected stack)

Board:
- ✅ Generated — `## Mode transitions` in `.codex/pai-orbit-config.md` — mode→column map used for automatic board moves at groom/design/build/review close-out (or every row `no move` if the board has no columns)

Rules:
- ✅ Generated — `.codex/rules/decisions.md` — ADR obligation rules (when to write one, how)

Hooks:
- ✅ Generated — `.codex/hooks/bash-guard.sh` — blocks force-push, bulk staging, hook bypass, destructive rm
- ✅ Generated — `.codex/hooks/arch-drift-guard.sh` — advisory nudge on structural file edits
- ✅ Generated (if Python) — `.codex/hooks/lint-python.sh` — runs ruff after Python edits
- ✅ Generated (if TS/JS) — `.codex/hooks/lint-ts.sh` — runs eslint after TypeScript/JavaScript edits
- ✅ Generated — `.codex/config.toml` — wires all hooks to Claude Code tool-use events

If any hook shows ⚠️ in the Step 3 validation output, surface it here with instructions: "`.codex/hooks/<name>.sh` is missing. Re-run `/setup` or manually copy the file from the pai-orbit plugin's `hooks/` directory and run `chmod +x` on it."

End with: "Run `/suggest-skills` after a few sessions to discover operational skills worth adding."

---

## Appendix: decide or ask

Referenced above as `reference/decide-or-ask.md` — inlined here since Codex skills are flat files with no sibling-file lookup:

# Decide or ask

Shared by every mode that asks the user to choose, confirm, or answer. It sets **how much the mode decides itself and how it asks the rest**. Resolve the ask level once per session, before the mode's first question.

## Ask level

Read `.codex/pai-orbit-config.md → ## Decision style → Ask level`.

| Value | Meaning |
|-------|---------|
| `one-by-one` | Follow the mode exactly as written: ask and confirm each point in turn. **Nothing below this section applies.** |
| `decide-first` | Decide what the evidence supports, write down each decision with its source, and ask everything else once. The rest of this file applies. |

- No `## Decision style` section, no `Ask level` line, or an unreadable value → `one-by-one`. Never assume `decide-first`.
- An unattended contract in the session (a run with no person present) sets `decide-first` regardless of the config, and its rules for delivering questions and results apply on top of this file.
- State the level once at the start: "Ask level: `decide-first` (from `.codex/pai-orbit-config.md`)".

## What `decide-first` changes, and what it does not

It changes **decisions about content**: purpose, scope, scenarios, requirements, design choices, test coverage — every place the mode says to propose something and wait for the user's confirmation or pick.

It does **not** change:

- **Permission for an action**: push, move or close a card, post a comment, deploy, delete. Ask for these as the mode says.
- **The mode's own checks and gates**: phase order, audits, readiness gates, the output format. Run them all. A phase that ended with "confirm with the user" now ends with "decided from evidence, or listed as a question".
- **What the mode may write**: no mode gains a new output or a wider scope.

## 1. Look before deciding

For each open point, look in this order and stop at the first source that answers it:

1. Answers people already gave: `decisions-log.md` in the feature folder, and what the user said earlier in this session.
2. The ticket or issue text.
3. Domain documents (`<docs root>/domain/`).
4. Architecture documents and `constraints.md`.
5. Decision records (`<docs root>/decisions/`).
6. The existing code and its tests.

**When two sources disagree, that is a question.** Name both sources in it. Do not pick one.

## 2. Decide by how strong the evidence is

| Evidence | Do |
|----------|-----|
| **Direct** — a source states the answer | Decide. |
| **Similar case** — the code or a document handles a comparable case one way | Decide, and mark it `check at approval`. |
| **None** | Ask. |

**Business rules need direct evidence.** Money, tax, legal or regulatory behaviour, security and access, deleting or changing stored data, and anything that changes what a user of the product experiences: a similar case is not enough. Ask.

**Choices about how the code is built**, that a later change can undo: follow what the project already does. Introduce a new pattern only with a stated reason, and record it.

Never fill a gap with a common default, an industry habit, or what "most products" do. That is a guess. If it is the best you have, it is your **recommended answer to a question**, not a decision.

## 3. Write down every decision

Every decision the mode took without the user goes into an `## Assumptions` section of the mode's output file, one row each:

```
## Assumptions
| # | Decision | Source | Check at approval |
|---|----------|--------|-------------------|
| 1 | Totals round half up | `docs/domain/rounding.md` line 12 | |
| 2 | Credit notes round the same way | `src/creditNote.js` line 40 (similar case) | yes |
```

- **Source** is a file and line, the ticket text quoted, or the entry in `decisions-log.md`.
- A decision with no source does not go in this table. It becomes a question.
- If the mode decided nothing itself, write the section with the single line `None — every point was answered by a person.`

## 4. Ask everything once

1. **Finish reading and reasoning first.** Work through all of the mode's phases with the evidence you have. Collect every open point. Ask nothing until the list is complete.
2. **Look ahead.** Add the business questions that the next modes will need answered (design, test planning, build), so the user is not stopped again later. Carry forward only business questions — not choices about how the code is built.
3. **Ask in one message.** Show the draft first (what the mode decided, with sources), then the questions, numbered:

   ```
   Q1. <question>
       Why it matters: <what it blocks>
       Options: a) <option>  b) <option>
       Recommended: a — <one sentence naming what it rests on>
   ```

   - `Recommended` names the option you would pick. With no honest basis, write `Recommended: none — nothing in the documents covers this.` Never invent a reason.
   - A recommendation is advice. Do not act on it, and do not carry it into later work, until the user answers.
4. **Where a question depends on an earlier one**, ask it anyway and state the answer you assumed: "Q4 (assuming Q2 = a)".
5. **Take the answers in one reply**: by number ("1a, 2b, 3: thirty days"), or "accept all recommendations" — which covers only the questions that have one.
6. **A second round** is allowed only when an answer overturns an answer you assumed in step 4. Say which question changed it. Two rounds at most; if a third would be needed, list what is still open under `## Open questions` with an owner and stop there.

After the answers: apply them, move each from a question to the output as a confirmed point (not to `## Assumptions` — a person decided it), and finish the mode's remaining steps.

## 5. Second check

Applies to grooming and design. Read `.codex/pai-orbit-config.md → ## Decision style → Second check`: `on` (default at `decide-first`) or `off`.

Before the session-close gate, have the `## Assumptions` table checked **by a reader that did not write it**: spawn the `assumption-checker` agent when the tool supports sub-agents; otherwise re-read each row yourself against its source, with the source open and without relying on your earlier reasoning.

For each row the check answers: does the source exist, does it say what the row claims, and is a business rule resting on a similar case? A row that fails becomes a question, and is asked with the others — run the check **before** step 4's message, so it does not cost a second round.

**After the answers come back, the check does not start another round by itself.** Check only the rows that are new or that an answer changed; a row the check already passed is not checked again. A row that fails now is a question only when it is a business rule with no source at all (section 2). Any other failing row stays in the table, marked `check at approval`, with the checker's remark, so the person who approves the document decides it there.

## 6. Keep the answers

- Append every answer to `decisions-log.md` in the feature folder: the date, the question, the answer, who gave it. Create the file if it does not exist.
- An answer in `decisions-log.md` is settled. Do not ask it again in this or a later mode.
- When an answer reads like a rule for the whole product, not just this feature, **suggest** adding it to a domain document. Do not edit the domain document yourself.

---

## Codex-specific setup (appended by the Codex adapter — not part of core setup.md)

The steps above are the tool-agnostic setup. Codex CLI has a few extra one-time knobs to turn on. Run through these after the core setup completes.

### 1. Trust the hooks

Codex requires explicit trust for every hook script before it fires. Run:

```
/hooks
```

Review the four registrations that pai-orbit ships:

- `PreToolUse ^Bash$` → `.codex/hooks/bash-guard.sh` (blocks force-push, bulk staging, hook bypass, destructive rm)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `.codex/hooks/arch-drift-wrapper.sh` (advisory on structural file edits)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `.codex/hooks/lint-python-wrapper.sh` (runs `ruff check` on touched `.py` files)
- `PostToolUse ^(apply_patch|Edit|Write)$` → `.codex/hooks/lint-ts-wrapper.sh` (runs `eslint` on touched `.ts`/`.tsx`/`.js`/`.jsx` files)

Trust each. Codex records trust against the current hook-script hash, so **any edit to a hook or wrapper invalidates trust** — re-run `/hooks` after every upgrade or manual script change.

### 2. Project trust

`.codex/hooks.json` only loads when the project is trusted. If Codex tells you the project isn't trusted yet, trust it via the CLI prompt on first invocation. Project-scope and user-scope (`~/.codex/hooks.json`) layers are **additive** — if you also keep user-scope hooks, both fire together, not one-or-the-other.

### 3. Fill in the lint hooks' repo paths

The core lint hooks (`.codex/hooks/lint-python.sh`, `.codex/hooks/lint-ts.sh`) each contain a placeholder block:

```
# --- CONFIGURE: add your repo paths here ---
repo=""
# case "$file" in
#   /path/to/your/api/*) repo=/path/to/your/api ;;
# esac
# --- END CONFIGURE ---
```

Replace with your project's actual repo paths (one `case` arm per repo/service that has a `venv/` or `node_modules/` with the linter installed). Until this is filled in, the lint hooks exit early on line 28 and never actually run `ruff` / `eslint`.

`update codex` preserves this block: it is copied from your existing script into the new release, so you do not need to redo it after an upgrade. Keep the `# --- CONFIGURE` / `# --- END CONFIGURE ---` marker lines — the update relies on them.

### 4. Verify TOML subagents load

Run `/agent` to list the two subagents pai-orbit ships:

- `docs-writer` — writes documentation in the project's docs directory
- `cross-repo-impact` — read-only cross-repository analysis

If either is missing, check `.codex/agents/docs-writer.toml` and `.codex/agents/cross-repo-impact.toml` are present and syntactically valid TOML.

### 5. Initialise `.codex/config.toml`

The adapter ships a `.codex/config.toml` template with pai-orbit's default approval policy (`on-request`), sandbox mode (`workspace-write`), and multi-agent bounds (in the `[agents]` table: `max_threads=4`, `max_depth=1`; `/build` runs a flat orchestrator within these, spawning task agents directly and closing finished ones; `max_depth` is enforced only on Codex's V1 multi-agent runtime, so on V2 the flat shape comes from `/build`'s instructions). Review these before your first session and adjust if your team runs in a stricter or more permissive posture.

Any MCP servers you use (GitHub, Slack, Linear, etc.) can be added to the `[mcp_servers.<name>]` blocks in the same file. pai-orbit ships no MCP integrations by default.

### 6. Ensure hook scripts are executable

On macOS / Linux: `chmod +x .codex/hooks/*.sh`.
On Windows: the `.ps1` variants are called via `commandWindows` and don't need an execute bit, but ensure `python` and `bash` are on PATH (the wrappers shell out to both). Codex on native Windows without Git Bash / WSL will still get `bash-guard.ps1` (native PowerShell), but the advisory hooks are silent no-ops without `bash` available.

### 7. Rename note

Two mode skills are renamed in the Codex build to avoid collision with Codex's built-in slash commands:

- `plan` (pai-orbit prioritization mode) is shipped as `orbit-plan` — invoke as `$orbit-plan`. Codex's built-in **/plan** puts the agent into planning mode; the two are in different namespaces (**/name** vs **$name**) but the ergonomic overlap is why we rename.
- `review` (pai-orbit's code-review mode) is shipped as `orbit-review` — invoke as `$orbit-review`. Same collision reasoning with Codex's built-in **/review**.

If you're used to /plan and /review from the Claude Code build, retrain your fingers: `$orbit-plan` and `$orbit-review` on Codex.

### 8. Optional: `AGENTS.override.md`

Codex reads `AGENTS.override.md` in preference to `AGENTS.md` in the same directory when both exist. Useful if you want local-dev overrides (e.g., different commit convention, extra Rules) without editing the tracked `AGENTS.md`. Add `AGENTS.override.md` to `.gitignore` if you use it.
