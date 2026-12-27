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

test('opens a presenter and an audience panel', async () => {
  await run();
  assert.deepEqual(fake.panels.map((p) => p.viewType), ['pdfPresenterView.presenter', 'pdfPresenterView.audience']);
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

test('only the presenter learns the name of a missing notes file', async () => {
  current = openPresentation(context, fake.uri('/a.pdf'), { notesName: 'a.notes.md', notesMissing: true });
  await current.ready;
  const [presenter, audience] = fake.panels;
  presenter.send({ type: 'ready', pageCount: 1 });
  audience.send({ type: 'ready', pageCount: 1 });
  assert.equal(presenter.messages.find((m) => m.type === 'deck').missingFile, 'a.notes.md');
  assert.doesNotMatch(JSON.stringify(audience.messages), /a\.notes\.md/);
});

test('only the presenter learns why the notes file was not used, also after a timer reset', async () => {
  const notesProblem = 'a.notes.md, line 5: bad heading.';
  current = openPresentation(context, fake.uri('/a.pdf'), { notesName: 'a.notes.md', notesProblem });
  await current.ready;
  const [presenter, audience] = fake.panels;
  presenter.send({ type: 'ready', pageCount: 1 });
  audience.send({ type: 'ready', pageCount: 1 });
  const count = () => presenter.messages.filter((m) => m.type === 'deck').length;
  const before = count();
  presenter.send({ type: 'resetTimer' });
  assert.equal(count(), before + 1);
  for (const deck of presenter.messages.filter((m) => m.type === 'deck')) assert.equal(deck.notesProblem, notesProblem);
  assert.doesNotMatch(JSON.stringify(audience.messages), /a\.notes\.md/);
});

test('a scroll key in the audience window scrolls the presenter and turns nothing', async () => {
  const [presenter, audience] = await run();
  presenter.send({ type: 'ready', pageCount: 3 });
  audience.send({ type: 'ready', pageCount: 3 });
  const before = audience.messages.length;
  audience.send({ type: 'scroll', step: 1 });
  assert.deepEqual(presenter.messages.at(-1), { type: 'scroll', step: 1 });
  assert.equal(audience.messages.length, before);
  assert.equal(lastState(presenter).index, 0);
});

test('a reopened audience window shows the current slide', async () => {
  const [presenter, audience] = await run();
  presenter.send({ type: 'ready', pageCount: 3 });
  presenter.send({ type: 'next' });
  audience.dispose();
  assert.equal(presenter.disposed, false);
  await presenter.send({ type: 'reopenAudience' });
  await new Promise((r) => setImmediate(r)); // the new window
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
  await new Promise((r) => setTimeout(r, 60));
  presenter.send({ type: 'ready', pageCount: 1 });
  assert.ok(elapsed() >= 50, `running since start: ${elapsed()}`);
  presenter.send({ type: 'resetTimer' });
  assert.ok(elapsed() < 30);
});

test('the presenter opens in the first editor group of the main window', async () => {
  const [presenter] = await run();
  assert.equal(presenter.column, 1);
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
