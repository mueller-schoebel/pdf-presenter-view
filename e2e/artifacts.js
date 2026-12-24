// Screenshots of every window and the logs, for the eyes of whoever reads a failed run.
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, 'artifacts');
const slug = (text) => text.replace(/[^a-z0-9.]+/gi, '-').toLowerCase();

function createArtifacts(version, { app, userData }) {
  const lines = [];
  const listen = (page) => page.on('console', (message) => lines.push(`${message.type()}: ${message.text()}`));
  app.windows().forEach(listen);
  app.on('window', listen);
  app.process().stderr?.on('data', (data) => lines.push(`stderr: ${data}`));

  async function failure(name) {
    const dir = path.join(DIR, slug(`${version}-${name}`));
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, page] of app.windows().entries()) {
      await page.screenshot({ path: path.join(dir, `window-${i}.png`), timeout: 10_000 })
        .catch((error) => lines.push(`screenshot of window ${i} failed: ${error.message}`));
    }
    fs.writeFileSync(path.join(dir, 'console.log'), lines.join('\n'));
    const logs = path.join(userData, 'logs');
    if (fs.existsSync(logs)) fs.cpSync(logs, path.join(dir, 'vscode-logs'), { recursive: true });
  }

  async function shot(page, name) {
    const file = path.join(DIR, 'shots', `${slug(`${version}-${name}`)}.png`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.screenshot({ path: file });
  }

  return { failure, shot };
}

module.exports = { createArtifacts };
