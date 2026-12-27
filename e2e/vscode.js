// Downloads a VS Code and starts it with fresh profile folders and a copy of the demo deck.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { downloadAndUnzipVSCode } = require('@vscode/test-electron');
const { _electron } = require('playwright-core');
const { within } = require('./wait.js');
const { assertHidden, ozoneArgs } = require('./display.js');

const ROOT = path.resolve(__dirname, '..');
const SETTINGS = {
  'security.workspace.trust.enabled': false,
  'telemetry.telemetryLevel': 'off',
  'update.mode': 'none',
  'extensions.autoCheckUpdates': false,
  'extensions.ignoreRecommendations': true,
  'workbench.startupEditor': 'none',
  'workbench.tips.enabled': false,
  'workbench.secondarySideBar.defaultVisibility': 'hidden',
  'chat.disableAIFeatures': true,
  'git.enabled': false,
  'window.restoreWindows': 'none',
};

// A VS Code terminal (also Remote-WSL) leaks variables that would redirect the new instance.
function cleanEnv() {
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([key]) => !key.startsWith('VSCODE_') && key !== 'ELECTRON_RUN_AS_NODE'));
  // Pretend to start from the command line: VS Code then does not resolve the shell environment.
  return { ...env, VSCODE_CLI: '1' };
}

// Playwright lets every page believe it has the focus. VS Code asks exactly this to find the
// active window, so give each window its real focus state back.
async function realFocus(app, page) {
  const session = await app.context().newCDPSession(page);
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
}

async function launch(version) {
  assertHidden(process.platform, process.env);
  const executablePath = await downloadAndUnzipVSCode({ version, cachePath: path.join(ROOT, '.vscode-test'), timeout: 120_000 });
  // Short names: macOS limits the length of the socket path inside the user data folder.
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pv-')));
  const workspace = path.join(root, 'demo');
  const userData = path.join(root, 'u');
  fs.cpSync(path.join(ROOT, 'demo'), workspace, { recursive: true });
  fs.mkdirSync(path.join(userData, 'User'), { recursive: true });
  fs.writeFileSync(path.join(userData, 'User', 'settings.json'), JSON.stringify(SETTINGS));
  const app = await _electron.launch({
    executablePath,
    env: cleanEnv(),
    timeout: 60_000,
    args: [
      workspace,
      `--user-data-dir=${userData}`,
      `--extensions-dir=${path.join(root, 'x')}`,
      `--extensionDevelopmentPath=${ROOT}`,
      '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes',
      '--disable-updates', '--disable-telemetry',
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
      ...ozoneArgs(process.platform, process.env),
    ],
  });
  app.on('window', (page) => realFocus(app, page).catch((error) => console.error(`Focus of a new window: ${error.message}`)));
  const close = async () => {
    await within('close VS Code', app.close(), 30_000).catch((error) => {
      app.process().kill('SIGKILL');
      throw error;
    });
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    await within('open the first window', (async () => realFocus(app, await app.firstWindow()))(), 60_000);
  } catch (error) {
    await close();
    throw error;
  }
  return { app, workspace, userData, close };
}

module.exports = { launch, ROOT };
