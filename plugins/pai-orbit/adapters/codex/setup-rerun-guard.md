## Re-run safety (Codex — read before Step 1)

`$setup` may be run on a project that is already configured (for example after `update codex`). Before asking anything, read the existing `.codex/pai-orbit-config.md`, `.codex/team.md`, and the `repo=` blocks inside `.codex/hooks/lint-python.sh` and `.codex/hooks/lint-ts.sh`. Ask only about fields that are empty or still placeholders (`{{...}}`, `repo=""`). **Never overwrite a value that is already configured** — show it and keep it unless the user explicitly asks to change it.

