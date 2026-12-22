// Checks the PDF and reads the notes file next to it.
const fs = require('node:fs/promises');
const path = require('node:path');
const { parseNotes } = require('./notes.js');

const notesPathOf = (pdfPath) => pdfPath.replace(/\.pdf$/i, '.notes.md');

async function loadDeck(pdfPath) {
  if (!/\.pdf$/i.test(pdfPath)) throw new Error(`Not a PDF file: ${pdfPath}`);
  const stat = await fs.stat(pdfPath).catch((err) => {
    if (err.code === 'ENOENT') return null;
    throw err;
  });
  if (!stat?.isFile()) throw new Error(`No PDF found: ${pdfPath}`);

  const notesPath = notesPathOf(pdfPath);
  const deck = { pdfPath, notesName: path.basename(notesPath), notes: {}, warnings: [] };
  let text;
  try {
    text = await fs.readFile(notesPath, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') deck.warnings.push(`Could not read ${deck.notesName} (${err.code}). Starting without notes.`);
    return deck;
  }
  try {
    deck.notes = parseNotes(text);
  } catch (err) {
    deck.warnings.push(`${deck.notesName}, line ${err.line}: ${err.message}. Starting without notes.`);
  }
  return deck;
}

module.exports = { loadDeck, notesPathOf };
