// A smoke run of the packaged VSIX, installed like any extension, without the development folder.
const assert = require('node:assert/strict');
const { within } = require('./wait.js');
const { learnSlides, onSlide } = require('./slides.js');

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

  // Only an installed extension has no "Extension Development Host" in the window titles.
  scenario('the screenshots of the README have ordinary window titles', async ({ ui, vscode, artifacts }) => {
    await ui.startWithF5();
    await ui.presenting();
    const slides = await learnSlides(ui);
    // Slide 2 shows a note and the next slide.
    await ui.press('presenter', 'Home');
    await onSlide(ui, slides, 1);
    await ui.press('presenter', '2', 'Enter');
    await onSlide(ui, slides, 2);
    for (const page of vscode.app.windows()) assert.doesNotMatch(await page.title(), /Extension Development Host/);
    // The pointer away from the explorer, else its hover buttons are in the picture.
    await ui.main.mouse.move(700, 885);
    await artifacts.shot(ui.main, 'presenter');
    await artifacts.shot((await ui.view('audience')).page, 'audience');
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
