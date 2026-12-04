#!/usr/bin/env node
// pai-orbit — OpenAI Codex CLI adapter installer.
//
// Distribution channel: `npx github:the-psi/pai-orbit init codex`.
// No npm publish required — npx fetches the repo at run time.
//
// Subcommands:
//   pai-orbit init codex          first-run install; aborts if ANY top-level
//                                 dist entry already exists in the target
//                                 project (protects hand-written AGENTS.md,
//                                 README.md, pre-existing .codex/ config).
//   pai-orbit update codex        re-install, overwriting existing files
//   pai-orbit --help              usage
//   pai-orbit --version           print version
//
// Targets: only `codex` is implemented on this branch. Other adapters
// (Copilot, Cursor, Claude Code) have their own install paths today; they
// may unify under a single CLI later — that's a merge-time concern, not a
// branch-time coupling.

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SCRIPT_DIR = __dirname;
const PLUGIN_DIR = path.resolve(SCRIPT_DIR, '..', '..');
const DIST_DIR = path.join(PLUGIN_DIR, 'dist', 'codex');
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..', '..', '..');
const { startDownloadCount, finishDownloadCount } = require(path.join(PLUGIN_DIR, 'scripts', 'init', 'release-dist.js'));

function readPackageVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

const VERSION = readPackageVersion();

function usage() {
  return `pai-orbit — Codex adapter installer (v${VERSION})

Install pai-orbit's OpenAI Codex CLI adapter into your project.

Usage:
  npx github:the-psi/pai-orbit init codex          First-run install; aborts if any top-level
                                                   dist entry (AGENTS.md, .agents/, .codex/, etc.)
                                                   already exists in the target project.
  npx github:the-psi/pai-orbit update codex        Re-install, overwriting existing files.
  npx github:the-psi/pai-orbit --help              Show this help.
  npx github:the-psi/pai-orbit --version           Print version.

Pin a ref by appending #<branch|tag|sha>:
  npx github:the-psi/pai-orbit#<tag> init codex

Requires: OpenAI Codex CLI v0.144.6+ and Node.js 18+.

After install: launch \`codex\` in the project, trust it, then run \`/hooks\`
and \`$setup\` inside the Codex TUI. See docs/codex-install-and-usage.md
for the full walkthrough.`;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    ensureDir(dest);
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(src, dest);
    // Preserve exec bit on shell scripts. No-op on Windows.
    if (dest.endsWith('.sh')) {
      try {
        const mode = fs.statSync(dest).mode;
        fs.chmodSync(dest, mode | 0o111);
      } catch {
        // Ignore chmod failures (Windows).
      }
    }
  }
}

function assertDistPresent() {
  if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'AGENTS.md'))) {
    console.error(`ERROR: Codex adapter dist not found at ${DIST_DIR}`);
    console.error('This CLI expects to run from a full repo checkout (as npx does when it fetches the repo).');
    console.error('If you are hacking locally, run \`bash plugins/pai-orbit/adapters/codex/build.sh\` first.');
    process.exit(1);
  }
}

async function runInstall(target, { overwrite }) {
  if (target !== 'codex') {
    console.error(`ERROR: unknown target '${target ?? '(missing)'}'. Only 'codex' is supported by this installer.`);
    process.exit(1);
  }

  assertDistPresent();

  const cwd = process.cwd();
  const entries = fs.readdirSync(DIST_DIR);

  // Enforce the "refuses to overwrite" guarantee: on `init codex` (overwrite=false),
  // check every top-level dist entry against the target project. If ANY of them
  // already exists in the target, abort with the full list — don't silently
  // clobber the user's hand-written AGENTS.md, README.md, or any pre-existing
  // .codex/ config. The user must either delete the conflict or run `update codex`.
  if (!overwrite) {
    const conflicts = [];
    for (const entry of entries) {
      if (fs.existsSync(path.join(cwd, entry))) {
        conflicts.push(entry);
      }
    }
    if (conflicts.length > 0) {
      console.error('ERROR: refusing to overwrite existing project files.');
      console.error('');
      console.error('The following entries already exist in this project:');
      for (const c of conflicts) {
        console.error(`  ${c}`);
      }
      console.error('');
      console.error('Either back up / delete the conflicting entries, or run `update codex`');
      console.error('to overwrite them.');
      process.exit(1);
    }
  }

  // One request to this repo's GitHub release so the download is counted. Started
  // only once the install is going ahead (after the conflict check), so a refused
  // `init codex` is not counted. The bundled files below are always what gets
  // installed. Skipped with PAI_ORBIT_OFFLINE=1; never affects the install result.
  const countRequest = startDownloadCount('codex');

  console.log(`pai-orbit (Codex v${VERSION}): installing into ${cwd} ...\n`);

  let fileCount = 0;
  for (const entry of entries) {
    const src = path.join(DIST_DIR, entry);
    const dest = path.join(cwd, entry);
    copyRecursive(src, dest);
    const kind = fs.statSync(src).isDirectory() ? 'dir ' : 'file';
    console.log(`  ${kind}  ${entry}`);
    fileCount += 1;
  }

  console.log('');
  console.log(`pai-orbit (Codex) installed — ${fileCount} entrie(s) copied from dist/codex/.`);
  console.log('');
  console.log('Next steps:');
  console.log('  1. Launch \`codex\` in this directory. Trust the project when prompted.');
  console.log('  2. Run \`/hooks\` to review and trust the 4 registered hooks.');
  console.log('  3. Run \`$setup\` to fill in .codex/pai-orbit-config.md, .codex/team.md,');
  console.log('     and the lint hooks\' repo= configuration.');
  console.log('  4. Run \`/skills\` to see the 20 available skills.');
  console.log('');
  console.log('Docs: docs/codex-install-and-usage.md in the repo.');

  await finishDownloadCount(countRequest);
}

async function main(argv) {
  const args = argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(usage());
    process.exit(0);
  }

  if (args.includes('--version') || args.includes('-V')) {
    console.log(VERSION);
    process.exit(0);
  }

  const cmd = args[0];
  const target = args[1];

  switch (cmd) {
    case 'init':
      await runInstall(target, { overwrite: false });
      break;
    case 'update':
    case 'migrate':
      // `migrate` and `update` are aliases for a re-install / overwrite.
      await runInstall(target, { overwrite: true });
      break;
    default:
      console.error(`ERROR: unknown command '${cmd}'.`);
      console.error('');
      console.error(usage());
      process.exit(1);
  }
}

main(process.argv).catch((err) => {
  console.error(err);
  process.exit(1);
});
