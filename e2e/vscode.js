// Downloads a VS Code and starts it with fresh profile folders and a copy of the demo deck.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { downloadAndUnzipVSCode } = require('@vscode/test-electron');
const { _electron } = require('playwright-core');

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

async function launch(version) {
  const executablePath = await downloadAndUnzipVSCode({ version, cachePath: path.join(ROOT, '.vscode-test') });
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
    ],
  });
  const close = async () => {
    await app.close();
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  };
  return { app, workspace, userData, close };
}

module.exports = { launch, ROOT };
