const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { releaseProblems } = require('../scripts/check-release.js');

const changelog = '# Changelog\n\n## 0.1.0\n\nFirst release.\n';
const check = (tag, version = '0.1.0', text = changelog) => releaseProblems({ tag, version, changelog: text });

test('a matching tag, version and changelog pass, with or without a date and CRLF', () => {
  assert.deepEqual(check('v0.1.0'), []);
  assert.deepEqual(check('v0.1.0', '0.1.0', '## 0.1.0 - 2027-01-02\r\n'), []);
});

test('a manual run has no tag and checks the changelog only', () => {
  assert.deepEqual(check(undefined), []);
  assert.deepEqual(check(''), []);
  assert.equal(check('', '0.2.0').length, 1);
});

test('a tag that is not v plus the package version is refused', () => {
  for (const tag of ['v0.2.0', '0.1.0', 'v0.1', 'v0.1.0-rc.1']) assert.match(check(tag).join(), /tag/i, tag);
});

test('a changelog without a heading for the version is refused', () => {
  for (const text of ['', '## 10.1.0\n', '## 0.1.01\n', 'See 0.1.0\n', '### 0.1.0\n', '## 0x1y0\n']) {
    assert.match(check('v0.1.0', '0.1.0', text).join(), /CHANGELOG/, text);
  }
});

const workflow = () => fs.readFileSync('.github/workflows/release.yml', 'utf8').replace(/\r\n/g, '\n');
const jobs = () => {
  const [head, build, publish] = workflow().split(/^  (?:build|publish):$/m);
  return { head, build, publish };
};

test('the release runs on version tags and by hand, and builds with make ci after the checks', () => {
  const { head, build } = jobs();
  assert.match(head, /push:\n    tags: \['v\*'\]\n  workflow_dispatch:/);
  assert.match(build, /node scripts\/check-release\.js[\s\S]*run: make ci[\s\S]*upload-artifact/);
  // The check for main needs the history.
  assert.match(build, /actions\/checkout@[0-9a-f]{40} # v\d+\S*\n        with:\n(?:.*#.*\n)?          fetch-depth: 0\n/);
});

test('only a pushed tag publishes, exactly the built VSIX, and only that job may get a token', () => {
  const { head, build, publish } = jobs();
  assert.match(publish, /needs: build/);
  assert.match(publish, /if: github\.event_name == 'push' && startsWith\(github\.ref, 'refs\/tags\/v'\)/);
  assert.match(publish, /environment: marketplace/);
  assert.match(publish, /id-token: write/);
  assert.doesNotMatch(head + build, /id-token|vsce publish/);
  assert.match(publish, /download-artifact[\s\S]*vsce publish --oidc --packagePath dist\/\*\.vsix/);
  assert.doesNotMatch(publish, /make |vsce package|secrets\./);
});

test('the README does not promise a warning for every skipped compact step', () => {
  const readme = require('node:fs').readFileSync('README.md', 'utf8');
  assert.doesNotMatch(readme, /skipped and a warning says so/);
  assert.match(readme, /sometimes without a warning/);
});
