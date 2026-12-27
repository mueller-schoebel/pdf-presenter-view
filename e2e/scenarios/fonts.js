// PDFs without embedded fonts, standard fonts and Japanese CMaps, need the data files of pdf.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildFontsPdf } = require('../fonts-pdf.js');
const { within, waitUntil } = require('../wait.js');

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
    const drawn = async () => [await ui.pixels('presenter'), await ui.pixels('audience')];
    const inked = (pixels) => pixels?.some((value) => value < 128);
    try {
      await ui.startWithF5('fonts.pdf');
      await ui.presenting(2);
      // Page 1 has ink. Page 2 depends on the fonts of the system, so it only has to differ:
      // then both views have drawn it, and pdf.js has said what it had to say.
      await waitUntil(async () => (await drawn()).every(inked), 'ink on slide 1 in both views');
      const first = JSON.stringify(await drawn());
      await ui.press('presenter', '2', 'Enter');
      await waitUntil(async () => (await ui.counter()) === '2 / 2', 'slide 2');
      await waitUntil(async () => (await drawn()).every((pixels, i) => pixels && JSON.stringify(pixels) !== JSON.stringify(JSON.parse(first)[i])), 'slide 2 in both views');
      // A view's messages arrive in order: once its own marker is here, so is all it said before.
      // The marker matches the filter, so it also proves that such messages arrive at all.
      for (const role of ['presenter', 'audience']) {
        const { frame } = await ui.view(role);
        await within(`leave a marker in the ${role} view`, frame.evaluate((name) => console.warn(`cmap marker ${name}`), role));
      }
      const marker = /^cmap marker /;
      await waitUntil(() => warnings.filter((text) => marker.test(text)).length === 2, 'both markers in the console');
      assert.deepEqual(warnings.filter((text) => !marker.test(text)), []);
    } finally {
      vscode.app.off('window', listen);
      vscode.app.windows().forEach((page) => page.off('console', collect));
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
