// A PDF that cannot be shown ends the presentation with one error. No audience window opens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildBrokenPdf, buildLockedPdf } = require('../bad-pdf.js');
const { within, waitUntil } = require('../wait.js');

const CASES = [
  ['broken', 'broken.pdf', buildBrokenPdf, 'The file is damaged or not a PDF.'],
  ['password-protected', 'locked.pdf', buildLockedPdf, 'The PDF is password-protected.'],
];

module.exports = (scenario) => {
  for (const [kind, file, build, reason] of CASES) {
    scenario(`a ${kind} PDF gives one error and no audience window`, async ({ ui, vscode }) => {
      fs.writeFileSync(path.join(vscode.workspace, file), build());
      let opened = 0;
      const count = () => { opened += 1; };
      vscode.app.on('window', count);
      try {
        await ui.startWithF5(file);
        // Only toasts: a list item inside a toast would count the same message twice.
        const errors = async () => (await within('read the notifications', ui.main.locator('.notification-toast').allInnerTexts()))
          .filter((text) => text.includes(file));
        await waitUntil(async () => (await errors()).length > 0, `the error about ${file}`);
        await ui.ended();
        // Longer than a second window or message would need to appear.
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        const shown = await errors();
        assert.equal(shown.length, 1, shown.join('\n'));
        assert.ok(shown[0].includes(`Could not show ${file}: ${reason}`), shown[0]);
        assert.equal(opened, 0, 'no new window');
        await ui.ended();
      } finally {
        vscode.app.off('window', count);
      }
    });
  }
};
