// Entry of `make e2e`: runs the scenarios once per VS Code version.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { engines } = require('../package.json');
const { displayPlan } = require('./display.js');

const minimum = engines.vscode.replace(/^\D+/, '');
const versions = process.env.E2E_VERSIONS?.split(',') ?? [minimum, 'stable'];
const hasXvfb = (process.env.PATH ?? '').split(path.delimiter).some((dir) => fs.existsSync(path.join(dir, 'xvfb-run')));

let plan;
try {
  plan = displayPlan({ platform: process.platform, env: process.env, hasXvfb });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

let failed = false;
for (const version of versions) {
  console.log(`\n=== VS Code ${version} ===`);
  const node = [process.execPath, '--test', '--test-reporter=spec', path.join(__dirname, 'present.e2e.js')];
  const [command, ...args] = [...plan.command, ...node];
  const { status, error } = spawnSync(command, args, { stdio: 'inherit', env: { ...plan.env, E2E_VERSION: version } });
  if (error) console.error(`Could not run ${command}: ${error.message}`);
  failed ||= status !== 0;
}
process.exit(failed ? 1 : 0);
