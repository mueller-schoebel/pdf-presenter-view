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

// Issue #27: there is no public VSIX download, so installing means the Marketplace.
test('the install section names the Marketplace and no VSIX file', () => {
  assert.match(section('Install'), /marketplace\.visualstudio\.com\/items\?itemName=mueller-schoebel\.pdf-presenter-view/);
  assert.doesNotMatch(section('Install'), /vsix|--install-extension/i);
});

test('the introduction says who the extension is for', () => {
  assert.match(text('README.md').split('\n## ')[0], /For people who .*talk.*teach/i);
});

test('the notes section says when the notes file is read', () => {
  assert.match(section('Speaker notes'), /read when the presentation starts/);
  assert.match(section('Speaker notes'), /UTF-8/);
});

test('the keys section names the keys that scroll the note', () => {
  assert.match(section('Keys'), /Shift\+Down, Shift\+Up \| .*note.*presenter/i);
});

test('the limits say that links in slides cannot be clicked', () => {
  assert.match(section('Limits'), /links .*cannot be clicked/i);
});

test('the limits say when the audience window keeps its tab bar, and what to do', () => {
  assert.match(section('Limits'), /no VS Code window has the focus[\s\S]*tab bar[\s\S]*Toggle Window Compact Mode/);
});

test('the changelog names what a user sees', () => {
  for (const part of [/password-protected/, /virtual workspaces/i]) assert.match(text('CHANGELOG.md'), part);
});
