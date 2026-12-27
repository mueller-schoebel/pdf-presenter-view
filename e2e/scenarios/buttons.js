// Every button of the presenter view, clicked with the mouse. Leaves a presentation on slide 1.
const { onSlide } = require('../slides.js');
const { within, waitUntil } = require('../wait.js');

module.exports = (scenario) => {
  scenario('the presenter buttons work, reopening the audience window included', async ({ ui, slides }) => {
    const { frame } = await ui.view('presenter');
    const click = (type) => within(`click the ${type} button`, frame.locator(`[data-type="${type}"]`).click());
    const timer = () => within('read the timer', frame.locator('#timer').innerText());

    await click('next');
    await onSlide(ui, slides, 2);
    await click('prev');
    await onSlide(ui, slides, 1);
    for (const black of [true, false]) {
      await click('black');
      await waitUntil(async () => (await ui.isBlack()) === black, `black screen ${black}`);
    }
    for (const laser of [true, false]) {
      await click('laser');
      await waitUntil(async () => (await within('look for the laser mode', frame.locator('#current.laser').count())) === Number(laser), `laser ${laser}`);
    }
    await waitUntil(async () => (await timer()) >= '00:02', 'the timer to run');
    await click('resetTimer');
    await waitUntil(async () => (await timer()) <= '00:01', 'the timer to start again');

    const { page } = await ui.view('audience');
    await within('close the audience window', page.close({ runBeforeUnload: true }));
    await waitUntil(async () => (await ui.views('audience')).length === 0, 'the audience to be gone');
    await click('reopenAudience');
    await ui.presenting();
    await onSlide(ui, slides, 1);
  });
};
