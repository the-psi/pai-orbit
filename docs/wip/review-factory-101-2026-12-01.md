## Review: factory/101 — groom first pass without the decision-maker (v1.16.0)
Date: 2026-12-01
Reviewer: orbit-factory
Related issue: #101

## Summary
Approve. Core modes, shared `reference/decision-states.md`, adapter build scripts, version bump (CLAUDE.md, README, package.json, plugin.json), migration note, capabilities docs and ADR are consistent. `bash plugins/pai-orbit/build.sh` yields no diff, so `dist/` is in sync and was not hand-edited.

## Findings
### Blocking
None.
### Non-blocking
- [ ] `core/modes/setup.md` still mentions 1.15.0 (mode-transition migration text); expected, not a version string to bump.
### Positive observations
- Cursor `install.sh` REFERENCE list updated so the new reference file ships.
- Backward compatible: features without a decision record behave as before.

## Architecture conformance
- [x] No violations of constraints.md (dist regenerated, not hand-edited; all five adapters rebuilt)
- [x] No new services or dependencies

## Requirements coverage
- [x] Groom, design and build changes, ADR, migration note present

## Sign-off
- [x] All blocking findings resolved
- Reviewer: orbit-factory — 2026-12-01
