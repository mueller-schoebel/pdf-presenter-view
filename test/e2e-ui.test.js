// Esc closes the view that receives it, so the harness may never hear back about that key press.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createUi } = require('../e2e/ui.js');

function fakeApp(press) {
  const frame = { evaluate: async () => true, locator: () => ({ click: async () => {} }) };
  const page = { frames: () => [frame], keyboard: { press } };
  return { windows: () => [page], browserWindow: async () => ({ evaluate: async () => {} }) };
}

test('an Escape press that never returns does not fail the step', async () => {
  const sent = [];
  const ui = createUi(fakeApp((key) => { sent.push(key); return new Promise(() => {}); }), { closeGrace: 20 });
  await ui.press('presenter', 'Escape');
  assert.deepEqual(sent, ['Escape']);
});

test('any other key that never returns still fails with its name', async () => {
  const ui = createUi(fakeApp(() => new Promise(() => {})), { keyTimeout: 20 });
  await assert.rejects(ui.press('presenter', 'b'), /press b in the presenter window/);
});
