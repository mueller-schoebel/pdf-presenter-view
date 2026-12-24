// The audience window: every step waits for an event, has a time limit and warns.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fake-vscode.js');
const { openPresentation } = require('../lib/panels.js');

const NEW_WINDOW = 'workbench.action.newEmptyEditorWindow';
const COMPACT = 'workbench.action.enableCompactAuxiliaryWindow';
const context = { subscriptions: [], extensionUri: fake.uri('/ext') };
const tick = () => new Promise((resolve) => setImmediate(resolve));
let current;

function open(timeoutMs = 1000) {
  current = openPresentation(context, fake.uri('/a.pdf'), {}, { timeoutMs });
  return current;
}
const audiences = () => fake.panels.filter((p) => p.viewType.endsWith('audience'));
beforeEach(() => { current?.dispose(); fake.reset(); });

test('the audience is created in the new empty window, so no view is ever moved', async () => {
  await open().ready;
  assert.deepEqual(fake.commands, [NEW_WINDOW, COMPACT]);
  assert.equal(audiences()[0].column, fake.groups[0].viewColumn);
  assert.equal(fake.panels[0].column, 1);
  assert.deepEqual(fake.warnings, []);
});

test('no window opens before the presenter view has loaded', async () => {
  // A new window takes the focus, and a webview that is still loading can then stay blank.
  fake.autoReady = false;
  const { ready } = open();
  await tick();
  assert.deepEqual(fake.commands, []);
  fake.panels[0].send({ type: 'ready', pageCount: 3 });
  await tick();
  await tick();
  assert.deepEqual(fake.commands, [NEW_WINDOW]);
  audiences()[0].send({ type: 'ready', pageCount: 3 });
  await ready;
});

test('a presenter view that does not load only delays the audience window, with a warning', async () => {
  fake.autoReady = false;
  await open(20).ready;
  assert.equal(fake.commands[0], NEW_WINDOW);
  assert.match(fake.warnings.join(), /presenter view did not load/);
});

test('compact mode waits until the audience view reports ready', async () => {
  fake.autoReady = false;
  const { ready } = open();
  fake.panels[0].send({ type: 'ready', pageCount: 3 });
  await tick();
  await tick();
  assert.deepEqual(fake.commands, [NEW_WINDOW]);
  audiences()[0].send({ type: 'ready', pageCount: 3 });
  await ready;
  assert.deepEqual(fake.commands, [NEW_WINDOW, COMPACT]);
});

test('compact mode waits until the audience view is the active one', async () => {
  fake.inactive = true;
  const { ready } = open();
  await tick();
  await tick();
  assert.deepEqual(fake.commands, [NEW_WINDOW]);
  audiences()[0].reveal();
  await ready;
  assert.deepEqual(fake.commands, [NEW_WINDOW, COMPACT]);
});

for (const [name, setting] of [['never gets ready', { autoReady: false }], ['never gets active', { inactive: true }]]) {
  test(`an audience view that ${name} is not made compact, with a warning`, async () => {
    Object.assign(fake, setting);
    await open(20).ready;
    assert.deepEqual(fake.commands, [NEW_WINDOW]);
    assert.match(fake.warnings.join(), /not made compact/);
  });
}

test('if no window opens, the audience opens beside the presenter, with a warning', async () => {
  fake.noWindow = true;
  await open(20).ready;
  assert.deepEqual(fake.commands, [NEW_WINDOW]);
  assert.equal(audiences()[0].column, -2);
  assert.match(fake.warnings.join(), /move the audience view/);
});

test('ending while the window opens closes the empty window again', async () => {
  const presentation = open();
  while (!fake.commands.length) await tick();
  presentation.dispose();
  await presentation.ready;
  assert.equal(audiences().length, 0);
  assert.deepEqual(fake.closed, fake.groups);
  assert.equal(fake.groups.length, 1);
});

test('a second click on "Open audience window" opens one window only', async () => {
  await open().ready;
  audiences()[0].dispose();
  const presenter = fake.panels[0];
  const clicks = [presenter.send({ type: 'reopenAudience' }), presenter.send({ type: 'reopenAudience' })];
  await Promise.all(clicks);
  assert.equal(audiences().length, 2);
  assert.equal(fake.groups.length, 2);
});
