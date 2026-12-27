// Ending from the audience window, and restarting while it has the focus.
const assert = require('node:assert/strict');
const { onSlide } = require('../slides.js');
const { assertWindows } = require('./start.js');
const { within, waitUntil } = require('../wait.js');

module.exports = (scenario) => {
  scenario('Esc in the audience window ends and closes both', async ({ ui }) => {
    await ui.press('audience', 'Escape');
    await ui.ended();
  });

  scenario('restart while the audience window has the focus', async ({ ui, slides, vscode }) => {
    await ui.startWithF5();
    await ui.presenting();
    // Nothing is typed in the main window here: the new audience window keeps the focus it got.
    await ui.press('audience', 'ArrowRight');
    await onSlide(ui, slides, 2);
    const old = await ui.focusView('audience');
    const oldPage = old.page;
    await waitUntil(() => oldPage.evaluate(() => document.hasFocus()), 'the audience window to have the focus');
    assert.equal(await within('ask the main window for focus', ui.main.evaluate(() => document.hasFocus())), false, 'the main window does not have it');
    // The command palette opens in the focused window.
    await within('press F1', oldPage.keyboard.press('F1'));
    const input = oldPage.locator('.quick-input-widget input');
    await within('wait for the command palette', input.waitFor());
    await within('type the command', input.fill('>PDF Presenter View: Start Presentation'));
    await within('wait for the command in the list', oldPage.locator('.quick-input-list [role=option]', { hasText: 'Start Presentation' }).first().waitFor());
    await within('confirm the command', input.press('Enter'));
    // The audience tab is active, so the extension asks which deck to start.
    const deck = await waitUntil(async () => {
      for (const page of vscode.app.windows()) {
        const option = page.locator('.quick-input-list [role=option]', { hasText: 'demo.pdf' }).first();
        if (await option.isVisible()) return option;
      }
      return null;
    }, 'the list of decks');
    await within('click the deck', deck.click());
    await waitUntil(async () => oldPage.isClosed(), 'the old audience window to close');
    await ui.presenting();
    await assertWindows(ui);
    assert.equal(vscode.app.windows().length, 2, 'exactly one audience window');
    await onSlide(ui, slides, 1);
  });
};
