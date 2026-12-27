// The host reads the PDF and hands the bytes to the views, which cannot read files themselves.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const fake = require('./fake-vscode.js');
const { openPresentation } = require('../lib/panels.js');

const context = { subscriptions: [], extensionUri: fake.uri('/ext') };
let current;
beforeEach(() => { current?.dispose(); fake.reset(); });

function pdfFile(content) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bytes-')), 'talk.pdf');
  if (content !== undefined) fs.writeFileSync(file, content);
  return file;
}

async function run(file) {
  current = openPresentation(context, fake.uri(file), {});
  await current.ready;
  return fake.panels;
}

const pdfs = (panel) => panel.messages.filter((m) => m.type === 'pdf');
const text = (message) => Buffer.from(message.data).toString();

test('no view may read the folder of the PDF, only the media folder of the extension', async () => {
  for (const panel of await run(pdfFile('PDF'))) {
    assert.deepEqual(panel.options.localResourceRoots.map((u) => u.fsPath), [path.join('/ext', 'media')]);
    assert.doesNotMatch(panel.webview.html, /bytes-|data-pdf/);
  }
});

test('a view that asks gets the bytes of the file, once per request', async () => {
  const [presenter, audience] = await run(pdfFile('%PDF bytes'));
  assert.equal(pdfs(presenter).length + pdfs(audience).length, 0);
  await presenter.send({ type: 'load' });
  await audience.send({ type: 'load' });
  for (const panel of [presenter, audience]) {
    assert.equal(pdfs(panel).length, 1);
    const [{ data }] = pdfs(panel);
    assert.ok(data instanceof ArrayBuffer);
    assert.equal(data.byteLength, 10);
    assert.equal(text(pdfs(panel)[0]), '%PDF bytes');
  }
});

test('a reopened view gets the same bytes, even if the file is gone by then', async () => {
  const file = pdfFile('first');
  const [presenter, audience] = await run(file);
  await audience.send({ type: 'load' });
  fs.rmSync(file);
  audience.dispose();
  await presenter.send({ type: 'reopenAudience' });
  const again = fake.panels.at(-1);
  await again.send({ type: 'load' });
  assert.equal(text(pdfs(again)[0]), 'first');
  assert.deepEqual(fake.errors, []);
});

test('a file that cannot be read ends the presentation with one error', async () => {
  const [presenter, audience] = await run(pdfFile());
  await Promise.all([presenter.send({ type: 'load' }), audience.send({ type: 'load' })]);
  assert.deepEqual(fake.errors, ['Could not show talk.pdf: Could not read the file (ENOENT).']);
  assert.ok(presenter.disposed && audience.disposed);
  assert.equal(pdfs(presenter).length + pdfs(audience).length, 0);
});

test('a view that closed while the file was read gets nothing', async () => {
  const [, audience] = await run(pdfFile('PDF'));
  const sent = audience.send({ type: 'load' });
  audience.dispose();
  await sent;
  assert.equal(pdfs(audience).length, 0);
});

test('a view asks for the bytes after it listens, and takes the first answer', async () => {
  const { receivePdf } = await import('../media/receive-pdf.mjs');
  const listeners = new Set();
  const win = {
    addEventListener: (name, f) => listeners.add(f),
    removeEventListener: (name, f) => listeners.delete(f),
  };
  const sent = [];
  const data = new Uint8Array([1, 2]).buffer;
  const answer = (message) => [...listeners].forEach((f) => f({ data: message }));
  const result = receivePdf((message) => { sent.push(message); answer({ type: 'state' }); answer({ type: 'pdf', data }); }, win);
  assert.equal(await result, data);
  assert.deepEqual(sent, [{ type: 'load' }]);
  assert.equal(listeners.size, 0);
});
