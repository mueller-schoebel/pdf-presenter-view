// Entry of `make e2e`: runs the scenarios once per VS Code version.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { engines } = require('../package.json');

const minimum = engines.vscode.replace(/^\D+/, '');
const versions = process.env.E2E_VERSIONS?.split(',') ?? [minimum, 'stable'];
const headless = process.platform === 'linux' && !process.env.DISPLAY;

let failed = false;
for (const version of versions) {
  console.log(`\n=== VS Code ${version} ===`);
  const node = [process.execPath, '--test', '--test-reporter=spec', path.join(__dirname, 'present.e2e.js')];
  const [command, ...args] = headless ? ['xvfb-run', '-a', ...node] : node;
  const { status, error } = spawnSync(command, args, { stdio: 'inherit', env: { ...process.env, E2E_VERSION: version } });
  if (error) console.error(`Could not run ${command}: ${error.message}`);
  failed ||= status !== 0;
}
process.exit(failed ? 1 : 0);
