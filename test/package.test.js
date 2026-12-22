const { test } = require('node:test');
const assert = require('node:assert/strict');
const { contributes } = require('../package.json');

test('Knopf nur an Folien-Dateien und PDFs, F5 an denselben Tabs', () => {
  const buttons = contributes.menus['editor/title'].map((e) => e.when);
  assert.deepEqual(buttons, ['praesentieren.istPraesentation && resourceExtname == .md', 'resourceExtname == .pdf']);
  assert.equal(contributes.keybindings[0].key, 'f5');
  assert.match(contributes.keybindings[0].when, /resourceExtname == \.pdf/);
  assert.match(contributes.keybindings[0].when, /!inDebugMode/);
});
