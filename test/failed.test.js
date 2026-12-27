// A view that cannot load the PDF ends the presentation with one error.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fake-vscode.js');
const { openPresentation } = require('../lib/panels.js');

const context = { subscriptions: [], extensionUri: fake.uri('/ext') };
beforeEach(() => fake.reset());

const open = () => fake.panels.filter((p) => !p.disposed);
const failed = { type: 'failed', reason: 'bad PDF' };

async function run(failing) {
  fake.failing = failing;
  const current = openPresentation(context, fake.uri('/talks/a.pdf'), {});
  await current.ready;
  await new Promise((resolve) => setImmediate(resolve));
  return current;
}

test('a presenter that cannot load ends at once, without an audience window', async () => {
  await run(['presenter']);
  assert.deepEqual(fake.errors, ['Could not show a.pdf: bad PDF']);
  assert.deepEqual(fake.warnings, []);
  assert.deepEqual(fake.commands, []);
  assert.equal(fake.panels.length, 1);
  assert.equal(open().length, 0);
});

test('an audience that cannot load ends the presentation with one error', async () => {
  await run(['audience']);
  assert.equal(fake.panels.length, 2);
  assert.equal(open().length, 0);
  assert.deepEqual(fake.errors, ['Could not show a.pdf: bad PDF']);
  assert.deepEqual(fake.warnings, []);
});

test('a second report of the same presentation adds no second error', async () => {
  await run([]);
  const [presenter, audience] = fake.panels;
  presenter.send(failed);
  audience.send(failed);
  assert.equal(fake.errors.length, 1);
});
