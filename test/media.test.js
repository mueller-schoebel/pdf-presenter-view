const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Esc beendet, Enter/Leertaste gehoeren auf Knoepfen dem Knopf', async () => {
  const { keyToAction, belongsToButton } = await import('../media/keys.mjs');
  assert.equal(keyToAction('Escape', '12').action.type, 'end');
  assert.equal(belongsToButton('Enter', 'BUTTON'), true);
  assert.equal(belongsToButton(' ', 'BUTTON'), true);
  assert.equal(belongsToButton('ArrowRight', 'BUTTON'), false);
  assert.equal(belongsToButton('Enter', 'BODY'), false);
});

test('Notiz beginnt nach dem Blaettern oben, bleibt beim Zeigen stehen', async () => {
  const { createNotesView } = await import('../media/notes-view.mjs');
  const element = { textContent: '', scrollTop: 0, classList: { toggle() {} } };
  const view = createNotesView(element);
  view.show(0, ['lang', 'auch lang']);
  element.scrollTop = 80;
  view.show(0, ['lang', 'auch lang']);
  assert.equal(element.scrollTop, 80);
  view.show(1, ['lang', 'auch lang']);
  assert.deepEqual([element.textContent, element.scrollTop], ['auch lang', 0]);
  view.show(2, ['lang']);
  assert.match(element.textContent, /Keine Notiz/);
});

test('Seitenspeicher behaelt nur die aktuelle Folie und ihre Nachbarn', async () => {
  const { createPageCache } = await import('../media/page-cache.mjs');
  const rendered = [];
  const cache = createPageCache((index) => { rendered.push(index); return Promise.resolve(index); });
  for (let i = 0; i < 6; i++) { cache.get(i, 'a'); cache.keepAround(i); }
  assert.ok(cache.size() <= 3);
  cache.get(5, 'a');
  assert.equal(rendered.filter((i) => i === 5).length, 1);
  cache.get(5, 'b'); // andere Groesse oder Aufloesung
  assert.equal(rendered.filter((i) => i === 5).length, 2);
});

test('nicht ladbares PDF meldet den Status', async () => {
  const { fetchPdf } = await import('../media/fetch-pdf.mjs');
  await assert.rejects(fetchPdf('x', async () => ({ ok: false, status: 404 })), /404/);
});
