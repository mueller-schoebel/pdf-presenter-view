// What a view can reach: its own media files, but not the folder of the PDF. Large PDFs arrive.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { buildBigPdf } = require('../big-pdf.js');
const { ROOT } = require('../vscode.js');
const { within, waitUntil } = require('../wait.js');

const MEGABYTES = 25;

// Fetches a file from inside a view, on the same resource address that serves its script.
function reach(frame, file) {
  const { pathname } = pathToFileURL(file); // "/C:/…" on Windows
  const encoded = pathname.replace(/^\/([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}%3A`);
  return within(`fetch ${path.basename(file)}`, frame.evaluate(async (target) => {
    const url = new URL(target, document.querySelector('script[type="module"]').src);
    try {
      const response = await fetch(url);
      return response.ok ? (await response.text()).length > 0 : false;
    } catch {
      return false;
    }
  }, encoded));
}

module.exports = (scenario) => {
  scenario('no view can read the folder of the PDF, notes included', async ({ ui, vscode }) => {
    await ui.startWithF5();
    await ui.presenting();
    for (const role of ['presenter', 'audience']) {
      const { frame } = await ui.view(role);
      // The control proves that the address is built right.
      assert.equal(await reach(frame, path.join(ROOT, 'media', 'style.css')), true, `${role}: own media file`);
      for (const name of ['demo.notes.md', 'demo.pdf']) {
        assert.equal(await reach(frame, path.join(vscode.workspace, name)), false, `${role} can read ${name}`);
      }
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });

  scenario(`a ${MEGABYTES} MB PDF reaches both views, and again after reopening`, async ({ ui, vscode }) => {
    fs.writeFileSync(path.join(vscode.workspace, 'big.pdf'), buildBigPdf(MEGABYTES));
    const dark = () => waitUntil(async () => (await ui.pixels('audience'))?.some((value) => value < 128), 'ink in the audience', 45_000);
    await ui.startWithF5('big.pdf');
    await ui.presenting(1);
    await dark();
    const { page } = await ui.view('audience');
    await within('close the audience window', page.close({ runBeforeUnload: true }));
    await waitUntil(async () => (await ui.views('audience')).length === 0, 'the audience to be gone');
    const { frame } = await ui.view('presenter');
    // By key: a notification of VS Code can cover the button.
    await within('open the audience window again', frame.locator('[data-type="reopenAudience"]').press('Enter'));
    await dark();
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
