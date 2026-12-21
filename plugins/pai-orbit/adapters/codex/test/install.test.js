// Regression tests for `update codex` preserving project settings (#76).
// Run: node --test plugins/pai-orbit/adapters/codex/test/install.test.js
// Lint cases put a fake ruff/eslint on PATH that writes a marker file, so they
// prove lint actually ran after an update — not just that file contents match.
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const INSTALL = path.resolve(__dirname, '..', 'install.js');

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-codex-'));
}

function install(cwd, cmd) {
  // PAI_ORBIT_OFFLINE: tests must not send the download-count request to the real release.
  const r = spawnSync('node', [INSTALL, cmd, 'codex'], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, PAI_ORBIT_OFFLINE: '1' },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function edit(file, fn) {
  fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8')));
}

// Project with init done and both lint hooks configured to point at the project.
function configuredProject() {
  const p = tmp();
  install(p, 'init');
  edit(path.join(p, '.codex/hooks/lint-python.sh'), (t) => t.replace('repo=""', `repo="${p}"`));
  edit(path.join(p, '.codex/hooks/lint-ts.sh'), (t) => t.replace('repo=""', `repo="${p}"`));
  return p;
}

// Fake linters that record their args to $MARKER.
function fakeBin() {
  const bin = tmp();
  for (const name of ['ruff', 'eslint']) {
    const f = path.join(bin, name);
    fs.writeFileSync(f, '#!/bin/sh\necho "$@" >> "$MARKER"\n');
    fs.chmodSync(f, 0o755);
  }
  return bin;
}

// Feed the Codex wrapper a PostToolUse payload; return what the fake linter saw.
function lintRuns(project, wrapper, file) {
  const marker = path.join(tmp(), 'marker');
  const payload = JSON.stringify({ tool_response: `Success. Updated the following files:\nM ${file}` });
  spawnSync('bash', [path.join(project, '.codex/hooks', wrapper)], {
    input: payload,
    env: { ...process.env, PATH: `${fakeBin()}:${process.env.PATH}`, MARKER: marker },
    encoding: 'utf8',
  });
  return fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8') : '';
}

function snapshot(dir) {
  const out = {};
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else out[path.relative(dir, f)] = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
    }
  })(dir);
  return out;
}

test('configured upgrade keeps settings, refreshes plugin files, lint still runs (AC-1..3)', () => {
  const p = configuredProject();
  fs.appendFileSync(path.join(p, '.codex/team.md'), '\n| Alice | dev |\n');
  edit(path.join(p, '.codex/config.toml'), (t) => t.replace('max_threads = 4', 'max_threads = 9'));
  const skill = path.join(p, '.agents/skills/build/SKILL.md');
  const shipped = fs.readFileSync(skill, 'utf8');
  fs.writeFileSync(skill, 'stale old release');

  install(p, 'update');

  assert.match(fs.readFileSync(path.join(p, '.codex/team.md'), 'utf8'), /Alice/);
  assert.match(fs.readFileSync(path.join(p, '.codex/config.toml'), 'utf8'), /max_threads = 9/);
  assert.equal(fs.readFileSync(skill, 'utf8'), shipped, 'plugin-owned files must be refreshed');
  assert.match(lintRuns(p, 'lint-python-wrapper.sh', path.join(p, 'a.py')), /a\.py/);
  assert.match(lintRuns(p, 'lint-ts-wrapper.sh', path.join(p, 'a.ts')), /a\.ts/);
});

test('repeat update changes nothing and stays quiet (AC-7)', () => {
  const p = configuredProject();
  fs.writeFileSync(path.join(p, 'AGENTS.md'), 'mine');
  install(p, 'update');
  const before = snapshot(p);
  const out = install(p, 'update');
  assert.deepEqual(snapshot(p), before);
  assert.doesNotMatch(out, /re-trust/);
  assert.doesNotMatch(out, /Migrated|Added/);
});

test('inline repo= install from an older release migrates; old script backed up (AC-5)', () => {
  const p = configuredProject();
  const ts = path.join(p, '.codex/hooks/lint-ts.sh');
  fs.appendFileSync(ts, '\n# line from an older release\n');

  const out = install(p, 'update');

  assert.match(fs.readFileSync(ts, 'utf8'), new RegExp(`repo="${p}"`));
  assert.doesNotMatch(fs.readFileSync(ts, 'utf8'), /older release/, 'new script body installed');
  assert.match(fs.readFileSync(`${ts}.pai-orbit-old`, 'utf8'), /older release/);
  assert.match(out, /lint-ts\.sh\.pai-orbit-old/);
  assert.match(lintRuns(p, 'lint-ts-wrapper.sh', path.join(p, 'a.ts')), /a\.ts/);
});

test('a comment mentioning the markers cannot misalign the splice', () => {
  const p = configuredProject();
  const py = path.join(p, '.codex/hooks/lint-python.sh');
  edit(py, (t) => t.replace('# --- CONFIGURE', '# note: keep the "# --- CONFIGURE" and END lines\n# --- CONFIGURE'));
  install(p, 'update');
  const after = fs.readFileSync(py, 'utf8');
  assert.match(after, new RegExp(`repo="${p}"`));
  assert.equal(after.match(/^# --- CONFIGURE/gm).length, 1, 'exactly one real start marker');
  assert.equal(spawnSync('bash', ['-n', py]).status, 0, 'script is still valid shell');
  assert.match(lintRuns(p, 'lint-python-wrapper.sh', path.join(p, 'a.py')), /a\.py/);
});

test('hooks.json is refreshed but the previous file is kept as .pai-orbit-old when it differs', () => {
  const p = configuredProject();
  const hj = path.join(p, '.codex/hooks.json');
  const shipped = fs.readFileSync(hj, 'utf8');
  fs.writeFileSync(hj, shipped + '\n/* my own hook entry */\n');
  const out = install(p, 'update');
  assert.equal(fs.readFileSync(hj, 'utf8'), shipped, 'release hooks.json installed');
  assert.match(fs.readFileSync(`${hj}.pai-orbit-old`, 'utf8'), /my own hook entry/);
  assert.match(out, /hooks\.json: replaced with the new release/);
  assert.doesNotMatch(install(p, 'update'), /hooks\.json: replaced/, 'repeat update: nothing to back up');
});

test('missing CONFIGURE markers: new script installed, old backed up, warned', () => {
  const p = configuredProject();
  const py = path.join(p, '.codex/hooks/lint-python.sh');
  fs.writeFileSync(py, '#!/usr/bin/env bash\nexit 0\n');
  const out = install(p, 'update');
  assert.match(fs.readFileSync(py, 'utf8'), /--- CONFIGURE/);
  assert.equal(fs.readFileSync(`${py}.pai-orbit-old`, 'utf8'), '#!/usr/bin/env bash\nexit 0\n');
  assert.match(out, /markers missing/);
});

test('new template section/table appended, values untouched, new keys reported (AC-6)', () => {
  const p = configuredProject();
  const cfg = path.join(p, '.codex/pai-orbit-config.md');
  edit(cfg, (t) => t.slice(0, t.indexOf('## MCP')).replace('Type:', 'Type: MY-BOARD\n# was:'));
  const toml = path.join(p, '.codex/config.toml');
  edit(toml, (t) => t.replace(/^max_depth = 1\n/m, '')); // inside [agents]: an existing table missing one key

  const out = install(p, 'update');

  const after = fs.readFileSync(cfg, 'utf8');
  assert.match(after, /MY-BOARD/);
  assert.match(after, /^## MCP/m);
  assert.match(after, /fill this section in/);
  assert.doesNotMatch(fs.readFileSync(toml, 'utf8'), /^max_depth/m, 'existing file not rewritten for a new key');
  assert.match(out, /new key available: \[agents\] max_depth/);
});

// #87: old installs have max_threads/max_depth at the top level, where Codex ignores them.
test('old top-level bounds: [agents] appended once, user lines and values kept (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  edit(toml, (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds')).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nmax_threads = 9\nmax_depth = 2\n'));

  const out = install(p, 'update');

  const after = fs.readFileSync(toml, 'utf8');
  assert.match(after, /^max_threads = 9$/m, 'old top-level line is kept');
  assert.match(out, /top-level max_threads is ignored by Codex/);
  assert.match(out, /top-level max_depth is ignored by Codex/);
  assert.equal((after.match(/^\[agents\]$/gm) || []).length, 1);
  assert.match(after, /\n\[agents\]\nmax_threads = 9\nmax_depth = 1\n$/, 'table is last; user value 9 carried over; 2 is the old shipped default, so max_depth gets the new default 1');
  assert.equal((after.match(/# ── MCP servers/g) || []).length, 1, 'no duplicated comment blocks');
  install(p, 'update');
  assert.equal(fs.readFileSync(toml, 'utf8'), after, 'second update changes nothing');
});

test('old top-level bound is carried over only when it is a plain integer, rebuilt from its digits (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  // a $-pattern in a trailing comment must not be interpreted; a non-number must not be copied (would break loading)
  edit(toml, (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds')).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nmax_threads = 9 # keep $& and $1\nmax_depth = "deep"\n'));

  const out = install(p, 'update');

  const after = fs.readFileSync(toml, 'utf8');
  assert.match(after, /\n\[agents\]\nmax_threads = 9\nmax_depth = 1\n$/, 'integer carried over as digits only; bad value falls back to the default');
  assert.match(out, /top-level max_depth is not a whole number Codex accepts/);
});

test('untouched old install (shipped 4 / 2) gets the current defaults 4 / 1; a deliberate max_depth = 0 is kept (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  const old = (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds'));
  edit(toml, (t) => old(t).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nmax_threads = 4\nmax_depth = 2\n'));
  install(p, 'update');
  assert.match(fs.readFileSync(toml, 'utf8'), /\n\[agents\]\nmax_threads = 4\nmax_depth = 1\n$/, 'shipped default 2 is not copied');

  const q = configuredProject();
  const toml2 = path.join(q, '.codex/config.toml');
  edit(toml2, (t) => old(t).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nmax_depth = 0\n'));
  const out = install(q, 'update');
  assert.match(fs.readFileSync(toml2, 'utf8'), /\n\[agents\]\nmax_threads = 4\nmax_depth = 0\n$/, '0 (no sub-agents) is a valid choice and is kept');
  assert.doesNotMatch(out, /not a whole number/);
});

test('inline agents = { ... } counts as the [agents] table: no second table appended (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  edit(toml, (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds')).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nagents = { max_threads = 9 }\n'));
  const out = install(p, 'update');
  const after = fs.readFileSync(toml, 'utf8');
  assert.doesNotMatch(after, /^\[agents\]$/m);
  assert.match(after, /^agents = \{ max_threads = 9 \}$/m, 'user line kept');
  assert.doesNotMatch(out, /new key available: \[agents\]/, 'inline contents are not parsed, so no claims about missing keys');
});

test('a same-named key inside another table is not treated as the old top-level bound (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  edit(toml, (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds')) + '\n[profiles.fast]\nmax_threads = 7\n');

  const out = install(p, 'update');

  const after = fs.readFileSync(toml, 'utf8');
  assert.match(after, /\n\[agents\]\nmax_threads = 4\nmax_depth = 1\n$/, 'default used; 7 belongs to [profiles.fast]');
  assert.doesNotMatch(out, /top-level max_threads is ignored/);
});

test('dotted agents.* keys count as the [agents] table: no duplicate table appended (#87)', () => {
  const p = configuredProject();
  const toml = path.join(p, '.codex/config.toml');
  edit(toml, (t) => t.slice(0, t.indexOf('# ── Multi-agent bounds')).replace('sandbox_mode = "workspace-write"\n', 'sandbox_mode = "workspace-write"\nagents.max_threads = 9\n'));

  const out = install(p, 'update');

  const after = fs.readFileSync(toml, 'utf8');
  assert.doesNotMatch(after, /^\[agents\]$/m, 'no [agents] table appended next to the dotted key');
  assert.match(after, /^agents\.max_threads = 9$/m, 'user value kept');
  assert.match(out, /new key available: \[agents\] max_depth/);
  assert.doesNotMatch(out, /new key available: \[agents\] max_threads/);
  assert.doesNotMatch(out, /top-level max_threads is ignored/, 'dotted key is not a stale top-level key');
});

test('AGENTS.md / README.md conflicts keep the developer file, write side-file (AC-4)', () => {
  const p = configuredProject();
  fs.writeFileSync(path.join(p, 'AGENTS.md'), 'project rules');
  const out = install(p, 'update');
  assert.equal(fs.readFileSync(path.join(p, 'AGENTS.md'), 'utf8'), 'project rules');
  assert.match(fs.readFileSync(path.join(p, 'AGENTS.md.pai-orbit-new'), 'utf8'), /\S/);
  assert.match(out, /AGENTS\.md differs.*\d+ of your lines not in the release, \d+ release lines not in yours/);
  assert.match(out, /diff AGENTS\.md AGENTS\.md\.pai-orbit-new/);
  assert.doesNotMatch(out, /README\.md differs/, 'identical README is "unchanged", not a conflict');
  assert.ok(!fs.existsSync(path.join(p, 'README.md.pai-orbit-new')));
});

test('summary lists categories; re-trust only when a hook changed (AC-8, AC-12)', () => {
  const p = configuredProject();
  edit(path.join(p, '.codex/hooks/bash-guard.sh'), (t) => t + '\n# tampered\n');
  const out = install(p, 'update');
  assert.match(out, /Preserved/);
  assert.match(out, /1 hook file\(s\) changed.*\/hooks/);
  assert.match(out, /bash-guard\.sh/);
});

test('the built $setup skill tells the agent not to overwrite configured values, before Step 1 (AC-9, text check only)', () => {
  const skill = fs.readFileSync(path.resolve(__dirname, '..', '..', '..', 'dist/codex/.agents/skills/setup/SKILL.md'), 'utf8');
  const guard = skill.search(/never overwrite/i);
  assert.ok(guard > -1, 'guard text present');
  assert.ok(guard < skill.indexOf('## Step 1'), 'guard comes before Step 1');
});

test('weak security settings are warned about, never changed; safe/missing/commented stay quiet (D9)', () => {
  const toml = (p) => path.join(p, '.codex/config.toml');
  const set = (p, fn) => edit(toml(p), fn);

  const weak = configuredProject();
  set(weak, (t) => t.replace('approval_policy = "on-request"', 'approval_policy = "never"  # temp').replace('sandbox_mode = "workspace-write"', 'sandbox_mode = "danger-full-access"'));
  const out = install(weak, 'update');
  assert.match(out, /Security warnings \(your values were kept, not changed\)/);
  assert.match(out, /approval_policy = "never"/);
  assert.match(out, /sandbox_mode = "danger-full-access"/);
  assert.match(fs.readFileSync(toml(weak), 'utf8'), /approval_policy = "never"  # temp/, 'value untouched');
  assert.match(install(weak, 'update'), /Security warnings/, 'repeat update warns while weak');

  const safe = configuredProject();
  set(safe, (t) => t.replace('approval_policy = "on-request"', 'approval_policy = "untrusted"').replace('sandbox_mode = "workspace-write"', 'sandbox_mode = "read-only"'));
  assert.doesNotMatch(install(safe, 'update'), /Security warnings/);

  const quiet = configuredProject();
  set(quiet, (t) => t.replace(/^approval_policy = .*\n/m, '# approval_policy = "never"\n').replace(/^sandbox_mode = .*\n/m, '') + '\n[other]\nsandbox_mode = "danger-full-access"\n');
  assert.doesNotMatch(install(quiet, 'update'), /Security warnings/, 'missing key, comment, and keys inside a [table] are quiet');
});

test('a planted symlink at a backup/side-file path is replaced, never followed', (t) => {
  const p = configuredProject();
  const victim = path.join(tmp(), 'victim.txt');
  fs.writeFileSync(victim, 'untouched');
  fs.writeFileSync(path.join(p, 'AGENTS.md'), 'project rules');
  fs.appendFileSync(path.join(p, '.codex/hooks.json'), '\n/* mine */\n');
  try {
    fs.symlinkSync(victim, path.join(p, '.codex/hooks.json.pai-orbit-old'));
    fs.symlinkSync(victim, path.join(p, 'AGENTS.md.pai-orbit-new'));
  } catch (e) {
    if (e.code === 'EPERM') return t.skip('creating symlinks needs extra rights on this OS (Windows)');
    throw e;
  }

  install(p, 'update');

  assert.equal(fs.readFileSync(victim, 'utf8'), 'untouched');
  for (const f of ['.codex/hooks.json.pai-orbit-old', 'AGENTS.md.pai-orbit-new']) {
    assert.ok(!fs.lstatSync(path.join(p, f)).isSymbolicLink(), `${f} is now a regular file`);
  }
  assert.match(fs.readFileSync(path.join(p, '.codex/hooks.json.pai-orbit-old'), 'utf8'), /mine/);
});

test('a second update keeps the first update\'s backup and writes the next one as .1', () => {
  const p = configuredProject();
  const hj = path.join(p, '.codex/hooks.json');
  fs.appendFileSync(hj, '\n/* my first entry */\n');
  install(p, 'update');
  fs.writeFileSync(hj, 'release-N plus changes\n');
  const out = install(p, 'update');

  assert.match(fs.readFileSync(`${hj}.pai-orbit-old`, 'utf8'), /my first entry/, 'first backup survives');
  assert.match(fs.readFileSync(`${hj}.pai-orbit-old.1`, 'utf8'), /release-N plus changes/);
  assert.match(out, /hooks\.json\.pai-orbit-old\.1/);
});

test('a hard link at a backup/side-file path is replaced, the other name is untouched', () => {
  const p = configuredProject();
  const victim = path.join(p, 'victim.txt');
  fs.writeFileSync(victim, 'untouched');
  fs.writeFileSync(path.join(p, 'AGENTS.md'), 'project rules');
  fs.linkSync(victim, path.join(p, 'AGENTS.md.pai-orbit-new'));

  install(p, 'update');

  assert.equal(fs.readFileSync(victim, 'utf8'), 'untouched');
  assert.notEqual(fs.readFileSync(path.join(p, 'AGENTS.md.pai-orbit-new'), 'utf8'), 'untouched');
});

test('a "## Heading" inside a code fence does not count as an existing section', () => {
  const p = configuredProject();
  const cfg = path.join(p, '.codex/pai-orbit-config.md');
  edit(cfg, (t) => t.slice(0, t.indexOf('## MCP')) + '\n```\n## MCP\n```\n');
  install(p, 'update');
  const after = fs.readFileSync(cfg, 'utf8');
  assert.equal(after.match(/^## MCP/gm).length, 2, 'the example in the fence plus the real appended section');
  assert.match(after, /fill this section in/);
});

test('every top-level file shipped in dist/codex is classified (ownership list guard)', () => {
  const dist = path.resolve(__dirname, '..', '..', '..', 'dist', 'codex');
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
  // A new file here means: decide in install.js (KEEP_AND_APPEND / CONFLICT_SIDE_FILE / SPLICE_CONFIGURE,
  // or plugin-owned), then add its name to this list.
  assert.deepEqual(files(path.join(dist, '.codex')), ['config.toml', 'hooks.json', 'pai-orbit-config.md', 'team.md']);
  assert.deepEqual(files(dist), ['AGENTS.md', 'README.md']);
});

test('[agents] is the last table of the shipped config.toml (update appends a missing table plus everything after it) (#87)', () => {
  const dist = path.resolve(__dirname, '..', '..', '..', 'dist', 'codex', '.codex', 'config.toml');
  const headers = fs.readFileSync(dist, 'utf8').split('\n').filter((l) => /^\[[^\]]+\]\s*$/.test(l));
  assert.equal(headers[headers.length - 1], '[agents]', 'add new tables ABOVE [agents], not below it');
});
