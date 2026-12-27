// A smoke run of the packaged VSIX, installed like any extension, without the development folder.
const assert = require('node:assert/strict');
const { within } = require('./wait.js');

module.exports = (scenario) => {
  scenario('the installed VSIX presents demo.pdf from its own files', async ({ ui }) => {
    await ui.startWithF5();
    await ui.presenting();
    for (const role of ['presenter', 'audience']) {
      const { frame } = await ui.view(role);
      const script = await within('read the script address', frame.locator('script[type="module"]').getAttribute('src'));
      assert.match(script, /\/x\/mueller-schoebel\.pdf-presenter-view-[\d.]+[\w-]*\/media\//, role);
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
