// Start with F5 and the play button; both views render; the audience has its own window.
const assert = require('node:assert/strict');
const { learnSlides, onSlide } = require('../slides.js');

// presenting() already waited for the separate compact window; here we count.
async function assertWindows(ui) {
  const [presenters, audiences] = [await ui.views('presenter'), await ui.views('audience')];
  assert.equal(presenters.length, 1, 'one presenter view');
  assert.equal(audiences.length, 1, 'one audience view');
  assert.equal(presenters[0].page, ui.main, 'the presenter stays in the main window');
}

module.exports = (scenario) => {
  scenario('F5 on demo.pdf starts both views, the audience in its own window', async (context) => {
    const { ui, artifacts, vscode } = context;
    await ui.startWithF5();
    await ui.presenting();
    await assertWindows(ui);
    assert.equal(vscode.app.windows().length, 2);
    context.slides = await learnSlides(ui);
    await ui.press('presenter', 'Home');
    await onSlide(ui, context.slides, 1);
    // Slide 2 for the screenshots of the README: it shows a note and the next slide.
    await ui.press('presenter', '2', 'Enter');
    await onSlide(ui, context.slides, 2);
    // The pointer away from the explorer, else its hover buttons are in the picture.
    await ui.main.mouse.move(700, 850);
    await artifacts.shot(ui.main, 'presenter');
    await artifacts.shot((await ui.view('audience')).page, 'audience');
    await ui.press('presenter', 'Home');
    await onSlide(ui, context.slides, 1);
  });

  scenario('Esc in the presenter window ends and closes both', async ({ ui }) => {
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });

  scenario('the play button in the editor title starts the presentation', async ({ ui, slides }) => {
    await ui.startWithPlayButton();
    await ui.presenting();
    await assertWindows(ui);
    await onSlide(ui, slides, 1);
  });
};

module.exports.assertWindows = assertWindows;
