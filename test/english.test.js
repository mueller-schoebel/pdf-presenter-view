const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Shipped files: everything a user or a reader of the package gets to see.
const list = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(dir, entry.name);
  if (!entry.isDirectory()) return [file];
  return entry.name === 'vendor' ? [] : list(file);
});
const SHIPPED = ['package.json', 'extension.js', 'README.md', 'CHANGELOG.md', ...list('lib'), ...list('media'), ...list('demo')];

const AUTHOR = 'Müller & Schoebel';
const UMLAUT = /[äöüÄÖÜß]/;
// Words that are not English, also in their ASCII spelling. "mit" is left out: it matches the MIT license.
const WORDS = /\b(und|oder|nicht|der|das|ist|ein|eine|einen|kein|keine|zur|zum|von|bei|auf|nach|nur|auch|wird|werden|erst|neu|beide|beiden|weiter|ende|seite|seiten|quelle|bitte|selbst|starten|liste|bild|uhr|zeit|laden|zeigt|passt|neueste|gemeinsam\w*|oeffne\w*|waehle\w*|naechste\w*|zurueck\w*|fuer|ueber)\b|praesent|notiz|zuschauer|folie|datei|schwarzbild|make doc|doctyp\b/i;

test('shipped files contain no German words and no umlauts', () => {
  const found = SHIPPED.flatMap((file) => fs.readFileSync(file, 'utf8').replaceAll(AUTHOR, '').split('\n')
    .flatMap((line, i) => (UMLAUT.test(line) || WORDS.test(line) ? [`${file}:${i + 1}: ${line.trim().slice(0, 80)}`] : [])));
  assert.deepEqual(found, []);
});

test('command and view IDs use the extension name', () => {
  const { contributes, description } = require('../package.json');
  const [command] = contributes.commands;
  assert.deepEqual([command.command, command.title, command.category], ['pdfPresenterView.start', 'Start Presentation', 'PDF Presenter View']);
  assert.match(description, /^Present PDF slides/);
});
