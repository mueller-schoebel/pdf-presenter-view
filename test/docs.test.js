// The public documents: what is in scope, links that work and no internal history.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const documents = execFileSync('git', ['ls-files', '*.md', '*.yml'], { encoding: 'utf8' }).split('\n')
  .filter((file) => file && fs.existsSync(file));
const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

test('docs/scope.md is short and says what is in scope and what is not', () => {
  const scope = text('docs/scope.md');
  assert.match(scope, /^## In scope$/m);
  assert.match(scope, /^## Not in scope$/m);
  assert.ok(scope.split('\n').length <= 30);
  assert.ok(text('CONTRIBUTING.md').includes('(docs/scope.md)'));
});

test('no public document refers to the private predecessor', () => {
  const history = /predecessor|private (build|pipeline)|our pipeline|pipeline it came from|earlier private/i;
  assert.deepEqual(documents.filter((file) => history.test(text(file))), []);
});

test('every relative link in the documents has a target', () => {
  const broken = documents.filter((file) => file.endsWith('.md'))
    .flatMap((file) => [...text(file).matchAll(/\]\((?!https?:|mailto:|#)([^)#]+)(?:#[^)]*)?\)/g)]
      .filter(([, target]) => !fs.existsSync(path.join(path.dirname(file), target)))
      .map(([, target]) => `${file}: ${target}`));
  assert.deepEqual(broken, []);
});

test('docs/releasing.md records the publish with OIDC and no longer calls it untested', () => {
  const releasing = text('docs/releasing.md');
  assert.match(releasing, /0\.1\.1 .*published with OIDC.*2026-12-27|2026-12-27.*0\.1\.1 .*published with OIDC/);
  assert.doesNotMatch(releasing, /Not tested yet|before the first publish|until the first publish/i);
});
