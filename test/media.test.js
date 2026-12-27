const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Esc ends; on buttons, Enter and Space belong to the button', async () => {
  const { keyToAction, belongsToButton } = await import('../media/keys.mjs');
  assert.equal(keyToAction('Escape', '12').action.type, 'end');
  assert.equal(belongsToButton('Enter', 'BUTTON'), true);
  assert.equal(belongsToButton(' ', 'BUTTON'), true);
  assert.equal(belongsToButton('ArrowRight', 'BUTTON'), false);
  assert.equal(belongsToButton('Enter', 'BODY'), false);
});

test('a note starts at the top after turning and keeps its scroll while pointing', async () => {
  const { createNotesView } = await import('../media/notes-view.mjs');
  const element = { textContent: '', scrollTop: 0, classList: { toggle() {} } };
  const view = createNotesView(element);
  view.show(0, ['long', 'also long']);
  element.scrollTop = 80;
  view.show(0, ['long', 'also long']);
  assert.equal(element.scrollTop, 80);
  view.show(1, ['long', 'also long']);
  assert.deepEqual([element.textContent, element.scrollTop], ['also long', 0]);
  view.show(2, ['long']);
  assert.match(element.textContent, /No note/);
});

test('the page cache keeps only the current slide and its neighbours', async () => {
  const { createPageCache } = await import('../media/page-cache.mjs');
  const rendered = [];
  const cache = createPageCache((index) => { rendered.push(index); return Promise.resolve(index); });
  for (let i = 0; i < 6; i++) { cache.get(i, 'a'); cache.keepAround(i); }
  assert.ok(cache.size() <= 3);
  cache.get(5, 'a');
  assert.equal(rendered.filter((i) => i === 5).length, 1);
  cache.get(5, 'b'); // other size or resolution
  assert.equal(rendered.filter((i) => i === 5).length, 2);
});

test('a PDF that cannot be loaded reports the status', async () => {
  const { fetchPdf } = await import('../media/fetch-pdf.mjs');
  await assert.rejects(fetchPdf('x', async () => ({ ok: false, status: 404 })), /404/);
});

test('a view reports why the PDF cannot be shown, in clear words', async () => {
  const { failureReason } = await import('../media/failure.mjs');
  const error = (name, message) => Object.assign(new Error(message), { name });
  assert.equal(failureReason(error('PasswordException', 'No password given')), 'The PDF is password-protected.');
  assert.equal(failureReason(error('InvalidPDFException', 'Invalid PDF structure.')), 'The file is damaged or not a PDF.');
  assert.equal(failureReason(new Error('Could not load the file (status 404).')), 'Could not load the file (status 404).');
});
