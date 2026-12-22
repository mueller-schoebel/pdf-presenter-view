const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadDeck } = require('../lib/deck.js');

function deck({ name = 'talk.pdf', notes } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck ü '));
  const pdf = path.join(dir, name);
  fs.writeFileSync(pdf, 'PDF');
  const notesPath = pdf.replace(/\.pdf$/i, '.notes.md');
  if (notes !== undefined) fs.writeFileSync(notesPath, notes);
  return { pdf, notesPath };
}

test('reads the notes file next to the PDF, also for .PDF', async () => {
  for (const name of ['talk.pdf', 'talk.PDF']) {
    const { pdf } = deck({ name, notes: '# Slide 1\none' });
    assert.deepEqual(await loadDeck(pdf), { pdfPath: pdf, notesName: 'talk.notes.md', notes: { 0: 'one' }, warnings: [] });
  }
});

test('no notes file: no notes and no warning', async () => {
  const result = await loadDeck(deck().pdf);
  assert.deepEqual([result.notes, result.warnings], [{}, []]);
});

test('an invalid notes file gives a warning with file and line, and no notes', async () => {
  const result = await loadDeck(deck({ notes: '# Slide 1\nSECRET\n# Slide 1\n' }).pdf);
  assert.deepEqual(result.notes, {});
  assert.match(result.warnings[0], /talk\.notes\.md.*line 3/);
  assert.doesNotMatch(result.warnings[0], /SECRET/);
});

test('an unreadable notes file gives a warning and no notes', async () => {
  const { pdf, notesPath } = deck();
  fs.mkdirSync(notesPath);
  const result = await loadDeck(pdf);
  assert.match(result.warnings[0], /talk\.notes\.md/);
  assert.deepEqual(result.notes, {});
});

test('a missing PDF and a file that is not a PDF are rejected', async () => {
  const { pdf } = deck();
  await assert.rejects(loadDeck(`${pdf}.missing.pdf`), /No PDF found/);
  await assert.rejects(loadDeck(pdf.replace(/pdf$/, 'md')), /Not a PDF file/);
});
