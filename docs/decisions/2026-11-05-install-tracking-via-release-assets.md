---
status: proposed
date: 2026-11-05
deciders: [Chetan Sharma]
scope: system
supersedes: ""
superseded-by: ""
---

# ADR: Track downloads per coding agent with GitHub Release assets

## Context

We can't tell how many people install pai-orbit, or in which coding agent:

- Codex and Copilot install with `npx github:the-psi/pai-orbit …`. npm downloads a tarball from
  `codeload.github.com`, which GitHub doesn't count anywhere (verified 2026-11-02).
- Claude Code and Cursor install by cloning the repo. Insights → Traffic shows one combined clone
  count, mixed with team and CI clones, kept for only 14 days, and with no way to tell tools apart.

Constraints: one repo, GitHub only, no third-party telemetry (the only network call is one request to this repo's
GitHub release, skippable with `PAI_ORBIT_OFFLINE=1`), free, and existing installs must keep working.

Issue: [#89](https://github.com/the-psi/pai-orbit/issues/89). Plan:
[docs/plans/install-tracking-github-insights-2026-11-01.md](../plans/install-tracking-github-insights-2026-11-01.md).
Tested end to end: [docs/reports/install-tracking-test-results-2026-11-05.md](../reports/install-tracking-test-results-2026-11-05.md).

## Decision

In the context of **a public, multi-tool plugin distributed straight from GitHub**,
facing **no visibility into installs per coding agent**,
we decided **to publish one GitHub Release asset per agent on every version bump and have the
Codex and Copilot installers make one request for their asset so GitHub's per-asset
`download_count` records the download, while always installing the bundled files; Claude Code
installs from its zip asset; Cursor, which can only install from the repo, is counted by repo
clones minus CI checkouts**,
to achieve **per-agent download counts with no third-party telemetry, no server and no cost**,
accepting **that counts are downloads (installs + updates, not people), are a trend signal rather
than tamper-resistant, Cursor's number is approximate, and the traffic API needs a fine-grained
PAT**.

Concretely:

1. **Release on version bump** (`.github/workflows/release-on-version-bump.yml`, `main` only): when
   `package.json` or `core/plugin.json` changes on `main`, check they match, then create
   `v<version>` with `pai-orbit-codex.tar.gz`, `pai-orbit-copilot.tar.gz` and
   `pai-orbit-claude-code.zip`, only if the release does not exist yet. A separate step points
   `.claude-plugin/marketplace.json` at this version's zip (`archive` source with `url` + `sha256`)
   whenever either differs, taking the sha from the existing asset on a rerun (never rebuilding,
   never empty), and pushes that change to a `chore/marketplace-v<version>` branch with a link to
   open the PR. The workflow never pushes to `main` and never opens or approves a PR, so branch
   protection stays as it is: a person opens the PR and a second person approves it, checking the
   `url` and `sha256` against the values the workflow prints in its run summary. The workflow also
   opens a reminder issue ("Open the marketplace PR for v<version>") that the PR closes.
2. **Codex and Copilot installers** (`scripts/init/release-dist.js`) always copy the bundled
   `dist/`. They also make one request for `v<package.json version>/pai-orbit-<agent>.tar.gz`
   so GitHub counts the download; the body is drained and discarded (never written or installed),
   the request runs alongside the copy and is awaited for at most ~3 s before exit, errors are
   silent, and `PAI_ORBIT_OFFLINE=1` skips it. Install commands don't change. Node built-ins only.
3. **Claude Code** installs the plugin from the release zip via the marketplace `archive` source
   (Claude Code ≥ 2.1.224). Adding the marketplace still clones the repo to read the catalog. A
   branch marketplace add (`#<branch>`) reads that branch's `marketplace.json`, which once the
   first marketplace PR is merged points at the last released zip, not the branch's own files.
4. **Cursor** keeps installing from the repo (its marketplace has no archive source).
5. **Daily stats** (`.github/workflows/install-stats.yml`) write download counts and clones (minus
   CI checkouts) to `docs/reports/install-stats/` on a `stats` branch, without checking out the repo.

**Convention this creates:** bump `package.json` and `plugins/pai-orbit/core/plugin.json` together;
the release is automatic. Never replace a published asset; fix forward with a new version.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **(chosen) Release assets per agent + clones for Cursor** | Per-agent counts; no third-party telemetry; free; one repo | Counts downloads (installs + updates), not people; a plain `curl` also increments the counter, so it is a trend signal, not tamper-resistant; Cursor approximate; installers change; needs a PAT for traffic |
| One install repo per agent (`pai-orbit-claude`, `-cursor`, …) | Clean clone counts for every agent incl. Cursor | Five repos to sync; rejected: must stay one repo |
| Publish to npm | Public download counts, like other plugins | Adds npm publishing + ownership; only covers npx agents |
| Usage ping (Google Sheet / PostHog) | Active-use data; separates Claude Code from Cursor | Public key can be faked; privacy notice + opt-out needed; external service |
| Ping verified with GitHub login + own server | Hard to fake; exact per user | Login step, server to run, collects usernames |
| Insights clones only (do nothing) | No change | No per-agent split; Codex/Copilot invisible; 14-day window |

## Consequences

**Positive:**
- Codex, Copilot and Claude Code downloads are counted separately and permanently by GitHub.
- No third-party telemetry, no external service, no cost (public repo).
- Releases are now automatic and always match `package.json` + `core/plugin.json`.

**Negative / trade-offs:**
- Counts are downloads (installs + updates); one person can count several times, and anyone can
  increment a counter with a plain `curl`, so numbers are a trend signal, not tamper-resistant.
- Claude Code's count also rises when the marketplace or plugin is refreshed or updated, even with
  no new version (seen once in the test repo, 2026-12-04), so it can run higher than real installs.
  Codex and Copilot counted exactly one per `init`/`update` run in the same test.
- The installers make one network request to this repo's GitHub release (skippable with
  `PAI_ORBIT_OFFLINE=1`) and wait up to ~3 s for it at exit.
- Counters lag ~15 minutes; one unexplained +1 was seen during testing.
- Cursor's number (repo clones − CI) still includes team clones and Claude Code catalog clones.
- Claude Code users below 2.1.224 can't use the `archive` source once `marketplace.json` switches.
- The release workflow only pushes a `chore/marketplace-v<version>` branch; a person opens the PR
  and a second person approves it. Until it is merged, Claude Code keeps the previous pointer (new
  releases don't reach Claude Code users). Rejected: a direct push (needs a bot bypass of branch
  protection that any workflow in the repo could use) and a bot-opened PR (needs the repo-wide
  "Allow GitHub Actions to create and approve pull requests" setting, or a stored PR token).
- **Branch/tag pins (decided: option B):** `npx github:the-psi/pai-orbit#<ref> …` always installs
  that ref's bundled `dist/`; the count request only goes to the release for that ref's
  `package.json` version (a 404 there is harmless). Option A (install the release files) was
  rejected because it ignored the pinned ref's own files.
- The stats workflow needs `INSTALL_STATS_TOKEN` (fine-grained PAT, Administration: read) to read
  traffic, stored as an environment secret on a `stats` environment restricted to `main` so a
  workflow on another branch cannot read it; without it, only download counts are recorded.
- Offline or blocked installs aren't counted; the request adds at most ~3 s at exit.

**Neutral:**
- `marketplace.json` is not edited by hand; the release workflow prepares the change on a branch and
  the first merged marketplace PR switches it to the zip.

## Related Decisions

- [2026-07-19-codex-adapter-decisions.md](2026-07-19-codex-adapter-decisions.md): Codex `npx` installer.
- [2026-07-25-copilot-adapter-decisions.md](2026-07-25-copilot-adapter-decisions.md): Copilot `npx` installer.

## Review Date

2027-02-01: check whether counts are useful, whether Cursor has added an archive source, and
whether usage (not just installs) is needed.
