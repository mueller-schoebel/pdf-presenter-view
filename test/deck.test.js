const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { loadDeck, parseDeckHead } = require('../lib/deck.js');

const sha = (d) => createHash('sha256').update(d).digest('hex');
const MD = '---\ndoctyp: praesentation\ntitel: "Projekt-Update"\nkunde: Verein e.V.\ndatum: 2026-08-20\n---\n\n# A\n';

function deck({ md = MD, pdf = 'PDF', notes } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck '));
  const file = (ext) => path.join(dir, `vortrag.${ext}`);
  if (md !== null) fs.writeFileSync(file('md'), md);
  if (pdf !== null) fs.writeFileSync(file('pdf'), pdf);
  if (notes !== undefined) fs.writeFileSync(file('notizen.json'), typeof notes === 'string' ? notes : JSON.stringify(notes));
  return file;
}
const good = { version: 1, pdfSha256: sha('PDF'), quelleSha256: sha(MD), seiten: ['eins'] };

test('laedt Notizen ueber .md und .pdf', async () => {
  const file = deck({ notes: good });
  for (const ext of ['md', 'pdf']) {
    assert.deepEqual(await loadDeck(file(ext)), { pdfPath: file('pdf'), notes: ['eins'], warnings: [] });
  }
});

test('fehlendes PDF nennt make doc', async () => {
  await assert.rejects(loadDeck(deck({ pdf: null })('md')), /make doc/);
});

test('ohne Notizen-Datei keine Notizen und keine Warnung', async () => {
  const result = await loadDeck(deck()('pdf'));
  assert.deepEqual([result.notes, result.warnings], [[], []]);
});

test('PDF passt nicht: keine Notizen, Warnung', async () => {
  const result = await loadDeck(deck({ pdf: 'NEU', notes: good })('pdf'));
  assert.deepEqual(result.notes, []);
  assert.equal(result.warnings.length, 1);
});

test('Quelle geaendert: Warnung, Notizen bleiben', async () => {
  const result = await loadDeck(deck({ md: MD + 'neu', notes: good })('pdf'));
  assert.deepEqual(result.notes, ['eins']);
  assert.equal(result.warnings.length, 1);
});

test('CRLF-Fassung der Quelle gilt als gleich', async () => {
  const result = await loadDeck(deck({ md: MD.replace(/\n/g, '\r\n'), notes: good })('md'));
  assert.deepEqual(result.warnings, []);
});

test('unlesbare oder fremde Notizen-Datei', async () => {
  for (const notes of ['{kaputt', { ...good, version: 2 }, { ...good, seiten: 'x' }]) {
    const result = await loadDeck(deck({ notes })('pdf'));
    assert.deepEqual(result.notes, []);
    assert.equal(result.warnings.length, 1);
  }
});

test('parseDeckHead liest Titel, Verein, Datum nur bei Praesentationen', () => {
  assert.deepEqual(parseDeckHead(MD), { titel: 'Projekt-Update', kunde: 'Verein e.V.', datum: '2026-08-20' });
  assert.equal(parseDeckHead(MD.replace('praesentation', 'angebot')), null);
  assert.equal(parseDeckHead('# ohne Kopf'), null);
});
