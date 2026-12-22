const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fake-vscode.js');
const { openPresentation } = require('../lib/panels.js');

const context = { subscriptions: [], extensionUri: fake.uri('/ext') };
let current;
async function run(pdf = '/a.pdf', notes = []) {
  current = openPresentation(context, fake.uri(pdf), { notes });
  await current.ready;
  return fake.panels;
}
const lastState = (p) => p.messages.filter((m) => m.type === 'state').at(-1).state;
beforeEach(() => { current?.dispose(); fake.reset(); });

test('oeffnet zwei Panels und verschiebt das Zuschauerfenster', async () => {
  const [, audience] = await run('/tmp/Ordner mit Ümlaut/a.pdf');
  assert.equal(fake.panels.length, 2);
  assert.deepEqual(fake.commands, ['workbench.action.moveEditorToNewWindow', 'workbench.action.enableCompactAuxiliaryWindow']);
  assert.ok(audience.options.localResourceRoots.some((u) => u.fsPath === '/tmp/Ordner mit Ümlaut'));
  assert.match(audience.webview.html, /data-pdf="file:\/\/\/webview/);
});

test('Schliessen des Presenters schliesst auch den Zuschauer', async () => {
  const [presenter, audience] = await run();
  presenter.dispose();
  assert.ok(audience.disposed);
});

test('Weiter und Zurueck wirken aus beiden Fenstern, mit Grenzen', async () => {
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

test('Notizen gehen nur an den Presenter', async () => {
  const [presenter, audience] = await run('/a.pdf', ['GEHEIM']);
  presenter.send({ type: 'ready', pageCount: 1 });
  audience.send({ type: 'ready', pageCount: 1 });
  assert.match(JSON.stringify(presenter.messages), /GEHEIM/);
  assert.doesNotMatch(JSON.stringify(audience.messages) + audience.webview.html, /GEHEIM/);
});

test('Zuschauer schliessen und neu oeffnen zeigt die aktuelle Folie', async () => {
  const [presenter, audience] = await run();
  presenter.send({ type: 'ready', pageCount: 3 });
  presenter.send({ type: 'next' });
  audience.dispose();
  assert.equal(presenter.disposed, false);
  await presenter.send({ type: 'reopenAudience' });
  const again = fake.panels.at(-1);
  assert.equal(again.viewType, 'praesentieren.audience');
  again.send({ type: 'ready', pageCount: 3 });
  assert.equal(lastState(again).index, 1);
});

test('Neu oeffnen erzeugt kein zweites Zuschauerfenster', async () => {
  const [presenter] = await run();
  await presenter.send({ type: 'reopenAudience' });
  assert.equal(fake.panels.length, 2);
});

test('Timer: verstrichene Zeit statt Uhrzeit des Hosts, zuruecksetzbar', async () => {
  const [presenter] = await run();
  const elapsed = () => presenter.messages.filter((m) => m.type === 'deck').at(-1).elapsedMs;
  await new Promise((r) => setTimeout(r, 30));
  presenter.send({ type: 'ready', pageCount: 1 });
  assert.ok(elapsed() >= 1000, `laeuft seit Start: ${elapsed()}`);
  presenter.send({ type: 'resetTimer' });
  assert.ok(elapsed() < 30);
});

test('Presenter oeffnet im ersten Editorbereich des Hauptfensters', async () => {
  const [presenter] = await run();
  assert.equal(presenter.column, 1);
});

test('verschoben wird nur der Zuschauer, auch wenn der Presenter angeklickt wurde', async () => {
  current = openPresentation(context, fake.uri('/a.pdf'), {});
  fake.panels[0].reveal();
  await current.ready;
  assert.deepEqual(fake.activeAtCommand, ['praesentieren.audience', 'praesentieren.audience']);
});

test('laesst sich der Zuschauer nicht aktivieren, wird nichts verschoben', async () => {
  current = openPresentation(context, fake.uri('/a.pdf'), {});
  fake.stuck = true;
  fake.panels[0].active = true;
  fake.panels[1].active = false;
  await current.ready;
  assert.deepEqual(fake.commands, []);
  assert.equal(fake.warnings.length, 1);
});

test('Esc aus einem der Fenster beendet die Praesentation', async () => {
  for (const which of [0, 1]) {
    current?.dispose();
    fake.reset();
    const panels = await run();
    panels[which].send({ type: 'end' });
    assert.ok(panels.every((p) => p.disposed));
  }
});
