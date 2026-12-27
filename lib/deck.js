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
  const deck = { pdfPath, notesName: path.basename(notesPath), notes: {}, notesMissing: false, warnings: [] };
  // The reason holds no text of the file. The presenter view shows it on every slide.
  const reject = (reason) => {
    deck.notesProblem = reason;
    deck.warnings.push(`${reason} Starting without notes.`);
    return deck;
  };
  let bytes;
  try {
    bytes = await fs.readFile(notesPath);
  } catch (err) {
    if (err.code !== 'ENOENT') return reject(`Could not read ${deck.notesName} (${err.code}).`);
    deck.notesMissing = true;
    return deck;
  }
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return reject(`${deck.notesName} is not valid UTF-8.`);
  }
  try {
    deck.notes = parseNotes(text);
  } catch (err) {
    return reject(`${deck.notesName}, line ${err.line}: ${err.message}.`);
  }
  return deck;
}

module.exports = { loadDeck, notesPathOf };
