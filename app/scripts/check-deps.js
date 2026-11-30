/**
 * Stops `npm run web` (and `make app`) when app/node_modules doesn't match package-lock.json,
 * typically after a pull that added a package (#124). Without it, Metro fails later with
 * "Unable to resolve ...". Reads two local files: no network, a few milliseconds.
 *
 * npm writes what it installed to node_modules/.package-lock.json; each package of the lock
 * file must be there at the same version. Optional packages are skipped: the ones for another
 * platform (macOS-only, Windows-only...) are never installed.
 */
const fs = require('node:fs');
const path = require('node:path');

/** Packages of the lock file missing from the install, or at another version. */
function findStale(lock, installed) {
  const have = (installed && installed.packages) || {};
  const stale = [];
  for (const [key, entry] of Object.entries(lock.packages || {})) {
    if (!key.startsWith('node_modules/') || entry.optional || entry.link) continue;
    const found = have[key];
    if (!found) {
      stale.push(`${key.slice('node_modules/'.length)} ${entry.version} (missing)`);
    } else if (found.version !== entry.version) {
      stale.push(
        `${key.slice('node_modules/'.length)} ${entry.version} (installed: ${found.version})`,
      );
    }
  }
  return stale;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  const root = path.join(__dirname, '..');
  const lock = readJson(path.join(root, 'package-lock.json'));
  if (!lock) return 0;
  const installed = readJson(path.join(root, 'node_modules', '.package-lock.json'));
  const stale = installed ? findStale(lock, installed) : ['node_modules (not installed)'];
  if (stale.length === 0) return 0;

  const shown = stale.slice(0, 5).map((line) => `  - ${line}`);
  if (stale.length > 5) shown.push(`  - ... and ${stale.length - 5} more`);
  console.error(
    [
      '',
      "The player app's dependencies are out of date (package-lock.json changed, e.g. after a pull):",
      ...shown,
      '',
      'Install them, then start again:',
      '  make app-install      (or, in app/: npm ci)',
      '',
    ].join('\n'),
  );
  return 1;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = { findStale };
