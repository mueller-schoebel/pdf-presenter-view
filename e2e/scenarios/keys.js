// Keys and clicker keys from both windows, black screen and laser pointer.
const { onSlide } = require('../slides.js');
const { waitUntil } = require('../wait.js');

const black = (ui, expected) => waitUntil(async () => (await ui.isBlack()) === expected, `black screen ${expected}`);

module.exports = (scenario) => {
  for (const role of ['presenter', 'audience']) {
    scenario(`arrow, page and period keys work from the ${role} window`, async ({ ui, slides }) => {
      await ui.press(role, 'ArrowRight');
      await onSlide(ui, slides, 2);
      await ui.press(role, 'PageDown');
      await onSlide(ui, slides, 3);
      await ui.press(role, 'PageUp');
      await onSlide(ui, slides, 2);
      await ui.press(role, 'PageUp');
      await onSlide(ui, slides, 1);
      await ui.press(role, '.');
      await black(ui, true);
      await ui.press(role, '.');
      await black(ui, false);
    });

    scenario(`number plus Enter jumps from the ${role} window`, async ({ ui, slides }) => {
      await ui.press(role, '3', 'Enter');
      await onSlide(ui, slides, 3);
      await ui.press(role, '1', 'Enter');
      await onSlide(ui, slides, 1);
    });

    scenario(`B blacks the audience from the ${role} window`, async ({ ui }) => {
      await ui.press(role, 'b');
      await black(ui, true);
      await ui.press(role, 'b');
      await black(ui, false);
    });
  }

  scenario('L plus mouse drag draws, and the audience shows the trail', async ({ ui }) => {
    await ui.press('presenter', 'l');
    const { page, frame } = await ui.view('presenter');
    await frame.locator('#current.laser').waitFor();
    const box = await frame.locator('#current canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    for (const share of [0.4, 0.5, 0.6, 0.7]) {
      await page.mouse.move(box.x + box.width * share, box.y + box.height * share, { steps: 4 });
    }
    const audience = await ui.view('audience');
    await waitUntil(() => audience.frame.evaluate(() => {
      const layer = document.querySelector('.laser-layer');
      const points = layer.querySelector('polyline').getAttribute('points') ?? '';
      return getComputedStyle(layer).display !== 'none' && points.split(' ').length > 3;
    }), 'a trail in the audience window');
    await page.mouse.up();
    await waitUntil(() => audience.frame.evaluate(() => !document.querySelector('polyline').getAttribute('points')), 'the trail to vanish');
    await ui.press('presenter', 'l');
    await waitUntil(() => audience.frame.evaluate(() => getComputedStyle(document.querySelector('.laser-layer')).display === 'none'), 'the laser to be off');
  });
};
