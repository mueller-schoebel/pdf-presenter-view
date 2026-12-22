const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('CI runs make ci on Linux, Windows and macOS', () => {
  const workflow = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
  for (const os of ['ubuntu-latest', 'windows-latest', 'macos-15-intel']) assert.ok(workflow.includes(os), os);
  assert.match(workflow, /run: .*make ci/);
});
