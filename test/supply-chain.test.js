// Where code of others enters the build: actions and dependency updates.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const WORKFLOWS = '.github/workflows';

test('every action is pinned to a commit SHA, with its version in a comment', () => {
  const uses = fs.readdirSync(WORKFLOWS).flatMap((file) => fs.readFileSync(`${WORKFLOWS}/${file}`, 'utf8')
    .split(/\r?\n/).filter((line) => /^\s*(- )?uses:/.test(line)));
  assert.ok(uses.length > 5);
  for (const line of uses) assert.match(line, /uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, line.trim());
});

test('Dependabot updates actions and npm packages weekly, grouped', () => {
  const config = fs.readFileSync('.github/dependabot.yml', 'utf8').replace(/\r\n/g, '\n');
  const updates = config.split('- package-ecosystem: ').slice(1);
  assert.deepEqual(updates.map((block) => block.split('\n')[0]), ['github-actions', 'npm']);
  for (const block of updates) {
    assert.match(block, /interval: weekly/);
    assert.match(block, /groups:\n\s+[\w-]+:\n\s+patterns: \['\*'\]/);
  }
});

test('Dependabot holds test-electron 4 and gives pdf.js, which ships, a pull request of its own', () => {
  const config = fs.readFileSync('.github/dependabot.yml', 'utf8').replace(/\r\n/g, '\n');
  const npm = config.split('- package-ecosystem: npm')[1];
  assert.match(npm, /ignore:\n(\s+#.*\n)?\s+- dependency-name: '@vscode\/test-electron'\n\s+update-types: \['version-update:semver-major'\]/);
  assert.match(npm, /patterns: \['\*'\]\n(\s+#.*\n)?\s+exclude-patterns: \['pdfjs-dist'\]/);
});
