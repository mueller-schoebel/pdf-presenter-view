// The keyboard wiring of a view, with a fake window.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const listeners = {};
const sent = [];
globalThis.acquireVsCodeApi = () => ({ postMessage: (message) => sent.push(message) });
globalThis.window = { addEventListener: (type, listener) => { listeners[type] = listener; } };

function press(key, more = {}) {
  let prevented = false;
  listeners.keydown({ key, target: { tagName: 'BODY' }, preventDefault: () => { prevented = true; }, ...more });
  return prevented;
}

test('Shift+Down and Shift+Up never turn a slide: without a scroller they ask for a scroll', async () => {
  const { scrollWith } = await import('../media/common.mjs');
  assert.equal(press('ArrowDown', { shiftKey: true }), true);
  press('ArrowUp', { shiftKey: true });
  assert.deepEqual(sent.splice(0), [{ type: 'scroll', step: 1 }, { type: 'scroll', step: -1 }]);
  const steps = [];
  scrollWith((step) => steps.push(step));
  assert.equal(press('ArrowDown', { shiftKey: true }), true);
  press('ArrowUp', { shiftKey: true, repeat: true });
  assert.deepEqual([steps, sent], [[1, -1], []]);
  press('ArrowDown');
  assert.deepEqual(sent.splice(0), [{ type: 'next' }]);
});

test('a click drops typed digits, and a held B sends one toggle', async () => {
  await import('../media/common.mjs');
  press('3');
  listeners.pointerdown();
  press('Enter');
  assert.deepEqual(sent.splice(0), [{ type: 'next' }]);
  press('b');
  assert.equal(press('b', { repeat: true }), true);
  assert.deepEqual(sent.splice(0), [{ type: 'black' }]);
});
