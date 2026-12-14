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
//   pai-orbit update codex        upgrade plugin-owned files; keeps project settings
//                                 (config, team, config.toml, lint repo= blocks);
//                                 AGENTS.md/README.md conflicts go to *.pai-orbit-new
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
  npx github:the-psi/pai-orbit update codex        Upgrade plugin files; keeps your config, team, lint
                                                   paths, AGENTS.md and README.md (conflicts reported).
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

// ── Ownership rules (ADR 2026-11-24-codex-update-preserve-project-settings) ──
// Any new project-owned file shipped in dist/codex/ MUST be added here, or
// `update codex` will overwrite it.
const KEEP_AND_APPEND = new Set(['.codex/pai-orbit-config.md', '.codex/team.md', '.codex/config.toml']);
const CONFLICT_SIDE_FILE = new Set(['AGENTS.md', 'README.md']);
const SPLICE_CONFIGURE = new Set(['.codex/hooks/lint-python.sh', '.codex/hooks/lint-ts.sh']);

// Markers must sit at the start of a line, so a comment that merely mentions them cannot misalign the splice.
const CONFIGURE_START = /^# --- CONFIGURE.*$/m;
const CONFIGURE_END = /^# --- END CONFIGURE ---$/m;

function chmodExec(file) {
  if (!file.endsWith('.sh')) return;
  try {
    fs.chmodSync(file, fs.statSync(file).mode | 0o111);
  } catch {
    // Ignore chmod failures (Windows).
  }
}

// Write only when bytes differ. Returns true if the file was created or changed.
function writeIfChanged(dest, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (fs.existsSync(dest) && Buffer.compare(fs.readFileSync(dest), buf) === 0) return false;
  ensureDir(path.dirname(dest));
  fs.writeFileSync(dest, buf);
  chmodExec(dest);
  return true;
}

// Backups and side-files are never legitimately links. Delete whatever is at the path (a symlink or
// hard link is removed, never its target), then create the file with "wx" so the write fails instead
// of following anything swapped in between.
function writeSideFile(file, content) {
  fs.rmSync(file, { force: true });
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content, { flag: 'wx' });
  chmodExec(file);
}

// Keep earlier backups: an existing, different regular file is never overwritten, the new backup goes
// to the next free `<file>.1`, `.2`, ... An identical one is reused. Returns the path written.
function writeBackup(file, content) {
  const buf = Buffer.from(content);
  let target = file;
  for (let n = 1; ; n++) {
    let st = null;
    try {
      st = fs.lstatSync(target);
    } catch {
      // Nothing there yet.
    }
    if (!st || !st.isFile()) break; // absent, or a planted link: writeSideFile replaces it
    if (Buffer.compare(fs.readFileSync(target), buf) === 0) return target;
    target = `${file}.${n}`;
  }
  writeSideFile(target, buf);
  return target;
}

// Split text into { before, block, after } around the CONFIGURE markers; null if absent.
function splitConfigure(text) {
  const s = text.search(CONFIGURE_START);
  const endMatch = CONFIGURE_END.exec(text);
  if (s === -1 || !endMatch || endMatch.index < s) return null;
  const end = endMatch.index + endMatch[0].length;
  return { before: text.slice(0, s), block: text.slice(s, end), after: text.slice(end) };
}

// Markdown: append "## Section" blocks present in the template but absent in the user's file.
function appendMissingSections(userText, tplText) {
  const parts = tplText.split(/^(?=## )/m).filter((p) => p.startsWith('## '));
  const have = new Set();
  let fenced = false;
  for (const l of userText.split('\n')) {
    if (/^\s*```/.test(l)) fenced = !fenced;
    else if (!fenced && l.startsWith('## ')) have.add(l.trim());
  }
  const added = [];
  let out = userText;
  for (const p of parts) {
    const heading = p.split('\n')[0].trim();
    if (have.has(heading)) continue;
    out = out.replace(/\n*$/, '\n\n') + '<!-- Added by `update codex`: fill this section in. -->\n' + p.replace(/\n*$/, '\n');
    added.push(heading);
  }
  return { text: out, added };
}

// TOML: append [tables] missing from the user's file; report new keys inside existing tables.
// ponytail: [[array tables]] are not recognised; their keys count under the previous table (only skews the
// "new key available" note). The shipped template has none; handle them if it ever does.
function parseToml(text) {
  const tables = new Map([['', { keys: new Set(), text: '' }]]);
  let cur = '';
  for (const line of text.split('\n')) {
    const t = line.match(/^\[([^\]]+)\]\s*$/);
    if (t) {
      cur = t[1].trim();
      tables.set(cur, { keys: new Set(), text: '' });
    }
    const k = line.match(/^([A-Za-z0-9_.-]+)\s*=/);
    if (k) tables.get(cur).keys.add(k[1]);
    tables.get(cur).text += line + '\n';
  }
  return tables;
}

// Keys that older releases shipped at the top level, where Codex ignores them. They now live in a table.
const MOVED_KEYS = { agents: ['max_threads', 'max_depth'] };
// What every earlier release shipped at the top level. An untouched old install has these, and we cannot tell them from a
// value the user chose, so they are not carried over: the table gets the current default (max_depth 1, Codex's own default).
const OLD_SHIPPED = { max_threads: 4, max_depth: 2 };

function mergeToml(userText, tplText) {
  const user = parseToml(userText);
  const added = [];
  const newKeys = [];
  const stale = []; // top-level lines the user still has that Codex ignores
  const invalid = []; // top-level values we did not carry over because they are not a whole number Codex accepts
  // Only the file's top level (before the first [table]) counts: a same-named key inside another table is not ours to move.
  const topLines = user.get('').text.split('\n');
  const carried = (k) => {
    const line = topLines.find((l) => new RegExp(`^${k}\\s*=`).test(l));
    if (!line) return null;
    // max_threads must be >= 1 (Codex rejects 0); max_depth 0 is a valid "no sub-agents" and is kept.
    const digits = k === 'max_depth' ? '[0-9]+' : '[1-9][0-9]*';
    const m = line.match(new RegExp(`^${k}\\s*=\\s*(${digits})\\s*(#.*)?$`));
    if (!m) invalid.push(k);
    if (!m || Number(m[1]) === OLD_SHIPPED[k]) return null;
    return `${k} = ${m[1]}`; // rebuilt from the digits only, never the raw user line
  };
  let out = userText;
  // A top-level dotted key (`agents.max_threads = 9`) defines table `agents`; appending `[agents]` would be a duplicate key.
  const dotted = (name, k) => user.get('').keys.has(`${name}.${k}`);
  for (const [name, tpl] of parseToml(tplText)) {
    // `agents = { ... }` (inline table) and `agents.x = ...` (dotted) both define the table too.
    const inline = Boolean(name) && user.get('').keys.has(name);
    const defined = user.has(name) || inline || (name && [...user.get('').keys].some((k) => k.startsWith(`${name}.`)));
    for (const k of MOVED_KEYS[name] || []) if (user.get('').keys.has(k)) stale.push(k);
    if (!defined) {
      let text = tpl.text;
      // carry the user's old top-level value into the new table instead of resetting it to the default
      for (const k of MOVED_KEYS[name] || []) {
        const line = carried(k);
        if (line) text = text.replace(new RegExp(`^${k}\\s*=.*$`, 'm'), () => line);
      }
      out = out.replace(/\n*$/, '\n\n') + text.replace(/\n*$/, '\n');
      added.push(`[${name}]`);
    } else {
      for (const k of inline ? [] : tpl.keys) { // an inline table's contents are not parsed: say nothing about its keys
        if (user.has(name) ? user.get(name).keys.has(k) : dotted(name, k)) continue;
        newKeys.push(`${name ? `[${name}] ` : ''}${k}`);
      }
    }
  }
  return { text: out, added, newKeys, stale, invalid };
}

// Count lines present in one text but not the other (multiset, order-insensitive).
function lineDiffCounts(mine, theirs) {
  const bag = new Map();
  for (const l of mine.split('\n')) bag.set(l, (bag.get(l) || 0) + 1);
  let added = 0;
  for (const l of theirs.split('\n')) {
    if (bag.get(l) > 0) bag.set(l, bag.get(l) - 1);
    else added += 1;
  }
  let removed = 0;
  for (const n of bag.values()) removed += n;
  return { removed, added };
}

// D9: weak security values the user already has. Top-level keys only, comments ignored, no TOML parser.
const WEAK_SETTINGS = {
  approval_policy: ['never', 'Codex runs commands without asking. pai-orbit default: "on-request".'],
  sandbox_mode: ['danger-full-access', 'no sandbox. pai-orbit default: "workspace-write"; use only inside an already-sandboxed CI environment.'],
};

function weakSecuritySettings(tomlText) {
  const out = [];
  for (const line of tomlText.split('\n')) {
    if (/^\[/.test(line)) break; // top-level keys end at the first [table]
    const m = line.match(/^(approval_policy|sandbox_mode)\s*=\s*"([^"]*)"\s*(#.*)?$/);
    if (m && WEAK_SETTINGS[m[1]][0] === m[2]) out.push(`${m[1]} = "${m[2]}" — ${WEAK_SETTINGS[m[1]][1]}`);
  }
  return out;
}

function newSummary() {
  return { preserved: [], security: [], added: [], migrated: [], conflicts: [], backups: [], warnings: [], hooksChanged: [], files: 0 };
}

// Install one dist file into the project according to its ownership class.
function installFile(src, dest, rel, s) {
  s.files += 1;
  const exists = fs.existsSync(dest);
  const isHook = rel.startsWith('.codex/hooks/') || rel === '.codex/hooks.json';
  const srcBuf = fs.readFileSync(src);

  if (exists && KEEP_AND_APPEND.has(rel)) {
    const user = fs.readFileSync(dest, 'utf8');
    const tpl = srcBuf.toString('utf8');
    let merged;
    if (rel.endsWith('.toml')) {
      const m = mergeToml(user, tpl);
      merged = m;
      for (const k of m.newKeys) s.warnings.push(`${rel}: new key available: ${k}`);
      for (const k of m.invalid) s.warnings.push(`${rel}: top-level ${k} is not a whole number Codex accepts, so it was not copied into [agents]; the default was used`);
      for (const k of m.stale) s.warnings.push(`${rel}: top-level ${k} is ignored by Codex (line kept as you wrote it); make sure [agents] has the value you want, then delete this top-level line`);
      for (const w of weakSecuritySettings(m.text)) s.security.push(`${rel}: ${w}`);
    } else {
      merged = appendMissingSections(user, tpl);
    }
    if (merged.added.length) {
      fs.writeFileSync(dest, merged.text);
      for (const a of merged.added) s.added.push(`${rel}: ${a}`);
    }
    s.preserved.push(rel);
    return;
  }

  if (exists && CONFLICT_SIDE_FILE.has(rel)) {
    if (Buffer.compare(fs.readFileSync(dest), srcBuf) === 0) return;
    writeSideFile(`${dest}.pai-orbit-new`, srcBuf);
    const { removed, added } = lineDiffCounts(fs.readFileSync(dest, 'utf8'), srcBuf.toString('utf8'));
    s.conflicts.push(
      `${rel} differs from the new release (${removed} of your lines not in the release, ${added} release lines not in yours) — ` +
        `yours kept, new version at ${rel}.pai-orbit-new; compare with: diff ${rel} ${rel}.pai-orbit-new`
    );
    return;
  }

  if (exists && SPLICE_CONFIGURE.has(rel)) {
    const old = fs.readFileSync(dest, 'utf8');
    const tpl = srcBuf.toString('utf8');
    const o = splitConfigure(old);
    const n = splitConfigure(tpl);
    let next = tpl;
    if (!o || !n) {
      const saved = rel + writeBackup(`${dest}.pai-orbit-old`, old).slice(dest.length);
      s.backups.push(`${rel}: CONFIGURE markers missing — new script installed, old saved as ${saved}; re-add your repo paths`);
    } else {
      next = n.before + o.block + n.after;
      if (o.before !== n.before || o.after !== n.after) {
        const saved = rel + writeBackup(`${dest}.pai-orbit-old`, old).slice(dest.length);
        s.backups.push(`${rel}: differs outside the CONFIGURE block — old script saved as ${saved}`);
      }
    }
    if (writeIfChanged(dest, next)) {
      s.hooksChanged.push(rel);
      if (o && n && o.block !== n.block) s.migrated.push(`${rel}: your CONFIGURE block carried into the new script`);
    }
    return;
  }

  // hooks.json is plugin-owned but users may add their own entries: keep the old file if it differs.
  if (exists && rel === '.codex/hooks.json' && Buffer.compare(fs.readFileSync(dest), srcBuf) !== 0) {
    const saved = rel + writeBackup(`${dest}.pai-orbit-old`, fs.readFileSync(dest)).slice(dest.length);
    s.backups.push(`${rel}: replaced with the new release — your previous file saved as ${saved}; copy over any hook entries you added`);
  }

  const changed = writeIfChanged(dest, srcBuf);
  if (changed && isHook) s.hooksChanged.push(rel);
}

function installTree(src, dest, rel, s) {
  if (fs.statSync(src).isDirectory()) {
    for (const entry of fs.readdirSync(src)) {
      installTree(path.join(src, entry), path.join(dest, entry), rel ? `${rel}/${entry}` : entry, s);
    }
  } else {
    installFile(src, dest, rel, s);
  }
}

function printList(title, items) {
  if (!items.length) return;
  console.log(`${title}:`);
  for (const i of items) console.log(`  - ${i}`);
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
      console.error('to upgrade while keeping your project settings.');
      process.exit(1);
    }
  }

  // One request to this repo's GitHub release so the download is counted. Started
  // only once the install is going ahead (after the conflict check), so a refused
  // `init codex` is not counted. The bundled files below are always what gets
  // installed. Skipped with PAI_ORBIT_OFFLINE=1; never affects the install result.
  const countRequest = startDownloadCount('codex');

  console.log(`pai-orbit (Codex v${VERSION}): installing into ${cwd} ...\n`);

  const s = newSummary();
  for (const entry of entries) {
    installTree(path.join(DIST_DIR, entry), path.join(cwd, entry), entry, s);
  }

  console.log(`pai-orbit (Codex) ${overwrite ? 'updated' : 'installed'} — ${s.files} file(s) processed from dist/codex/.`);
  console.log('');
  if (overwrite) {
    printList('Preserved (project settings kept)', s.preserved);
    printList('Added (new sections/tables)', s.added);
    printList('Migrated', s.migrated);
    printList('Conflicts (resolve manually)', s.conflicts);
    printList('Backups', s.backups);
    printList('Notes', s.warnings);
    printList('Security warnings (your values were kept, not changed)', s.security);
    if (s.hooksChanged.length) {
      console.log('');
      console.log(`${s.hooksChanged.length} hook file(s) changed — run \`/hooks\` in Codex to re-trust them:`);
      for (const h of s.hooksChanged) console.log(`  - ${h}`);
    }
    console.log('');
  }
  console.log('Next steps:');
  console.log('  1. Launch \`codex\` in this directory. Trust the project when prompted.');
  console.log('  2. Run \`/hooks\` to review and trust the 4 registered hooks.');
  console.log('  3. Run \`$setup\` to fill in .codex/pai-orbit-config.md, .codex/team.md,');
  console.log('     and the lint hooks\' repo= configuration (first install only; updates keep them).');
  console.log('  4. Run \`/skills\` to see the available skills.');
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
      // `migrate` and `update` are aliases: upgrade while preserving project settings.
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
