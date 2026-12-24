const { test } = require('node:test');
const assert = require('node:assert/strict');
const { contributes, engines, activationEvents } = require('../package.json');

// Evaluates the one resource condition our when clauses use.
function matches(when, extension) {
  const [, source, flags] = when.match(/resourceExtname =~ \/(.+)\/(\w*)/);
  return new RegExp(source, flags).test(extension);
}

test('buttons, explorer menu and F5 apply to PDF files only, in both spellings', () => {
  const entries = [...contributes.menus['editor/title'], ...contributes.menus['explorer/context'], ...contributes.keybindings];
  assert.equal(entries.length, 3);
  for (const { when } of entries) {
    assert.deepEqual(['.pdf', '.PDF', '.md', '.pdfx'].map((e) => matches(when, e)), [true, true, false, false], when);
  }
  assert.equal(contributes.keybindings[0].key, 'f5');
  assert.match(contributes.keybindings[0].when, /!inDebugMode/);
});

test('no activation on startup, and the VS Code version has the compact window command', () => {
  assert.equal(activationEvents, undefined);
  assert.equal(engines.vscode, '^1.101.0');
});
