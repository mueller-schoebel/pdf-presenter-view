// A slide that fails to render: an error for the presenter, black for the audience.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildBrokenPagePdf } = require('../broken-page-pdf.js');
const { within, waitUntil } = require('../wait.js');

module.exports = (scenario) => {
  scenario('a slide that fails to render shows an error, not the previous slide', async ({ ui, vscode }) => {
    fs.writeFileSync(path.join(vscode.workspace, 'page.pdf'), buildBrokenPagePdf());
    const earlier = await ui.toasts(); // of the scenarios before
    await ui.startWithF5('page.pdf');
    await ui.presenting(3);
    const { frame } = await ui.view('presenter');
    const failed = (selector) => within(`look at ${selector}`, frame.locator(selector).evaluate((element) => element.classList.contains('failed')));
    const warning = () => within('look for the warning', frame.locator('#audience-failed').isVisible());
    // A drawn slide has white paper. A cleared canvas reads as black everywhere.
    const drawn = async (role) => (await ui.pixels(role))?.some((value) => value > 200);
    const shows = async (number, works) => waitUntil(async () => (await ui.counter()) === `${number} / 3`
      && (await drawn('audience')) === works && (await drawn('presenter')) === works
      && (await failed('#current')) === !works && (await warning()) === !works, `slide ${number}`);

    await shows(1, true);
    await waitUntil(() => failed('#next'), 'the error in the preview');
    for (const [number, works] of [[2, false], [3, true], [2, false], [1, true]]) {
      await ui.press('presenter', String(number), 'Enter');
      await shows(number, works);
      if (works) continue;
      const audience = await ui.view('audience');
      assert.equal(await within('read the audience', audience.frame.locator('body').innerText()), '', 'no text for the audience');
      const added = (await ui.toasts()).filter((text) => !earlier.includes(text));
      assert.deepEqual(added, [], 'no notification, it could be on the projector');
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
