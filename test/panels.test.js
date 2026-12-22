const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fake-vscode.js');
const { openPresentation } = require('../lib/panels.js');

const context = { subscriptions: [], extensionUri: fake.uri('/ext') };
let current;
async function run(pdf = '/a.pdf', notes = {}) {
  current = openPresentation(context, fake.uri(pdf), { notes });
  await current.ready;
  return fake.panels;
}
const lastState = (p) => p.messages.filter((m) => m.type === 'state').at(-1).state;
beforeEach(() => { current?.dispose(); fake.reset(); });

test('opens two panels and moves the audience window', async () => {
  const [, audience] = await run('/tmp/folder with ümlaut/a.pdf');
  assert.equal(fake.panels.length, 2);
  assert.deepEqual(fake.commands, ['workbench.action.moveEditorToNewWindow', 'workbench.action.enableCompactAuxiliaryWindow']);
  assert.ok(audience.options.localResourceRoots.some((u) => u.fsPath === '/tmp/folder with ümlaut'));
  assert.match(audience.webview.html, /data-pdf="file:\/\/\/webview/);
});

test('closing the presenter also closes the audience', async () => {
  const [presenter, audience] = await run();
  presenter.dispose();
  assert.ok(audience.disposed);
});

test('next and back work from both windows, within limits', async () => {
  const [presenter, audience] = await run();
  presenter.send({ type: 'ready', pageCount: 3 });
  audience.send({ type: 'ready', pageCount: 3 });
  audience.send({ type: 'next' });
  assert.deepEqual([lastState(presenter).index, lastState(audience).index], [1, 1]);
  presenter.send({ type: 'prev' });
  presenter.send({ type: 'prev' });
  assert.equal(lastState(audience).index, 0);
  for (let i = 0; i < 5; i++) presenter.send({ type: 'next' });
  assert.equal(lastState(audience).index, 2);
});

test('notes go to the presenter only', async () => {
  const [presenter, audience] = await run('/a.pdf', ['SECRET']);
  presenter.send({ type: 'ready', pageCount: 1 });
  audience.send({ type: 'ready', pageCount: 1 });
  assert.match(JSON.stringify(presenter.messages), /SECRET/);
  assert.doesNotMatch(JSON.stringify(audience.messages) + audience.webview.html, /SECRET/);
});

test('a reopened audience window shows the current slide', async () => {
  const [presenter, audience] = await run();
  presenter.send({ type: 'ready', pageCount: 3 });
  presenter.send({ type: 'next' });
  audience.dispose();
  assert.equal(presenter.disposed, false);
  await presenter.send({ type: 'reopenAudience' });
  const again = fake.panels.at(-1);
  assert.equal(again.viewType, 'pdfPresenterView.audience');
  again.send({ type: 'ready', pageCount: 3 });
  assert.equal(lastState(again).index, 1);
});

test('reopening does not create a second audience window', async () => {
  const [presenter] = await run();
  await presenter.send({ type: 'reopenAudience' });
  assert.equal(fake.panels.length, 2);
});

test('the timer sends elapsed time, not host time, and can be reset', async () => {
  const [presenter] = await run();
  const elapsed = () => presenter.messages.filter((m) => m.type === 'deck').at(-1).elapsedMs;
  await new Promise((r) => setTimeout(r, 30));
  presenter.send({ type: 'ready', pageCount: 1 });
  assert.ok(elapsed() >= 1000, `running since start: ${elapsed()}`);
  presenter.send({ type: 'resetTimer' });
  assert.ok(elapsed() < 30);
});

test('the presenter opens in the first editor group of the main window', async () => {
  const [presenter] = await run();
  assert.equal(presenter.column, 1);
});

test('only the audience is moved, even if the presenter was clicked', async () => {
  current = openPresentation(context, fake.uri('/a.pdf'), {});
  fake.panels[0].reveal();
  await current.ready;
  assert.deepEqual(fake.activeAtCommand, ['pdfPresenterView.audience', 'pdfPresenterView.audience']);
});

test('if the audience cannot be activated, nothing is moved', async () => {
  current = openPresentation(context, fake.uri('/a.pdf'), {});
  fake.stuck = true;
  fake.panels[0].active = true;
  fake.panels[1].active = false;
  await current.ready;
  assert.deepEqual(fake.commands, []);
  assert.equal(fake.warnings.length, 1);
});

test('Esc in either window ends the presentation', async () => {
  for (const which of [0, 1]) {
    current?.dispose();
    fake.reset();
    const panels = await run();
    panels[which].send({ type: 'end' });
    assert.ok(panels.every((p) => p.disposed));
  }
});
