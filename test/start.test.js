const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const fake = require('./fake-vscode.js');
const extension = require('../extension.js');

extension.activate({ subscriptions: [], extensionUri: fake.uri('/ext') });
const start = (arg) => fake.registered['praesentieren.start'](arg);
const open = () => fake.panels.filter((p) => !p.disposed);
beforeEach(() => { extension.deactivate(); fake.reset(); });

function deck(name, datum, { pdf = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'start-'));
  const md = path.join(dir, `${name}.md`);
  fs.writeFileSync(md, `---\ndoctyp: praesentation\ntitel: ${name}\nkunde: Verein\ndatum: ${datum}\n---\n`);
  if (pdf) fs.writeFileSync(md.replace(/md$/, 'pdf'), 'PDF');
  return md;
}

test('Liste zeigt Praesentationen, neueste zuerst, und startet die gewaehlte', async () => {
  fake.files.push(deck('Alt', '2026-01-01'), deck('Neu', '2026-05-01'));
  fake.choose = (items) => items[0];
  await start();
  assert.deepEqual(fake.picks[0].slice(0, 2).map((i) => i.label), ['Neu', 'Alt']);
  assert.match(fake.picks[0][0].description, /Verein.*01\.05\.2026/);
  assert.equal(open().length, 2);
});

test('offene Folien-Datei startet ohne Rueckfrage', async () => {
  const md = deck('Offen', '2026-01-01');
  fake.editor = { document: { uri: fake.uri(md), getText: () => fs.readFileSync(md, 'utf8') } };
  await start();
  assert.equal(fake.picks.length, 0);
  assert.equal(open().length, 2);
});

test('fehlendes PDF: Meldung, keine Fenster', async () => {
  await start(fake.uri(deck('Ohne', '2026-01-01', { pdf: false })));
  assert.match(fake.errors[0], /make doc/);
  assert.equal(open().length, 0);
});

test('zweiter Start schliesst die erste Praesentation', async () => {
  await start(fake.uri(deck('A', '2026-01-01')));
  await start(fake.uri(deck('B', '2026-01-01')));
  assert.equal(open().length, 2);
});

test('offener PDF-Tab startet ohne Rueckfrage', async () => {
  const md = deck('Tab', '2026-01-01');
  fake.activeTab = { input: { uri: fake.uri(md.replace(/md$/, 'pdf')) } };
  await start();
  assert.equal(fake.picks.length, 0);
  assert.equal(open().length, 2);
});

test('eine unlesbare Datei legt die Liste nicht lahm', async () => {
  fake.files.push('/gibt/es/nicht.md', deck('Da', '2026-01-01'));
  await start();
  assert.equal(fake.picks[0][0].label, 'Da');
});
