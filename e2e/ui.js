// What a user does and sees: windows, views, focus, keys and the slides on screen.
const { within, waitUntil } = require('./wait.js');

const PLAY = '.editor-actions [aria-label^="Start Presentation"]';

function createUi(app, { keyTimeout = 15_000, closeGrace = 5_000 } = {}) {
  const main = app.windows()[0];

  // All views with this role, in all windows. A view is a webview frame.
  async function views(role) {
    const found = [];
    for (const page of app.windows()) {
      for (const frame of page.frames()) {
        // A frame that is closing may not answer at all: that counts as "not this view".
        const match = await within('look into a frame', frame.evaluate((name) => document.body?.classList.contains(name), role), 2_000)
          .catch(() => false);
        if (match) found.push({ page, frame });
      }
    }
    return found;
  }

  const view = (role) => waitUntil(async () => (await views(role))[0], `the ${role} view`);

  // Brings a window to the front. Best effort: not every window system lets a program take the focus.
  // Keys sent by this harness reach the addressed window either way.
  async function focusWindow(page) {
    const window = await within('find the window', app.browserWindow(page));
    await within('focus the window', window.evaluate((target) => target.focus()));
  }

  // Like a user: click the slide of a view, which focuses it.
  async function focusView(role) {
    const found = await view(role);
    await focusWindow(found.page);
    // The slide area, not the canvas: on a black screen the canvas is hidden.
    await within(`click the slide of the ${role} view`, found.frame.locator('#current').click());
    return found;
  }

  async function press(role, ...keys) {
    const { page } = await focusView(role);
    for (const key of keys) await pressKey(page, role, key);
  }

  // Esc closes the view that receives the key, and then the press may never be acknowledged.
  // The caller checks the effect with ended().
  async function pressKey(page, role, key) {
    const step = `press ${key} in the ${role} window`;
    if (key !== 'Escape') return within(step, page.keyboard.press(key), keyTimeout);
    await within(step, page.keyboard.press(key), closeGrace)
      .catch((error) => console.log(`${error.message}; the key may have closed its own view.`));
  }

  // A small grey copy of the slide canvas, independent of the window size.
  async function pixels(role) {
    const { frame } = await view(role);
    return within(`read the ${role} canvas`, frame.evaluate(() => {
      const source = document.querySelector('#current canvas');
      if (!source?.width) return null;
      const small = document.createElement('canvas');
      [small.width, small.height] = [64, 36];
      const context = small.getContext('2d');
      context.drawImage(source, 0, 0, 64, 36);
      const { data } = context.getImageData(0, 0, 64, 36);
      return Array.from({ length: 64 * 36 }, (_, i) => (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3);
    }));
  }

  const counter = async () => within('read the slide counter', (await view('presenter')).frame.locator('#counter').innerText());

  const isBlack = async () => within('read the black screen', (await view('audience')).frame
    .evaluate(() => getComputedStyle(document.querySelector('#current canvas')).visibility === 'hidden'));

  const toasts = async () => (await Promise.all(app.windows()
    .map((page) => within('read the notifications', page.locator('.notification-toast, .notification-list-item').allInnerTexts(), 5_000)
      .catch(() => [])))).flat();

  async function openPdf(name = 'demo.pdf') {
    await focusWindow(main);
    await within(`click ${name} in the explorer`, main.locator(`.explorer-folders-view [role=treeitem][aria-label*="${name}"]`).click());
    await within(`wait for the ${name} tab`, main.locator(`.tab.active[aria-label*="${name}"]`).waitFor());
    // The button shows that VS Code knows the extension's buttons and keys for this file.
    await within('wait for the play button', main.locator(PLAY).waitFor());
  }

  async function startWithF5(name) {
    await openPdf(name);
    await within('press F5', main.keyboard.press('F5'));
  }

  async function startWithPlayButton() {
    await openPdf();
    await within('click the play button', main.locator(PLAY).click());
  }

  // Both views show slide 1 and the audience has arrived in its own compact window (no tabs).
  async function presenting(pages = 3) {
    await waitUntil(async () => (await counter()) === `1 / ${pages}`, 'the presenter on slide 1');
    await waitUntil(async () => {
      const [audience] = await views('audience');
      return audience && audience.page !== main
        && (await audience.page.locator('.tabs-container .tab:visible').count()) === 0;
    }, 'the audience in its own compact window');
    await waitUntil(async () => Boolean(await pixels('audience')), 'the audience canvas');
  }

  const ended = () => waitUntil(async () => app.windows().length === 1
    && (await views('presenter')).length === 0 && (await views('audience')).length === 0, 'both views to close');

  return { main, views, view, focusWindow, focusView, press, pixels, counter, isBlack, toasts, openPdf, startWithF5, startWithPlayButton, presenting, ended };
}

module.exports = { createUi };
