// What the README and CHANGELOG must tell a user before a talk.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const section = (name) => text('README.md').split(`\n## ${name}\n`)[1]?.split('\n## ')[0] ?? '';

test('"Before your talk" names extended display, window sharing and notifications', () => {
  const talk = section('Before your talk');
  for (const part of [/extended/i, /mirror/i, /share only the audience window/i, /notifications/i]) assert.match(talk, part);
});

test('the development section names make setup before F5', () => {
  assert.match(section('Development'), /make setup[\s\S]*F5/);
});

test('the tested platforms name the one-off WSL run and its limits', () => {
  const tested = section('What is tested');
  for (const part of ['2026-12-27', 'Windows 11', 'VS Code 1.151.1', 'WSL: Ubuntu', '15']) assert.ok(tested.includes(part), part);
  assert.doesNotMatch(tested, /Remote development \(WSL/);
});

test('the README says how to get the VSIX file', () => {
  assert.match(section('Install'), /make setup package[\s\S]*--install-extension/);
});

test('the changelog names what a user sees', () => {
  for (const part of [/password-protected/, /virtual workspaces/i]) assert.match(text('CHANGELOG.md'), part);
});
