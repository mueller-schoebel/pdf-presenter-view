// The content security policy of both views: nothing from elsewhere, no inline or evaluated code.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./fake-vscode.js');
const { html } = require('../lib/html.js');

test('both views allow only their own files and the one script with the nonce', () => {
  const webview = { cspSource: 'vscode-resource:', asWebviewUri: (uri) => uri };
  for (const role of ['presenter', 'audience']) {
    const page = html(webview, fake.uri('/ext'), role);
    const [, policy] = page.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/);
    const [, nonce] = page.match(/<script type="module" nonce="([^"]+)"/);
    const directives = Object.fromEntries(policy.split('; ').map((directive) => {
      const [name, ...sources] = directive.split(' ');
      return [name, sources.join(' ')];
    }));
    assert.deepEqual(directives, {
      'default-src': "'none'",
      'script-src': `vscode-resource: 'nonce-${nonce}'`,
      'style-src': 'vscode-resource:',
      'connect-src': 'vscode-resource:',
      'font-src': 'vscode-resource: data:',
      'img-src': 'vscode-resource: data:',
    }, role);
    assert.equal(page.match(/<script/g).length, 1);
  }
});
