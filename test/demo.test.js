const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parseNotes } = require('../lib/notes.js');

const committed = fs.readFileSync('demo/demo.pdf');

test('demo.pdf is exactly what the script writes', async () => {
  const { buildPdf } = await import('../scripts/demo-pdf.mjs');
  assert.ok(buildPdf().equals(committed));
});

test('every xref offset points at its object', () => {
  const text = committed.toString('latin1');
  const start = Number(text.match(/startxref\n(\d+)\n%%EOF/)[1]);
  const xref = text.slice(start);
  assert.ok(xref.startsWith('xref\n'));
  const offsets = [...xref.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  assert.ok(offsets.length > 0);
  offsets.forEach((offset, i) => assert.ok(text.startsWith(`${i + 1} 0 obj\n`, offset), `object ${i + 1}`));
});

test('PDF.js reads three 16:9 slides', async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loading = pdfjs.getDocument({ data: new Uint8Array(committed), verbosity: 0 });
  const doc = await loading.promise;
  assert.equal(doc.numPages, 3);
  const { width, height } = (await doc.getPage(1)).getViewport({ scale: 1 });
  assert.equal(width / height, 16 / 9);
  await loading.destroy();
});

test('the demo notes are valid and fit the deck', () => {
  const notes = parseNotes(fs.readFileSync('demo/demo.notes.md', 'utf8'));
  assert.ok(Object.keys(notes).length > 0);
  assert.ok(Object.keys(notes).every((index) => Number(index) < 3));
});
