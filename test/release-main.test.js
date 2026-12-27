// Only a commit of main may be released. Checked against a throwaway git repository.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { mainProblems } = require('../scripts/check-release.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-'));
const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid',
  '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' }).trim();
const commit = (message) => git('commit', '--allow-empty', '-qm', message);

git('init', '-q');
commit('first');
commit('second');
git('update-ref', 'refs/remotes/origin/main', 'HEAD');

test('the tip and an older commit of main may be released', () => {
  assert.deepEqual(mainProblems({ tag: 'v0.1.0', cwd: dir }), []);
  git('checkout', '-q', 'HEAD~1');
  assert.deepEqual(mainProblems({ tag: 'v0.1.0', cwd: dir }), []);
});

test('a tagged commit that is not on main is refused, a manual run is not checked', () => {
  commit('side');
  assert.match(mainProblems({ tag: 'v0.1.0', cwd: dir }).join(), /not on main/);
  assert.deepEqual(mainProblems({ tag: '', cwd: dir }), []);
});

test('if git cannot tell, the release is refused', () => {
  git('update-ref', '-d', 'refs/remotes/origin/main');
  assert.match(mainProblems({ tag: 'v0.1.0', cwd: dir }).join(), /Could not check/);
});
