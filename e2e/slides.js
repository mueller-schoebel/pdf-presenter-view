// Knows what each slide of the demo deck looks like in the audience window.
const assert = require('node:assert/strict');
const { waitUntil } = require('./wait.js');

const difference = (a, b) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
const contrast = (pixels) => Math.max(...pixels) - Math.min(...pixels);

// Pages through the deck once, so later checks can name the exact slide.
async function learnSlides(ui) {
  const slides = [];
  for (let number = 1; number <= 3; number++) {
    await waitUntil(async () => (await ui.counter()) === `${number} / 3`, `slide ${number}`);
    slides.push(await waitUntil(async () => {
      const pixels = await ui.pixels('audience');
      const fresh = pixels && contrast(pixels) > 50 && slides.every((seen) => difference(seen, pixels) > 3);
      return fresh && pixels;
    }, `a non-blank audience canvas with slide ${number}`));
    if (number < 3) await ui.press('presenter', 'ArrowRight');
  }
  return slides;
}

// Waits until both views show this slide.
async function onSlide(ui, slides, number) {
  await waitUntil(async () => (await ui.counter()) === `${number} / 3`, `presenter on slide ${number}`);
  await waitUntil(async () => {
    const pixels = await ui.pixels('audience');
    return pixels && difference(pixels, slides[number - 1]) < 2;
  }, `audience on slide ${number}`);
  assert.ok(contrast(await ui.pixels('presenter')) > 50, 'the presenter canvas is not blank');
}

module.exports = { learnSlides, onSlide };
