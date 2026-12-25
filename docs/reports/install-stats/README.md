# pai-orbit install stats

_Updated 2026-12-25 by the `install-stats` workflow. Do not edit by hand._

📊 **Dashboard with charts:** https://the-psi.github.io/pai-orbit/install-stats/

## Downloads per coding agent (installs + updates)

Release-asset downloads, counted by GitHub: one per install or update run (a plain download of the asset also counts, so treat this as a trend signal).

| Agent | Last 7 days | Last 30 days | All time |
|---|---|---|---|
| Claude Code | 6* | 6* | 6 |
| Codex | 1* | 1* | 1 |
| Copilot | 2* | 2* | 2 |

\* Tracking started 2026-12-21, so this is the count since then.

## Repo clones (Cursor + team + bots, trend only, not exact)

GitHub doesn't say who cloned, so Cursor installs can't be separated from bots, team clones and Claude Code catalog refreshes. CI checkouts are removed.

| Date | Clones | Unique machines | CI removed |
|---|---|---|---|
| 12-24 | 109 | 21 | 0 |
| 12-23 | 137 | 15 | 0 |
| 12-22 | 145 | 24 | 0 |
| 12-21 | 190 | 25 | 2 |
| 12-20 | 13 | 8 | 0 |
| 12-19 | 80 | 18 | 0 |
| 12-18 | 138 | 13 | 0 |
| 12-17 | 156 | 10 | 0 |
| 12-16 | 104 | 12 | 0 |
| 12-15 | 177 | 13 | 1 |
| 12-14 | 159 | 15 | 7 |
| 12-13 | 14 | 9 | 0 |
| 12-12 | 15 | 9 | 0 |
| 12-11 | 128 | 20 | 1 |

Typical quiet day: ~13 unique machines (median of the last 14 days). Days well above this suggest real installs.
