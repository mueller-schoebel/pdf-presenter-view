// Rules of AGENTS.md that a machine can check.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter((file) => fs.existsSync(file));
// Not written by hand: binaries, the lock file of npm and verbatim license texts.
const GENERATED = /\.(png|pdf)$|^package-lock\.json$|^THIRD_PARTY_NOTICES\.md$/;

test('every file written here has under 200 lines', () => {
  const long = tracked.filter((file) => !GENERATED.test(file))
    .map((file) => [file, fs.readFileSync(file, 'utf8').replace(/\n$/, '').split('\n').length])
    .filter(([, lines]) => lines >= 200);
  assert.deepEqual(long, []);
});

const NETWORK = /\b(fetch|WebSocket|XMLHttpRequest|EventSource|sendBeacon|openExternal)\b|(require\(|import\(|from )\s*['"](node:)?(http|https|http2|net|tls|dgram|dns)(\/\w+)?['"]/;

test('the extension host code uses no network API', () => {
  for (const use of ["require('node:https')", 'require("dns/promises")', "from 'net'", 'await fetch(url)']) assert.match(use, NETWORK);
  const host = tracked.filter((file) => file === 'extension.js' || file.startsWith('lib/'));
  assert.ok(host.length > 5);
  const found = host.flatMap((file) => fs.readFileSync(file, 'utf8').split('\n')
    .flatMap((line, i) => (NETWORK.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [])));
  assert.deepEqual(found, []);
});

test('each rule in AGENTS.md names its check or says that it has none', () => {
  const text = fs.readFileSync('AGENTS.md', 'utf8').replace(/\r\n/g, '\n');
  const rules = text.slice(text.indexOf('## Principles')).split('\n').filter((line) => /^(\d+\.|-) /.test(line));
  assert.ok(rules.length >= 16);
  for (const rule of rules) {
    assert.match(rule, / (Check: .+|No check\.)$/, rule);
    for (const [, file] of rule.matchAll(/`((?:test|e2e)\/[\w./-]+)`/g)) assert.ok(fs.existsSync(file), file);
  }
});
