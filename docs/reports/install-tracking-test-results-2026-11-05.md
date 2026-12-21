# Install tracking — test results (2026-11-05)

**Plan:** [docs/plans/install-tracking-github-insights-2026-11-01.md](../plans/install-tracking-github-insights-2026-11-01.md)
**Test repo:** https://github.com/chetansharmapsi/pai-orbit-install-test (public, test only; copy of the-psi `main` @ `52895b5`)
**Issue:** https://github.com/the-psi/pai-orbit/issues/89
**Status:** Complete (clone numbers confirmed 2026-11-07).

> **Note (2026-12-04):** T1, T2 and T3 below (and the "update downloaded the release file" wording in T4) describe the pre-change behaviour, where Codex and Copilot installers installed the downloaded release files and fell back to bundled files. That is superseded: the installers now always copy the bundled files and make a single count-only request to the release asset (see the ADR). The results are kept as originally recorded.

---

## Summary

| # | Test | Result |
|---|---|---|
| T1 | Codex install from release `.tar.gz` | ✅ Pass. "using release files"; 90/90 files identical to `dist/codex` (LF endings, same as today's npx); hook `.sh` files executable |
| T2 | Codex fallback when download blocked | ✅ Pass. "using bundled files (… timed out after 15s)"; install completed. ⚠️ Waits the full 15s timeout |
| T3 | Copilot install from release `.tar.gz` | ✅ Pass. "using release files"; 32/32 prompts identical to `dist/copilot` |
| T4 | Copilot update | ✅ Pass. Update downloaded the release file again |
| T5 | Claude Code install via `archive` source | ✅ Pass. Plugin 1.13.0 installed + enabled; 64/64 files identical to `dist/claude-code` |
| T6 | Claude Code update | ✅ Pass. Marketplace refresh picked up the new URL + `sha256`; plugin updated 1.13.0 → 1.13.1 |
| T7 | Cursor install (manual) | ✅ Pass. Via project `.cursor/settings.json` (`gitUrl` + `gitRef`; Free plan has no marketplace UI). Cursor fetched the repo **with git** (partial clone, `blob:none`) and cached plugin v1.13.1 (83 files + cache marker); `/arch` is recognised in Agent chat. Running it needs a model the Free plan allows; not a plugin issue. Settings key must be `<marketplace name>/<plugin name>` (`pai-orbit-install-test/pai-orbit`); owner/repo fetches the repo but installs nothing |
| T8 | Release Action creates assets | ✅ Pass. v1.13.0 and v1.13.1 created with `pai-orbit-codex.tar.gz`, `pai-orbit-copilot.tar.gz`, `pai-orbit-claude-code.zip`; bot commit updated `marketplace.json` (url + sha256) after upload |
| T9 | Release Action refuses version mismatch | ✅ Pass. "Version mismatch: package.json=1.13.1, core/plugin.json=1.13.0. Bump both." No release |
| T10 | Stats Action | ⚠️ Partial. Created `stats` branch, wrote `releases.csv` + `README.md` with no checkout. **Clones failed: `GITHUB_TOKEN` gets HTTP 403 on `/traffic/clones`** |
| — | **Release download counters increase** | ✅ **Works, with ~15 min delay. 1 download = 1 count** (verified on v1.13.1: Codex install 1→1, Claude Code update 1→1, control `curl` 1→1). On v1.13.0, codex and claude-code each showed one unexplained extra count (2 for 1); copilot was exact (2 for 2). Treat counts as "about right", not exact |
| — | Insights clone numbers | ✅ Recorded, ⚠️ **very noisy.** With `INSTALL_STATS_TOKEN` set (2026-11-07) the stats run succeeded: 2026-11-05 = **102 clones / 29 unique**, CI subtracted correctly (6); 2026-11-06 = **15 clones / 8 unique** on a day with no test activity. Our own tests explain ~15 clones on 11-05; the rest are outside cloners (bots/indexers/scanners that clone new public repos). Release-asset downloads had no such noise |

---

## Claude Code switch and failure tests (2026-11-07)

Claude Code has **no fallback source**: a marketplace entry has exactly one `source`
([marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference.md)). So we
tested what existing users experience when the switch happens or the zip fails. Isolated Claude Code
configs; current = 2.1.308, old = 2.1.223 (last version without `archive` support).

| # | Scenario | Result |
|---|---|---|
| C1 | **Existing user, folder → zip.** Installed v1.13.1 from the repo folder (today's setup); release v1.13.2 switched `marketplace.json` to the zip; `marketplace update` + `plugin update` | ✅ Updated 1.13.1 → 1.13.2 from the zip; 64/64 files; enabled |
| C2a | **Zip download fails** (URL returns 404) during update | ✅ "Failed to update … HTTP 404". **Stays on 1.13.2, enabled, files intact** |
| C2b | **Checksum mismatch** during update | ✅ "Plugin archive integrity check failed … The archive was not installed." **Stays on 1.13.2, enabled** |
| C2c | Correct zip restored | ✅ "already at the latest version (1.13.2)": recovers with no action |
| C3a | **Old Claude Code (2.1.223), existing user** after the switch | ✅ "This plugin uses a source type your Claude Code version does not support. Update Claude Code and try again." **Stays on 1.13.1, enabled, files intact**; the rest of the marketplace still loads |
| C3b | **Old Claude Code, new install** after the switch | ⚠️ Install fails with the same clear "Update Claude Code" message (expected) |

**Conclusion:** a failed zip update never breaks an installed pai-orbit; users keep their current
version until the next successful update. The only user who can't get pai-orbit at all is a **new**
user on Claude Code < 2.1.224 (released 2026-08-07), and they get a clear message to update.

## Open questions answered

1. **Traffic API token:** `GITHUB_TOKEN` is **not** allowed (`403 Resource not accessible by integration`).
   The user's own `gh` login can read it. **Needs a fine-grained PAT** stored as `INSTALL_STATS_TOKEN`
   (the workflow already uses it when set).
2. **Cursor clone vs archive:** **git** (partial clone of the repo). Cursor installs should count as
   repo clones in Insights (confirmed: clones recorded), but the clone count is dominated by outside
   cloners, so Cursor's number is a rough trend only.
3. **Traffic lag:** clone numbers for a day appeared within ~2 days.

## Findings / changes to the plan

1. **Release workflow must also trigger on `core/plugin.json`.** With only `package.json` in `paths`,
   fixing a mismatch by bumping `core/plugin.json` afterwards never triggers a release. Fixed in the
   test repo: `paths: [package.json, plugins/pai-orbit/core/plugin.json]`.
2. **the-psi `main` is already mismatched:** `package.json` = 1.11.1, `core/plugin.json` = 1.13.0
   (at `52895b5`). The version check would block the first real release until this is fixed.
3. **Marketplace name must differ in the test repo.** The test marketplace was renamed
   `pai-orbit-install-test` so it doesn't clash with a user's real `the-psi` marketplace.
4. **Fallback waits 15s** when the download host is unreachable. Acceptable, but could be shortened
   (e.g. 8s) so offline installs feel less stuck.
5. **Claude Code `archive` source works end to end** (install + update, checksum verified), which
   de-risks Phase 1b risks #2–#4.
6. **Stats rerun on the same day didn't refresh download counts.** Fixed: today's rows are replaced
   on rerun.
7. **Branch/tag pins now get release files**, not the pinned ref's `dist/` (see plan, outcome #8).
8. Windows note (test environment only): Claude Code marketplace clone into a very deep temp path
   failed with "Filename too long". Not a pai-orbit issue; used a short config dir (`D:\cc-t5`).

## How the tests were run

- Codex / Copilot: `npx --yes github:chetansharmapsi/pai-orbit-install-test init|update codex|copilot`
  in empty throwaway folders under the session scratchpad.
- T2 (pre-change; `PAI_ORBIT_RELEASE_BASE` no longer exists): `PAI_ORBIT_RELEASE_BASE=https://unreachable.invalid npx … init codex`.
- Claude Code: isolated config `CLAUDE_CONFIG_DIR=D:/cc-t5`, so the real Claude Code setup was not touched:
  `claude plugin marketplace add https://github.com/chetansharmapsi/pai-orbit-install-test.git`,
  `claude plugin install pai-orbit@pai-orbit-install-test`, then version bump +
  `claude plugin marketplace update` + `claude plugin update`.
- T9 / T6: commits to the test repo's `main` bumping versions.
- T10: `gh workflow run install-stats.yml`.

## Still to do

- [x] Confirm release `download_count` increases: yes, after ~15 min.
- [x] Confirm 1 download = 1 count: yes on v1.13.1 (all three exact at 07:47Z).
- [x] T7: Cursor install from the test repo: works, fetched with git.
- [x] Check Insights clones + rerun stats with `INSTALL_STATS_TOKEN`: run succeeded, CI subtracted (6), clones recorded but noisy (see summary).
- [ ] Clean-up: delete the test repo and local test folders when done.

## Re-test of the count-only design (2026-12-04)

Test repo `chetansharmapsi/pai-orbit-install-test`, synced to the PR branch (only change: `package.json`
`repository` points at the test repo). Release `v1.16.0`.

| Check | Result |
|---|---|
| Release workflow on version bump | Release created with 3 assets (digests recorded); bot committed `marketplace.json` to `main` (design at that date; replaced by the branch + person-opened PR step, tested below) |
| Manual rerun (release exists) | Build/release skipped, marketplace step ran, zip not downloaded (count stayed 0) |
| Broken `marketplace.json` (folder source), then rerun | Pointer restored with the same sha as the asset digest |
| `init codex`, `update codex`, `init copilot` via `npx github:…` | Installed bundled files, exit 0 |
| Counters after 2 Codex runs, 1 Copilot run, 1 Claude Code install | Codex 2 (exact); Copilot 2 and zip 2 (one unexplained +1 each) |
| Controlled run: 1 `init codex`, 1 `init copilot`, no-change Claude Code `marketplace update` + `plugin update` | Codex +1, Copilot +1, **zip +1** |
| 3 s cap, request stubbed to hang | Returned after about 3.0 s with a one-line note; install unaffected |

Counters took 10 to 15 minutes to update. Codex and Copilot counted exactly one per run in the controlled
run. Claude Code's count rose on a refresh/update with no version change, so it can run higher than real
installs (which command caused it was not isolated). `dist-freshness` failed once in the test repo because
copying from Windows dropped executable bits; restored from the PR's index, then green.

## Re-test of the marketplace branch step (2026-12-14)

The release workflow no longer writes to `main`. It pushes a `chore/marketplace-v<version>` branch
and prints a PR link; a person opens the PR. Tested in the same test repo
(`chetansharmapsi/pai-orbit-install-test`, `main` unprotected, so the real repo's branch protection
and Actions settings are not covered).

The fresh `v1.16.1` release ran on the workflow as it was before the reminder issue and the
pre-filled link were added; those two, and the forced rebuild, ran on the release-exists path only.

| Test | Result |
|------|--------|
| Rerun on an existing release (`v1.16.0`) with a deliberately wrong sha in `marketplace.json` | Branch `chore/marketplace-v1.16.0` (pre-created by hand at `main`, so the bot's push was a fast-forward, not a forced rebuild) updated with a one-file diff restoring the correct sha; the log shows the zip was not downloaded; no PR opened |
| Fresh release: version bumped to 1.16.1 on `main` | Release `v1.16.1` created with 3 assets; branch `chore/marketplace-v1.16.1` pushed, one commit ahead of `main`, changing only `.claude-plugin/marketplace.json` (`url` and `sha256`) |
| sha in the branch vs the published asset | Equal to the digest GitHub records for `pai-orbit-claude-code.zip` |
| Run summary / log | PR link, `url` and `sha256` printed; notice annotation with the link |
| Stale branches | Hand-made stale branches: `chore/marketplace-v1.15.0` deleted by the `v1.16.0` rerun, `chore/marketplace-v1.16.0` deleted by the `v1.16.1` run; an unrelated `chore/marketplace-vnext` left alone by both |
| Person-opened PR | Opened from the branch, showed one changed file, merged; `main` then pointed at the `v1.16.1` zip with the correct sha |
| Merging the marketplace PR | Did not start the release workflow again |
| Rebuild of an existing branch (wrong sha put on `main` again; the already merged `chore/marketplace-v1.16.1` branch was behind `main`) | Branch rebuilt from the latest `main`: one commit ahead, none behind, changing only `marketplace.json`. The old head was already merged, so GitHub recorded a normal push; overwriting a branch that has diverged has not run on GitHub |
| Reminder issue | "Open the marketplace PR for v1.16.1" opened with the PR link, `url` and `sha256`; the link pre-fills the PR title and a body ending "Closes #<issue>"; a hand-made stale reminder for `v1.15.0` was closed (by the workflow as it was before the bot-only rule; with the final code a person-made issue is ignored, see below, and closing a stale bot-made reminder has not run yet) |
| Rerun with the reminder issue already open | No second issue; branch unchanged in shape (one ahead, none behind) |
| PR opened by a person from the link in the reminder issue (in a browser) | PR form opened with the title and the body (ending "Closes #3") filled in; the PR changed only `marketplace.json`; after the merge the reminder issue closed by itself, `main` had the correct sha, and the release workflow did not run again |
| Person-made issues with the reminder title (one for this version, one for another version) | Ignored: the workflow opened its own issue, and did not edit or close the person-made ones |
| Rerun when the branch already holds the same change on the same `main` commit | Not pushed ("already holds this change"); branch head unchanged; no second issue |

Not covered:

- Installing in Claude Code from the `v1.16.1` zip (the archive install was tested on 2026-11-07 and
  2026-12-04).
- The `environment: stats` line in `install-stats.yml`: it has not run anywhere. The test repo has
  no `stats` environment, and its `stats` job has failed since 2026-12-07 with `HTTP 401 Bad
  credentials` on `traffic/clones` (the test repo's token stopped working), so "stats job green"
  above describes runs up to 2026-12-06. With the environment restricted to `main`, a manual run of
  `install-stats` from another branch will have its `stats` job rejected.

During these runs the three `v1.16.1` assets each went from 0 to 1 download. The workflow does not
download the tarballs, so this was not the workflow; the source was not identified.
