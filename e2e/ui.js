// What a user does and sees: windows, views, focus, keys and the slides on screen.
const { waitUntil } = require('./wait.js');

const PLAY = '.editor-actions [aria-label^="Start Presentation"]';

function createUi(app) {
  const main = app.windows()[0];

  // All views with this role, in all windows. A view is a webview frame.
  async function views(role) {
    const found = [];
    for (const page of app.windows()) {
      for (const frame of page.frames()) {
        const match = await frame.evaluate((name) => document.body?.classList.contains(name), role).catch(() => false);
        if (match) found.push({ page, frame });
      }
    }
    return found;
  }

  const view = (role) => waitUntil(async () => (await views(role))[0], `the ${role} view`);

  // Brings a window to the front. Best effort: not every window system lets a program take the focus.
  // Keys sent by this harness reach the addressed window either way.
  async function focusWindow(page) {
    const window = await app.browserWindow(page);
    await window.evaluate((target) => target.focus());
  }

  // Like a user: click the slide of a view, which focuses it.
  async function focusView(role) {
    const found = await view(role);
    await focusWindow(found.page);
    // The slide area, not the canvas: on a black screen the canvas is hidden.
    await found.frame.locator('#current').click();
    return found;
  }

  async function press(role, ...keys) {
    const { page } = await focusView(role);
    for (const key of keys) await page.keyboard.press(key);
  }

  // A small grey copy of the slide canvas, independent of the window size.
  async function pixels(role) {
    const { frame } = await view(role);
    return frame.evaluate(() => {
      const source = document.querySelector('#current canvas');
      if (!source?.width) return null;
      const small = document.createElement('canvas');
      [small.width, small.height] = [64, 36];
      const context = small.getContext('2d');
      context.drawImage(source, 0, 0, 64, 36);
      const { data } = context.getImageData(0, 0, 64, 36);
      return Array.from({ length: 64 * 36 }, (_, i) => (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3);
    });
  }

  const counter = async () => (await view('presenter')).frame.locator('#counter').innerText();

  const isBlack = async () => (await view('audience')).frame
    .evaluate(() => getComputedStyle(document.querySelector('#current canvas')).visibility === 'hidden');

  const toasts = async () => (await Promise.all(app.windows()
    .map((page) => page.locator('.notification-toast, .notification-list-item').allInnerTexts().catch(() => [])))).flat();

  async function openPdf() {
    await focusWindow(main);
    await main.locator('.explorer-folders-view [role=treeitem][aria-label*="demo.pdf"]').click();
    await main.locator('.tab.active[aria-label*="demo.pdf"]').waitFor();
    // The button shows that VS Code knows the extension's buttons and keys for this file.
    await main.locator(PLAY).waitFor();
  }

  async function startWithF5() {
    await openPdf();
    await main.keyboard.press('F5');
  }

  async function startWithPlayButton() {
    await openPdf();
    await main.locator(PLAY).click();
  }

  // Both views show slide 1 and the audience has arrived in its own compact window (no tabs).
  async function presenting() {
    await waitUntil(async () => (await counter()) === '1 / 3', 'the presenter on slide 1');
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
