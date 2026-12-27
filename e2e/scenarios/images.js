// Scanned pages: pdf.js needs its own decoders for JPEG 2000 and JBIG2 images.
const fs = require('node:fs');
const path = require('node:path');
const { buildImagesPdf } = require('../images-pdf.js');
const { waitUntil } = require('../wait.js');

// Dark in the middle of the left half, light in the middle of the right half (64x36 grey copy).
const halves = (pixels) => pixels !== null && pixels[18 * 64 + 16] < 60 && pixels[18 * 64 + 48] > 200;

module.exports = (scenario) => {
  scenario('slides with JPEG 2000 and JBIG2 images are drawn', async ({ ui, vscode }) => {
    fs.writeFileSync(path.join(vscode.workspace, 'images.pdf'), buildImagesPdf());
    await ui.startWithF5('images.pdf');
    await ui.presenting(2);
    for (const [number, format] of [[1, 'JPEG 2000'], [2, 'JBIG2']]) {
      await ui.press('presenter', String(number), 'Enter');
      await waitUntil(async () => (await ui.counter()) === `${number} / 2`
        && halves(await ui.pixels('audience')) && halves(await ui.pixels('presenter')), `the ${format} image on slide ${number}`);
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
