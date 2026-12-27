// PDFs without embedded fonts, standard fonts and Japanese CMaps, need the data files of pdf.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildFontsPdf } = require('../fonts-pdf.js');
const { waitUntil } = require('../wait.js');

module.exports = (scenario) => {
  scenario('a PDF without embedded standard and Japanese fonts renders without font warnings', async ({ ui, vscode }) => {
    fs.writeFileSync(path.join(vscode.workspace, 'fonts.pdf'), buildFontsPdf());
    const warnings = [];
    const collect = (message) => {
      if (/cmap|standardfontdata|loadfont|translatefont|ignoring character/i.test(message.text())) warnings.push(message.text());
    };
    const listen = (page) => page.on('console', collect);
    vscode.app.windows().forEach(listen);
    vscode.app.on('window', listen);
    try {
      await ui.startWithF5('fonts.pdf');
      await ui.presenting(2);
      for (const number of [1, 2]) {
        await ui.press('presenter', String(number), 'Enter');
        await waitUntil(async () => (await ui.counter()) === `${number} / 2`, `slide ${number}`);
        // Page 2 depends on the fonts of the system, so only page 1 must show ink.
        if (number === 1) {
          await waitUntil(async () => (await ui.pixels('audience'))?.some((value) => value < 128), 'ink on slide 1');
        }
      }
      // Rendering of the neighbour page is asynchronous; give its messages time to arrive.
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      assert.deepEqual(warnings, []);
    } finally {
      vscode.app.off('window', listen);
      vscode.app.windows().forEach((page) => page.off('console', collect));
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
