// Screenshots of every window and the logs, for the eyes of whoever reads a failed run.
const fs = require('node:fs');
const path = require('node:path');
const { within } = require('./wait.js');

const DIR = path.join(__dirname, 'artifacts');
const slug = (text) => text.replace(/[^a-z0-9.]+/gi, '-').toLowerCase();

function createArtifacts(version, { app, userData }) {
  const lines = [];
  const listen = (page) => page.on('console', (message) => lines.push(`${message.type()}: ${message.text()}`));
  app.windows().forEach(listen);
  app.on('window', listen);
  app.process().stderr?.on('data', (data) => lines.push(`stderr: ${data}`));

  // Which window VS Code and the system take for the focused one, and what the user was told.
  const states = () => Promise.all(app.windows().map(async (page) => {
    try {
      const window = await within('find the window', app.browserWindow(page), 5_000);
      return await within('read the window state', (async () => ({
        title: await page.title(),
        domFocus: await page.evaluate(() => document.hasFocus()),
        systemFocus: await window.evaluate((target) => target.isFocused()),
        notifications: await page.locator('.notification-toast, .notification-list-item').allInnerTexts(),
      }))(), 5_000);
    } catch (error) {
      return { error: error.message };
    }
  }));

  async function failure(name) {
    const dir = path.join(DIR, slug(`${version}-${name}`));
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, page] of app.windows().entries()) {
      await page.screenshot({ path: path.join(dir, `window-${i}.png`), timeout: 10_000 })
        .catch((error) => lines.push(`screenshot of window ${i} failed: ${error.message}`));
    }
    fs.writeFileSync(path.join(dir, 'windows.json'), JSON.stringify(await states(), null, 2));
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
