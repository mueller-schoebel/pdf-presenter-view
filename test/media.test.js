const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Shift+Up and Shift+Down scroll the note, all other keys do not', async () => {
  const { scrollStep } = await import('../media/keys.mjs');
  assert.equal(scrollStep('ArrowDown', true), 1);
  assert.equal(scrollStep('ArrowUp', true), -1);
  for (const [key, shift] of [['ArrowDown', false], ['ArrowUp', false], ['ArrowRight', true], ['PageDown', true], [' ', true]]) {
    assert.equal(scrollStep(key, shift), 0, `${shift ? 'Shift+' : ''}${key}`);
  }
});

test('typed digits are dropped after a few seconds and on clear', async () => {
  const { createKeyReader } = await import('../media/keys.mjs');
  let time = 100_000;
  const reader = createKeyReader(() => time);
  const read = (key) => reader.read(key).action;
  read('1');
  time += 4_000;
  read('2'); // each digit starts the wait again
  time += 4_000;
  assert.deepEqual(read('Enter'), { type: 'goto', page: 12 });
  read('3');
  time += 6_000;
  assert.deepEqual(read('Enter'), { type: 'next' });
  read('3');
  reader.clear();
  assert.deepEqual(read('Enter'), { type: 'next' });
});

test('a held B, period or L key toggles once; a held arrow keeps turning', async () => {
  const { createKeyReader } = await import('../media/keys.mjs');
  const reader = createKeyReader();
  for (const key of ['b', '.', 'L']) {
    assert.ok(reader.read(key).action, key);
    assert.deepEqual(reader.read(key, true), { action: null, used: true }, key);
  }
  assert.deepEqual(reader.read('ArrowRight', true), { action: { type: 'next' }, used: true });
  assert.deepEqual(reader.read('x'), { action: null, used: false });
});

test('an Enter held after a jump does nothing until it is released', async () => {
  const { createKeyReader } = await import('../media/keys.mjs');
  const reader = createKeyReader();
  reader.read('1');
  reader.read('2');
  assert.deepEqual(reader.read('Enter').action, { type: 'goto', page: 12 });
  assert.deepEqual(reader.read('Enter', true), { action: null, used: true });
  reader.clear(); // a click while the key is still down
  assert.deepEqual(reader.read('Enter', true), { action: null, used: true });
  assert.deepEqual(reader.read('Enter').action, { type: 'next' });
  for (const key of ['Enter', 'ArrowRight', 'PageDown']) {
    assert.deepEqual(reader.read(key, true).action, { type: 'next' }, key);
  }
});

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
  view.show(2, [], 'talk.notes.md');
  assert.equal(element.textContent, 'No file talk.notes.md.');
});

test('a rejected notes file is named on every slide, not "no note"', async () => {
  const { createNotesView } = await import('../media/notes-view.mjs');
  const element = { textContent: '', scrollTop: 0, classList: { toggle() {} } };
  const view = createNotesView(element);
  for (const index of [0, 1, 2]) {
    element.textContent = '';
    view.show(index, {}, undefined, 'talk.notes.md, line 5: bad heading.');
    assert.equal(element.textContent, 'talk.notes.md, line 5: bad heading. No notes are shown.');
  }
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

test('a view reports why the PDF cannot be shown, in clear words', async () => {
  const { failureReason } = await import('../media/failure.mjs');
  const error = (name, message) => Object.assign(new Error(message), { name });
  assert.equal(failureReason(error('PasswordException', 'No password given')), 'The PDF is password-protected.');
  assert.equal(failureReason(error('InvalidPDFException', 'Invalid PDF structure.')), 'The file is damaged or not a PDF.');
  assert.equal(failureReason(new Error('Something else went wrong.')), 'Something else went wrong.');
});
