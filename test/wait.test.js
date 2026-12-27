// No step of the end-to-end run may hang: a failure has to name the step while the windows are open.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { within, waitUntil } = require('../e2e/wait.js');

const never = () => new Promise(() => {});

test('a step that never returns fails with its name', async () => {
  await assert.rejects(within('press Escape', never(), 20), /Step "press Escape" did not finish in 20 ms/);
  assert.equal(await within('quick', Promise.resolve(7), 20), 7);
});

test('a check that never returns does not stop the wait from timing out', async () => {
  await assert.rejects(waitUntil(never, 'the views to close', 50), /Timed out waiting for the views to close.*did not finish/s);
});

test('a check that hangs once is asked again', async () => {
  let calls = 0;
  const check = () => (++calls === 1 ? never() : true);
  assert.equal(await waitUntil(check, 'the view', 200, 20), true);
});
