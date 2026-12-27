const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

// Every text file in the repository. Left out: this list of words and verbatim license texts.
const SKIPPED = /\.(png|pdf)$|^package-lock\.json$|^THIRD_PARTY_NOTICES\.md$|^test\/english\.test\.js$/;
const FILES = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')
  .filter((file) => fs.existsSync(file) && !SKIPPED.test(file));

// Names that stay as they are: the authors, their earlier build and front matter field, a test path.
const NAMES = /Müller & Schoebel|praesentier-extension|`doctyp`|`notizen\.json`|`make doc`|'deck ü '/g;
const UMLAUT = /[äöüÄÖÜß]/;
// Words that are not English, also in their ASCII spelling. "mit" is left out: it matches the MIT license.
const WORDS = /\b(und|oder|nicht|der|das|ist|ein|eine|einen|kein|keine|zur|zum|von|bei|auf|nach|nur|auch|wird|werden|erst|neu|beide|beiden|weiter|ende|seite|seiten|quelle|bitte|selbst|starten|liste|bild|uhr|zeit|laden|zeigt|passt|neueste|gemeinsam\w*|oeffne\w*|waehle\w*|naechste\w*|zurueck\w*|fuer|ueber)\b|praesent|notiz|zuschauer|folie|datei|schwarzbild|make doc|doctyp\b/i;

test('tracked files contain no German words and no umlauts', () => {
  const found = FILES.flatMap((file) => fs.readFileSync(file, 'utf8').replace(NAMES, '').split('\n')
    .flatMap((line, i) => (UMLAUT.test(line) || WORDS.test(line) ? [`${file}:${i + 1}: ${line.trim().slice(0, 80)}`] : [])));
  assert.deepEqual(found, []);
});

test('command and view IDs use the extension name', () => {
  const { contributes, description } = require('../package.json');
  const [command] = contributes.commands;
  assert.deepEqual([command.command, command.title, command.category], ['pdfPresenterView.start', 'Start Presentation', 'PDF Presenter View']);
  assert.match(description, /^Present PDF slides/);
});
