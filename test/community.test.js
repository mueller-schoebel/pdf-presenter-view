// The files that tell outsiders how to report and contribute.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const ADVISORY = 'https://github.com/mueller-schoebel/pdf-presenter-view/security/advisories/new';

test('SECURITY.md asks for a private report and names the version and scope', () => {
  const security = text('SECURITY.md');
  assert.ok(security.includes(ADVISORY));
  assert.match(security, /latest version/);
  assert.match(security, /## Scope/);
});

test('CONTRIBUTING.md covers what a contributor needs and stays short', () => {
  const guide = text('CONTRIBUTING.md');
  for (const part of ['make setup', 'make ci', '(AGENTS.md)', '(SECURITY.md)', 'Node.js 22', 'Out of scope', 'Bug report', 'maintainers']) {
    assert.ok(guide.includes(part), part);
  }
  assert.ok(guide.split('\n').length <= 40);
});

test('there are issue forms for bugs and features, a security link and a pull request template', () => {
  const dir = '.github/ISSUE_TEMPLATE';
  assert.match(text(`${dir}/bug.yml`), /^name: Bug/m);
  assert.match(text(`${dir}/feature.yml`), /Acceptance criteria/);
  assert.ok(text(`${dir}/config.yml`).includes(ADVISORY));
  assert.match(text('.github/pull_request_template.md'), /make ci/);
});

test('the pull request template asks for the test per criterion and the review result', () => {
  const template = text('.github/pull_request_template.md');
  assert.match(template, /test for each acceptance criterion/i);
  assert.match(template, /review result/i);
});

test('AGENTS.md says which rules are for maintainers', () => {
  assert.match(text('AGENTS.md'), /## Agent work \(maintainers\)\n\nThe rules in this section are for maintainers/);
  assert.match(text('CONTRIBUTING.md'), /except the section for maintainers/);
});
