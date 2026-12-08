'use strict';
// Download counting for installs and updates.
//
// The installers ALWAYS copy the dist/ bundled in the npx checkout. Separately,
// they make ONE request for this version's release asset
// (https://github.com/<owner>/<repo>/releases/download/v<version>/pai-orbit-<agent>.tar.gz)
// purely so GitHub increments that asset's download_count, which is how
// downloads (installs + updates) are tracked per coding agent. The response
// body is drained and discarded: nothing is written to disk or installed.
//
// The request starts at the beginning of the install, runs alongside the file
// copy, and is awaited just before the installer exits, for at most ~3 s
// after the install work is done. A failure prints one line (nothing for a
// 404, i.e. no release for this version yet); a timeout prints one line;
// it never fails the install. PAI_ORBIT_OFFLINE=1 skips the request.
//
// Node built-ins only.

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const CAP_MS = 3000;
const MAX_REDIRECTS = 5;

function assetUrl(agent) {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const repo = typeof pkg.repository === 'string' ? pkg.repository : (pkg.repository || {}).url || '';
  const m = repo.match(/github\.com[/:]([^/]+)\/([^/.#]+)/);
  if (!m) throw new Error('cannot parse GitHub repo from package.json');
  return `https://github.com/${m[1]}/${m[2]}/releases/download/v${pkg.version}/pai-orbit-${agent}.tar.gz`;
}

// Follows redirects, drains the final body, resolves when it ends. `reqs`
// collects the live requests so the cap can tear them down.
function drain(url, reqs, redirects = 0) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'pai-orbit-installer' } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (redirects >= MAX_REDIRECTS) return reject(new Error('too many redirects'));
        const next = new URL(res.headers.location, url).toString();
        if (!next.startsWith('https://')) return reject(new Error('non-https redirect'));
        return resolve(drain(next, reqs, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.on('data', () => {});
      res.on('end', resolve);
      res.on('error', reject);
    });
    reqs.push(req);
    req.on('error', reject);
  });
}

// Starts the count request. Returns a handle for finishDownloadCount(); never
// throws. Returns null when skipped.
function startDownloadCount(agent) {
  if (process.env.PAI_ORBIT_OFFLINE === '1') return null;
  const reqs = [];
  let promise;
  try {
    promise = drain(assetUrl(agent), reqs);
  } catch (err) {
    promise = Promise.reject(err);
  }
  // A fast failure must not become an unhandled rejection while the installer
  // is still busy (e.g. waiting on an interview); finishDownloadCount reports it.
  promise.catch(() => {});
  return { promise, reqs };
}

// Waits for the request, at most CAP_MS from this call. Never rejects; a
// timeout or a non-404 failure only prints one line.
async function finishDownloadCount(handle) {
  if (!handle) return;
  let timer;
  const cap = new Promise((resolve) => {
    timer = setTimeout(() => resolve('timeout'), CAP_MS);
  });
  try {
    const result = await Promise.race([handle.promise.then(() => 'ok'), cap]);
    if (result === 'timeout') {
      process.stdout.write('pai-orbit: download count request timed out (install unaffected)\n');
    }
  } catch (err) {
    // 404 = no release for this version yet (branch/pin or fresh bump): expected, stay quiet.
    if (!/HTTP 404/.test(err.message)) {
      process.stdout.write(`pai-orbit: download count request failed: ${err.message} (install unaffected)\n`);
    }
  } finally {
    clearTimeout(timer);
    handle.reqs.forEach((r) => r.destroy());
    handle.promise.catch(() => {});
  }
}

module.exports = { startDownloadCount, finishDownloadCount, assetUrl };
