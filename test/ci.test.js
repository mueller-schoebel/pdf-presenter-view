const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('CI runs make ci on Linux, Windows and macOS', () => {
  const workflow = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
  for (const os of ['ubuntu-latest', 'windows-latest', 'macos-15-intel']) assert.ok(workflow.includes(os), os);
  assert.match(workflow, /run: .*make ci/);
});

test('make ci also runs once a week, against the newest VS Code of that day', () => {
  const workflow = fs.readFileSync('.github/workflows/ci.yml', 'utf8').replace(/\r\n/g, '\n');
  assert.match(workflow, /^ {2}schedule:\n {4}- cron: '\d+ \d+ \* \* \d'$/m);
});

test('make ci includes the end-to-end run, and CI limits its time and keeps what it shows', () => {
  const makefile = fs.readFileSync('Makefile', 'utf8');
  assert.match(makefile, /^ci:.* e2e( |$)/m);
  assert.match(makefile, /^e2e: package$/m, 'one end-to-end run installs the packaged file');
  const workflow = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
  assert.match(workflow, /timeout-minutes: \d+/);
  assert.match(workflow, /path: \.vscode-test/);
  assert.match(workflow, /if: always\(\)\s+uses: actions\/upload-artifact@[0-9a-f]{40} # v\d+[\s\S]*path: e2e\/artifacts/);
});

test('the end-to-end tools are pinned and nothing of them is packaged', () => {
  const { devDependencies, dependencies } = require('../package.json');
  assert.equal(dependencies, undefined);
  for (const name of ['@vscode/test-electron', 'playwright-core']) assert.match(devDependencies[name], /^\d+\.\d+\.\d+$/, name);
  const ignored = fs.readFileSync('.vscodeignore', 'utf8').split(/\r?\n/);
  for (const entry of ['e2e/**', '.vscode-test/**']) assert.ok(ignored.includes(entry), entry);
});
